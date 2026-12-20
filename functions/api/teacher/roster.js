import {
    CANONICAL_SKILL_IDS,
    CLASS_CODE_RE,
    classifyAccuracy,
    summarizeProfileSnapshot
} from '../_lib/analytics.js';
import { jsonResponse, requireAdultSession } from '../_lib/auth.js';
import { getActiveEntitlements, isEntitled, PAID_FEATURE_KEYS } from '../_lib/entitlements.js';

export async function onRequestGet(context) {
    const { request, env } = context;
    const { session, errorResponse } = await requireAdultSession(request, env);
    if (errorResponse) return errorResponse;

    const entitlements = await getActiveEntitlements(env, session.adultId);
    if (!isEntitled(PAID_FEATURE_KEYS.TEACHER_DASHBOARD, entitlements)) {
        return jsonResponse({ error: 'Entitlement required: teacher_dashboard' }, 403);
    }

    const url = new URL(request.url);
    const filterCodeRaw = (url.searchParams.get('classCode') || '').trim().toUpperCase();
    const filterCode = CLASS_CODE_RE.test(filterCodeRaw) ? filterCodeRaw : null;

    const { results: classLinks } = await env.DB.prepare(
        'SELECT class_code, label, created_at FROM class_links WHERE adult_id = ? ORDER BY created_at DESC'
    ).bind(session.adultId).all();

    const { results: profileRows } = filterCode
        ? await env.DB.prepare(
            'SELECT profile_id, class_code, snapshot_json, updated_at FROM profiles WHERE adult_id = ? AND class_code = ? ORDER BY updated_at DESC'
        ).bind(session.adultId, filterCode).all()
        : await env.DB.prepare(
            'SELECT profile_id, class_code, snapshot_json, updated_at FROM profiles WHERE adult_id = ? ORDER BY updated_at DESC'
        ).bind(session.adultId).all();

    const students = (profileRows || []).map(summarizeProfileSnapshot);

    // Aggregate per-skill classroom triage metrics across all 19 canonical skill areas
    const skillAggregates = {};
    for (const skillId of CANONICAL_SKILL_IDS) {
        skillAggregates[skillId] = {
            skillId,
            attempted: 0,
            correct: 0,
            studentsPracticed: 0,
            needsBoostCount: 0,
            developingCount: 0,
            thrivingCount: 0
        };
    }
    const topMissedMap = new Map();

    for (const s of students) {
        for (const [skillId, st] of Object.entries(s.skillStats)) {
            if (!skillAggregates[skillId]) {
                skillAggregates[skillId] = {
                    skillId,
                    attempted: 0,
                    correct: 0,
                    studentsPracticed: 0,
                    needsBoostCount: 0,
                    developingCount: 0,
                    thrivingCount: 0
                };
            }
            const agg = skillAggregates[skillId];
            agg.attempted += st.attempted;
            agg.correct += st.correct;
            if (st.attempted > 0) agg.studentsPracticed++;
            if (st.status === 'needs_boost') agg.needsBoostCount++;
            else if (st.status === 'developing') agg.developingCount++;
            else if (st.status === 'thriving') agg.thrivingCount++;
        }

        for (const m of s.missedLog) {
            if (!m.prompt) continue;
            const key = `${m.gameId}|${m.skillId}|${m.prompt}`;
            const entry = topMissedMap.get(key) || {
                gameId: m.gameId,
                grade: m.grade,
                skillId: m.skillId,
                prompt: m.prompt,
                expectedAnswer: m.expectedAnswer,
                hint: m.hint,
                count: 0
            };
            entry.count++;
            topMissedMap.set(key, entry);
        }
    }

    const skillSummary = Object.values(skillAggregates).map((agg) => ({
        ...agg,
        accuracy: agg.attempted > 0 ? Math.round((agg.correct / agg.attempted) * 100) : null,
        status: classifyAccuracy(agg.attempted, agg.correct)
    }));

    const topMissed = Array.from(topMissedMap.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 15);

    return jsonResponse(
        {
            classLinks: (classLinks || []).map((c) => ({
                classCode: c.class_code,
                label: c.label || '',
                createdAt: c.created_at
            })),
            studentCount: students.length,
            students,
            skillSummary,
            topMissed,
            canExportBatch: isEntitled(PAID_FEATURE_KEYS.REPORT_EXPORTS, entitlements)
        },
        200,
        { 'Set-Cookie': session.setCookieHeader }
    );
}
