export const CLASS_CODE_RE = /^[A-Z0-9]{6}$/;

export const CANONICAL_SKILL_IDS = Object.freeze([
    'math_add_sub',
    'math_multiplication',
    'math_division',
    'math_order_of_ops',
    'math_fractions',
    'math_place_value',
    'math_word_problems',
    'math_time_money',
    'math_area_perimeter',
    'math_logic_patterns',
    'math_geometry',
    'ela_reading',
    'ela_vocabulary',
    'ela_grammar',
    'ela_typing_spelling',
    'science_earth_space',
    'science_life',
    'science_physical',
    'social_history_civics',
    'social_geography'
]);

export function sanitizeNickname(raw, profileId) {
    const clean = String(raw || '').replace(/[^\w\s-]/g, '').trim().slice(0, 24);
    return clean || `Player ${String(profileId || '').slice(0, 6)}`;
}

export function classifyAccuracy(attempted, correct) {
    if (!attempted || attempted <= 0) return 'unpracticed';
    const pct = Math.round((correct / attempted) * 100);
    if (pct < 70) return 'needs_boost';
    if (pct < 85) return 'developing';
    return 'thriving';
}

export function summarizeMasteryRanks(games) {
    const counts = { gold: 0, silver: 0, bronze: 0, total: 0 };
    for (const st of Object.values(games || {})) {
        const grades = st && st.gradeMastery && typeof st.gradeMastery === 'object' ? st.gradeMastery : {};
        for (const rank of Object.values(grades)) {
            if (rank === 'gold' || rank === 'silver' || rank === 'bronze') {
                counts[rank]++;
                counts.total++;
            }
        }
    }
    return counts;
}

export function summarizeProfileSnapshot(row) {
    let snap = {};
    try {
        snap = JSON.parse((row && row.snapshot_json) || '{}') || {};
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
    const studentSkillSummary = { practiced: 0, needsBoost: 0, developing: 0, thriving: 0 };
    for (const [skillId, st] of Object.entries(rawSkillStats)) {
        const attempted = Number(st && (st.total != null ? st.total : st.attempted)) || 0;
        const correct = Number(st && st.correct) || 0;
        const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : null;
        const status = classifyAccuracy(attempted, correct);
        skillStats[skillId] = { attempted, correct, accuracy, status };
        if (attempted > 0) {
            studentSkillSummary.practiced++;
            if (status === 'needs_boost') studentSkillSummary.needsBoost++;
            else if (status === 'developing') studentSkillSummary.developing++;
            else if (status === 'thriving') studentSkillSummary.thriving++;
        }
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

    const profileId = String((row && row.profile_id) || '');
    const stars = Number(snap.stars) || 0;
    const xp = Number(snap.explorerXP || snap.xp || stars) || 0;
    const badgesCount = Array.isArray(snap.badges) ? snap.badges.length : 0;
    const masteryRanks = summarizeMasteryRanks(games);

    return {
        profileId,
        profileShortId: profileId.slice(0, 8),
        classCode: row && row.class_code,
        nickname: sanitizeNickname(snap.nickname || snap.name, profileId),
        stars,
        explorerXP: xp,
        badgesCount,
        masteryRanks,
        skillSummary: studentSkillSummary,
        totalSessions,
        updatedAt: row ? row.updated_at : null,
        games: gameSummaries,
        skillStats,
        missedLog
    };
}
