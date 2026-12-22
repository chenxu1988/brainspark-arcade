import { sha256Hex } from './_lib/crypto.js';
import { checkRateLimit, jsonResponse } from './_lib/auth.js';

export const MAX_BODY_BYTES = 16384;
export const MAX_EVENTS_PER_BATCH = 20;
export const MAX_BREADCRUMBS = 50;
export const MAX_NOTE_LENGTH = 280;
export const MAX_EVENT_PAYLOAD_CHARS = 2048;
export const EVENTS_RATE_LIMIT_MAX = 12;
export const EVENTS_RATE_LIMIT_TTL = 120;
export const BUG_RATE_LIMIT_MAX = 3;
export const BUG_RATE_LIMIT_TTL = 300;
export const PRUNE_PROBABILITY = 0.02;

const SESSION_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const SAFE_ID_RE = /^[A-Za-z0-9_.:-]{1,64}$/;
const ALLOWED_EVENT_TYPES = new Set(['error', 'funnel', 'runtime', 'sync', 'farm']);
const FORBIDDEN_KEYS = new Set([
    'name',
    'studentname',
    'playername',
    'username',
    'email',
    'emailhash',
    'profileid',
    'adultid',
    'token',
    'devicetoken',
    'studenttoken',
    'cookie',
    'authorization',
    'password',
    'pin',
    'phone',
    'ip'
]);
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

export function redactText(raw, maxLen = 600) {
    if (raw === null || raw === undefined) return '';
    const str = String(raw).replace(EMAIL_RE, '[redacted-email]');
    return str.length > maxLen ? `${str.slice(0, maxLen)}…` : str;
}

export function sanitizeValue(value, depth = 0) {
    if (depth > 5) return '[truncated]';
    if (value === null || value === undefined) return null;
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value === 'string') return redactText(value, 600);
    if (Array.isArray(value)) {
        return value.slice(0, 50).map((item) => sanitizeValue(item, depth + 1));
    }
    if (typeof value === 'object') {
        const out = {};
        const keys = Object.keys(value).slice(0, 40);
        for (const key of keys) {
            const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
            if (FORBIDDEN_KEYS.has(normalized)) continue;
            out[key.slice(0, 64)] = sanitizeValue(value[key], depth + 1);
        }
        return out;
    }
    return null;
}

function sanitizeSafeId(raw, fallback = 'hub') {
    const str = String(raw || '').trim();
    return SAFE_ID_RE.test(str) ? str : fallback;
}

function serializeCapped(obj, maxChars) {
    const raw = JSON.stringify(obj ?? {});
    if (raw.length <= maxChars) return raw;
    return JSON.stringify({ truncated: true, preview: raw.slice(0, Math.max(0, maxChars - 40)) });
}

async function maybePruneOldRows(env) {
    if (!env || !env.DB) return false;
    if (Math.random() >= PRUNE_PROBABILITY) return false;
    try {
        await env.DB.batch([
            env.DB.prepare("DELETE FROM diagnostic_events WHERE created_at < datetime('now', '-30 days')"),
            env.DB.prepare("DELETE FROM bug_reports WHERE created_at < datetime('now', '-30 days')")
        ]);
        return true;
    } catch {
        return false;
    }
}

export async function onRequestPost(context) {
    const { request, env } = context;

    if (!env || !env.DB) {
        return jsonResponse({ error: 'Diagnostics storage unavailable' }, 503);
    }

    let rawText;
    try {
        rawText = await request.text();
    } catch {
        return jsonResponse({ error: 'Failed to read request body' }, 400);
    }

    const byteLength = new TextEncoder().encode(rawText || '').length;
    if (byteLength === 0) {
        return jsonResponse({ error: 'Empty body' }, 400);
    }
    if (byteLength > MAX_BODY_BYTES) {
        return jsonResponse({ error: 'Payload exceeds 16 KB limit' }, 413);
    }

    let body;
    try {
        body = JSON.parse(rawText);
    } catch {
        return jsonResponse({ error: 'Invalid JSON body' }, 400);
    }

    if (!body || typeof body !== 'object') {
        return jsonResponse({ error: 'Invalid payload' }, 400);
    }

    const kind = String(body.kind || '').trim();
    if (kind !== 'events' && kind !== 'bug_report') {
        return jsonResponse({ error: 'Unsupported diagnostic payload kind' }, 400);
    }

    const sessionId = String(body.sessionId || '').trim();
    if (!SESSION_ID_RE.test(sessionId)) {
        return jsonResponse({ error: 'Invalid sessionId' }, 400);
    }

    // Ephemeral KV rate limit using hashed IP (IP hash is never persisted in D1)
    if (env.KV) {
        const clientIp =
            request.headers.get('CF-Connecting-IP') ||
            request.headers.get('X-Forwarded-For') ||
            'local';
        const ipHash = await sha256Hex(clientIp.split(',')[0].trim());
        const nowSec = Math.floor(Date.now() / 1000);
        if (kind === 'bug_report') {
            const bucket = Math.floor(nowSec / BUG_RATE_LIMIT_TTL);
            const rl = await checkRateLimit(
                env.KV,
                `diag_rl:bug:${ipHash}:${bucket}`,
                BUG_RATE_LIMIT_MAX,
                BUG_RATE_LIMIT_TTL
            );
            if (!rl.allowed) {
                return jsonResponse({ error: 'Rate limit exceeded' }, 429);
            }
        } else {
            const bucket = Math.floor(nowSec / 60);
            const rl = await checkRateLimit(
                env.KV,
                `diag_rl:ev:${ipHash}:${bucket}`,
                EVENTS_RATE_LIMIT_MAX,
                EVENTS_RATE_LIMIT_TTL
            );
            if (!rl.allowed) {
                return jsonResponse({ error: 'Rate limit exceeded' }, 429);
            }
        }
    }

    const buildId = redactText(body.buildId || '', 64);
    const sharedContext = body.context && typeof body.context === 'object'
        ? sanitizeValue(body.context)
        : null;

    if (kind === 'events') {
        if (!Array.isArray(body.events) || body.events.length === 0) {
            return jsonResponse({ error: 'events array is required' }, 400);
        }
        if (body.events.length > MAX_EVENTS_PER_BATCH) {
            return jsonResponse({ error: `Batch exceeds max ${MAX_EVENTS_PER_BATCH} events` }, 400);
        }

        const stmts = [];
        for (const ev of body.events) {
            if (!ev || typeof ev !== 'object') continue;
            const eventType = String(ev.type || '').trim();
            if (!ALLOWED_EVENT_TYPES.has(eventType)) continue;
            const eventName = sanitizeSafeId(ev.name, '');
            if (!eventName) continue;
            const gameId = sanitizeSafeId(ev.gameId, 'hub');
            const payloadObj = {
                data: sanitizeValue(ev.data || {}),
                ...(sharedContext ? { ctx: sharedContext } : {}),
                ...(typeof ev.ts === 'number' && Number.isFinite(ev.ts) ? { ts: Math.floor(ev.ts) } : {})
            };
            const payloadJson = serializeCapped(payloadObj, MAX_EVENT_PAYLOAD_CHARS);
            stmts.push(
                env.DB.prepare(
                    'INSERT INTO diagnostic_events (session_id, event_type, event_name, game_id, build_id, payload_json) VALUES (?, ?, ?, ?, ?, ?)'
                ).bind(sessionId, eventType, eventName, gameId, buildId, payloadJson)
            );
        }

        if (stmts.length === 0) {
            return jsonResponse({ error: 'No valid events in batch' }, 400);
        }

        await env.DB.batch(stmts);
        await maybePruneOldRows(env);
        return jsonResponse({ ok: true, accepted: stmts.length }, 202);
    }

    // kind === 'bug_report'
    const gameId = sanitizeSafeId(body.gameId, 'hub');
    const note = redactText(body.note || '', MAX_NOTE_LENGTH).trim();
    const contextJson = serializeCapped(sharedContext || {}, 4096);
    const rawBreadcrumbs = Array.isArray(body.breadcrumbs)
        ? body.breadcrumbs.slice(-MAX_BREADCRUMBS).map((b) => sanitizeValue(b))
        : [];
    const breadcrumbsJson = serializeCapped(rawBreadcrumbs, 10240);

    await env.DB.prepare(
        'INSERT INTO bug_reports (session_id, game_id, build_id, note, context_json, breadcrumbs_json) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(sessionId, gameId, buildId, note, contextJson, breadcrumbsJson).run();

    await maybePruneOldRows(env);
    return jsonResponse({ ok: true, accepted: 1 }, 202);
}
