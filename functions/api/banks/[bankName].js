import { sha256Hex } from '../_lib/crypto.js';
import { getAdultSession, getBearerToken, jsonResponse } from '../_lib/auth.js';
import { getActiveEntitlements, isEntitled } from '../_lib/entitlements.js';

const BANK_NAME_RE = /^[A-Za-z0-9_-]{1,64}$/;

async function resolveAdultId(request, env) {
    const adultSession = await getAdultSession(request, env);
    if (adultSession) {
        return { adultId: adultSession.adultId, setCookieHeader: adultSession.setCookieHeader };
    }

    const bearer = getBearerToken(request);
    if (bearer) {
        const tokenHash = await sha256Hex(bearer);
        const profile = await env.DB.prepare(
            'SELECT adult_id FROM profiles WHERE device_token_hash = ? LIMIT 1'
        ).bind(tokenHash).first();
        if (profile && profile.adult_id) {
            return { adultId: profile.adult_id, setCookieHeader: null };
        }
    }

    return { adultId: null, setCookieHeader: null };
}

export async function onRequestGet(context) {
    const { request, env, params } = context;
    const bankName = String((params && params.bankName) || '').trim();
    if (!BANK_NAME_RE.test(bankName)) {
        return jsonResponse({ error: 'Invalid bank name' }, 400);
    }

    const { adultId, setCookieHeader } = await resolveAdultId(request, env);
    if (!adultId) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const bank = await env.DB.prepare(
        'SELECT bank_name, required_entitlement, payload_json, updated_at FROM content_banks WHERE bank_name = ?'
    ).bind(bankName).first();
    if (!bank) {
        return jsonResponse({ error: 'Content bank not found' }, 404);
    }

    const entitlements = await getActiveEntitlements(env, adultId);
    if (!isEntitled(bank.required_entitlement, entitlements)) {
        return jsonResponse({ error: 'Entitlement required for this content bank' }, 403);
    }

    let data;
    try {
        data = JSON.parse(bank.payload_json);
    } catch {
        return jsonResponse({ error: 'Corrupt bank payload' }, 500);
    }

    const headers = setCookieHeader ? { 'Set-Cookie': setCookieHeader } : {};
    return jsonResponse(
        {
            bankName: bank.bank_name,
            updatedAt: bank.updated_at,
            data
        },
        200,
        headers
    );
}
