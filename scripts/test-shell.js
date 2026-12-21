'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const shellPath = path.join(__dirname, '..', 'shared', 'game-shell.js');

function createClassList(initial = []) {
    const set = new Set(initial);
    return {
        add(...cls) { cls.forEach(c => set.add(c)); },
        remove(...cls) { cls.forEach(c => set.delete(c)); },
        toggle(c, force) {
            if (force === undefined) {
                if (set.has(c)) { set.delete(c); return false; }
                set.add(c); return true;
            }
            if (force) set.add(c); else set.delete(c);
            return Boolean(force);
        },
        contains(c) { return set.has(c); }
    };
}

function createFakeElement(tagName = 'DIV', initialClasses = [], attrs = {}) {
    const listeners = new Map();
    return {
        tagName: tagName.toUpperCase(),
        classList: createClassList(initialClasses),
        dataset: { ...(attrs.dataset || {}) },
        value: attrs.value || '',
        disabled: Boolean(attrs.disabled),
        isContentEditable: Boolean(attrs.isContentEditable),
        addEventListener(type, fn) {
            if (!listeners.has(type)) listeners.set(type, []);
            listeners.get(type).push(fn);
        },
        removeEventListener(type, fn) {
            const arr = listeners.get(type);
            if (!arr) return;
            const idx = arr.indexOf(fn);
            if (idx !== -1) arr.splice(idx, 1);
        },
        dispatch(type, event = {}) {
            const arr = listeners.get(type) || [];
            arr.slice().forEach(fn => fn({ target: this, currentTarget: this, preventDefault() {}, ...event }));
        },
        click() { this.dispatch('click'); },
        blur() {}
    };
}

function createShellHarness(options = {}) {
    let nextTimerId = 1;
    const activeTimeouts = new Map();
    const activeIntervals = new Map();
    const activeRafs = new Map();
    const docListeners = new Map();
    let stopSpeechCalls = 0;

    const fakeDocument = {
        activeElement: null,
        getElementById(id) {
            return options.elementsById && Object.prototype.hasOwnProperty.call(options.elementsById, id)
                ? options.elementsById[id]
                : null;
        },
        addEventListener(type, fn) {
            if (!docListeners.has(type)) docListeners.set(type, []);
            docListeners.get(type).push(fn);
        },
        removeEventListener(type, fn) {
            const arr = docListeners.get(type);
            if (!arr) return;
            const idx = arr.indexOf(fn);
            if (idx !== -1) arr.splice(idx, 1);
        },
        dispatchKey(key, extra = {}) {
            const arr = docListeners.get('keydown') || [];
            const ev = {
                key,
                target: extra.target || fakeDocument.activeElement || { tagName: 'BODY' },
                preventDefault() { ev.defaultPrevented = true; },
                defaultPrevented: false,
                ...extra
            };
            arr.slice().forEach(fn => fn(ev));
            return ev;
        }
    };

    const sandbox = {
        document: fakeDocument,
        location: { search: options.search || '', href: 'file:///arcade/games/test/index.html' },
        URLSearchParams,
        Set,
        Map,
        Array,
        Object,
        Number,
        String,
        Boolean,
        Math,
        Error,
        TypeError,
        console,
        ArcadeAudio: {
            stopSpeech() { stopSpeechCalls++; }
        },
        ArcadeProfile: options.ArcadeProfile,
        ArcadeDB: options.ArcadeDB,
        Promise,
        setTimeout(fn, ms) {
            const id = nextTimerId++;
            activeTimeouts.set(id, { fn, ms });
            return id;
        },
        clearTimeout(id) {
            activeTimeouts.delete(id);
        },
        setInterval(fn, ms) {
            const id = nextTimerId++;
            activeIntervals.set(id, { fn, ms });
            return id;
        },
        clearInterval(id) {
            activeIntervals.delete(id);
        },
        requestAnimationFrame(fn) {
            const id = nextTimerId++;
            activeRafs.set(id, { fn });
            return id;
        },
        cancelAnimationFrame(id) {
            activeRafs.delete(id);
        }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    const source = fs.readFileSync(shellPath, 'utf8');
    vm.runInContext(source, sandbox, { filename: 'shared/game-shell.js' });

    return {
        ArcadeShell: sandbox.ArcadeShell,
        document: fakeDocument,
        activeTimeouts,
        activeIntervals,
        activeRafs,
        getStopSpeechCalls: () => stopSpeechCalls,
        resetStopSpeechCalls: () => { stopSpeechCalls = 0; }
    };
}

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('State machine transitions: MENU -> PLAYING -> PAUSED -> PLAYING -> ENDED -> MENU', () => {
    const h = createShellHarness();
    const events = [];
    const menuScreen = createFakeElement('DIV');
    const pauseModal = createFakeElement('DIV', ['hidden']);
    const endModal = createFakeElement('DIV', ['hidden']);

    const shell = h.ArcadeShell.create({
        elements: { menuScreen, pauseModal, endModal },
        onStart() { events.push('start'); },
        onPause() { events.push('pause'); },
        onResume() { events.push('resume'); },
        onEnd(res) { events.push(`end:${res && res.score}`); },
        onReturnToMenu() { events.push('menu'); }
    });

    assert.strictEqual(shell.getState(), 'MENU');
    assert.strictEqual(menuScreen.classList.contains('hidden'), false);
    assert.strictEqual(pauseModal.classList.contains('hidden'), true);
    assert.strictEqual(endModal.classList.contains('hidden'), true);

    shell.start();
    assert.strictEqual(shell.getState(), 'PLAYING');
    assert.strictEqual(menuScreen.classList.contains('hidden'), true);
    assert.strictEqual(pauseModal.classList.contains('hidden'), true);

    shell.pause();
    assert.strictEqual(shell.getState(), 'PAUSED');
    assert.strictEqual(pauseModal.classList.contains('hidden'), false);

    shell.resume();
    assert.strictEqual(shell.getState(), 'PLAYING');
    assert.strictEqual(pauseModal.classList.contains('hidden'), true);

    shell.end({ score: 950 });
    assert.strictEqual(shell.getState(), 'ENDED');
    assert.strictEqual(endModal.classList.contains('hidden'), false);

    shell.returnToMenu();
    assert.strictEqual(shell.getState(), 'MENU');
    assert.strictEqual(menuScreen.classList.contains('hidden'), false);
    assert.strictEqual(endModal.classList.contains('hidden'), true);

    assert.deepStrictEqual(events, ['start', 'pause', 'resume', 'end:950', 'menu']);
});

test('Esc pause gating: active only in PLAYING/PAUSED and respects canPause()', () => {
    const h = createShellHarness();
    let allowPause = true;
    const shell = h.ArcadeShell.create({
        canPause: () => allowPause
    });

    // MENU: Esc ignored
    h.document.dispatchKey('Escape');
    assert.strictEqual(shell.getState(), 'MENU');

    shell.start();
    // PLAYING with canPause() === false: Esc ignored
    allowPause = false;
    h.document.dispatchKey('Escape');
    assert.strictEqual(shell.getState(), 'PLAYING');

    // PLAYING with canPause() === true: Esc pauses
    allowPause = true;
    h.document.dispatchKey('Escape');
    assert.strictEqual(shell.getState(), 'PAUSED');

    // PAUSED: Esc resumes
    h.document.dispatchKey('Escape');
    assert.strictEqual(shell.getState(), 'PLAYING');

    // ENDED: Esc ignored
    shell.end({ score: 100 });
    h.document.dispatchKey('Escape');
    assert.strictEqual(shell.getState(), 'ENDED');
});

test('Keyboard 1-4 and Enter gated to PLAYING and suppressed inside input/textarea', () => {
    const h = createShellHarness();
    const choices = [];
    let enters = 0;

    const shell = h.ArcadeShell.create({
        onChoiceKey(idx) { choices.push(idx); },
        onEnterKey() { enters++; }
    });

    // MENU: ignored
    h.document.dispatchKey('1');
    h.document.dispatchKey('Enter');
    assert.deepStrictEqual(choices, []);
    assert.strictEqual(enters, 0);

    shell.start();
    // PLAYING: active
    h.document.dispatchKey('1');
    h.document.dispatchKey('4');
    h.document.dispatchKey('Enter');
    assert.deepStrictEqual(choices, [0, 3]);
    assert.strictEqual(enters, 1);

    // Suppressed inside INPUT and TEXTAREA
    const inputEl = createFakeElement('INPUT');
    const textareaEl = createFakeElement('TEXTAREA');
    h.document.dispatchKey('2', { target: inputEl });
    h.document.dispatchKey('Enter', { target: inputEl });
    h.document.dispatchKey('3', { target: textareaEl });
    assert.deepStrictEqual(choices, [0, 3]);
    assert.strictEqual(enters, 1);

    // PAUSED: ignored
    shell.pause();
    h.document.dispatchKey('1');
    h.document.dispatchKey('Enter');
    assert.deepStrictEqual(choices, [0, 3]);
    assert.strictEqual(enters, 1);
});

test('Managed timer & rAF pool + automatic stopSpeech() teardown on pause, restart, returnToMenu, end', () => {
    const h = createShellHarness();
    let customSoundStops = 0;
    const shell = h.ArcadeShell.create({
        sound: { stopSpeech() { customSoundStops++; } }
    });

    function scheduleAll() {
        shell.setTimeout(() => {}, 1000);
        shell.setInterval(() => {}, 500);
        shell.requestAnimationFrame(() => {});
        assert.strictEqual(h.activeTimeouts.size, 1);
        assert.strictEqual(h.activeIntervals.size, 1);
        assert.strictEqual(h.activeRafs.size, 1);
    }

    shell.start();
    scheduleAll();
    shell.pause();
    assert.strictEqual(h.activeTimeouts.size, 0);
    assert.strictEqual(h.activeIntervals.size, 0);
    assert.strictEqual(h.activeRafs.size, 0);
    assert.ok(h.getStopSpeechCalls() >= 1 && customSoundStops >= 1);

    shell.resume();
    scheduleAll();
    const stopsBeforeRestart = customSoundStops;
    shell.restart();
    assert.strictEqual(shell.getState(), 'PLAYING');
    assert.strictEqual(h.activeTimeouts.size, 0);
    assert.strictEqual(h.activeIntervals.size, 0);
    assert.strictEqual(h.activeRafs.size, 0);
    assert.ok(customSoundStops > stopsBeforeRestart);

    scheduleAll();
    const stopsBeforeMenu = customSoundStops;
    shell.returnToMenu();
    assert.strictEqual(shell.getState(), 'MENU');
    assert.strictEqual(h.activeTimeouts.size, 0);
    assert.strictEqual(h.activeIntervals.size, 0);
    assert.strictEqual(h.activeRafs.size, 0);
    assert.ok(customSoundStops > stopsBeforeMenu);

    shell.start();
    scheduleAll();
    const stopsBeforeEnd = customSoundStops;
    shell.end({ score: 500 });
    assert.strictEqual(shell.getState(), 'ENDED');
    assert.strictEqual(h.activeTimeouts.size, 0);
    assert.strictEqual(h.activeIntervals.size, 0);
    assert.strictEqual(h.activeRafs.size, 0);
    assert.ok(customSoundStops > stopsBeforeEnd);
});

test('Strict ?grade=3|4|5 parsing defaults to 3 and syncs grade selector buttons', () => {
    const valid4 = createShellHarness({ search: '?grade=4' });
    const g3Btn = createFakeElement('BUTTON', [], { dataset: { grade: '3' } });
    const g4Btn = createFakeElement('BUTTON', [], { dataset: { grade: '4' } });
    const g5Btn = createFakeElement('BUTTON', [], { dataset: { grade: '5' } });
    const shell4 = valid4.ArcadeShell.create({
        elements: { gradeButtons: [g3Btn, g4Btn, g5Btn] }
    });
    assert.strictEqual(shell4.getInitialGrade(), 4);
    assert.strictEqual(shell4.grade, 4);
    assert.strictEqual(g3Btn.classList.contains('active'), false);
    assert.strictEqual(g4Btn.classList.contains('active'), true);
    assert.strictEqual(g5Btn.classList.contains('active'), false);

    // Clicking grade 5 button updates grade and active state
    g5Btn.click();
    assert.strictEqual(shell4.grade, 5);
    assert.strictEqual(g4Btn.classList.contains('active'), false);
    assert.strictEqual(g5Btn.classList.contains('active'), true);

    // Invalid grade defaults to 3
    const invalid = createShellHarness({ search: '?grade=9' });
    const shellInv = invalid.ArcadeShell.create({});
    assert.strictEqual(shellInv.getInitialGrade(), 3);
    assert.strictEqual(shellInv.grade, 3);

    // Missing grade defaults to 3
    const missing = createShellHarness({ search: '' });
    const shellMiss = missing.ArcadeShell.create({});
    assert.strictEqual(shellMiss.getInitialGrade(), 3);
    assert.strictEqual(shellMiss.grade, 3);
});

test('modalMode: "active" toggles active class on menu/pause/end overlays', () => {
    const h = createShellHarness();
    const menuScreen = createFakeElement('DIV', ['active']);
    const pauseModal = createFakeElement('DIV');
    const endModal = createFakeElement('DIV');

    const shell = h.ArcadeShell.create({
        modalMode: 'active',
        elements: { menuScreen, pauseModal, endModal }
    });

    assert.strictEqual(shell.getState(), 'MENU');
    assert.strictEqual(menuScreen.classList.contains('active'), true);
    assert.strictEqual(pauseModal.classList.contains('active'), false);
    assert.strictEqual(endModal.classList.contains('active'), false);

    shell.start();
    assert.strictEqual(menuScreen.classList.contains('active'), false);
    assert.strictEqual(pauseModal.classList.contains('active'), false);
    assert.strictEqual(endModal.classList.contains('active'), false);

    shell.pause();
    assert.strictEqual(pauseModal.classList.contains('active'), true);

    shell.resume();
    assert.strictEqual(pauseModal.classList.contains('active'), false);

    shell.end({ score: 500 });
    assert.strictEqual(endModal.classList.contains('active'), true);

    shell.returnToMenu();
    assert.strictEqual(menuScreen.classList.contains('active'), true);
    assert.strictEqual(endModal.classList.contains('active'), false);
});

test('ArcadeShell.renderPracticeBanner manages visibility, count text, and hideWhenEmpty', () => {
    const h = createShellHarness();
    const banner = createFakeElement('DIV', ['practice-missed-banner', 'hidden']);
    banner.innerText = '';
    banner.style = {};

    // Inactive hides banner
    const inactiveCount = h.ArcadeShell.renderPracticeBanner({
        bannerEl: banner,
        active: false,
        count: 3
    });
    assert.strictEqual(inactiveCount, 0);
    assert.strictEqual(banner.classList.contains('hidden'), true);

    // Active with items shows count
    const activeCount = h.ArcadeShell.renderPracticeBanner({
        bannerEl: banner,
        active: true,
        count: 4
    });
    assert.strictEqual(activeCount, 4);
    assert.strictEqual(banner.classList.contains('hidden'), false);
    assert.strictEqual(banner.innerText, '🎯 Smart Review (4 to review)');

    // Active with 0 items shows all caught up by default
    const zeroCount = h.ArcadeShell.renderPracticeBanner({
        bannerEl: banner,
        active: true,
        count: 0
    });
    assert.strictEqual(zeroCount, 0);
    assert.strictEqual(banner.classList.contains('hidden'), false);
    assert.strictEqual(banner.innerText, '🎯 Smart Review (All caught up!)');

    // hideWhenEmpty hides when count === 0
    h.ArcadeShell.renderPracticeBanner({
        bannerEl: banner,
        active: true,
        count: 0,
        hideWhenEmpty: true
    });
    assert.strictEqual(banner.classList.contains('hidden'), true);

    // Custom formatText works
    h.ArcadeShell.renderPracticeBanner({
        bannerEl: banner,
        active: true,
        count: 2,
        formatText: (n) => `🎯 Practice Missed Words (${n} queued)`
    });
    assert.strictEqual(banner.classList.contains('hidden'), false);
    assert.strictEqual(banner.innerText, '🎯 Practice Missed Words (2 queued)');
});

test('ArcadeShell.isSkillFastTracked delegates to ArcadeProfile with stringified grade and safe fallbacks', () => {
    const calls = [];
    const h = createShellHarness({
        ArcadeProfile: {
            isFastTrackActive(skillId, gradeStr) {
                calls.push([skillId, gradeStr]);
                return skillId === 'math_fractions' && gradeStr === '5';
            }
        }
    });

    assert.strictEqual(h.ArcadeShell.isSkillFastTracked('math_fractions', 5), true);
    assert.strictEqual(h.ArcadeShell.isSkillFastTracked('math_fractions', '4'), false);
    assert.deepStrictEqual(calls, [
        ['math_fractions', '5'],
        ['math_fractions', '4']
    ]);

    const hNoProfile = createShellHarness();
    assert.strictEqual(hNoProfile.ArcadeShell.isSkillFastTracked('math_fractions', 5), false);
});

test('ArcadeShell.updateFastTrackHud toggles hidden on element object, default id, or custom id', () => {
    const defaultBadge = createFakeElement('SPAN', ['hidden']);
    const customBadge = createFakeElement('SPAN', ['hidden']);
    const directEl = createFakeElement('SPAN', ['hidden']);
    const h = createShellHarness({
        elementsById: {
            'fast-track-hud-badge': defaultBadge,
            'custom-ft-badge': customBadge
        }
    });

    // Default ID lookup
    h.ArcadeShell.updateFastTrackHud(true);
    assert.strictEqual(defaultBadge.classList.contains('hidden'), false);
    h.ArcadeShell.updateFastTrackHud(false);
    assert.strictEqual(defaultBadge.classList.contains('hidden'), true);

    // Custom ID lookup
    h.ArcadeShell.updateFastTrackHud(true, 'custom-ft-badge');
    assert.strictEqual(customBadge.classList.contains('hidden'), false);
    h.ArcadeShell.updateFastTrackHud(false, 'custom-ft-badge');
    assert.strictEqual(customBadge.classList.contains('hidden'), true);

    // Direct element reference
    h.ArcadeShell.updateFastTrackHud(true, directEl);
    assert.strictEqual(directEl.classList.contains('hidden'), false);
    h.ArcadeShell.updateFastTrackHud(false, directEl);
    assert.strictEqual(directEl.classList.contains('hidden'), true);

    // Missing ID / null element is a safe no-op
    h.ArcadeShell.updateFastTrackHud(true, 'missing-badge');
    h.ArcadeShell.updateFastTrackHud(true, null);
});

test('All 9 games boot cleanly inside IIFE and call ArcadeShell.create()', () => {
    const rootDir = path.join(__dirname, '..');
    const profileSource = fs.readFileSync(path.join(rootDir, 'shared', 'profile.js'), 'utf8');
    const shellSource = fs.readFileSync(path.join(rootDir, 'shared', 'game-shell.js'), 'utf8');

    const games = [
        { slug: 'astro-math', preloads: [] },
        { slug: 'castle-siege', preloads: ['db/history-bank.js'] },
        { slug: 'dino-game', preloads: ['db/dino-sentences.js'] },
        { slug: 'fraction-dash', preloads: ['db/fraction-bank.js'] },
        { slug: 'life-math', preloads: [] },
        { slug: 'logic-patterns', preloads: ['db/logic-patterns-bank.js'] },
        { slug: 'plane-game', preloads: ['db/ela-words.js'] },
        { slug: 'science-explorer', preloads: ['db/science-bank.js'] },
        { slug: 'word-quest', preloads: ['db/word-quest-bank.js'] }
    ];

    function makeMockEl(id = '') {
        const attrs = new Map();
        return {
            id,
            tagName: 'DIV',
            value: '3',
            innerText: '',
            textContent: '',
            innerHTML: '',
            checked: false,
            disabled: false,
            style: {},
            dataset: {},
            clientWidth: 800,
            clientHeight: 600,
            children: [],
            parentNode: null,
            parentElement: null,
            classList: createClassList(),
            appendChild(child) {
                if (child) { child.parentNode = this; child.parentElement = this; this.children.push(child); }
                return child;
            },
            insertBefore(child) {
                if (child) { child.parentNode = this; child.parentElement = this; this.children.unshift(child); }
                return child;
            },
            insertAdjacentElement(_pos, child) { return this.appendChild(child); },
            remove() {},
            blur() {},
            focus() {},
            getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; },
            querySelector() { return makeMockEl(); },
            querySelectorAll() { return []; },
            setAttribute(k, v) { attrs.set(k, String(v)); },
            getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
            addEventListener() {},
            removeEventListener() {}
        };
    }

    for (const g of games) {
        const store = new Map();
        const elements = new Map();
        const doc = {
            getElementById(id) {
                if (!elements.has(id)) elements.set(id, makeMockEl(id));
                return elements.get(id);
            },
            createElement(tag) { return makeMockEl(tag); },
            createElementNS(_ns, tag) { return makeMockEl(tag); },
            createTextNode(t) { return { textContent: t }; },
            querySelector() { return makeMockEl(); },
            querySelectorAll() { return []; },
            addEventListener() {},
            removeEventListener() {},
            body: makeMockEl('body')
        };

        class MockBaseSoundManager {
            constructor() {
                this.soundEnabled = true;
                this.bgmEnabled = false;
                this.voiceEnabled = false;
                this.bgmController = { start() {}, stop() {} };
            }
            init() {} saveAudioPrefs() {} stopSpeech() {} speak() {}
            playClick() {} playSuccess() {} playError() {} playVictory() {}
            playDefeat() {} playStreak() {} playBossAlert() {} playFanfare() {}
            playAction() {} playGameStart() {} armAutoStart() {} disarmAutoStart() {}
        }

        const sandbox = {
            localStorage: {
                getItem: (k) => (store.has(k) ? store.get(k) : null),
                setItem: (k, v) => store.set(k, String(v)),
                removeItem: (k) => store.delete(k),
                clear: () => store.clear()
            },
            document: doc,
            location: { search: '?grade=3&practice=missed', protocol: 'https:' },
            URLSearchParams,
            performance: { now: () => 0 },
            requestAnimationFrame: () => 1,
            cancelAnimationFrame: () => {},
            setTimeout: () => 1,
            clearTimeout: () => {},
            setInterval: () => 1,
            clearInterval: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            ArcadeAudio: { BaseSoundManager: MockBaseSoundManager, stopSpeech() {} },
            ArcadeDB: {},
            Promise, Date, Math, Number, String, Boolean, Array, Object, Map, Set, JSON, Error, TypeError, RegExp, parseInt, parseFloat, isNaN, console
        };
        sandbox.window = sandbox;
        sandbox.globalThis = sandbox;
        vm.createContext(sandbox);
        vm.runInContext(profileSource, sandbox, { filename: 'shared/profile.js' });
        vm.runInContext(shellSource, sandbox, { filename: 'shared/game-shell.js' });

        let createCalls = 0;
        const origCreate = sandbox.ArcadeShell.create;
        sandbox.ArcadeShell.create = function (cfg) {
            createCalls++;
            return origCreate(cfg);
        };

        for (const rel of g.preloads) {
            vm.runInContext(fs.readFileSync(path.join(rootDir, rel), 'utf8'), sandbox, { filename: rel });
        }

        const relJs = `games/${g.slug}/game.js`;
        vm.runInContext(fs.readFileSync(path.join(rootDir, relJs), 'utf8'), sandbox, { filename: relJs });
        assert.strictEqual(createCalls, 1, `${g.slug} should call ArcadeShell.create() exactly once on boot`);
    }
});

test('ArcadeShell Grade 6+ helpers: hasGrade6Entitlement, mountGrade6Option, and lifecycle-cancellable loadGrade6Bank', async () => {
    // 1. Unentitled: hasGrade6Entitlement is false, mountGrade6Option is a no-op, loadGrade6Bank falls back
    const unentitled = createShellHarness({
        ArcadeProfile: {
            PAID_FEATURE_KEYS: { GRADE6_PLUS: 'grade6_plus' },
            hasEntitlement: () => false
        }
    });
    assert.strictEqual(unentitled.ArcadeShell.hasGrade6Entitlement(), false);
    const selectEl = createFakeElement('SELECT');
    selectEl.children = [];
    selectEl.querySelector = () => null;
    selectEl.appendChild = (c) => { selectEl.children.push(c); return c; };
    assert.strictEqual(unentitled.ArcadeShell.mountGrade6Option(selectEl), null);
    assert.strictEqual(selectEl.children.length, 0);

    let fallbackCalled = 0;
    const shellUnent = unentitled.ArcadeShell.create({});
    const resUnent = await shellUnent.loadGrade6Bank('grade6_word_quest', {
        onFallback: () => { fallbackCalled++; }
    });
    assert.strictEqual(resUnent.ok, false);
    assert.strictEqual(resUnent.cancelled, false);
    assert.strictEqual(fallbackCalled, 1);

    // 2. Entitled: mounts option, loads bank, and auto-cancels in-flight load on pause/returnToMenu
    let resolveDeferred = null;
    const entitled = createShellHarness({
        ArcadeProfile: {
            PAID_FEATURE_KEYS: { GRADE6_PLUS: 'grade6_plus' },
            hasEntitlement: (k) => k === 'grade6_plus',
            getGradeParam: () => '6'
        },
        ArcadeDB: {
            ensureBank: () => new Promise((resolve) => { resolveDeferred = resolve; })
        }
    });
    entitled.document.createElement = (tag) => createFakeElement(tag);
    assert.strictEqual(entitled.ArcadeShell.hasGrade6Entitlement(), true);
    const mounted = entitled.ArcadeShell.mountGrade6Option(selectEl, { label: '🌌 Grade 6+' });
    assert.ok(mounted);
    assert.strictEqual(mounted.value, '6');
    assert.strictEqual(selectEl.value, '6');
    assert.strictEqual(selectEl.children.length, 1);

    const shellEnt = entitled.ArcadeShell.create({});
    shellEnt.start();
    let readyCount = 0;
    let doneCount = 0;
    const pendingPromise = shellEnt.loadGrade6Bank('grade6_word_quest', {
        isValid: (b) => Boolean(b && Array.isArray(b.items) && b.items.length > 0),
        onReady: () => { readyCount++; },
        onDone: () => { doneCount++; }
    });
    // Pause invalidates the in-flight load
    shellEnt.pause();
    resolveDeferred({ items: [{ id: 1 }] });
    const cancelledRes = await pendingPromise;
    assert.strictEqual(cancelledRes.cancelled, true);
    assert.strictEqual(readyCount, 0);
    assert.strictEqual(doneCount, 0);

    // Fresh load without pause succeeds
    shellEnt.resume();
    const okPromise = shellEnt.loadGrade6Bank('grade6_word_quest', {
        isValid: (b) => Boolean(b && Array.isArray(b.items) && b.items.length > 0),
        onReady: () => { readyCount++; },
        onDone: () => { doneCount++; }
    });
    resolveDeferred({ items: [{ id: 2 }] });
    const okRes = await okPromise;
    assert.strictEqual(okRes.ok, true);
    assert.strictEqual(okRes.cancelled, false);
    assert.strictEqual(readyCount, 1);
    assert.strictEqual(doneCount, 1);
});

test('ArcadeShell.shouldLoadGrade6Bank gates Grade 6 and Grade 5 Fast-Track by entitlement and practiceMode', () => {
    const unentitled = createShellHarness({
        ArcadeProfile: {
            PAID_FEATURE_KEYS: { GRADE6_PLUS: 'grade6_plus' },
            hasEntitlement: () => false,
            isFastTrackActive: () => true
        }
    });
    assert.strictEqual(unentitled.ArcadeShell.shouldLoadGrade6Bank({ grade: 6, skillIds: ['math_add_sub'] }), false);
    assert.strictEqual(unentitled.ArcadeShell.shouldLoadGrade6Bank({ grade: 5, skillIds: ['math_add_sub'] }), false);

    const entitled = createShellHarness({
        ArcadeProfile: {
            PAID_FEATURE_KEYS: { GRADE6_PLUS: 'grade6_plus' },
            hasEntitlement: (k) => k === 'grade6_plus',
            isFastTrackActive: (skillId, gradeStr) => skillId === 'math_division' && gradeStr === '5'
        }
    });
    assert.strictEqual(entitled.ArcadeShell.shouldLoadGrade6Bank({ grade: 6, skillIds: [] }), true);
    assert.strictEqual(entitled.ArcadeShell.shouldLoadGrade6Bank({ grade: '6', practiceMode: true }), true);
    assert.strictEqual(entitled.ArcadeShell.shouldLoadGrade6Bank({ grade: 5, skillIds: ['math_add_sub', 'math_division'] }), true);
    assert.strictEqual(entitled.ArcadeShell.shouldLoadGrade6Bank({ grade: '5', skillIds: ['math_division'], practiceMode: false }), true);
    assert.strictEqual(entitled.ArcadeShell.shouldLoadGrade6Bank({ grade: 5, skillIds: ['math_division'], practiceMode: true }), false);
    assert.strictEqual(entitled.ArcadeShell.shouldLoadGrade6Bank({ grade: 5, skillIds: ['math_add_sub'] }), false);
    assert.strictEqual(entitled.ArcadeShell.shouldLoadGrade6Bank({ grade: 4, skillIds: ['math_division'] }), false);
    assert.strictEqual(entitled.ArcadeShell.shouldLoadGrade6Bank({ grade: 3, skillIds: ['math_division'] }), false);
});

(async () => {
    let passed = 0;
    for (const t of tests) {
        await t.fn();
        passed++;
        console.log(`PASS: ${t.name}`);
    }
    console.log(`\ntest-shell OK: ${passed} tests passed.`);
})().catch((err) => {
    console.error(err);
    process.exit(1);
});
