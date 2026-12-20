import {
    clearSessionCookie,
    isSecureRequest,
    jsonResponse,
    requireAdultSession
} from '../_lib/auth.js';
import { invalidateClassCachesForAdult } from '../_lib/entitlements.js';

export async function purgeInactiveRecords(env) {
    const profileRes = await env.DB.prepare(
        "DELETE FROM profiles WHERE last_active_at < datetime('now', '-12 months')"
    ).run();
    const adultRes = await env.DB.prepare(
        "DELETE FROM adults WHERE last_active_at < datetime('now', '-12 months')"
    ).run();
    return {
        deletedProfiles: (profileRes && profileRes.meta && profileRes.meta.changes) || 0,
        deletedAdults: (adultRes && adultRes.meta && adultRes.meta.changes) || 0
    };
}

export async function onRequestDelete(context) {
    const { request, env } = context;
    const { session, errorResponse } = await requireAdultSession(request, env);
    if (errorResponse) return errorResponse;

    await invalidateClassCachesForAdult(env, session.adultId);
    await env.KV.delete(`sess:${session.tokenHash}`);

    // Explicit ordered hard-delete (also guarded by ON DELETE CASCADE)
    await env.DB.prepare('DELETE FROM profiles WHERE adult_id = ?').bind(session.adultId).run();
    await env.DB.prepare('DELETE FROM class_links WHERE adult_id = ?').bind(session.adultId).run();
    await env.DB.prepare('DELETE FROM entitlements WHERE adult_id = ?').bind(session.adultId).run();
    await env.DB.prepare('DELETE FROM adults WHERE id = ?').bind(session.adultId).run();

    return jsonResponse(
        { ok: true, deleted: true },
        200,
        { 'Set-Cookie': clearSessionCookie({ secure: isSecureRequest(request) }) }
    );
}

export const onRequestPost = onRequestDelete;
