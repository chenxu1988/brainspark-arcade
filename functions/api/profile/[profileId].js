import { sha256Hex, timingSafeEqual } from '../_lib/crypto.js';
import {
    getAdultSession,
    getBearerToken,
    jsonResponse,
    parseJsonBody,
    requireAdultSession
} from '../_lib/auth.js';
import { getActiveEntitlements, isEntitled, PAID_FEATURE_KEYS } from '../_lib/entitlements.js';

const MAX_SNAPSHOT_BYTES = 262144; // 256 KB

async function authorizeProfileAccess(request, env, profileRow) {
    const adultSession = await getAdultSession(request, env);
    if (adultSession && adultSession.adultId === profileRow.adult_id) {
        return { authorized: true, adultSession };
    }

    const bearer = getBearerToken(request);
    if (bearer && profileRow.device_token_hash) {
        const providedHash = await sha256Hex(bearer);
        if (timingSafeEqual(providedHash, profileRow.device_token_hash)) {
            return { authorized: true, adultSession: null };
        }
    }

    return { authorized: false, adultSession: null };
}

export async function onRequestGet(context) {
    const { request, env, params } = context;
    const profileId = String((params && params.profileId) || '').trim();
    if (!profileId) return jsonResponse({ error: 'profileId required' }, 400);

    const row = await env.DB.prepare(
        'SELECT profile_id, class_code, adult_id, device_token_hash, snapshot_json, updated_at FROM profiles WHERE profile_id = ?'
    ).bind(profileId).first();
    if (!row) return jsonResponse({ error: 'Profile not found' }, 404);

    const auth = await authorizeProfileAccess(request, env, row);
    if (!auth.authorized) return jsonResponse({ error: 'Unauthorized' }, 401);

    const entitlements = await getActiveEntitlements(env, row.adult_id);
    if (!isEntitled(PAID_FEATURE_KEYS.CLOUD_SYNC, entitlements)) {
        return jsonResponse({ error: 'Cloud sync entitlement required' }, 403);
    }

    await env.DB.prepare(
        "UPDATE profiles SET last_active_at = datetime('now') WHERE profile_id = ?"
    ).bind(profileId).run();

    let snapshot = null;
    try {
        snapshot = row.snapshot_json ? JSON.parse(row.snapshot_json) : null;
    } catch {
        snapshot = null;
    }

    const headers = auth.adultSession ? { 'Set-Cookie': auth.adultSession.setCookieHeader } : {};
    return jsonResponse(
        {
            profileId: row.profile_id,
            classCode: row.class_code,
            updatedAt: row.updated_at,
            entitlements,
            snapshot
        },
        200,
        headers
    );
}

export async function onRequestPut(context) {
    const { request, env, params } = context;
    const profileId = String((params && params.profileId) || '').trim();
    if (!profileId) return jsonResponse({ error: 'profileId required' }, 400);

    const row = await env.DB.prepare(
        'SELECT profile_id, class_code, adult_id, device_token_hash FROM profiles WHERE profile_id = ?'
    ).bind(profileId).first();
    if (!row) return jsonResponse({ error: 'Profile not found' }, 404);

    const auth = await authorizeProfileAccess(request, env, row);
    if (!auth.authorized) return jsonResponse({ error: 'Unauthorized' }, 401);

    const entitlements = await getActiveEntitlements(env, row.adult_id);
    if (!isEntitled(PAID_FEATURE_KEYS.CLOUD_SYNC, entitlements)) {
        return jsonResponse({ error: 'Cloud sync entitlement required' }, 403);
    }

    const body = await parseJsonBody(request);
    if (!body || typeof body !== 'object') {
        return jsonResponse({ error: 'Invalid JSON snapshot' }, 400);
    }

    const snapshot = (body.snapshot && typeof body.snapshot === 'object') ? body.snapshot : body;
    const serialized = JSON.stringify(snapshot);
    if (serialized.length > MAX_SNAPSHOT_BYTES) {
        return jsonResponse({ error: 'Profile snapshot exceeds size limit' }, 413);
    }

    const updatedAt = new Date().toISOString();
    await env.DB.prepare(
        "UPDATE profiles SET snapshot_json = ?, updated_at = ?, last_active_at = datetime('now') WHERE profile_id = ?"
    ).bind(serialized, updatedAt, profileId).run();

    const headers = auth.adultSession ? { 'Set-Cookie': auth.adultSession.setCookieHeader } : {};
    return jsonResponse(
        {
            ok: true,
            profileId,
            updatedAt,
            entitlements
        },
        200,
        headers
    );
}

export async function onRequestDelete(context) {
    const { request, env, params } = context;
    const profileId = String((params && params.profileId) || '').trim();
    if (!profileId) return jsonResponse({ error: 'profileId required' }, 400);

    // Hard-delete requires adult bs_session (never studentToken)
    const { session, errorResponse } = await requireAdultSession(request, env);
    if (errorResponse) return errorResponse;

    const row = await env.DB.prepare(
        'SELECT profile_id, adult_id FROM profiles WHERE profile_id = ?'
    ).bind(profileId).first();
    if (!row) return jsonResponse({ error: 'Profile not found' }, 404);
    if (row.adult_id !== session.adultId) {
        return jsonResponse({ error: 'Forbidden' }, 403);
    }

    await env.DB.prepare('DELETE FROM profiles WHERE profile_id = ?').bind(profileId).run();

    return jsonResponse(
        { ok: true, deleted: true, profileId },
        200,
        { 'Set-Cookie': session.setCookieHeader }
    );
}
