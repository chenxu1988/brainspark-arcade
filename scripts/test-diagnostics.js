'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { pathToFileURL } = require('url');

const rootDir = path.join(__dirname, '..');
const diagPath = path.join(rootDir, 'shared', 'diagnostics.js');
const shellPath = path.join(rootDir, 'shared', 'game-shell.js');
const diagCode = fs.readFileSync(diagPath, 'utf8');
const shellCode = fs.readFileSync(shellPath, 'utf8');

function createClientSandbox({ protocol = 'https:', fetchImpl = null, sendBeaconImpl = null } = {}) {
    const sessionStore = new Map();
    const listeners = {};
    const fetchCalls = [];
    const beaconCalls = [];

    const sandbox = {
        Object,
        Array,
        Set,
        Map,
        Date,
        Math,
        Number,
        String,
        Boolean,
        JSON,
        Promise,
        TextEncoder,
        URLSearchParams,
        Uint8Array,
        Blob: function Blob(parts, opts) { this.parts = parts; this.opts = opts; },
        console,
        innerWidth: 1280,
        innerHeight: 720,
        devicePixelRatio: 2,
        location: { protocol, search: '' },
        navigator: {
            userAgent: 'Mozilla/5.0 (X11; CrOS x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
            maxTouchPoints: 0,
            sendBeacon: sendBeaconImpl || ((url, body) => {
                beaconCalls.push({ url, body });
                return true;
            })
        },
        sessionStorage: {
            getItem(k) { return sessionStore.has(k) ? sessionStore.get(k) : null; },
            setItem(k, v) { sessionStore.set(k, String(v)); }
        },
        setInterval() { return 1; },
        clearInterval() {},
        setTimeout(fn) { return 1; },
        clearTimeout() {},
        addEventListener(type, fn) {
            if (!listeners[type]) listeners[type] = [];
            listeners[type].push(fn);
        },
        document: {
            visibilityState: 'visible',
            addEventListener(type, fn) {
                const key = `doc:${type}`;
                if (!listeners[key]) listeners[key] = [];
                listeners[key].push(fn);
            },
            removeEventListener() {}
        },
        fetch: fetchImpl || ((url, opts) => {
            fetchCalls.push({ url, opts });
            return Promise.resolve({ ok: true, status: 202 });
        })
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(diagCode, sandbox, { filename: 'shared/diagnostics.js' });
    return { sandbox, diag: sandbox.ArcadeDiagnostics, fetchCalls, beaconCalls, listeners, sessionStore };
}

function createFakeD1() {
    const events = [];
    const bugReports = [];
    const prunedSql = [];

    function prepare(sql) {
        let bound = [];
        return {
            sql,
            bind(...args) {
                bound = args;
                return this;
            },
            async run() {
                if (sql.startsWith('INSERT INTO diagnostic_events')) {
                    events.push({
                        session_id: bound[0],
                        event_type: bound[1],
                        event_name: bound[2],
                        game_id: bound[3],
                        build_id: bound[4],
                        payload_json: bound[5]
                    });
                } else if (sql.startsWith('INSERT INTO bug_reports')) {
                    bugReports.push({
                        session_id: bound[0],
                        game_id: bound[1],
                        build_id: bound[2],
                        note: bound[3],
                        context_json: bound[4],
                        breadcrumbs_json: bound[5]
                    });
                } else if (sql.startsWith('DELETE FROM')) {
                    prunedSql.push(sql);
                }
                return { success: true };
            }
        };
    }

    return {
        events,
        bugReports,
        prunedSql,
        prepare,
        async batch(stmts) {
            for (const s of stmts) {
                await s.run();
            }
            return [];
        }
    };
}

function createFakeKv() {
    const store = new Map();
    return {
        store,
        async get(k) { return store.has(k) ? store.get(k) : null; },
        async put(k, v) { store.set(k, String(v)); }
    };
}

async function runTests() {
    // 1. Client: file:// protocol silent no-op for network, ring buffer still active
    {
        const { diag, fetchCalls, beaconCalls } = createClientSandbox({ protocol: 'file:' });
        const sid = diag.getSessionId();
        assert.ok(sid && sid.length >= 8, 'generates ephemeral sessionId on file://');
        diag.logEvent('funnel', 'game_start', { grade: 3, studentName: 'Alice', email: 'a@b.com' });
        assert.strictEqual(diag.getBreadcrumbs().length, 1, 'records breadcrumb on file://');
        assert.strictEqual(diag.getQueueLength(), 0, 'does not queue network events on file://');
        assert.strictEqual(fetchCalls.length, 0, 'zero fetch calls on file://');
        assert.strictEqual(beaconCalls.length, 0, 'zero beacon calls on file://');

        const crumb = diag.getBreadcrumbs()[0];
        assert.strictEqual(crumb.data.grade, 3);
        assert.strictEqual(crumb.data.studentName, undefined, 'strips forbidden studentName key');
        assert.strictEqual(crumb.data.email, undefined, 'strips forbidden email key');

        const snap = await diag.submitBugReport('Contact me at test@example.com');
        assert.strictEqual(snap.ok, false);
        assert.strictEqual(snap.offline, true);
        assert.ok(snap.json.includes('[redacted-email]'), 'redacts email in bug note');
        assert.ok(!snap.json.includes('test@example.com'), 'no raw email in bug snapshot');
    }

    // 2. Client: ring buffer cap (50), auto-flush on batch=20, and error immediate flush
    {
        const { diag, fetchCalls } = createClientSandbox({ protocol: 'https:' });
        for (let i = 0; i < 55; i++) {
            diag.logEvent('runtime', 'tick', { i });
        }
        await new Promise((r) => setImmediate(r));
        assert.strictEqual(diag.getBreadcrumbs().length, 50, 'caps breadcrumbs at 50');
        assert.ok(fetchCalls.length >= 2, 'auto-flushes when batch reaches 20');
        const firstBody = JSON.parse(fetchCalls[0].opts.body);
        assert.strictEqual(firstBody.kind, 'events');
        assert.strictEqual(firstBody.events.length, 20, 'flushes max 20 events per batch');
        assert.strictEqual(firstBody.context.os, 'chromeos');
        assert.strictEqual(firstBody.context.browser, 'chrome');

        const prevCount = fetchCalls.length;
        diag.logError('boom', new Error('failed for user@school.org'));
        assert.ok(fetchCalls.length > prevCount, 'flushes immediately on error');
        const errBody = fetchCalls[fetchCalls.length - 1].opts.body;
        assert.ok(!errBody.includes('user@school.org'), 'redacts email inside error message');
    }

    // 3. Client: pagehide triggers sendBeacon flush
    {
        const { diag, beaconCalls, listeners } = createClientSandbox({ protocol: 'https:' });
        diag.logEvent('funnel', 'game_start', { grade: 4 });
        assert.strictEqual(diag.getQueueLength(), 1);
        listeners.pagehide.forEach((fn) => fn());
        assert.strictEqual(beaconCalls.length, 1, 'uses sendBeacon on pagehide');
        assert.strictEqual(beaconCalls[0].url, '/api/diagnostics');
    }

    // 4. ArcadeShell funnel integration: start -> end and start -> returnToMenu (abandon)
    {
        const { sandbox, diag } = createClientSandbox({ protocol: 'file:' });
        vm.runInContext(shellCode, sandbox, { filename: 'shared/game-shell.js' });
        const shell = sandbox.ArcadeShell.create({
            gameId: 'math-tanks',
            defaultGrade: 4,
            elements: {}
        });
        shell.start();
        shell.end({ score: 120, accuracy: 92, missedCount: 1 });
        shell.start();
        shell.returnToMenu();

        const crumbs = diag.getBreadcrumbs();
        const names = Array.from(crumbs, (c) => c.name);
        assert.deepStrictEqual(names, ['game_start', 'game_complete', 'game_start', 'game_abandon']);
        assert.strictEqual(crumbs[1].gameId, 'math-tanks');
        assert.strictEqual(crumbs[1].data.score, 120);
        assert.strictEqual(crumbs[1].data.accuracy, 92);
        assert.strictEqual(crumbs[3].data.fromState, 'PLAYING');
    }

    // 5. Server: POST /api/diagnostics validation, PII strip, rate limit, 16 KB cap, 30-day prune
    {
        const apiMod = await import(pathToFileURL(path.join(rootDir, 'functions', 'api', 'diagnostics.js')).href);
        const db = createFakeD1();
        const kv = createFakeKv();
        const env = { DB: db, KV: kv };

        const makeReq = (bodyObj, ip = '203.0.113.5') => new Request('https://arcade.example/api/diagnostics', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'CF-Connecting-IP': ip
            },
            body: typeof bodyObj === 'string' ? bodyObj : JSON.stringify(bodyObj)
        });

        // Valid batch + PII stripping
        const res1 = await apiMod.onRequestPost({
            request: makeReq({
                kind: 'events',
                sessionId: 'sess_12345678',
                buildId: 'v2.2-diag',
                context: { os: 'chromeos', studentName: 'Bob' },
                events: [
                    { type: 'error', name: 'window_error', gameId: 'plane', data: { message: 'err bob@test.com', email: 'bob@test.com', profileId: 'p123' } }
                ]
            }),
            env
        });
        assert.strictEqual(res1.status, 202);
        assert.strictEqual(db.events.length, 1);
        assert.ok(!db.events[0].payload_json.includes('bob@test.com'), 'server strips/redacts email');
        assert.ok(!db.events[0].payload_json.includes('studentName'), 'server strips studentName');
        assert.ok(!db.events[0].payload_json.includes('profileId'), 'server strips profileId');

        // Reject >20 events
        const tooMany = Array.from({ length: 21 }, (_, i) => ({ type: 'runtime', name: `e${i}`, gameId: 'hub', data: {} }));
        const resMany = await apiMod.onRequestPost({
            request: makeReq({ kind: 'events', sessionId: 'sess_12345678', events: tooMany }),
            env
        });
        assert.strictEqual(resMany.status, 400);

        // Reject >16 KB payload
        const huge = JSON.stringify({
            kind: 'events',
            sessionId: 'sess_12345678',
            events: [{ type: 'runtime', name: 'big', gameId: 'hub', data: { blob: 'x'.repeat(17000) } }]
        });
        const resHuge = await apiMod.onRequestPost({ request: makeReq(huge), env });
        assert.strictEqual(resHuge.status, 413);

        // Valid bug report + deterministic 30-day prune check
        const origRandom = Math.random;
        Math.random = () => 0.001;
        try {
            const resBug = await apiMod.onRequestPost({
                request: makeReq({
                    kind: 'bug_report',
                    sessionId: 'sess_12345678',
                    gameId: 'arcade-farm',
                    note: 'Plot stuck email me at kid@school.edu',
                    context: { os: 'ios', name: 'Secret' },
                    breadcrumbs: [{ type: 'farm', name: 'plot_click', data: { idx: 2 } }]
                }),
                env
            });
            assert.strictEqual(resBug.status, 202);
            assert.strictEqual(db.bugReports.length, 1);
            assert.ok(!db.bugReports[0].note.includes('kid@school.edu'), 'redacts email in bug_reports note');
            assert.ok(!db.bugReports[0].context_json.includes('Secret'), 'strips forbidden name key in context');
            assert.strictEqual(db.prunedSql.length, 2, 'runs 30-day retention prune on both tables');
        } finally {
            Math.random = origRandom;
        }

        // Bug report rate limit (max 3 per 5 min)
        for (let i = 0; i < 2; i++) {
            const okRes = await apiMod.onRequestPost({
                request: makeReq({ kind: 'bug_report', sessionId: 'sess_12345678', gameId: 'hub', note: `n${i}` }),
                env
            });
            assert.strictEqual(okRes.status, 202);
        }
        const rlRes = await apiMod.onRequestPost({
            request: makeReq({ kind: 'bug_report', sessionId: 'sess_12345678', gameId: 'hub', note: '4th' }),
            env
        });
        assert.strictEqual(rlRes.status, 429, 'rate limits excessive bug reports');
    }

    // 6. CLI SQL generator & ranking table check
    {
        const cli = require('./fetch-logs.js');
        assert.strictEqual(cli.parseSinceModifier('24h'), '-24 hours');
        assert.strictEqual(cli.parseSinceModifier('14d'), '-14 days');
        const sql = cli.buildSql(cli.parseArgs(['--type', 'error', '--game', 'arcade-farm', '--since', '24h', '--limit', '10']));
        assert.ok(sql.includes("event_type = 'error'"));
        assert.ok(sql.includes("game_id = 'arcade-farm'"));
        assert.ok(sql.includes('-24 hours'));
        assert.ok(sql.includes('LIMIT 10'));

        const rankSql = cli.buildSql(cli.parseArgs(['--type', 'ranking', '--since', '30d']));
        assert.ok(rankSql.includes('farm_visit'), 'ranking SQL includes farm_visit');
        assert.ok(rankSql.includes('COUNT(DISTINCT'), 'ranking SQL computes unique sessions');

        const ranked = cli.buildRankingTable([
            { game_id: 'math_tanks', starts: 10, completes: 8, abandons: 1, unique_sessions: 4 },
            { game_id: 'plane', starts: 6, completes: 1, abandons: 4, unique_sessions: 5 },
            { game_id: 'arcade-farm', starts: 7, completes: 0, abandons: 0, unique_sessions: 3 }
        ]);
        assert.strictEqual(ranked.length, cli.ALL_GAMES.length, 'includes all 16 games including 0-play');
        assert.strictEqual(ranked[0].gameId, 'math_tanks');
        assert.strictEqual(ranked[0].completePct, 80);
        assert.strictEqual(ranked[0].signal, 'strong replay');
        assert.strictEqual(ranked[1].gameId, 'arcade-farm');
        assert.strictEqual(ranked[1].completePct, null, 'sanctuary has n/a completion %');
        assert.strictEqual(ranked[2].gameId, 'plane');
        assert.strictEqual(ranked[2].abandonPct, 67);
        assert.strictEqual(ranked[2].signal, 'high abandon');
        assert.strictEqual(ranked[ranked.length - 1].starts, 0, '0-play games sort to bottom');
    }

    console.log('test-diagnostics OK: all client, shell, API, PII, rate-limit, and CLI assertions passed.');
}

runTests().catch((err) => {
    console.error('test-diagnostics FAILED:', err);
    process.exit(1);
});
