import { randomHex, sha256Hex } from '../_lib/crypto.js';
import { jsonResponse, parseJsonBody } from '../_lib/auth.js';
import {
    getActiveEntitlements,
    getSeatCapForEntitlements,
    isEntitled,
    PAID_FEATURE_KEYS,
    SEAT_CAPS
} from '../_lib/entitlements.js';

const CLASS_CODE_RE = /^[A-Z0-9]{6}$/;
const PROFILE_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const JOIN_RATE_LIMIT_MAX = 10;
const JOIN_RATE_LIMIT_WINDOW = 900; // 15 minutes

export async function onRequestPost(context) {
    const { request, env } = context;

    // Rate-limit by hashed client IP to prevent 6-char classCode brute-forcing
    const clientIp =
        request.headers.get('CF-Connecting-IP') ||
        request.headers.get('X-Forwarded-For') ||
        'local';
    const ipHash = await sha256Hex(clientIp.split(',')[0].trim());
    const rlKey = `rl:join:${ipHash}`;
    const attempts = Number((await env.KV.get(rlKey)) || 0);
    if (attempts >= JOIN_RATE_LIMIT_MAX) {
        return jsonResponse({ error: 'Too many join attempts. Try again in 15 minutes.' }, 429);
    }
    await env.KV.put(rlKey, String(attempts + 1), { expirationTtl: JOIN_RATE_LIMIT_WINDOW });

    const body = await parseJsonBody(request);
    if (!body) return jsonResponse({ error: 'Invalid JSON body' }, 400);

    const classCode = String(body.classCode || '').trim().toUpperCase();
    const profileId = String(body.profileId || '').trim();
    if (!CLASS_CODE_RE.test(classCode)) {
        return jsonResponse({ error: 'Class code must be 6 letters or numbers' }, 400);
    }
    if (!PROFILE_ID_RE.test(profileId)) {
        return jsonResponse({ error: 'Valid opaque profileId is required' }, 400);
    }

    const link = await env.DB.prepare(
        'SELECT class_code, adult_id FROM class_links WHERE class_code = ?'
    ).bind(classCode).first();
    if (!link) {
        return jsonResponse({ error: 'Class code not found' }, 404);
    }

    const entitlements = await getActiveEntitlements(env, link.adult_id);
    if (!isEntitled(PAID_FEATURE_KEYS.CLOUD_SYNC, entitlements)) {
        return jsonResponse({ error: 'Cloud sync is not active for this class code' }, 403);
    }

    const seatCap = getSeatCapForEntitlements(entitlements);
    const existingProfile = await env.DB.prepare(
        'SELECT profile_id, class_code, adult_id FROM profiles WHERE profile_id = ?'
    ).bind(profileId).first();

    if (!existingProfile || existingProfile.class_code !== classCode) {
        let countRow;
        if (seatCap >= SEAT_CAPS.classroom) {
            countRow = await env.DB.prepare(
                'SELECT COUNT(*) AS cnt FROM profiles WHERE class_code = ?'
            ).bind(classCode).first();
        } else {
            countRow = await env.DB.prepare(
                'SELECT COUNT(*) AS cnt FROM profiles WHERE adult_id = ?'
            ).bind(link.adult_id).first();
        }
        const currentCount = Number((countRow && countRow.cnt) || 0);
        if (currentCount >= seatCap) {
            return jsonResponse(
                { error: `Seat limit reached (${seatCap} linked student profiles)` },
                403
            );
        }
    }

    const studentToken = randomHex(32);
    const tokenHash = await sha256Hex(studentToken);
    const snapshotJson = (body.snapshot && typeof body.snapshot === 'object')
        ? JSON.stringify(body.snapshot)
        : '{}';

    if (existingProfile) {
        await env.DB.prepare(
            `UPDATE profiles
             SET class_code = ?, adult_id = ?, device_token_hash = ?, updated_at = datetime('now'), last_active_at = datetime('now')
             WHERE profile_id = ?`
        ).bind(classCode, link.adult_id, tokenHash, profileId).run();
    } else {
        await env.DB.prepare(
            `INSERT INTO profiles (profile_id, class_code, adult_id, device_token_hash, snapshot_json, updated_at, last_active_at)
             VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
        ).bind(profileId, classCode, link.adult_id, tokenHash, snapshotJson).run();
    }

    await env.KV.put(
        `class:${classCode}`,
        JSON.stringify({ adultId: link.adult_id, entitlements }),
        { expirationTtl: 3600 }
    );

    return jsonResponse({
        ok: true,
        profileId,
        classCode,
        studentToken,
        entitlements
    });
}
