'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');
const gameJsPath = path.join(rootDir, 'games', 'plane-game', 'game.js');
const gameHtmlPath = path.join(rootDir, 'games', 'plane-game', 'index.html');
const skillsPath = path.join(rootDir, 'shared', 'skills.js');
const profilePath = path.join(rootDir, 'shared', 'profile.js');
const shellPath = path.join(rootDir, 'shared', 'game-shell.js');
const audioPath = path.join(rootDir, 'shared', 'audio.js');
const elaWordsPath = path.join(rootDir, 'db', 'ela-words.js');

const gameCode = fs.readFileSync(gameJsPath, 'utf8');
const gameHtml = fs.readFileSync(gameHtmlPath, 'utf8');

function createClassList() {
    const set = new Set();
    return {
        add(...names) { names.forEach((n) => { if (n) set.add(n); }); },
        remove(...names) { names.forEach((n) => set.delete(n)); },
        contains(n) { return set.has(n); },
        toggle(n, force) {
            if (force === true) { set.add(n); return true; }
            if (force === false) { set.delete(n); return false; }
            if (set.has(n)) { set.delete(n); return false; }
            set.add(n);
            return true;
        },
        toArray() { return Array.from(set); }
    };
}

function createFakeElement(tag = 'div', id = '') {
    const listeners = new Map();
    const classList = createClassList();
    const styleProps = new Map();
    const style = new Proxy({
        setProperty(k, v) { styleProps.set(k, String(v)); },
        getPropertyValue(k) { return styleProps.get(k) || ''; }
    }, {
        get(target, prop) {
            if (prop in target) return target[prop];
            return styleProps.get(String(prop)) || '';
        },
        set(target, prop, value) {
            styleProps.set(String(prop), String(value));
            return true;
        }
    });

    const el = {
        tagName: String(tag).toUpperCase(),
        id,
        className: '',
        innerText: '',
        textContent: '',
        value: '',
        dataset: {},
        style,
        classList,
        children: [],
        offsetWidth: 100,
        parentNode: null,
        _innerHTML: '',
        addEventListener(type, fn) {
            if (!listeners.has(type)) listeners.set(type, []);
            listeners.get(type).push(fn);
        },
        removeEventListener(type, fn) {
            if (!listeners.has(type)) return;
            listeners.set(type, listeners.get(type).filter((f) => f !== fn));
        },
        dispatchEvent(evt) {
            const list = listeners.get(evt.type) || [];
            list.forEach((fn) => fn(evt));
        },
        click() {
            this.dispatchEvent({ type: 'click', target: this, preventDefault() {} });
        },
        appendChild(child) {
            if (child && typeof child === 'object') {
                child.parentNode = this;
                this.children.push(child);
            }
            return child;
        },
        remove() {
            if (this.parentNode && Array.isArray(this.parentNode.children)) {
                this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
            }
            this.parentNode = null;
        },
        querySelector() {
            return createFakeElement('span');
        },
        querySelectorAll(selector) {
            if (selector === '.word-text-wrapper span') {
                if (!this._letterSpans) {
                    const matches = Array.from(this._innerHTML.matchAll(/<span class="untyped">([a-zA-Z])<\/span>/g));
                    this._letterSpans = matches.map((m) => {
                        const s = createFakeElement('span');
                        s.textContent = m[1];
                        s.className = 'untyped';
                        return s;
                    });
                }
                return this._letterSpans;
            }
            return [];
        },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600 };
        },
        setAttribute() {},
        getAttribute() { return null; },
        focus() {},
        blur() {}
    };

    Object.defineProperty(el, 'innerHTML', {
        get() { return this._innerHTML; },
        set(val) {
            this._innerHTML = String(val);
            if (this._innerHTML === '') {
                this.children = [];
            }
        }
    });

    return el;
}

function runTest(name, fn) {
    fn();
    console.log(`PASS: ${name}`);
}

// 1. Static parity & timer hygiene checks
runTest('plane-game uses ArcadeShell managed timers with zero raw setTimeout/setInterval', () => {
    const codeNoComments = gameCode
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '');
    const rawTimeoutRe = /(?<![.\w$])setTimeout\s*\(/g;
    const rawIntervalRe = /(?<![.\w$])setInterval\s*\(/g;
    const rawClearTimeoutRe = /(?<![.\w$])clearTimeout\s*\(/g;
    const rawClearIntervalRe = /(?<![.\w$])clearInterval\s*\(/g;

    assert.deepStrictEqual(codeNoComments.match(rawTimeoutRe) || [], [], 'raw setTimeout found in games/plane-game/game.js');
    assert.deepStrictEqual(codeNoComments.match(rawIntervalRe) || [], [], 'raw setInterval found in games/plane-game/game.js');
    assert.deepStrictEqual(codeNoComments.match(rawClearTimeoutRe) || [], [], 'raw clearTimeout found in games/plane-game/game.js');
    assert.deepStrictEqual(codeNoComments.match(rawClearIntervalRe) || [], [], 'raw clearInterval found in games/plane-game/game.js');

    assert.ok(/\bshell\.setTimeout\s*\(/.test(gameCode), 'expected shell.setTimeout usage');
    assert.ok(/\bshell\.setInterval\s*\(/.test(gameCode), 'expected shell.setInterval usage');
    assert.ok(/\bshell\.clearTimer\s*\(/.test(gameCode), 'expected shell.clearTimer usage');
});

runTest('plane-game wires canonical ela_typing_spelling telemetry and required scripts', () => {
    assert.ok(gameCode.includes("isSkillFastTracked('ela_typing_spelling'"), 'expected fast-track check for ela_typing_spelling');
    assert.ok(/ela_typing_spelling\s*:\s*\{\s*correct\s*:/.test(gameCode), 'expected skillBreakdown for ela_typing_spelling');
    assert.ok(gameCode.includes('ArcadeProfile.recordSession('), 'expected ArcadeProfile.recordSession call');
    assert.ok(gameCode.includes('renderFarmRewardBar'), 'expected renderFarmRewardBar call');
    assert.ok(gameCode.includes('stopSpeech'), 'expected stopSpeech cleanup');
    assert.ok(!/\blocalStorage\b/.test(gameCode), 'direct localStorage forbidden in game.js');
    assert.ok(!/\blocalStorage\b/.test(gameHtml), 'direct localStorage forbidden in index.html');
    for (const req of ['shared/game-shell.js', 'shared/profile.js', 'shared/skills.js', 'db/ela-words.js', 'game.js']) {
        assert.ok(gameHtml.includes(req), `games/plane-game/index.html missing ${req}`);
    }
});

// 2. Runtime VM smoke test: start -> spawn -> pause (clears all timers) -> resume -> returnToMenu (clears all timers)
runTest('plane-game lifecycle manages timers cleanly across start, pause, resume, and returnToMenu', () => {
    const store = new Map();
    const localStorage = {
        getItem(k) { return store.has(k) ? store.get(k) : null; },
        setItem(k, v) { store.set(k, String(v)); },
        removeItem(k) { store.delete(k); },
        clear() { store.clear(); }
    };

    const elements = new Map();
    function getOrCreate(id, tag = 'div') {
        if (!elements.has(id)) elements.set(id, createFakeElement(tag, id));
        return elements.get(id);
    }

    const ids = [
        'game-area', 'words-container', 'lasers-container', 'explosions-container',
        'player-plane', 'player-shield', 'score-val', 'stage-val', 'wave-val',
        'stage-banner', 'wpm-val', 'acc-val', 'emp-hud', 'lives-container',
        'combo-hud', 'combo-val', 'mult-val', 'enemy-boss', 'boss-name-label',
        'boss-health-bar', 'boss-charge-container', 'boss-charge-bar',
        'start-screen', 'game-over-screen', 'pause-screen', 'vocab-select',
        'difficulty-select', 'custom-words-panel', 'custom-words-input',
        'sector-best-banner', 'start-btn', 'restart-btn', 'practice-missed-btn',
        'gameover-menu-btn', 'pause-menu-btn', 'gameover-title', 'gameover-subtitle',
        'victory-choice-screen', 'resume-btn', 'hud-pause-btn', 'endless-continue-btn',
        'victory-finish-btn', 'voice-toggle', 'bgm-toggle', 'sound-toggle',
        'fast-track-hud-badge', 'final-score-val', 'final-wpm-val', 'final-acc-val',
        'final-stage-val', 'final-wave-val', 'new-record-badge', 'practice-words-container'
    ];
    ids.forEach((id) => getOrCreate(id));
    getOrCreate('vocab-select', 'select').value = 'grade3';
    getOrCreate('difficulty-select', 'select').value = 'normal';
    getOrCreate('start-screen').classList.add('active');
    getOrCreate('game-area').clientHeight = 600;

    const hearts = [createFakeElement('span'), createFakeElement('span'), createFakeElement('span')];
    hearts.forEach((h) => h.classList.add('active'));
    getOrCreate('lives-container').querySelectorAll = () => hearts;

    let nextTimerId = 1;
    const activeTimeouts = new Map();
    const activeIntervals = new Map();
    const activeRafs = new Map();
    const windowListeners = new Map();
    const docListeners = new Map();

    const document = {
        getElementById: (id) => getOrCreate(id),
        createElement: (tag) => createFakeElement(tag),
        querySelector: () => createFakeElement('a'),
        querySelectorAll: () => [],
        addEventListener(type, fn) {
            if (!docListeners.has(type)) docListeners.set(type, []);
            docListeners.get(type).push(fn);
        },
        removeEventListener() {}
    };

    const sandbox = {
        console,
        Math,
        Date,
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
        RegExp,
        URLSearchParams,
        Promise,
        localStorage,
        document,
        location: { search: '?grade=3', protocol: 'file:' },
        performance: { now: () => 1000 },
        AudioContext: undefined,
        webkitAudioContext: undefined,
        addEventListener(type, fn) {
            if (!windowListeners.has(type)) windowListeners.set(type, []);
            windowListeners.get(type).push(fn);
        },
        removeEventListener() {},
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
            activeRafs.set(id, fn);
            return id;
        },
        cancelAnimationFrame(id) {
            activeRafs.delete(id);
        }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;

    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(skillsPath, 'utf8'), sandbox, { filename: 'shared/skills.js' });
    vm.runInContext(fs.readFileSync(profilePath, 'utf8'), sandbox, { filename: 'shared/profile.js' });
    vm.runInContext(fs.readFileSync(audioPath, 'utf8'), sandbox, { filename: 'shared/audio.js' });
    vm.runInContext(fs.readFileSync(shellPath, 'utf8'), sandbox, { filename: 'shared/game-shell.js' });
    vm.runInContext(fs.readFileSync(elaWordsPath, 'utf8'), sandbox, { filename: 'db/ela-words.js' });

    // Verify zero skillStats before plane-game itself runs
    assert.strictEqual(
        sandbox.ArcadeProfile.loadProfile().skillStats && sandbox.ArcadeProfile.loadProfile().skillStats.ela_typing_spelling,
        undefined,
        'expected clean initial profile before plane-game session'
    );

    // Load plane-game
    vm.runInContext(gameCode, sandbox, { filename: 'games/plane-game/game.js' });

    // Drain 0ms audio initialization timeouts scheduled by shared/audio.js
    for (const [id, entry] of Array.from(activeTimeouts.entries())) {
        if (entry.ms === 0) {
            activeTimeouts.delete(id);
            entry.fn();
        }
    }

    // Start mission
    getOrCreate('start-btn').click();
    assert.ok(activeIntervals.size >= 1, 'expected spawn interval scheduled via shell.setInterval on start');
    assert.ok(getOrCreate('words-container').children.length >= 1, 'expected initial word spawned on start');

    // Type the spawned word via window keydown events (extract letters from innerHTML)
    const firstWordEl = getOrCreate('words-container').children[0];
    const spanMatches = Array.from(firstWordEl.innerHTML.matchAll(/<span class="untyped">([a-zA-Z])<\/span>/g));
    assert.ok(spanMatches.length >= 2, 'expected spawned word letter spans');
    const keyListeners = windowListeners.get('keydown') || [];
    assert.ok(keyListeners.length >= 1, 'expected window keydown listener registered');
    for (const m of spanMatches) {
        const ch = m[1];
        const evt = { key: ch, ctrlKey: false, metaKey: false, altKey: false, preventDefault() {} };
        keyListeners.forEach((fn) => fn(evt));
    }
    assert.ok(Number(getOrCreate('score-val').innerText) > 0, 'expected score > 0 after typing full word');

    // Pause clears ALL managed timers + RAF
    getOrCreate('hud-pause-btn').click();
    assert.strictEqual(activeIntervals.size, 0, 'expected 0 active intervals after pause');
    assert.strictEqual(activeTimeouts.size, 0, 'expected 0 active timeouts after pause');
    assert.strictEqual(activeRafs.size, 0, 'expected 0 active RAFs after pause');

    // Resume restarts spawner
    getOrCreate('resume-btn').click();
    assert.ok(activeIntervals.size >= 1, 'expected spawn interval restored on resume');

    // Spawn debris words and advance gameLoop frames past bottom edge to trigger real endGame()
    const spawnEntry = Array.from(activeIntervals.values())[0];
    for (let i = 0; i < 6; i++) spawnEntry.fn();
    let frameNow = 2000;
    for (let tick = 0; tick < 800 && !getOrCreate('game-over-screen').classList.contains('active'); tick++) {
        frameNow += 50;
        const rafs = Array.from(activeRafs.entries());
        activeRafs.clear();
        rafs.forEach(([, fn]) => fn(frameNow));
    }
    assert.ok(getOrCreate('game-over-screen').classList.contains('active'), 'expected game-over screen after debris hits');
    const prof = sandbox.ArcadeProfile.loadProfile();
    assert.ok(prof.skillStats && prof.skillStats.ela_typing_spelling, 'expected plane-game endGame() to record ela_typing_spelling');
    assert.strictEqual(prof.skillStats.ela_typing_spelling.total, spanMatches.length, 'expected total typed letters recorded');
    assert.strictEqual(prof.skillStats.ela_typing_spelling.correct, spanMatches.length, 'expected correct typed letters recorded');

    // Return to menu clears ALL managed timers + RAF + words
    getOrCreate('gameover-menu-btn').click();
    assert.strictEqual(activeIntervals.size, 0, 'expected 0 active intervals after returnToMenu');
    assert.strictEqual(activeTimeouts.size, 0, 'expected 0 active timeouts after returnToMenu');
    assert.strictEqual(activeRafs.size, 0, 'expected 0 active RAFs after returnToMenu');
    assert.strictEqual(getOrCreate('words-container').children.length, 0, 'expected words cleared on returnToMenu');
});

console.log('test-plane-game OK');
