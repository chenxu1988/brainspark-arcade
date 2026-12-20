import { randomHex, sha256Hex } from './crypto.js';

export const SESSION_COOKIE = 'bs_session';
export const SESSION_TTL_SECONDS = 2592000; // 30 days

export function jsonResponse(data, status = 200, extraHeaders = {}) {
    const headers = new Headers({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...extraHeaders
    });
    return new Response(JSON.stringify(data), { status, headers });
}

export function parseCookies(request) {
    const header = request.headers.get('Cookie') || '';
    const cookies = {};
    for (const pair of header.split(';')) {
        const idx = pair.indexOf('=');
        if (idx <= 0) continue;
        const name = pair.slice(0, idx).trim();
        const value = pair.slice(idx + 1).trim();
        if (name) cookies[name] = value;
    }
    return cookies;
}

export function isSecureRequest(request) {
    try {
        return new URL(request.url).protocol === 'https:';
    } catch {
        return true;
    }
}

export function buildSessionCookie(token, { secure = true, maxAge = SESSION_TTL_SECONDS } = {}) {
    const parts = [
        `${SESSION_COOKIE}=${token}`,
        'HttpOnly',
        'SameSite=Lax',
        'Path=/api',
        `Max-Age=${maxAge}`
    ];
    if (secure) parts.push('Secure');
    return parts.join('; ');
}

export function clearSessionCookie({ secure = true } = {}) {
    return buildSessionCookie('', { secure, maxAge: 0 });
}

export async function createSession(env, adultId) {
    const token = randomHex(32);
    const tokenHash = await sha256Hex(token);
    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
    await env.KV.put(
        `sess:${tokenHash}`,
        JSON.stringify({ adultId, expiresAt }),
        { expirationTtl: SESSION_TTL_SECONDS }
    );
    return { token, tokenHash, expiresAt };
}

export async function getAdultSession(request, env) {
    if (!env || !env.KV) return null;
    const cookies = parseCookies(request);
    const token = cookies[SESSION_COOKIE];
    if (!token || token.length < 32) return null;

    const tokenHash = await sha256Hex(token);
    const record = await env.KV.get(`sess:${tokenHash}`, 'json');
    if (!record || !record.adultId) return null;

    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
    await env.KV.put(
        `sess:${tokenHash}`,
        JSON.stringify({ adultId: record.adultId, expiresAt }),
        { expirationTtl: SESSION_TTL_SECONDS }
    );

    return {
        adultId: record.adultId,
        token,
        tokenHash,
        expiresAt,
        setCookieHeader: buildSessionCookie(token, { secure: isSecureRequest(request) })
    };
}

export async function requireAdultSession(request, env) {
    const session = await getAdultSession(request, env);
    if (!session) {
        return { session: null, errorResponse: jsonResponse({ error: 'Unauthorized' }, 401) };
    }
    return { session, errorResponse: null };
}

export function getBearerToken(request) {
    const auth = request.headers.get('Authorization') || '';
    const match = auth.match(/^Bearer\s+([A-Za-z0-9._-]+)$/i);
    return match ? match[1] : null;
}

export async function revokeSession(request, env) {
    const session = await getAdultSession(request, env);
    if (session) {
        await env.KV.delete(`sess:${session.tokenHash}`);
    }
    return jsonResponse(
        { ok: true, authenticated: false },
        200,
        { 'Set-Cookie': clearSessionCookie({ secure: isSecureRequest(request) }) }
    );
}

export async function checkRateLimit(kv, key, maxAttempts, ttlSeconds) {
    const attempts = Number((await kv.get(key)) || 0);
    if (attempts >= maxAttempts) {
        return { allowed: false, attempts };
    }
    await kv.put(key, String(attempts + 1), { expirationTtl: ttlSeconds });
    return { allowed: true, attempts: attempts + 1 };
}

export async function parseJsonBody(request) {
    try {
        const text = await request.text();
        if (!text) return {};
        return JSON.parse(text);
    } catch {
        return null;
    }
}
