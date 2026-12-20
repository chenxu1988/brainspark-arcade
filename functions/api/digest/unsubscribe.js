import { verifyDigestUnsubscribeToken } from '../_lib/crypto.js';
import { jsonResponse } from '../_lib/auth.js';

function htmlResponse(title, message, status = 200) {
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{font-family:system-ui,sans-serif;background:#f0f9ff;color:#0c4a6e;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;padding:20px}.card{background:#fff;border:2px solid #bae6fd;border-radius:16px;padding:28px;max-width:460px;text-align:center}a{color:#0369a1;font-weight:700}</style></head><body><main class="card"><h1>${title}</h1><p>${message}</p><p><a href="/parent.html">Return to Parent &amp; Teacher Portal</a></p></main></body></html>`;
    return new Response(html, {
        status,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store'
        }
    });
}

export async function onRequestGet(context) {
    const { request, env } = context;
    const url = new URL(request.url);
    const token = url.searchParams.get('token') || '';
    const wantsJson = (request.headers.get('Accept') || '').includes('application/json');

    if (!env.DIGEST_ENCRYPTION_KEY) {
        return wantsJson
            ? jsonResponse({ error: 'Unsubscribe service unavailable' }, 503)
            : htmlResponse('Service Unavailable', 'Digest unsubscribe is temporarily unavailable.', 503);
    }

    const verified = await verifyDigestUnsubscribeToken(token, env.DIGEST_ENCRYPTION_KEY);
    if (!verified.valid || !verified.adultId) {
        return wantsJson
            ? jsonResponse({ error: 'Invalid or expired unsubscribe link' }, 400)
            : htmlResponse('Invalid Link', 'This unsubscribe link is invalid or has expired.', 400);
    }

    await env.DB.prepare(
        "UPDATE adults SET digest_opt_in = 0, email_encrypted = NULL, digest_class_codes = '[]' WHERE id = ?"
    ).bind(verified.adultId).run();

    if (wantsJson) {
        return jsonResponse({ ok: true, unsubscribed: true });
    }
    return htmlResponse(
        'Unsubscribed',
        'You have been unsubscribed from BrainSpark Arcade weekly progress digests, and your encrypted digest email has been immediately erased.'
    );
}
