'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { pathToFileURL } = require('url');
const { DatabaseSync } = require('node:sqlite');

const schemaSql = fs.readFileSync(path.join(__dirname, '..', 'migrations', '0001_init.sql'), 'utf8');

function importFn(relPath) {
    return import(pathToFileURL(path.join(__dirname, '..', relPath)).href);
}

// D1-compatible wrapper over built-in node:sqlite running the real 0001_init.sql schema
function createMockD1() {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(schemaSql);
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
                    const row = db.prepare(sql).get(...bindings);
                    return row || null;
                },
                async all() {
                    const results = db.prepare(sql).all(...bindings);
                    return { results };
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

// Lightweight in-memory KV mock for Pages Functions contract tests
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
            if (type === 'json') return JSON.parse(entry.value);
            return entry.value;
        },
        async put(key, value, opts = {}) {
            const expiresAt = opts.expirationTtl ? Date.now() + opts.expirationTtl * 1000 : null;
            store.set(key, { value: String(value), expiresAt, ttl: opts.expirationTtl || null });
        },
        async delete(key) {
            store.delete(key);
        }
    };
}

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('crypto: SHA-256, CSPRNG tokens/codes, and Stripe HMAC-SHA256 verification', async () => {
    const cryptoLib = await importFn('functions/api/_lib/crypto.js');

    const hash = await cryptoLib.sha256Hex('parent@example.com');
    assert.strictEqual(hash.length, 64);
    assert.strictEqual(hash, await cryptoLib.sha256Hex('parent@example.com'));

    const token = cryptoLib.randomHex(32);
    assert.strictEqual(token.length, 64);
    assert.notStrictEqual(token, cryptoLib.randomHex(32));

    const otp = cryptoLib.randomDigits(6);
    assert.match(otp, /^\d{6}$/);

    const code = cryptoLib.randomClassCode(6);
    assert.match(code, /^[A-Z0-9]{6}$/);

    const secret = 'whsec_test_secret_123';
    const payload = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });
    const ts = 1700000000;
    const sig = await cryptoLib.hmacSha256Hex(secret, `${ts}.${payload}`);
    const validHeader = `t=${ts},v1=${sig}`;

    assert.strictEqual(await cryptoLib.verifyStripeSignature(payload, validHeader, secret, 300, ts + 60), true);
    assert.strictEqual(await cryptoLib.verifyStripeSignature(payload, validHeader, secret, 300, ts + 400), false);
    assert.strictEqual(await cryptoLib.verifyStripeSignature(payload + 'x', validHeader, secret, 300, ts + 10), false);
    assert.strictEqual(await cryptoLib.verifyStripeSignature(payload, `t=${ts},v1=0000`, secret, 300, ts + 10), false);
});

test('entitlements: CORE_FREE_FEATURES always true, Family/Classroom seat caps & plan mapping', async () => {
    const ent = await importFn('functions/api/_lib/entitlements.js');

    for (const freeKey of ['plane', 'spelling_bee', 'grade_3', 'grade_5', 'daily_quests', 'smart_review', 'parent_report']) {
        assert.strictEqual(ent.isEntitled(freeKey, []), true, `expected ${freeKey} to be free`);
    }
    assert.strictEqual(ent.isEntitled('cloud_sync', []), false);
    assert.strictEqual(ent.isEntitled('cloud_sync', ['cloud_sync']), true);
    assert.strictEqual(ent.isEntitled('teacher_dashboard', ent.FAMILY_ENTITLEMENTS), false);
    assert.strictEqual(ent.isEntitled('teacher_dashboard', ent.CLASSROOM_ENTITLEMENTS), true);

    const fakeEnv = { STRIPE_PRICE_FAMILY: 'price_fam', STRIPE_PRICE_CLASSROOM: 'price_cls' };
    assert.deepStrictEqual(ent.getEntitlementsForPrice('price_fam', fakeEnv), ent.FAMILY_ENTITLEMENTS);
    assert.deepStrictEqual(ent.getEntitlementsForPrice('price_cls', fakeEnv), ent.CLASSROOM_ENTITLEMENTS);
    assert.strictEqual(ent.getSeatCapForEntitlements([]), 0);
    assert.strictEqual(ent.getSeatCapForEntitlements(ent.FAMILY_ENTITLEMENTS), 5);
    assert.strictEqual(ent.getSeatCapForEntitlements(ent.CLASSROOM_ENTITLEMENTS), 35);
});

test('auth: 30-day sliding HttpOnly cookie session create and lookup', async () => {
    const auth = await importFn('functions/api/_lib/auth.js');
    const KV = createMockKV();
    const env = { KV };

    const created = await auth.createSession(env, 'adult-uuid-1');
    assert.strictEqual(created.token.length, 64);

    const cookieHeader = auth.buildSessionCookie(created.token, { secure: true });
    assert.ok(cookieHeader.includes('HttpOnly'));
    assert.ok(cookieHeader.includes('Secure'));
    assert.ok(cookieHeader.includes('SameSite=Lax'));
    assert.ok(cookieHeader.includes('Path=/api'));
    assert.ok(cookieHeader.includes('Max-Age=2592000'));

    const req = new Request('https://arcade.example/api/auth/session', {
        headers: { Cookie: `bs_session=${created.token}` }
    });
    const sess = await auth.getAdultSession(req, env);
    assert.ok(sess);
    assert.strictEqual(sess.adultId, 'adult-uuid-1');
    assert.ok(sess.setCookieHeader.includes(`bs_session=${created.token}`));

    const badReq = new Request('https://arcade.example/api/auth/session');
    assert.strictEqual(await auth.getAdultSession(badReq, env), null);
});

test('end-to-end API flow: OTP auth -> Stripe webhook -> class link -> student sync -> banks -> hard delete', async () => {
    const authReqFn = await importFn('functions/api/auth/request.js');
    const authVerifyFn = await importFn('functions/api/auth/verify.js');
    const authSessionFn = await importFn('functions/api/auth/session.js');
    const classLinkFn = await importFn('functions/api/class-link.js');
    const classJoinFn = await importFn('functions/api/class-link/join.js');
    const profileFn = await importFn('functions/api/profile/[profileId].js');
    const webhookFn = await importFn('functions/api/stripe-webhook.js');
    const banksFn = await importFn('functions/api/banks/[bankName].js');
    const accountDelFn = await importFn('functions/api/account/delete.js');
    const cryptoLib = await importFn('functions/api/_lib/crypto.js');

    const DB = createMockD1();
    const KV = createMockKV();
    const env = {
        DB,
        KV,
        ENVIRONMENT: 'development',
        STRIPE_WEBHOOK_SECRET: 'whsec_test_123',
        STRIPE_PRICE_FAMILY: 'price_fam_1',
        STRIPE_PRICE_CLASSROOM: 'price_cls_1'
    };

    // 1. Adult requests OTP (capture console OTP in dev mode)
    let capturedOtp = null;
    const origLog = console.log;
    console.log = (msg) => {
        const m = String(msg).match(/(\d{6})/);
        if (m) capturedOtp = m[1];
    };
    let reqRes;
    try {
        reqRes = await authReqFn.onRequestPost({
            request: new Request('https://arcade.example/api/auth/request', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'Parent@Example.com' })
            }),
            env
        });
    } finally {
        console.log = origLog;
    }
    assert.strictEqual(reqRes.status, 200);
    assert.match(capturedOtp, /^\d{6}$/);

    // 2. Adult verifies OTP -> receives HttpOnly bs_session cookie
    const verRes = await authVerifyFn.onRequestPost({
        request: new Request('https://arcade.example/api/auth/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'parent@example.com', code: capturedOtp })
        }),
        env
    });
    assert.strictEqual(verRes.status, 200);
    const setCookie = verRes.headers.get('Set-Cookie');
    assert.ok(setCookie && setCookie.includes('bs_session='));
    const cookiePair = setCookie.split(';')[0];
    const verBody = await verRes.json();
    assert.strictEqual(verBody.authenticated, true);
    const adultId = verBody.adultId;

    // 3. Adult creates 6-char classCode
    const linkRes = await classLinkFn.onRequestPost({
        request: new Request('https://arcade.example/api/class-link', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: cookiePair },
            body: JSON.stringify({ label: 'Room 12' })
        }),
        env
    });
    assert.strictEqual(linkRes.status, 201);
    const { classCode } = await linkRes.json();
    assert.match(classCode, /^[A-Z0-9]{6}$/);

    // 4. Student join before paid entitlement -> 403
    const blockedJoin = await classJoinFn.onRequestPost({
        request: new Request('https://arcade.example/api/class-link/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.10' },
            body: JSON.stringify({ classCode, profileId: 'prof-student-001' })
        }),
        env
    });
    assert.strictEqual(blockedJoin.status, 403);

    // 5. Stripe webhook grants Family Pass entitlements (and verifies idempotency)
    const whPayload = JSON.stringify({
        id: 'evt_fam_001',
        type: 'checkout.session.completed',
        data: {
            object: {
                client_reference_id: adultId,
                customer: 'cus_123',
                subscription: 'sub_123',
                metadata: { adult_id: adultId, price_id: 'price_fam_1' }
            }
        }
    });
    const ts = Math.floor(Date.now() / 1000);
    const sig = await cryptoLib.hmacSha256Hex(env.STRIPE_WEBHOOK_SECRET, `${ts}.${whPayload}`);
    const whRes = await webhookFn.onRequestPost({
        request: new Request('https://arcade.example/api/stripe-webhook', {
            method: 'POST',
            headers: { 'Stripe-Signature': `t=${ts},v1=${sig}` },
            body: whPayload
        }),
        env
    });
    assert.strictEqual(whRes.status, 200);
    const whBody = await whRes.json();
    assert.strictEqual(whBody.duplicate, false);

    // Duplicate webhook event is idempotent
    const whDup = await webhookFn.onRequestPost({
        request: new Request('https://arcade.example/api/stripe-webhook', {
            method: 'POST',
            headers: { 'Stripe-Signature': `t=${ts},v1=${sig}` },
            body: whPayload
        }),
        env
    });
    assert.strictEqual((await whDup.json()).duplicate, true);

    // 6. Session reflects active Family entitlements
    const sessRes = await authSessionFn.onRequestGet({
        request: new Request('https://arcade.example/api/auth/session', {
            headers: { Cookie: cookiePair }
        }),
        env
    });
    const sessBody = await sessRes.json();
    assert.ok(sessBody.entitlements.includes('cloud_sync'));
    assert.ok(sessBody.entitlements.includes('extended_oer_banks'));

    // 7. Student joins with classCode -> receives 256-bit studentToken
    const joinRes = await classJoinFn.onRequestPost({
        request: new Request('https://arcade.example/api/class-link/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.11' },
            body: JSON.stringify({ classCode, profileId: 'prof-student-001', snapshot: { stars: 4 } })
        }),
        env
    });
    assert.strictEqual(joinRes.status, 200);
    const { studentToken } = await joinRes.json();
    assert.strictEqual(studentToken.length, 64);

    // 8. Student PUT + GET profile using Bearer studentToken
    const putRes = await profileFn.onRequestPut({
        request: new Request('https://arcade.example/api/profile/prof-student-001', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${studentToken}`
            },
            body: JSON.stringify({ snapshot: { profileId: 'prof-student-001', stars: 19, badges: ['math_whiz'] } })
        }),
        env,
        params: { profileId: 'prof-student-001' }
    });
    assert.strictEqual(putRes.status, 200);

    const getRes = await profileFn.onRequestGet({
        request: new Request('https://arcade.example/api/profile/prof-student-001', {
            headers: { Authorization: `Bearer ${studentToken}` }
        }),
        env,
        params: { profileId: 'prof-student-001' }
    });
    assert.strictEqual(getRes.status, 200);
    const getBody = await getRes.json();
    assert.strictEqual(getBody.snapshot.stars, 19);

    // 9. Student cannot hard-delete profile (requires adult bs_session)
    const studentDel = await profileFn.onRequestDelete({
        request: new Request('https://arcade.example/api/profile/prof-student-001', {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${studentToken}` }
        }),
        env,
        params: { profileId: 'prof-student-001' }
    });
    assert.strictEqual(studentDel.status, 401);

    // 10. Entitled bank delivery from D1 content_banks
    await DB.prepare(
        "INSERT INTO content_banks (bank_name, required_entitlement, payload_json) VALUES (?, ?, ?)"
    ).bind('extendedScience', 'extended_oer_banks', JSON.stringify({ items: [{ q: 'Test?' }] })).run();

    const bankRes = await banksFn.onRequestGet({
        request: new Request('https://arcade.example/api/banks/extendedScience', {
            headers: { Authorization: `Bearer ${studentToken}` }
        }),
        env,
        params: { bankName: 'extendedScience' }
    });
    assert.strictEqual(bankRes.status, 200);
    const bankBody = await bankRes.json();
    assert.strictEqual(bankBody.data.items.length, 1);

    // Unauthenticated bank request -> 401
    const unauthBank = await banksFn.onRequestGet({
        request: new Request('https://arcade.example/api/banks/extendedScience'),
        env,
        params: { bankName: 'extendedScience' }
    });
    assert.strictEqual(unauthBank.status, 401);

    // 11. Family seat cap (5 linked profiles) enforced
    for (let i = 2; i <= 5; i++) {
        const r = await classJoinFn.onRequestPost({
            request: new Request('https://arcade.example/api/class-link/join', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': `203.0.113.${20 + i}` },
                body: JSON.stringify({ classCode, profileId: `prof-student-00${i}` })
            }),
            env
        });
        assert.strictEqual(r.status, 200);
    }
    const overCap = await classJoinFn.onRequestPost({
        request: new Request('https://arcade.example/api/class-link/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.99' },
            body: JSON.stringify({ classCode, profileId: 'prof-student-006' })
        }),
        env
    });
    assert.strictEqual(overCap.status, 403);

    // 12. Adult immediate hard-delete removes adult, class_links, profiles, entitlements
    const delAcc = await accountDelFn.onRequestDelete({
        request: new Request('https://arcade.example/api/account/delete', {
            method: 'DELETE',
            headers: { Cookie: cookiePair }
        }),
        env
    });
    assert.strictEqual(delAcc.status, 200);
    const remainingProfiles = await DB.prepare('SELECT COUNT(*) AS cnt FROM profiles').first();
    const remainingAdults = await DB.prepare('SELECT COUNT(*) AS cnt FROM adults').first();
    assert.strictEqual(remainingProfiles.cnt, 0);
    assert.strictEqual(remainingAdults.cnt, 0);
});

test('join rate-limiting blocks after 10 attempts per IP and 12-month inactivity purge deletes old rows', async () => {
    const classJoinFn = await importFn('functions/api/class-link/join.js');
    const accountDelFn = await importFn('functions/api/account/delete.js');
    const DB = createMockD1();
    const KV = createMockKV();
    const env = { DB, KV };

    for (let i = 0; i < 10; i++) {
        const res = await classJoinFn.onRequestPost({
            request: new Request('https://arcade.example/api/class-link/join', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.5' },
                body: JSON.stringify({ classCode: 'ZZZZZZ', profileId: 'prof-rate-001' })
            }),
            env
        });
        assert.strictEqual(res.status, 404);
    }
    const limited = await classJoinFn.onRequestPost({
        request: new Request('https://arcade.example/api/class-link/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.5' },
            body: JSON.stringify({ classCode: 'ZZZZZZ', profileId: 'prof-rate-001' })
        }),
        env
    });
    assert.strictEqual(limited.status, 429);

    // 12-month inactivity purge
    await DB.prepare(
        "INSERT INTO adults (id, email_hash, created_at, last_active_at) VALUES ('old-adult', 'hash-old', datetime('now', '-14 months'), datetime('now', '-13 months'))"
    ).run();
    await DB.prepare(
        "INSERT INTO adults (id, email_hash, created_at, last_active_at) VALUES ('new-adult', 'hash-new', datetime('now', '-2 months'), datetime('now', '-1 months'))"
    ).run();

    const purge = await accountDelFn.purgeInactiveRecords(env);
    assert.strictEqual(purge.deletedAdults, 1);
    const left = await DB.prepare('SELECT id FROM adults').all();
    assert.deepStrictEqual(left.results.map((r) => r.id), ['new-adult']);
});

function createBrowserSandbox({ protocol = 'https:', fetchImpl = null } = {}) {
    const store = new Map();
    const localStorage = {
        getItem(k) { return store.has(k) ? store.get(k) : null; },
        setItem(k, v) { store.set(k, String(v)); },
        removeItem(k) { store.delete(k); },
        clear() { store.clear(); }
    };
    const sandbox = {
        localStorage,
        location: { search: '', protocol },
        fetch: fetchImpl || (async () => { throw new Error('unexpected fetch'); }),
        URLSearchParams,
        Promise,
        Date,
        Math,
        Number,
        String,
        Boolean,
        Array,
        Object,
        Map,
        Set,
        JSON,
        Error,
        TypeError,
        encodeURIComponent,
        console
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    const profileSrc = fs.readFileSync(path.join(__dirname, '..', 'shared', 'profile.js'), 'utf8');
    const cloudSrc = fs.readFileSync(path.join(__dirname, '..', 'shared', 'cloud-adapter.js'), 'utf8');
    vm.runInContext(profileSrc, sandbox, { filename: 'shared/profile.js' });
    vm.runInContext(cloudSrc, sandbox, { filename: 'shared/cloud-adapter.js' });
    return sandbox;
}

test('cloud-adapter: file:// is strict no-op and CORE_FREE_FEATURES always entitled', async () => {
    let fetchCalled = false;
    const sb = createBrowserSandbox({
        protocol: 'file:',
        fetchImpl: async () => { fetchCalled = true; return new Response('{}'); }
    });

    assert.strictEqual(sb.ArcadeCloud.isAvailable(), false);
    assert.strictEqual(sb.ArcadeCloud.isLinked(), false);
    assert.strictEqual(sb.ArcadeProfile.getStorageAdapter(), sb.ArcadeProfile.LocalOnlyAdapter);
    assert.strictEqual(sb.ArcadeDB.getBankLoader(), null);
    assert.strictEqual(sb.ArcadeProfile.PAID_FEATURE_KEYS.CLOUD_SYNC, 'cloud_sync');
    assert.strictEqual(sb.ArcadeProfile.hasEntitlement('spelling_bee'), true);
    assert.strictEqual(sb.ArcadeProfile.hasEntitlement('cloud_sync'), false);

    const joinRes = await sb.ArcadeCloud.joinClassCode('ABC234');
    assert.strictEqual(joinRes.ok, false);
    const syncRes = await sb.ArcadeCloud.syncNow();
    assert.strictEqual(syncRes.skipped, true);
    assert.strictEqual(fetchCalled, false);
});

test('cloud-adapter: HTTP joinClassCode -> StorageAdapter sync -> ArcadeDB.ensureBank static-first & remote fallback', async () => {
    const remoteState = { snapshot: { stars: 12, badges: ['dino_explorer'], updatedAt: '2026-12-20T00:00:00.000Z' } };
    const fetchCalls = [];
    const sb = createBrowserSandbox({
        protocol: 'https:',
        fetchImpl: async (url, init = {}) => {
            fetchCalls.push({ url, method: init.method || 'GET', headers: init.headers || {} });
            if (url === '/api/class-link/join') {
                return new Response(JSON.stringify({
                    ok: true,
                    classCode: 'ROOM12',
                    studentToken: 'a'.repeat(64),
                    entitlements: ['cloud_sync', 'extended_oer_banks']
                }), { status: 200 });
            }
            if (url.startsWith('/api/profile/') && (init.method || 'GET') === 'GET') {
                return new Response(JSON.stringify({
                    profileId: 'p1',
                    entitlements: ['cloud_sync', 'extended_oer_banks'],
                    snapshot: remoteState.snapshot
                }), { status: 200 });
            }
            if (url.startsWith('/api/profile/') && init.method === 'PUT') {
                const body = JSON.parse(init.body);
                remoteState.snapshot = body.snapshot;
                return new Response(JSON.stringify({
                    ok: true,
                    updatedAt: new Date().toISOString(),
                    entitlements: ['cloud_sync', 'extended_oer_banks']
                }), { status: 200 });
            }
            if (url === '/api/banks/extendedScience') {
                return new Response(JSON.stringify({
                    bankName: 'extendedScience',
                    data: { items: ['solar'] }
                }), { status: 200 });
            }
            return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
        }
    });

    // Unlinked HTTP stays on LocalOnlyAdapter
    assert.strictEqual(sb.ArcadeCloud.isAvailable(), true);
    assert.strictEqual(sb.ArcadeCloud.isLinked(), false);
    assert.strictEqual(sb.ArcadeProfile.getStorageAdapter(), sb.ArcadeProfile.LocalOnlyAdapter);

    // Join class code activates HttpStorageAdapter and syncs profile
    sb.ArcadeProfile.awardStars(3);
    const joinRes = await sb.ArcadeCloud.joinClassCode('room12');
    assert.strictEqual(joinRes.ok, true);
    assert.strictEqual(sb.ArcadeCloud.isLinked(), true);
    assert.strictEqual(sb.ArcadeProfile.getStorageAdapter().name, 'http-cloud');
    assert.strictEqual(sb.ArcadeProfile.loadProfile().stars, 12);
    assert.ok(sb.ArcadeProfile.loadProfile().badges.includes('dino_explorer'));
    assert.strictEqual(sb.ArcadeProfile.hasEntitlement('cloud_sync'), true);
    assert.strictEqual(sb.ArcadeProfile.hasEntitlement('teacher_dashboard'), false);

    // Exported JSON never leaks studentToken
    const exported = sb.ArcadeProfile.exportProfileJSON();
    assert.ok(!exported.includes('a'.repeat(64)));

    // Static bank resolves immediately without fetch
    sb.ArcadeDB.scienceBank = { staticItem: true };
    const beforeCount = fetchCalls.length;
    const staticBank = await sb.ArcadeDB.ensureBank('scienceBank');
    assert.strictEqual(staticBank.staticItem, true);
    assert.strictEqual(fetchCalls.length, beforeCount);

    // Missing remote bank fetches via /api/banks/:bankName with Bearer token
    const remoteBank = await sb.ArcadeDB.ensureBank('extendedScience');
    assert.deepStrictEqual(remoteBank.items, ['solar']);
    const bankCall = fetchCalls[fetchCalls.length - 1];
    assert.strictEqual(bankCall.url, '/api/banks/extendedScience');
    assert.strictEqual(bankCall.headers.Authorization, `Bearer ${'a'.repeat(64)}`);

    // Unlink resets back to LocalOnlyAdapter
    sb.ArcadeCloud.unlinkCurrentProfile();
    assert.strictEqual(sb.ArcadeCloud.isLinked(), false);
    assert.strictEqual(sb.ArcadeProfile.getStorageAdapter(), sb.ArcadeProfile.LocalOnlyAdapter);
    assert.strictEqual(sb.ArcadeDB.getBankLoader(), null);
});

test('security & billing regressions: cross-adult profile hijack 409, Classroom->Family downgrade revokes teacher_dashboard, and key parity', async () => {
    const classJoinFn = await importFn('functions/api/class-link/join.js');
    const webhookFn = await importFn('functions/api/stripe-webhook.js');
    const entLib = await importFn('functions/api/_lib/entitlements.js');
    const cryptoLib = await importFn('functions/api/_lib/crypto.js');

    const DB = createMockD1();
    const KV = createMockKV();
    const env = {
        DB,
        KV,
        STRIPE_WEBHOOK_SECRET: 'whsec_reg_123',
        STRIPE_PRICE_FAMILY: 'price_fam',
        STRIPE_PRICE_CLASSROOM: 'price_cls'
    };

    // Seed two adults with class codes and active Classroom entitlements
    await DB.prepare("INSERT INTO adults (id, email_hash) VALUES ('adult-a', 'hash-a'), ('adult-b', 'hash-b')").run();
    await DB.prepare("INSERT INTO class_links (class_code, adult_id, label) VALUES ('AAAAAA', 'adult-a', 'A'), ('BBBBBB', 'adult-b', 'B')").run();
    for (const key of entLib.CLASSROOM_ENTITLEMENTS) {
        await DB.prepare(
            "INSERT INTO entitlements (adult_id, feature_key, status, stripe_sub_id) VALUES ('adult-a', ?, 'active', 'sub_a'), ('adult-b', ?, 'active', 'sub_b')"
        ).bind(key, key).run();
    }

    // Adult A links profile-victim
    const joinA = await classJoinFn.onRequestPost({
        request: new Request('https://arcade.example/api/class-link/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.50' },
            body: JSON.stringify({ classCode: 'AAAAAA', profileId: 'profile-victim-1' })
        }),
        env
    });
    assert.strictEqual(joinA.status, 200);

    // Adult B attempts to hijack profile-victim-1 -> 409 Conflict
    const hijackB = await classJoinFn.onRequestPost({
        request: new Request('https://arcade.example/api/class-link/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.51' },
            body: JSON.stringify({ classCode: 'BBBBBB', profileId: 'profile-victim-1' })
        }),
        env
    });
    assert.strictEqual(hijackB.status, 409);

    // Classroom -> Family downgrade revokes teacher_dashboard
    const downgradePayload = JSON.stringify({
        id: 'evt_downgrade_1',
        type: 'customer.subscription.updated',
        data: {
            object: {
                id: 'sub_a',
                status: 'active',
                metadata: { adult_id: 'adult-a', price_id: 'price_fam' }
            }
        }
    });
    const ts = Math.floor(Date.now() / 1000);
    const sig = await cryptoLib.hmacSha256Hex(env.STRIPE_WEBHOOK_SECRET, `${ts}.${downgradePayload}`);
    const whRes = await webhookFn.onRequestPost({
        request: new Request('https://arcade.example/api/stripe-webhook', {
            method: 'POST',
            headers: { 'Stripe-Signature': `t=${ts},v1=${sig}` },
            body: downgradePayload
        }),
        env
    });
    assert.strictEqual(whRes.status, 200);
    const activeAfter = await entLib.getActiveEntitlements(env, 'adult-a');
    assert.ok(activeAfter.includes('cloud_sync'));
    assert.ok(!activeAfter.includes('teacher_dashboard'));

    // Parity check between shared/profile.js and functions/api/_lib/entitlements.js
    const sb = createBrowserSandbox({ protocol: 'https:' });
    assert.deepStrictEqual(Object.assign({}, sb.ArcadeProfile.PAID_FEATURE_KEYS), Object.assign({}, entLib.PAID_FEATURE_KEYS));
    for (const freeKey of entLib.CORE_FREE_FEATURES) {
        assert.strictEqual(sb.ArcadeProfile.hasEntitlement(freeKey), true, `parity mismatch for ${freeKey}`);
    }
});

(async () => {
    let passed = 0;
    for (const t of tests) {
        try {
            await t.fn();
            passed++;
        } catch (err) {
            console.error(`FAIL: ${t.name}`);
            console.error(err && err.stack ? err.stack : err);
            process.exit(1);
        }
    }
    console.log(`test-cloud-api OK (${passed}/${tests.length} tests passed)`);
})();
