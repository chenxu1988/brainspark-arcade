import { sha256Hex, timingSafeEqual } from '../_lib/crypto.js';
import {
    buildSessionCookie,
    createSession,
    isSecureRequest,
    jsonResponse,
    parseJsonBody
} from '../_lib/auth.js';
import { getActiveEntitlements } from '../_lib/entitlements.js';

export async function onRequestPost(context) {
    const { request, env } = context;
    const body = await parseJsonBody(request);
    if (!body) return jsonResponse({ error: 'Invalid JSON body' }, 400);

    const rawEmail = String(body.email || '').trim().toLowerCase();
    const code = String(body.code || '').trim();
    if (!rawEmail || !/^\d{6}$/.test(code)) {
        return jsonResponse({ error: 'Email and 6-digit code are required' }, 400);
    }

    const emailHash = await sha256Hex(rawEmail);
    const otpKey = `otp:${emailHash}`;
    const stored = await env.KV.get(otpKey, 'json');
    if (!stored || !stored.codeHash) {
        return jsonResponse({ error: 'Invalid or expired sign-in code' }, 401);
    }

    const providedHash = await sha256Hex(code);
    if (!timingSafeEqual(stored.codeHash, providedHash)) {
        return jsonResponse({ error: 'Invalid or expired sign-in code' }, 401);
    }

    await env.KV.delete(otpKey);

    let adult = await env.DB.prepare(
        'SELECT id FROM adults WHERE email_hash = ?'
    ).bind(emailHash).first();

    let adultId;
    if (adult && adult.id) {
        adultId = adult.id;
        await env.DB.prepare(
            "UPDATE adults SET last_active_at = datetime('now') WHERE id = ?"
        ).bind(adultId).run();
    } else {
        adultId = crypto.randomUUID();
        await env.DB.prepare(
            "INSERT INTO adults (id, email_hash, created_at, last_active_at) VALUES (?, ?, datetime('now'), datetime('now'))"
        ).bind(adultId, emailHash).run();
    }

    const session = await createSession(env, adultId);
    const entitlements = await getActiveEntitlements(env, adultId);
    const { results: linkRows } = await env.DB.prepare(
        'SELECT class_code FROM class_links WHERE adult_id = ? ORDER BY created_at DESC'
    ).bind(adultId).all();
    const classCodes = (linkRows || []).map((r) => r.class_code);

    return jsonResponse(
        {
            authenticated: true,
            adultId,
            entitlements,
            classCodes
        },
        200,
        {
            'Set-Cookie': buildSessionCookie(session.token, { secure: isSecureRequest(request) })
        }
    );
}
