import {
    clearSessionCookie,
    getAdultSession,
    isSecureRequest,
    jsonResponse
} from '../_lib/auth.js';
import { getActiveEntitlements } from '../_lib/entitlements.js';

export async function onRequestGet(context) {
    const { request, env } = context;
    const session = await getAdultSession(request, env);
    if (!session) {
        return jsonResponse({
            authenticated: false,
            adultId: null,
            entitlements: [],
            classCodes: []
        });
    }

    await env.DB.prepare(
        "UPDATE adults SET last_active_at = datetime('now') WHERE id = ?"
    ).bind(session.adultId).run();

    const entitlements = await getActiveEntitlements(env, session.adultId);
    const { results: linkRows } = await env.DB.prepare(
        'SELECT class_code, label, created_at FROM class_links WHERE adult_id = ? ORDER BY created_at DESC'
    ).bind(session.adultId).all();
    const classCodes = (linkRows || []).map((r) => r.class_code);

    return jsonResponse(
        {
            authenticated: true,
            adultId: session.adultId,
            entitlements,
            classCodes,
            classLinks: linkRows || []
        },
        200,
        { 'Set-Cookie': session.setCookieHeader }
    );
}

export async function onRequestDelete(context) {
    const { request, env } = context;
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
