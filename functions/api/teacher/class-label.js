import { CLASS_CODE_RE } from '../_lib/analytics.js';
import { jsonResponse, parseJsonBody, requireAdultSession } from '../_lib/auth.js';
import { getActiveEntitlements, isEntitled, PAID_FEATURE_KEYS } from '../_lib/entitlements.js';

const EMAIL_LIKE_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;

export async function onRequestPatch(context) {
    const { request, env } = context;
    const { session, errorResponse } = await requireAdultSession(request, env);
    if (errorResponse) return errorResponse;

    const entitlements = await getActiveEntitlements(env, session.adultId);
    if (!isEntitled(PAID_FEATURE_KEYS.TEACHER_DASHBOARD, entitlements)) {
        return jsonResponse({ error: 'Entitlement required: teacher_dashboard' }, 403);
    }

    const body = await parseJsonBody(request);
    if (!body || typeof body !== 'object') {
        return jsonResponse({ error: 'Invalid JSON payload' }, 400);
    }

    const classCode = String(body.classCode || '').trim().toUpperCase();
    if (!CLASS_CODE_RE.test(classCode)) {
        return jsonResponse({ error: 'Invalid classCode' }, 400);
    }

    const label = String(body.label || '').replace(/[\r\n\t]/g, ' ').trim().slice(0, 40);
    if (EMAIL_LIKE_RE.test(label)) {
        return jsonResponse({ error: 'Class labels must not contain email addresses' }, 400);
    }

    const existing = await env.DB.prepare(
        'SELECT class_code FROM class_links WHERE class_code = ? AND adult_id = ?'
    ).bind(classCode, session.adultId).first();
    if (!existing) {
        return jsonResponse({ error: 'Class code not found' }, 404);
    }

    await env.DB.prepare(
        'UPDATE class_links SET label = ? WHERE class_code = ? AND adult_id = ?'
    ).bind(label, classCode, session.adultId).run();

    return jsonResponse(
        { ok: true, classCode, label },
        200,
        { 'Set-Cookie': session.setCookieHeader }
    );
}

export const onRequestPut = onRequestPatch;
