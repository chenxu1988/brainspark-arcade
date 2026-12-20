import { jsonResponse, requireAdultSession } from '../_lib/auth.js';
import { getActiveEntitlements, isEntitled, PAID_FEATURE_KEYS } from '../_lib/entitlements.js';

const CLASS_CODE_RE = /^[A-Z0-9]{6}$/;

function sanitizeNickname(raw, profileId) {
    const clean = String(raw || '').replace(/[^\w\s-]/g, '').trim().slice(0, 24);
    return clean || `Player ${String(profileId || '').slice(0, 6)}`;
}

function classifyAccuracy(attempted, correct) {
    if (!attempted || attempted <= 0) return 'unpracticed';
    const pct = Math.round((correct / attempted) * 100);
    if (pct < 70) return 'needs_boost';
    if (pct < 85) return 'developing';
    return 'thriving';
}

function summarizeStudent(row) {
    let snap = {};
    try {
        snap = JSON.parse(row.snapshot_json || '{}') || {};
    } catch {
        snap = {};
    }

    const games = (snap.games && typeof snap.games === 'object') ? snap.games : {};
    const gameSummaries = {};
    let totalSessions = 0;
    for (const [gameId, st] of Object.entries(games)) {
        const sessions = Number(st && st.sessions) || 0;
        const bestScore = Number(st && st.bestScore) || 0;
        const bestAccuracy = Number(st && (st.bestAcc != null ? st.bestAcc : st.bestAccuracy)) || 0;
        totalSessions += sessions;
        gameSummaries[gameId] = { sessions, bestScore, bestAccuracy };
    }

    const rawSkillStats = (snap.skillStats && typeof snap.skillStats === 'object') ? snap.skillStats : {};
    const skillStats = {};
    for (const [skillId, st] of Object.entries(rawSkillStats)) {
        const attempted = Number(st && (st.total != null ? st.total : st.attempted)) || 0;
        const correct = Number(st && st.correct) || 0;
        const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : null;
        skillStats[skillId] = {
            attempted,
            correct,
            accuracy,
            status: classifyAccuracy(attempted, correct)
        };
    }

    const missedLog = Array.isArray(snap.missedLog)
        ? snap.missedLog.slice(0, 20).map((item) => ({
            gameId: String((item && (item.game || item.gameId)) || ''),
            grade: Number(item && item.grade) || 3,
            skillId: String((item && item.skillId) || ''),
            prompt: String((item && (item.item || item.prompt || item.question || item.word)) || '').slice(0, 160),
            expectedAnswer: String((item && (item.expectedAnswer || item.answer || item.correct)) || '').slice(0, 80),
            studentAnswer: String((item && (item.studentAnswer || item.given)) || '').slice(0, 80),
            hint: String((item && item.hint) || '').slice(0, 200),
            missedAt: (item && (item.lastMissed || item.missedAt)) || null
        }))
        : [];

    const stars = Number(snap.stars) || 0;
    const xp = Number(snap.explorerXP || snap.xp || stars) || 0;
    const badgesCount = Array.isArray(snap.badges) ? snap.badges.length : 0;

    return {
        profileId: row.profile_id,
        classCode: row.class_code,
        nickname: sanitizeNickname(snap.nickname || snap.name, row.profile_id),
        stars,
        explorerXP: xp,
        badgesCount,
        totalSessions,
        updatedAt: row.updated_at,
        games: gameSummaries,
        skillStats,
        missedLog
    };
}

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

    const students = (profileRows || []).map(summarizeStudent);

    // Aggregate per-skill classroom triage metrics across returned students
    const skillAggregates = {};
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
