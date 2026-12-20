import { checkRateLimit, jsonResponse, parseJsonBody, requireAdultSession } from './_lib/auth.js';
import { getActiveEntitlements, isEntitled, PAID_FEATURE_KEYS } from './_lib/entitlements.js';

const DAILY_LIMIT = 30;
const TIMEOUT_MS = 8000;
const MAX_WORDS = 120;

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const UUID_RE = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const PHONE_RE = /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g;

export function scrubPii(value, maxLen = 200) {
    return String(value || '')
        .replace(EMAIL_RE, '[redacted]')
        .replace(UUID_RE, '[redacted]')
        .replace(PHONE_RE, '[redacted]')
        .replace(/[\r\n\t]+/g, ' ')
        .trim()
        .slice(0, maxLen);
}

export function sanitizeExplainInput(body) {
    if (!body || typeof body !== 'object') return null;
    const gameId = scrubPii(body.gameId, 40).replace(/[^a-z0-9_-]/gi, '');
    const skillId = scrubPii(body.skillId, 60).replace(/[^a-z0-9_.-]/gi, '');
    const gradeNum = Number(body.grade);
    const grade = Number.isInteger(gradeNum) && gradeNum >= 3 && gradeNum <= 8 ? gradeNum : 3;
    const prompt = scrubPii(body.prompt, 240);
    const expectedAnswer = scrubPii(body.expectedAnswer, 120);
    const studentAnswer = scrubPii(body.studentAnswer, 120);

    if (!prompt || !expectedAnswer) return null;
    return { gameId: gameId || 'general', grade, skillId: skillId || 'general', prompt, expectedAnswer, studentAnswer };
}

function clampWords(text, maxWords = MAX_WORDS) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (words.length <= maxWords) return words.join(' ');
    return `${words.slice(0, maxWords).join(' ')}…`;
}

function parseModelJson(rawText) {
    const cleaned = String(rawText || '')
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
    const parsed = JSON.parse(cleaned);
    let remainingWords = MAX_WORDS;
    const explanation = clampWords(parsed && parsed.explanation ? parsed.explanation : '', remainingWords);
    if (!explanation) throw new Error('Empty explanation');
    remainingWords = Math.max(0, remainingWords - explanation.split(/\s+/).filter(Boolean).length);

    const steps = [];
    if (Array.isArray(parsed && parsed.steps)) {
        for (const rawStep of parsed.steps.slice(0, 4)) {
            if (remainingWords <= 0) break;
            const stepText = clampWords(rawStep, Math.min(30, remainingWords));
            if (!stepText) continue;
            steps.push(stepText);
            remainingWords = Math.max(0, remainingWords - stepText.split(/\s+/).filter(Boolean).length);
        }
    }
    return { explanation, steps };
}

function buildStaticFallback(input) {
    return {
        ok: false,
        fallback: true,
        explanation: `Review the question for Grade ${input.grade} (${input.skillId}): compare the prompt to the expected answer "${input.expectedAnswer}" step by step.`,
        steps: [
            `Read the prompt carefully: "${input.prompt}".`,
            `Check how the correct answer "${input.expectedAnswer}" fits the rule or concept.`,
            'Try one similar practice question to reinforce the skill.'
        ]
    };
}

export async function onRequestPost(context) {
    const { request, env } = context;
    const fetchImpl = context.fetchImpl || globalThis.fetch;

    const { session, errorResponse } = await requireAdultSession(request, env);
    if (errorResponse) return errorResponse;

    const entitlements = await getActiveEntitlements(env, session.adultId);
    if (!isEntitled(PAID_FEATURE_KEYS.AI_EXPLANATIONS, entitlements)) {
        return jsonResponse({ error: 'Entitlement required: ai_explanations' }, 403);
    }

    const body = await parseJsonBody(request);
    const input = sanitizeExplainInput(body);
    if (!input) {
        return jsonResponse({ error: 'Missing required fields: prompt and expectedAnswer' }, 400);
    }

    const dayKey = new Date().toISOString().slice(0, 10);
    const rl = await checkRateLimit(env.KV, `ai_rl:${session.adultId}:${dayKey}`, DAILY_LIMIT, 86400);
    if (!rl.allowed) {
        return jsonResponse({ error: 'Daily AI explanation limit reached (30/day)' }, 429);
    }

    const headers = { 'Set-Cookie': session.setCookieHeader };
    if (!env.AI_API_KEY || typeof fetchImpl !== 'function') {
        return jsonResponse(buildStaticFallback(input), 200, headers);
    }

    const model = String(env.AI_MODEL || 'gemini-2.5-flash').trim();
    const systemPrompt = [
        'You are a concise K-8 teaching assistant helping a parent or teacher explain a missed practice item.',
        'Return ONLY valid JSON with shape {"explanation": string, "steps": string[]}.',
        'Keep explanation + steps clear, encouraging, grade-appropriate, max 4 steps, and under 120 words total.'
    ].join(' ');

    const userPrompt = [
        `Grade: ${input.grade}`,
        `Game: ${input.gameId}`,
        `Skill: ${input.skillId}`,
        `Question: ${input.prompt}`,
        `Expected Answer: ${input.expectedAnswer}`,
        input.studentAnswer ? `Student Answer: ${input.studentAnswer}` : ''
    ].filter(Boolean).join('\n');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.AI_API_KEY)}`;
        const res = await fetchImpl(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
                generationConfig: {
                    temperature: 0.3,
                    maxOutputTokens: 320,
                    responseMimeType: 'application/json'
                }
            })
        });
        if (!res.ok) {
            return jsonResponse(buildStaticFallback(input), 200, headers);
        }
        const payload = await res.json();
        const candidateText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;

        const parsed = parseModelJson(candidateText);
        return jsonResponse(
            { ok: true, fallback: false, explanation: parsed.explanation, steps: parsed.steps },
            200,
            headers
        );
    } catch {
        return jsonResponse(buildStaticFallback(input), 200, headers);
    } finally {
        clearTimeout(timer);
    }
}
