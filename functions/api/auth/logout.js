import {
    clearSessionCookie,
    getAdultSession,
    isSecureRequest,
    jsonResponse
} from '../_lib/auth.js';

export async function onRequestPost(context) {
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
