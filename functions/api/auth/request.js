import { randomDigits, sha256Hex } from '../_lib/crypto.js';
import { jsonResponse, parseJsonBody } from '../_lib/auth.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_TTL_SECONDS = 600; // 10 minutes
const OTP_RATE_LIMIT_MAX = 5;
const OTP_RATE_LIMIT_WINDOW = 900; // 15 minutes

async function sendOtpEmail(env, toEmail, code) {
    if (!env.RESEND_API_KEY) {
        if (env.ENVIRONMENT === 'development') {
            console.log(`[BrainSpark Dev Auth] OTP code for adult sign-in: ${code}`);
            return { delivered: true, mode: 'console' };
        }
        return { delivered: false, error: 'Email provider not configured' };
    }

    const from = env.EMAIL_FROM || 'BrainSpark Arcade <noreply@brainspark.example>';
    const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            from,
            to: [toEmail],
            subject: 'Your BrainSpark Arcade Adult Sign-In Code',
            text: `Your BrainSpark Arcade 6-digit adult sign-in code is: ${code}\n\nThis code expires in 10 minutes. If you did not request this, you can safely ignore this email.`
        })
    });

    if (!res.ok) {
        return { delivered: false, error: `Email delivery failed (${res.status})` };
    }
    return { delivered: true, mode: 'resend' };
}

export async function onRequestPost(context) {
    const { request, env } = context;
    const body = await parseJsonBody(request);
    if (!body) return jsonResponse({ error: 'Invalid JSON body' }, 400);

    const rawEmail = String(body.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(rawEmail) || rawEmail.length > 254) {
        return jsonResponse({ error: 'Valid adult email address is required' }, 400);
    }

    const emailHash = await sha256Hex(rawEmail);

    // Rate-limit OTP requests per email hash
    const rlKey = `rl:otp:${emailHash}`;
    const attempts = Number((await env.KV.get(rlKey)) || 0);
    if (attempts >= OTP_RATE_LIMIT_MAX) {
        return jsonResponse({ error: 'Too many code requests. Please wait 15 minutes.' }, 429);
    }
    await env.KV.put(rlKey, String(attempts + 1), { expirationTtl: OTP_RATE_LIMIT_WINDOW });

    const code = randomDigits(6);
    const codeHash = await sha256Hex(code);
    const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000).toISOString();

    await env.KV.put(
        `otp:${emailHash}`,
        JSON.stringify({ codeHash, expiresAt }),
        { expirationTtl: OTP_TTL_SECONDS }
    );

    const sendResult = await sendOtpEmail(env, rawEmail, code);
    if (!sendResult.delivered) {
        return jsonResponse({ error: sendResult.error || 'Could not send sign-in code' }, 502);
    }

    const payload = { ok: true, expiresInSeconds: OTP_TTL_SECONDS };
    if (sendResult.mode === 'console' && env.ENVIRONMENT === 'development') {
        payload.devMode = true;
    }
    return jsonResponse(payload, 200);
}
