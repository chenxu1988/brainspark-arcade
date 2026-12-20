const TEXT_ENCODER = new TextEncoder();
const CLASS_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function toHex(buffer) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
        out += bytes[i].toString(16).padStart(2, '0');
    }
    return out;
}

export async function sha256Hex(input) {
    const data = TEXT_ENCODER.encode(String(input ?? ''));
    const digest = await crypto.subtle.digest('SHA-256', data);
    return toHex(digest);
}

export async function hmacSha256Hex(secret, message) {
    const key = await crypto.subtle.importKey(
        'raw',
        TEXT_ENCODER.encode(String(secret ?? '')),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, TEXT_ENCODER.encode(String(message ?? '')));
    return toHex(sig);
}

export function timingSafeEqual(a, b) {
    const sa = String(a ?? '');
    const sb = String(b ?? '');
    const len = Math.max(sa.length, sb.length);
    let diff = sa.length ^ sb.length;
    for (let i = 0; i < len; i++) {
        const ca = i < sa.length ? sa.charCodeAt(i) : 0;
        const cb = i < sb.length ? sb.charCodeAt(i) : 0;
        diff |= ca ^ cb;
    }
    return diff === 0;
}

export function randomHex(byteLength = 32) {
    const bytes = new Uint8Array(byteLength);
    crypto.getRandomValues(bytes);
    return toHex(bytes);
}

export function randomDigits(length = 6) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < length; i++) {
        out += String(bytes[i] % 10);
    }
    return out;
}

export function randomClassCode(length = 6) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < length; i++) {
        out += CLASS_CODE_ALPHABET[bytes[i] % CLASS_CODE_ALPHABET.length];
    }
    return out;
}

export async function verifyStripeSignature(
    payload,
    sigHeader,
    secret,
    toleranceSeconds = 300,
    nowSeconds = Math.floor(Date.now() / 1000)
) {
    if (!sigHeader || !secret || typeof payload !== 'string') return false;
    const parts = String(sigHeader).split(',');
    let timestamp = null;
    const signatures = [];
    for (const part of parts) {
        const idx = part.indexOf('=');
        if (idx <= 0) continue;
        const key = part.slice(0, idx).trim();
        const val = part.slice(idx + 1).trim();
        if (key === 't') timestamp = Number(val);
        else if (key === 'v1' && val) signatures.push(val);
    }
    if (!Number.isFinite(timestamp) || signatures.length === 0) return false;
    if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;

    const expected = await hmacSha256Hex(secret, `${timestamp}.${payload}`);
    for (const candidate of signatures) {
        if (timingSafeEqual(expected, candidate)) return true;
    }
    return false;
}

const TEXT_DECODER = new TextDecoder();

function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
    const normalized = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const bin = atob(normalized + '='.repeat(padLen));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i);
    }
    return out;
}

async function deriveAesKey(secret, usages) {
    const secretStr = String(secret || '');
    if (!secretStr) throw new Error('Missing encryption secret');
    const hash = await crypto.subtle.digest('SHA-256', TEXT_ENCODER.encode(secretStr));
    return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, usages);
}

export async function encryptAesGcm(plaintext, secret) {
    const key = await deriveAesKey(secret, ['encrypt']);
    const iv = new Uint8Array(12);
    crypto.getRandomValues(iv);
    const cipherBuf = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        TEXT_ENCODER.encode(String(plaintext ?? ''))
    );
    return `v1:${bytesToBase64Url(iv)}:${bytesToBase64Url(new Uint8Array(cipherBuf))}`;
}

export async function decryptAesGcm(ciphertext, secret) {
    const parts = String(ciphertext || '').split(':');
    if (parts.length !== 3 || parts[0] !== 'v1' || !parts[1] || !parts[2]) {
        throw new Error('Invalid encrypted payload format');
    }
    const key = await deriveAesKey(secret, ['decrypt']);
    const iv = base64UrlToBytes(parts[1]);
    const data = base64UrlToBytes(parts[2]);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
    return TEXT_DECODER.decode(plainBuf);
}

export async function createDigestUnsubscribeToken(adultId, secret, ttlSeconds = 2592000, nowSeconds = Math.floor(Date.now() / 1000)) {
    const id = String(adultId || '').trim();
    if (!id || !secret) throw new Error('Missing adultId or secret');
    const exp = nowSeconds + Math.max(60, Number(ttlSeconds) || 2592000);
    const sig = await hmacSha256Hex(secret, `digest_unsub:${id}:${exp}`);
    return `${id}.${exp}.${sig}`;
}

export async function verifyDigestUnsubscribeToken(token, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
    if (!token || !secret) return { valid: false, adultId: null };
    const parts = String(token).trim().split('.');
    if (parts.length !== 3) return { valid: false, adultId: null };
    const [adultId, expRaw, sig] = parts;
    const exp = Number(expRaw);
    if (!adultId || !Number.isFinite(exp) || exp < nowSeconds || !sig) {
        return { valid: false, adultId: null };
    }
    const expected = await hmacSha256Hex(secret, `digest_unsub:${adultId}:${exp}`);
    if (!timingSafeEqual(expected, sig)) {
        return { valid: false, adultId: null };
    }
    return { valid: true, adultId };
}
