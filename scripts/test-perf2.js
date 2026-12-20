'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { pathToFileURL } = require('url');
const { DatabaseSync } = require('node:sqlite');

const rootDir = path.join(__dirname, '..');
const schema001 = fs.readFileSync(path.join(rootDir, 'migrations', '0001_init.sql'), 'utf8');
const schema002 = fs.readFileSync(path.join(rootDir, 'migrations', '0002_perf2.sql'), 'utf8');
const { loadPrivateGrade6Banks, buildSeedSql } = require('./seed-paid-banks.js');

function importFn(relPath) {
    return import(pathToFileURL(path.join(rootDir, relPath)).href);
}

function createMockD1() {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(schema001);
    db.exec(schema002);
    return {
        _db: db,
        prepare(sql) {
            let bindings = [];
            const stmt = {
                bind(...args) {
                    bindings = args;
                    return stmt;
                },
                async first() {
                    return db.prepare(sql).get(...bindings) || null;
                },
                async all() {
                    return { results: db.prepare(sql).all(...bindings) };
                },
                async run() {
                    const info = db.prepare(sql).run(...bindings);
                    return { success: true, meta: { changes: Number(info.changes || 0) } };
                }
            };
            return stmt;
        }
    };
}

function createMockKV() {
    const store = new Map();
    return {
        _store: store,
        async get(key, type) {
            const entry = store.get(key);
            if (!entry) return null;
            if (entry.expiresAt && Date.now() > entry.expiresAt) {
                store.delete(key);
                return null;
            }
            return type === 'json' ? JSON.parse(entry.value) : entry.value;
        },
        async put(key, value, opts = {}) {
            const expiresAt = opts.expirationTtl ? Date.now() + opts.expirationTtl * 1000 : null;
            store.set(key, { value: String(value), expiresAt });
        },
        async delete(key) {
            store.delete(key);
        }
    };
}

function loadProfileSandbox({ protocol = 'file:', search = '', withSubtle = true } = {}) {
    const storage = new Map();
    const localStorage = {
        getItem: (k) => (storage.has(k) ? storage.get(k) : null),
        setItem: (k, v) => { storage.set(k, String(v)); },
        removeItem: (k) => { storage.delete(k); },
        clear: () => { storage.clear(); }
    };
    const sandbox = {
        console,
        Date,
        Math,
        JSON,
        Promise,
        Set,
        Map,
        Array,
        Object,
        Number,
        String,
        Boolean,
        RegExp,
        Uint8Array,
        TextEncoder,
        URLSearchParams,
        localStorage,
        location: { protocol, search },
        crypto: withSubtle ? globalThis.crypto : { getRandomValues: (arr) => globalThis.crypto.getRandomValues(arr) }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(rootDir, 'shared', 'profile.js'), 'utf8'), sandbox, { filename: 'shared/profile.js' });
    return { sandbox, storage };
}

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('Parent PIN: salted SHA-256 hash/verify, 5-attempt 60s lockout, and recovery preserving stars', async () => {
    const { sandbox, storage } = loadProfileSandbox({ protocol: 'file:', withSubtle: false });
    const P = sandbox.ArcadeProfile;

    P.awardStars(25);
    assert.strictEqual(P.hasParentPin(), false);

    const bad = await P.setParentPin('12');
    assert.strictEqual(bad.ok, false);

    const setRes = await P.setParentPin('4829');
    assert.strictEqual(setRes.ok, true);
    assert.strictEqual(P.hasParentPin(), true);

    // Must never store plaintext PIN
    const storedRaw = storage.get('arcadeParentPin');
    assert.ok(storedRaw && !storedRaw.includes('4829'), 'PIN must not be stored in plaintext');

    const okRes = await P.verifyParentPin('4829', 100000);
    assert.strictEqual(okRes.ok, true);

    // 5 failed attempts trigger 60s lockout
    for (let i = 1; i <= 4; i++) {
        const fail = await P.verifyParentPin('0000', 100000 + i * 100);
        assert.strictEqual(fail.ok, false);
        assert.strictEqual(fail.locked, false);
    }
    const fifth = await P.verifyParentPin('0000', 100500);
    assert.strictEqual(fifth.ok, false);
    assert.strictEqual(fifth.locked, true);
    assert.strictEqual(fifth.remainingLockSeconds, 60);

    // Even right PIN is blocked during 60s cooldown
    const duringLock = await P.verifyParentPin('4829', 130000);
    assert.strictEqual(duringLock.ok, false);
    assert.strictEqual(duringLock.locked, true);

    // Unlocks after 60s
    const afterLock = await P.verifyParentPin('4829', 161000);
    assert.strictEqual(afterLock.ok, true);

    // Recovery clears PIN without touching student stars
    P.clearParentPin();
    assert.strictEqual(P.hasParentPin(), false);
    assert.strictEqual(P.loadProfile().stars, 25);
});

test('CSV export: RFC 4180 escaping across skillStats, games, and missedLog', async () => {
    const { sandbox } = loadProfileSandbox({ protocol: 'file:' });
    const P = sandbox.ArcadeProfile;
    const csv = P.exportProfileCSV({
        skillStats: { math_multiplication: { total: 10, correct: 8 } },
        games: { astro_math: { sessions: 3, bestScore: 420, bestAcc: 92 } },
        missedLog: [{ game: 'word_quest', grade: 4, skillId: 'ela_vocabulary', item: 'What does "scarce", really mean?', expectedAnswer: 'Hard to find' }]
    });
    assert.ok(csv.includes('section,key,metric_1,metric_2,metric_3,detail\r\n'));
    assert.ok(csv.includes('skillStats,math_multiplication,8,10,80%,\r\n'));
    assert.ok(csv.includes('games,astro_math,3,420,92,\r\n'));
    assert.ok(csv.includes('"What does ""scarce"", really mean?"'));
    assert.strictEqual(P.escapeCsvCell('plain'), 'plain');
    assert.strictEqual(P.escapeCsvCell('a, "b"\nc'), '"a, ""b""\nc"');
    assert.strictEqual(P.buildCsv([['h1', 'h2'], ['v1', 'v,2']]), 'h1,h2\r\nv1,"v,2"\r\n');
    assert.strictEqual(P.downloadCsvFile('a,b\r\n', 'report.csv'), false);
});

test('Grade 6+ URL param gating: hidden without entitlement, enabled with grade6_plus', async () => {
    const { sandbox } = loadProfileSandbox({ protocol: 'https:', search: '?grade=6' });
    const P = sandbox.ArcadeProfile;
    assert.strictEqual(P.getGradeParam(), null);

    const prof = P.loadProfile();
    prof.entitlements = ['grade6_plus'];
    P.saveProfile(prof);
    assert.strictEqual(P.getGradeParam(), '6');
});

test('Digest crypto, preferences opt-in/out wipe, unsubscribe token, and weekly Cron Worker', async () => {
    const cryptoLib = await importFn('functions/api/_lib/crypto.js');
    const authLib = await importFn('functions/api/_lib/auth.js');
    const prefsFn = await importFn('functions/api/digest/preferences.js');
    const unsubFn = await importFn('functions/api/digest/unsubscribe.js');
    const workerMod = await importFn('workers/weekly-digest/index.js');

    const secret = 'test_digest_secret_key_32bytes_min';
    const enc = await cryptoLib.encryptAesGcm('teacher@school.edu', secret);
    assert.ok(enc.startsWith('v1:'));
    assert.strictEqual(await cryptoLib.decryptAesGcm(enc, secret), 'teacher@school.edu');

    const db = createMockD1();
    const kv = createMockKV();
    const env = { DB: db, KV: kv, DIGEST_ENCRYPTION_KEY: secret, RESEND_API_KEY: 're_test', APP_ORIGIN: 'https://arcade.test' };

    const adultId = 'adult-digest-1';
    await db.prepare('INSERT INTO adults (id, email_hash) VALUES (?, ?)').bind(adultId, await cryptoLib.sha256Hex('teacher@school.edu')).run();
    await db.prepare('INSERT INTO class_links (class_code, adult_id, label) VALUES (?, ?, ?)').bind('RM12AB', adultId, 'Room 12').run();
    await db.prepare('INSERT INTO profiles (profile_id, class_code, adult_id, device_token_hash, snapshot_json) VALUES (?, ?, ?, ?, ?)')
        .bind('prof-uuid-1234', 'RM12AB', adultId, 'tokhash', JSON.stringify({
            nickname: 'StarCoder',
            stars: 44,
            games: { astro_math: { sessions: 4 } },
            skillStats: { math_division: { attempted: 5, correct: 2 } }
        })).run();

    const sess = await authLib.createSession(env, adultId);
    const cookieHeader = `bs_session=${sess.token}`;

    // Denied without report_exports entitlement
    const deniedRes = await prefsFn.onRequestPut({
        request: new Request('https://arcade.test/api/digest/preferences', {
            method: 'PUT',
            headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
            body: JSON.stringify({ optIn: true, email: 'teacher@school.edu' })
        }),
        env
    });
    assert.strictEqual(deniedRes.status, 403);

    // Grant report_exports
    await db.prepare("INSERT INTO entitlements (adult_id, feature_key, status) VALUES (?, 'report_exports', 'active')").bind(adultId).run();

    const optInRes = await prefsFn.onRequestPut({
        request: new Request('https://arcade.test/api/digest/preferences', {
            method: 'PUT',
            headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
            body: JSON.stringify({ optIn: true, email: 'teacher@school.edu', classCodes: ['RM12AB'] })
        }),
        env
    });
    assert.strictEqual(optInRes.status, 200);

    // Run scheduled job (weekly digest + 12-month inactivity auto-purge)
    await db.prepare("INSERT INTO adults (id, email_hash, last_active_at) VALUES (?, ?, datetime('now', '-14 months'))").bind('stale-adult', 'stale_hash').run();
    const sentEmails = [];
    const jobRes = await workerMod.runScheduledJob(env, {
        fetchImpl: async (_url, init) => {
            sentEmails.push(JSON.parse(init.body));
            return new Response(JSON.stringify({ id: 'email_1' }), { status: 200 });
        }
    });
    assert.strictEqual(jobRes.ok, true);
    assert.strictEqual(jobRes.digest.sent, 1);
    assert.strictEqual(jobRes.purge.deletedAdults, 1);
    assert.strictEqual(sentEmails.length, 1);
    assert.strictEqual(sentEmails[0].to[0], 'teacher@school.edu');
    assert.ok(sentEmails[0].text.includes('StarCoder'));
    assert.ok(sentEmails[0].text.includes('/api/digest/unsubscribe?token='));

    // Extract unsubscribe URL and invoke endpoint -> immediate wipe
    const match = sentEmails[0].text.match(/token=([^\s]+)/);
    assert.ok(match && match[1]);
    const unsubRes = await unsubFn.onRequestGet({
        request: new Request(`https://arcade.test/api/digest/unsubscribe?token=${match[1]}`, {
            headers: { Accept: 'application/json' }
        }),
        env
    });
    assert.strictEqual(unsubRes.status, 200);
    const afterRow = await db.prepare('SELECT digest_opt_in, email_encrypted FROM adults WHERE id = ?').bind(adultId).first();
    assert.strictEqual(Number(afterRow.digest_opt_in), 0);
    assert.strictEqual(afterRow.email_encrypted, null);
});

test('Teacher Dashboard roster & class-label APIs enforce teacher_dashboard entitlement and zero kid PII', async () => {
    const authLib = await importFn('functions/api/_lib/auth.js');
    const rosterFn = await importFn('functions/api/teacher/roster.js');
    const labelFn = await importFn('functions/api/teacher/class-label.js');

    const db = createMockD1();
    const kv = createMockKV();
    const env = { DB: db, KV: kv };

    const adultId = 'teacher-1';
    await db.prepare('INSERT INTO adults (id, email_hash) VALUES (?, ?)').bind(adultId, 'hash_t1').run();
    await db.prepare('INSERT INTO class_links (class_code, adult_id, label) VALUES (?, ?, ?)').bind('CLS301', adultId, 'Period 1').run();
    await db.prepare('INSERT INTO profiles (profile_id, class_code, adult_id, device_token_hash, snapshot_json) VALUES (?, ?, ?, ?, ?)')
        .bind('stu-opaque-1', 'CLS301', adultId, 'th1', JSON.stringify({
            nickname: 'CometKid',
            stars: 18,
            games: { word_quest: { sessions: 2, bestScore: 180, bestAccuracy: 80 } },
            skillStats: { ela_vocabulary: { attempted: 10, correct: 6 } },
            missedLog: [{ gameId: 'word_quest', grade: 4, skillId: 'ela_vocabulary', prompt: 'Meaning of scarce?', expectedAnswer: 'Hard to find' }]
        })).run();

    const sess = await authLib.createSession(env, adultId);
    const cookieHeader = `bs_session=${sess.token}`;

    const denied = await rosterFn.onRequestGet({
        request: new Request('https://arcade.test/api/teacher/roster', { headers: { Cookie: cookieHeader } }),
        env
    });
    assert.strictEqual(denied.status, 403);

    await db.prepare("INSERT INTO entitlements (adult_id, feature_key, status) VALUES (?, 'teacher_dashboard', 'active')").bind(adultId).run();

    const okRoster = await rosterFn.onRequestGet({
        request: new Request('https://arcade.test/api/teacher/roster', { headers: { Cookie: cookieHeader } }),
        env
    });
    assert.strictEqual(okRoster.status, 200);
    const data = await okRoster.json();
    assert.strictEqual(data.studentCount, 1);
    assert.strictEqual(data.students[0].nickname, 'CometKid');
    assert.strictEqual(data.skillSummary.length, 19);
    const vocabSkill = data.skillSummary.find((s) => s.skillId === 'ela_vocabulary');
    assert.ok(vocabSkill && vocabSkill.status === 'needs_boost');
    assert.strictEqual(data.students[0].skillSummary.needsBoost, 1);
    assert.strictEqual(data.topMissed.length, 1);

    // Reject email in class label
    const badLabel = await labelFn.onRequestPatch({
        request: new Request('https://arcade.test/api/teacher/class-label', {
            method: 'PATCH',
            headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
            body: JSON.stringify({ classCode: 'CLS301', label: 'kid@school.edu' })
        }),
        env
    });
    assert.strictEqual(badLabel.status, 400);

    const okLabel = await labelFn.onRequestPatch({
        request: new Request('https://arcade.test/api/teacher/class-label', {
            method: 'PATCH',
            headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
            body: JSON.stringify({ classCode: 'CLS301', label: 'Room 14 Math' })
        }),
        env
    });
    assert.strictEqual(okLabel.status, 200);
});

test('POST /api/explain enforces ai_explanations, scrubs PII, falls back cleanly, and parses LLM JSON', async () => {
    const authLib = await importFn('functions/api/_lib/auth.js');
    const explainFn = await importFn('functions/api/explain.js');

    assert.ok(!explainFn.scrubPii('Email bob@test.com 555-123-4567').includes('bob@test.com'));
    assert.ok(!explainFn.scrubPii('Email bob@test.com 555-123-4567').includes('555-123-4567'));

    const db = createMockD1();
    const kv = createMockKV();
    const env = { DB: db, KV: kv, AI_API_KEY: 'fake_key', AI_MODEL: 'gemini-2.5-flash' };
    const adultId = 'adult-ai-1';
    await db.prepare('INSERT INTO adults (id, email_hash) VALUES (?, ?)').bind(adultId, 'hash_ai1').run();
    const sess = await authLib.createSession(env, adultId);
    const cookieHeader = `bs_session=${sess.token}`;

    // 403 without ai_explanations
    const denied = await explainFn.onRequestPost({
        request: new Request('https://arcade.test/api/explain', {
            method: 'POST',
            headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
            body: JSON.stringify({ gameId: 'astro_math', grade: 4, skillId: 'math_division', prompt: '48 ÷ 6 = ?', expectedAnswer: '8' })
        }),
        env
    });
    assert.strictEqual(denied.status, 403);

    await db.prepare("INSERT INTO entitlements (adult_id, feature_key, status) VALUES (?, 'ai_explanations', 'active')").bind(adultId).run();

    // Live success via mocked fetchImpl
    const okRes = await explainFn.onRequestPost({
        request: new Request('https://arcade.test/api/explain', {
            method: 'POST',
            headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
            body: JSON.stringify({ gameId: 'astro_math', grade: 4, skillId: 'math_division', prompt: '48 ÷ 6 = ?', expectedAnswer: '8' })
        }),
        env,
        fetchImpl: async () => new Response(JSON.stringify({
            candidates: [{ content: { parts: [{ text: JSON.stringify({ explanation: 'Think of 6 times what equals 48.', steps: ['Count by 6s up to 48.', '6 × 8 = 48, so 48 ÷ 6 = 8.'] }) }] } }]
        }), { status: 200 })
    });
    assert.strictEqual(okRes.status, 200);
    const okJson = await okRes.json();
    assert.strictEqual(okJson.ok, true);
    assert.strictEqual(okJson.fallback, false);
    assert.strictEqual(okJson.steps.length, 2);

    // Fallback when upstream errors
    const fbRes = await explainFn.onRequestPost({
        request: new Request('https://arcade.test/api/explain', {
            method: 'POST',
            headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
            body: JSON.stringify({ gameId: 'astro_math', grade: 4, skillId: 'math_division', prompt: '48 ÷ 6 = ?', expectedAnswer: '8' })
        }),
        env,
        fetchImpl: async () => new Response('Upstream error', { status: 500 })
    });
    assert.strictEqual(fbRes.status, 200);
    const fbJson = await fbRes.json();
    assert.strictEqual(fbJson.fallback, true);
});

test('Grade 6+ private banks seed into D1 content_banks and gate via /api/banks/:bankName', async () => {
    const authLib = await importFn('functions/api/_lib/auth.js');
    const banksFn = await importFn('functions/api/banks/[bankName].js');

    const banks = loadPrivateGrade6Banks();
    assert.strictEqual(banks.length, 4);
    const seedSql = buildSeedSql(banks);

    const db = createMockD1();
    db._db.exec(seedSql);
    const kv = createMockKV();
    const env = { DB: db, KV: kv };

    const adultId = 'adult-g6-1';
    await db.prepare('INSERT INTO adults (id, email_hash) VALUES (?, ?)').bind(adultId, 'hash_g6').run();
    const sess = await authLib.createSession(env, adultId);
    const cookieHeader = `bs_session=${sess.token}`;

    // Denied without grade6_plus
    const denied = await banksFn.onRequestGet({
        request: new Request('https://arcade.test/api/banks/grade6_word_quest', { headers: { Cookie: cookieHeader } }),
        env,
        params: { bankName: 'grade6_word_quest' }
    });
    assert.strictEqual(denied.status, 403);

    // Granted with grade6_plus
    await db.prepare("INSERT INTO entitlements (adult_id, feature_key, status) VALUES (?, 'grade6_plus', 'active')").bind(adultId).run();
    const ok = await banksFn.onRequestGet({
        request: new Request('https://arcade.test/api/banks/grade6_word_quest', { headers: { Cookie: cookieHeader } }),
        env,
        params: { bankName: 'grade6_word_quest' }
    });
    assert.strictEqual(ok.status, 200);
    const json = await ok.json();
    assert.strictEqual(json.bankName, 'grade6_word_quest');
    assert.ok(Array.isArray(json.data.items) && json.data.items.length >= 10);
});

test('Shared backend analytics module: CLASS_CODE_RE, CANONICAL_SKILL_IDS, classifyAccuracy, sanitizeNickname, summarizeProfileSnapshot', async () => {
    const analytics = await importFn('functions/api/_lib/analytics.js');
    const skillsSandbox = { Object, Map, Set, Array, String, console };
    skillsSandbox.window = skillsSandbox;
    skillsSandbox.globalThis = skillsSandbox;
    vm.createContext(skillsSandbox);
    vm.runInContext(fs.readFileSync(path.join(rootDir, 'shared', 'skills.js'), 'utf8'), skillsSandbox, { filename: 'shared/skills.js' });
    const sharedSkillIds = Array.from(skillsSandbox.ArcadeSkills.SKILLS, (s) => String(s.id));
    assert.deepStrictEqual(Array.from(analytics.CANONICAL_SKILL_IDS), sharedSkillIds);
    assert.strictEqual(analytics.CLASS_CODE_RE.test('RM12AB'), true);
    assert.strictEqual(analytics.CLASS_CODE_RE.test('rm12ab'), false);
    assert.strictEqual(analytics.CANONICAL_SKILL_IDS.length, 19);
    assert.strictEqual(analytics.classifyAccuracy(0, 0), 'unpracticed');
    assert.strictEqual(analytics.classifyAccuracy(10, 6), 'needs_boost');
    assert.strictEqual(analytics.classifyAccuracy(10, 8), 'developing');
    assert.strictEqual(analytics.classifyAccuracy(10, 9), 'thriving');
    assert.strictEqual(analytics.sanitizeNickname('  !@#  ', 'abcdef1234'), 'Player abcdef');
    assert.strictEqual(analytics.sanitizeNickname('Star_Kid-1!', 'abcdef1234'), 'Star_Kid-1');

    const summary = analytics.summarizeProfileSnapshot({
        profile_id: 'prof-12345678',
        class_code: 'CLS101',
        updated_at: '2026-12-20T00:00:00Z',
        snapshot_json: JSON.stringify({
            nickname: 'Nova',
            stars: 30,
            games: { astro_math: { sessions: 3, bestScore: 250, bestAcc: 90, gradeMastery: { '3': 'gold' } } },
            skillStats: { math_division: { total: 5, correct: 2 }, math_fractions: { attempted: 4, correct: 4 } },
            missedLog: [{ game: 'astro_math', grade: 4, skillId: 'math_division', item: '24 ÷ 6', answer: '4' }]
        })
    });
    assert.strictEqual(summary.nickname, 'Nova');
    assert.strictEqual(summary.profileShortId, 'prof-123');
    assert.strictEqual(summary.totalSessions, 3);
    assert.strictEqual(summary.masteryRanks.gold, 1);
    assert.strictEqual(summary.skillStats.math_division.status, 'needs_boost');
    assert.strictEqual(summary.skillStats.math_fractions.status, 'thriving');
    assert.strictEqual(summary.skillSummary.needsBoost, 1);
    assert.strictEqual(summary.skillSummary.thriving, 1);
    assert.strictEqual(summary.missedLog.length, 1);
});

(async () => {
    let passed = 0;
    for (const t of tests) {
        try {
            await t.fn();
            passed++;
        } catch (err) {
            console.error(`FAIL [${t.name}]:`, err && err.stack ? err.stack : err);
            process.exit(1);
        }
    }
    console.log(`test-perf2 OK: ${passed}/${tests.length} PERF-2 contract & unit tests passed.`);
})();
