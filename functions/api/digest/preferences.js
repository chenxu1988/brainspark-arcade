import { CLASS_CODE_RE } from '../_lib/analytics.js';
import { encryptAesGcm } from '../_lib/crypto.js';
import { jsonResponse, parseJsonBody, requireAdultSession } from '../_lib/auth.js';
import { getActiveEntitlements, isEntitled, PAID_FEATURE_KEYS } from '../_lib/entitlements.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function parseStoredClassCodes(raw) {
    try {
        const parsed = JSON.parse(raw || '[]');
        return Array.isArray(parsed)
            ? parsed.map((c) => String(c || '').trim().toUpperCase()).filter((c) => CLASS_CODE_RE.test(c))
            : [];
    } catch {
        return [];
    }
}

export async function onRequestGet(context) {
    const { request, env } = context;
    const { session, errorResponse } = await requireAdultSession(request, env);
    if (errorResponse) return errorResponse;

    const entitlements = await getActiveEntitlements(env, session.adultId);
    if (!isEntitled(PAID_FEATURE_KEYS.REPORT_EXPORTS, entitlements)) {
        return jsonResponse({ error: 'Entitlement required: report_exports' }, 403);
    }

    const row = await env.DB.prepare(
        'SELECT digest_opt_in, email_encrypted, digest_class_codes FROM adults WHERE id = ?'
    ).bind(session.adultId).first();

    return jsonResponse(
        {
            optIn: Boolean(row && Number(row.digest_opt_in) === 1 && row.email_encrypted),
            hasEmail: Boolean(row && row.email_encrypted),
            classCodes: parseStoredClassCodes(row && row.digest_class_codes)
        },
        200,
        { 'Set-Cookie': session.setCookieHeader }
    );
}

export async function onRequestPut(context) {
    const { request, env } = context;
    const { session, errorResponse } = await requireAdultSession(request, env);
    if (errorResponse) return errorResponse;

    const entitlements = await getActiveEntitlements(env, session.adultId);
    if (!isEntitled(PAID_FEATURE_KEYS.REPORT_EXPORTS, entitlements)) {
        return jsonResponse({ error: 'Entitlement required: report_exports' }, 403);
    }

    const body = await parseJsonBody(request);
    if (!body || typeof body.optIn !== 'boolean') {
        return jsonResponse({ error: 'Invalid digest preferences payload' }, 400);
    }

    if (!body.optIn) {
        // Immediate wipe of encrypted adult email on opt-out (REQ-7)
        await env.DB.prepare(
            "UPDATE adults SET digest_opt_in = 0, email_encrypted = NULL, digest_class_codes = '[]', last_active_at = datetime('now') WHERE id = ?"
        ).bind(session.adultId).run();
        return jsonResponse(
            { ok: true, optIn: false, hasEmail: false, classCodes: [] },
            200,
            { 'Set-Cookie': session.setCookieHeader }
        );
    }

    if (!env.DIGEST_ENCRYPTION_KEY) {
        return jsonResponse({ error: 'Digest encryption is not configured' }, 503);
    }

    const existing = await env.DB.prepare(
        'SELECT email_encrypted FROM adults WHERE id = ?'
    ).bind(session.adultId).first();

    let encryptedEmail = existing && existing.email_encrypted ? existing.email_encrypted : null;
    if (typeof body.email === 'string' && body.email.trim()) {
        const cleanEmail = body.email.trim().toLowerCase();
        if (cleanEmail.length > 254 || !EMAIL_RE.test(cleanEmail)) {
            return jsonResponse({ error: 'Enter a valid adult email address' }, 400);
        }
        encryptedEmail = await encryptAesGcm(cleanEmail, env.DIGEST_ENCRYPTION_KEY);
    }

    if (!encryptedEmail) {
        return jsonResponse({ error: 'An adult email address is required to opt in to weekly digests' }, 400);
    }

    // Validate requested classCodes against adult's owned class_links
    let selectedCodes = [];
    if (Array.isArray(body.classCodes) && body.classCodes.length > 0) {
        const ownedRes = await env.DB.prepare(
            'SELECT class_code FROM class_links WHERE adult_id = ?'
        ).bind(session.adultId).all();
        const owned = new Set((ownedRes.results || []).map((r) => r.class_code));
        selectedCodes = Array.from(new Set(
            body.classCodes
                .map((c) => String(c || '').trim().toUpperCase())
                .filter((c) => CLASS_CODE_RE.test(c) && owned.has(c))
        ));
    }

    await env.DB.prepare(
        "UPDATE adults SET digest_opt_in = 1, email_encrypted = ?, digest_class_codes = ?, last_active_at = datetime('now') WHERE id = ?"
    ).bind(encryptedEmail, JSON.stringify(selectedCodes), session.adultId).run();

    return jsonResponse(
        { ok: true, optIn: true, hasEmail: true, classCodes: selectedCodes },
        200,
        { 'Set-Cookie': session.setCookieHeader }
    );
}
