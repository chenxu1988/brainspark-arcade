import { randomClassCode } from './_lib/crypto.js';
import { jsonResponse, parseJsonBody, requireAdultSession } from './_lib/auth.js';
import { getActiveEntitlements, getSeatCapForEntitlements } from './_lib/entitlements.js';

export async function onRequestGet(context) {
    const { request, env } = context;
    const { session, errorResponse } = await requireAdultSession(request, env);
    if (errorResponse) return errorResponse;

    const { results: links } = await env.DB.prepare(
        'SELECT class_code, label, created_at FROM class_links WHERE adult_id = ? ORDER BY created_at DESC'
    ).bind(session.adultId).all();

    const { results: profiles } = await env.DB.prepare(
        'SELECT profile_id, class_code, updated_at, last_active_at FROM profiles WHERE adult_id = ? ORDER BY updated_at DESC'
    ).bind(session.adultId).all();

    const entitlements = await getActiveEntitlements(env, session.adultId);
    const seatCap = getSeatCapForEntitlements(entitlements);

    return jsonResponse(
        {
            classLinks: links || [],
            profiles: profiles || [],
            entitlements,
            seatCap
        },
        200,
        { 'Set-Cookie': session.setCookieHeader }
    );
}

export async function onRequestPost(context) {
    const { request, env } = context;
    const { session, errorResponse } = await requireAdultSession(request, env);
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(request);
    if (!body) return jsonResponse({ error: 'Invalid JSON body' }, 400);

    const label = String(body.label || '').trim().slice(0, 40);
    const entitlements = await getActiveEntitlements(env, session.adultId);

    let classCode = null;
    for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = randomClassCode(6);
        const existing = await env.DB.prepare(
            'SELECT class_code FROM class_links WHERE class_code = ?'
        ).bind(candidate).first();
        if (!existing) {
            classCode = candidate;
            break;
        }
    }
    if (!classCode) {
        return jsonResponse({ error: 'Could not generate unique class code' }, 503);
    }

    await env.DB.prepare(
        "INSERT INTO class_links (class_code, adult_id, label, created_at) VALUES (?, ?, ?, datetime('now'))"
    ).bind(classCode, session.adultId, label).run();

    await env.KV.put(
        `class:${classCode}`,
        JSON.stringify({ adultId: session.adultId, entitlements }),
        { expirationTtl: 3600 }
    );

    return jsonResponse(
        {
            ok: true,
            classCode,
            label,
            entitlements
        },
        201,
        { 'Set-Cookie': session.setCookieHeader }
    );
}
