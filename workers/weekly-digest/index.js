import {
    createDigestUnsubscribeToken,
    decryptAesGcm
} from '../../functions/api/_lib/crypto.js';
import {
    getActiveEntitlements,
    isEntitled,
    PAID_FEATURE_KEYS
} from '../../functions/api/_lib/entitlements.js';
import { purgeInactiveRecords } from '../../functions/api/account/delete.js';

function sanitizeNickname(raw, profileId) {
    const clean = String(raw || '').replace(/[^\w\s-]/g, '').trim().slice(0, 24);
    return clean || `Player ${String(profileId || '').slice(0, 6)}`;
}

function summarizeSnapshot(profileRow) {
    let snap = {};
    try {
        snap = JSON.parse(profileRow.snapshot_json || '{}') || {};
    } catch {
        snap = {};
    }
    const games = (snap.games && typeof snap.games === 'object') ? snap.games : {};
    let totalSessions = 0;
    for (const stats of Object.values(games)) {
        if (stats && Number.isFinite(Number(stats.sessions))) {
            totalSessions += Number(stats.sessions);
        }
    }
    const skillStats = (snap.skillStats && typeof snap.skillStats === 'object') ? snap.skillStats : {};
    const needsBoost = [];
    for (const [skillId, st] of Object.entries(skillStats)) {
        const attempted = Number(st && (st.total != null ? st.total : st.attempted)) || 0;
        const correct = Number(st && st.correct) || 0;
        if (attempted >= 3 && (correct / attempted) < 0.7) {
            needsBoost.push(`${skillId} (${Math.round((correct / attempted) * 100)}%)`);
        }
    }
    return {
        profileShortId: String(profileRow.profile_id || '').slice(0, 8),
        classCode: profileRow.class_code,
        nickname: sanitizeNickname(snap.nickname || snap.name, profileRow.profile_id),
        stars: Number(snap.stars) || 0,
        totalSessions,
        needsBoost: needsBoost.slice(0, 3)
    };
}

export function buildDigestEmailBody(summaries, unsubscribeUrl) {
    const lines = [
        'BrainSpark Arcade — Weekly Progress Digest',
        '',
        `Linked Students Covered: ${summaries.length}`,
        ''
    ];
    for (const s of summaries) {
        const boostText = s.needsBoost.length > 0 ? ` | Needs a Boost: ${s.needsBoost.join(', ')}` : ' | All practiced skills >= 70%';
        lines.push(`- ${s.nickname} (${s.profileShortId} · ${s.classCode}): ${s.stars} stars, ${s.totalSessions} sessions${boostText}`);
    }
    lines.push('');
    lines.push('Zero student PII is stored or transmitted. Manage preferences in the Parent & Teacher Portal.');
    lines.push(`Unsubscribe immediately: ${unsubscribeUrl}`);
    return lines.join('\n');
}

export async function runWeeklyDigest(env, options = {}) {
    const fetchImpl = options.fetchImpl || globalThis.fetch;
    if (!env || !env.DB || !env.DIGEST_ENCRYPTION_KEY) {
        return { ok: false, sent: 0, skipped: 0, reason: 'missing-bindings' };
    }

    const { results: adults } = await env.DB.prepare(
        'SELECT id, email_encrypted, digest_class_codes FROM adults WHERE digest_opt_in = 1 AND email_encrypted IS NOT NULL'
    ).all();

    let sent = 0;
    let skipped = 0;
    const origin = String(env.APP_ORIGIN || 'https://brainspark.example').replace(/\/+$/, '');
    const fromAddr = env.EMAIL_FROM || 'BrainSpark Arcade <noreply@brainspark.example>';

    for (const adult of adults || []) {
        const entitlements = await getActiveEntitlements(env, adult.id);
        if (!isEntitled(PAID_FEATURE_KEYS.REPORT_EXPORTS, entitlements)) {
            skipped++;
            continue;
        }

        let recipientEmail;
        try {
            recipientEmail = await decryptAesGcm(adult.email_encrypted, env.DIGEST_ENCRYPTION_KEY);
        } catch {
            skipped++;
            continue;
        }

        let filterCodes = [];
        try {
            const parsed = JSON.parse(adult.digest_class_codes || '[]');
            if (Array.isArray(parsed)) filterCodes = parsed;
        } catch {
            filterCodes = [];
        }

        const { results: profiles } = await env.DB.prepare(
            'SELECT profile_id, class_code, snapshot_json FROM profiles WHERE adult_id = ? ORDER BY updated_at DESC'
        ).bind(adult.id).all();

        const filtered = filterCodes.length > 0
            ? (profiles || []).filter((p) => filterCodes.includes(p.class_code))
            : (profiles || []);

        if (filtered.length === 0) {
            skipped++;
            continue;
        }

        const summaries = filtered.map(summarizeSnapshot);
        const unsubToken = await createDigestUnsubscribeToken(adult.id, env.DIGEST_ENCRYPTION_KEY);
        const unsubUrl = `${origin}/api/digest/unsubscribe?token=${encodeURIComponent(unsubToken)}`;
        const textBody = buildDigestEmailBody(summaries, unsubUrl);

        if (env.RESEND_API_KEY && typeof fetchImpl === 'function') {
            const res = await fetchImpl('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${env.RESEND_API_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    from: fromAddr,
                    to: [recipientEmail],
                    subject: 'BrainSpark Arcade — Weekly Progress Digest',
                    text: textBody
                })
            });
            if (!res.ok) {
                skipped++;
                continue;
            }
        }
        sent++;
    }

    return { ok: true, sent, skipped };
}

export async function runScheduledJob(env, options = {}) {
    const digest = await runWeeklyDigest(env, options);
    const purge = (env && env.DB) ? await purgeInactiveRecords(env) : { deletedProfiles: 0, deletedAdults: 0 };
    return { ok: digest.ok, digest, purge };
}

export default {
    async scheduled(_event, env, ctx) {
        const promise = runScheduledJob(env);
        if (ctx && typeof ctx.waitUntil === 'function') {
            ctx.waitUntil(promise);
        } else {
            await promise;
        }
    }
};
