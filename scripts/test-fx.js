'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');

function createSandbox(options = {}) {
    const store = new Map();
    const reducedMotion = Boolean(options.reducedMotion);
    const sandbox = {
        console,
        Date,
        Math,
        JSON,
        Set,
        Map,
        Array,
        Object,
        Number,
        String,
        Boolean,
        Error,
        TypeError,
        Promise,
        setTimeout,
        clearTimeout,
        localStorage: {
            getItem(k) { return store.has(k) ? store.get(k) : null; },
            setItem(k, v) { store.set(k, String(v)); },
            removeItem(k) { store.delete(k); },
            clear() { store.clear(); }
        },
        matchMedia(query) {
            return { matches: query.includes('prefers-reduced-motion') ? reducedMotion : false };
        }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    return sandbox;
}

function loadScript(sandbox, relPath) {
    const code = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
    vm.runInNewContext(code, sandbox, { filename: relPath });
}

// 1. Default profile graphicsMode follows OS prefers-reduced-motion when unset
{
    const sbRich = createSandbox({ reducedMotion: false });
    loadScript(sbRich, 'shared/profile.js');
    loadScript(sbRich, 'shared/fx.js');
    assert.strictEqual(sbRich.ArcadeProfile.getGraphicsMode(), 'rich', 'Default mode should be rich when OS reduced-motion is false');
    assert.strictEqual(sbRich.ArcadeFX.getMode(), 'rich');

    const sbPerf = createSandbox({ reducedMotion: true });
    loadScript(sbPerf, 'shared/profile.js');
    loadScript(sbPerf, 'shared/fx.js');
    assert.strictEqual(sbPerf.ArcadeProfile.getGraphicsMode(), 'performance', 'Default mode should be performance when OS reduced-motion is true');
    assert.strictEqual(sbPerf.ArcadeFX.getMode(), 'performance');
}

// 2. Explicit user override persists and overrides OS preference
{
    const sb = createSandbox({ reducedMotion: true });
    loadScript(sb, 'shared/profile.js');
    loadScript(sb, 'shared/fx.js');
    assert.strictEqual(sb.ArcadeFX.setMode('rich'), 'rich');
    assert.strictEqual(sb.ArcadeProfile.getGraphicsMode(), 'rich');
    const saved = sb.ArcadeProfile.loadProfile();
    assert.strictEqual(saved.settings.graphicsMode, 'rich');

    // Invalid values normalize back to null (auto-follow OS)
    assert.strictEqual(sb.ArcadeProfile.setGraphicsMode('ultra'), 'performance');
    assert.strictEqual(sb.ArcadeProfile.loadProfile().settings.graphicsMode, null);
}

// 2b. bindToggle custom labels (richLabel / perfLabel) alongside compact & default modes
{
    const sb = createSandbox({ reducedMotion: false });
    const makeBtn = () => {
        const classes = new Set();
        const attrs = new Map();
        const listeners = new Map();
        return {
            textContent: '',
            title: '',
            classList: {
                add(c) { classes.add(c); },
                toggle(c, force) { if (force) classes.add(c); else classes.delete(c); },
                contains(c) { return classes.has(c); }
            },
            setAttribute(k, v) { attrs.set(k, String(v)); },
            getAttribute(k) { return attrs.get(k); },
            addEventListener(type, fn) { listeners.set(type, fn); },
            click() { const fn = listeners.get('click'); if (fn) fn(); }
        };
    };
    sb.document = {
        documentElement: { dataset: {} },
        addEventListener() {},
        contains() { return true; },
        getElementById() { return null; }
    };
    loadScript(sb, 'shared/profile.js');
    loadScript(sb, 'shared/fx.js');

    const labeledBtn = makeBtn();
    const compactBtn = makeBtn();
    sb.ArcadeFX.bindToggle(labeledBtn, { richLabel: '✨ FX', perfLabel: '⚡ Low' });
    sb.ArcadeFX.bindToggle(compactBtn, { compact: true });

    assert.strictEqual(labeledBtn.textContent, '✨ FX', 'Labeled toggle should render richLabel in rich mode');
    assert.strictEqual(labeledBtn.getAttribute('aria-label'), 'Graphics: Rich');
    assert.strictEqual(compactBtn.textContent, '✨', 'Compact toggle must preserve icon-only label');

    labeledBtn.click();
    assert.strictEqual(labeledBtn.textContent, '⚡ Low', 'Labeled toggle should switch to perfLabel in performance mode');
    assert.strictEqual(labeledBtn.getAttribute('aria-label'), 'Graphics: Performance');
    assert.strictEqual(compactBtn.textContent, '⚡');
}

// 3. Particle cap & Performance mode suppression
{
    const sb = createSandbox({ reducedMotion: false });
    loadScript(sb, 'shared/profile.js');
    loadScript(sb, 'shared/fx.js');

    for (let i = 0; i < 15; i++) {
        sb.ArcadeFX.burst(100, 100, 'confetti');
    }
    const counts = sb.ArcadeFX.getCounts();
    assert.ok(counts.particles <= sb.ArcadeFX.LIMITS.particles, `Particles exceeded cap: ${counts.particles}`);
    assert.ok(counts.particles > 0, 'Burst should add particles in rich mode');

    // Switching to performance clears particles and suppresses new bursts
    sb.ArcadeFX.setMode('performance');
    assert.strictEqual(sb.ArcadeFX.getCounts().particles, 0, 'Switching to performance must clear active particles');
    assert.strictEqual(sb.ArcadeFX.burst(50, 50, 'confetti'), 0, 'Burst must be suppressed in performance mode');

    // Floating text still works in performance mode
    assert.strictEqual(sb.ArcadeFX.floatText(50, 50, '+10'), true);
    assert.strictEqual(sb.ArcadeFX.getCounts().floats, 1);

    // Clear resets all pools
    sb.ArcadeFX.clear();
    const afterClear = sb.ArcadeFX.getCounts();
    assert.strictEqual(afterClear.particles, 0);
    assert.strictEqual(afterClear.floats, 0);
    assert.strictEqual(afterClear.flights, 0);
}

// 4. Dual-flag pause: visibilitychange must not unpause a caller-paused session
{
    const sb = createSandbox({ reducedMotion: false });
    const docListeners = new Map();
    const rafCalls = [];
    const canceledRafs = [];
    let nextRafId = 1;

    sb.requestAnimationFrame = (fn) => {
        const id = nextRafId++;
        rafCalls.push({ id, fn });
        return id;
    };
    sb.cancelAnimationFrame = (id) => {
        canceledRafs.push(id);
    };
    sb.document = {
        hidden: false,
        documentElement: { dataset: {} },
        body: { appendChild() {}, contains() { return true; } },
        addEventListener(type, fn) {
            if (!docListeners.has(type)) docListeners.set(type, []);
            docListeners.get(type).push(fn);
        },
        removeEventListener() {},
        contains() { return true; },
        getElementById() { return null; },
        createElement() {
            return {
                id: '',
                className: '',
                style: {},
                children: [],
                setAttribute() {},
                appendChild(child) { this.children.push(child); },
                getContext() {
                    return {
                        setTransform() {},
                        clearRect() {},
                        beginPath() {},
                        arc() {},
                        fill() {},
                        strokeText() {},
                        fillText() {},
                        drawImage() {}
                    };
                },
                querySelectorAll() { return []; }
            };
        }
    };
    sb.innerWidth = 1280;
    sb.innerHeight = 720;
    sb.devicePixelRatio = 1;
    sb.performance = { now: () => 100 };

    loadScript(sb, 'shared/profile.js');
    loadScript(sb, 'shared/fx.js');

    const fireVisibility = (hidden) => {
        sb.document.hidden = hidden;
        const list = docListeners.get('visibilitychange') || [];
        list.forEach((fn) => fn());
    };

    sb.ArcadeFX.burst(100, 100, 'sparkle');
    assert.strictEqual(rafCalls.length, 1, 'Expected rAF scheduled after burst');

    // Caller pauses -> tab hides -> tab returns visible -> must remain paused
    sb.ArcadeFX.pause();
    assert.strictEqual(canceledRafs.length, 1, 'Expected rAF canceled on caller pause');

    fireVisibility(true);
    fireVisibility(false);
    assert.strictEqual(rafCalls.length, 1, 'visibilitychange must not resume rAF while caller-paused');

    // Explicit caller resume should restart rAF
    sb.ArcadeFX.resume();
    assert.strictEqual(rafCalls.length, 2, 'Caller resume should restart rAF once visible');

    // While running, tab hide pauses rAF and tab visible resumes it
    fireVisibility(true);
    assert.strictEqual(canceledRafs.length, 2, 'Tab hide should pause active rAF');
    fireVisibility(false);
    assert.strictEqual(rafCalls.length, 3, 'Tab visible should resume rAF when not caller-paused');
}

// 5. ArcadeShell FX lifecycle hooks symmetry (PLAT-10)
{
    const sb = createSandbox({ reducedMotion: false });
    const fxLog = [];
    const makeBtn = () => {
        const listeners = new Map();
        return {
            listeners,
            addEventListener(type, fn) { listeners.set(type, fn); },
            removeEventListener() {},
            click() {
                const fn = listeners.get('click');
                if (fn) fn({ currentTarget: { blur() {} } });
            }
        };
    };
    const hubBtn = makeBtn();
    sb.ArcadeFX = {
        clear() { fxLog.push('clear'); },
        resume() { fxLog.push('resume'); },
        pause() { fxLog.push('pause'); }
    };
    sb.ArcadeProfile = {
        loadProfile() { return {}; },
        getPracticeParam() { return false; }
    };
    sb.document = {
        addEventListener() {},
        removeEventListener() {},
        getElementById() { return null; }
    };
    sb.location = { search: '' };

    loadScript(sb, 'shared/game-shell.js');
    const shell = sb.ArcadeShell.create({
        gameId: 'fx-lifecycle-test',
        elements: { hubBtn }
    });

    shell.start();
    assert.deepStrictEqual(fxLog, ['clear', 'resume'], 'start() must clear stale FX before resuming');

    fxLog.length = 0;
    shell.pause();
    assert.deepStrictEqual(fxLog, ['pause'], 'pause() must pause ArcadeFX');

    fxLog.length = 0;
    shell.resume();
    assert.deepStrictEqual(fxLog, ['resume'], 'resume() must resume ArcadeFX');

    fxLog.length = 0;
    shell.restart();
    assert.deepStrictEqual(fxLog, ['clear', 'resume'], 'restart() must clear before resuming');

    fxLog.length = 0;
    shell.end({ score: 100 });
    assert.deepStrictEqual(fxLog, [], 'end() must preserve active victory bursts');

    fxLog.length = 0;
    shell.returnToMenu();
    assert.deepStrictEqual(fxLog, ['clear'], 'returnToMenu() must clear ArcadeFX');

    fxLog.length = 0;
    hubBtn.click();
    assert.deepStrictEqual(fxLog, ['clear'], 'hubBtn exit must clear ArcadeFX');
}

// 6. Static parity gate across all 16 FX-2 games (allowlist shrinks to 0)
const FX_ROLLOUT_ALLOWLIST = new Set([]);

const SKIP_GAMES = new Set([
    'spark-dash' // Shipped separately under SPEED-1; uses custom canvas FX + gfx-toggle
]);

const gamesDir = path.join(rootDir, 'games');
const gameSlugs = fs.readdirSync(gamesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !SKIP_GAMES.has(d.name))
    .map((d) => d.name)
    .sort();

const fxTriggerRe = /\b(?:ArcadeFX|FX)\.(?:burst|burstAtElement|floatText|floatAtElement|flyToTarget|react|ambientLayer)\s*\(/;
const bindToggleRe = /\b(?:ArcadeFX|FX)\.bindToggle\s*\(/;
const perfCssRe = /data-graphics\s*=\s*["']performance["']/;
const getModeRe = /\b(?:ArcadeFX|FX)\.getMode\s*\(/;

const parityFailures = [];
let checkedCount = 0;

for (const slug of gameSlugs) {
    if (FX_ROLLOUT_ALLOWLIST.has(slug)) continue;
    checkedCount++;
    const dir = path.join(gamesDir, slug);
    const htmlPath = path.join(dir, 'index.html');
    const jsPath = path.join(dir, 'game.js');
    const cssPath = path.join(dir, 'style.css');

    const html = fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf8') : '';
    const js = fs.existsSync(jsPath) ? fs.readFileSync(jsPath, 'utf8') : '';
    const css = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';

    const fxScriptIdx = html.indexOf('shared/fx.js');
    const gameScriptIdx = html.indexOf('src="game.js"') !== -1
        ? html.indexOf('src="game.js"')
        : html.indexOf('game.js');

    if (fxScriptIdx === -1) parityFailures.push(`${slug}: index.html missing shared/fx.js`);
    else if (gameScriptIdx !== -1 && fxScriptIdx > gameScriptIdx) parityFailures.push(`${slug}: shared/fx.js must load before game.js`);

    if (!html.includes('id="graphics-toggle"')) parityFailures.push(`${slug}: index.html missing id="graphics-toggle"`);
    if (!bindToggleRe.test(js)) parityFailures.push(`${slug}: game.js missing ArcadeFX.bindToggle(...)`);
    if (!fxTriggerRe.test(js)) parityFailures.push(`${slug}: game.js missing at least one ArcadeFX trigger call`);
    if (!perfCssRe.test(css) && !getModeRe.test(js)) {
        parityFailures.push(`${slug}: needs data-graphics="performance" rule in style.css or getMode() check in game.js`);
    }
}

assert.strictEqual(parityFailures.length, 0, `FX parity failures:\n  - ${parityFailures.join('\n  - ')}`);

console.log(`test-fx OK: runtime lifecycle invariants passed; ${checkedCount}/${gameSlugs.length} games verified (${FX_ROLLOUT_ALLOWLIST.size} allowlisted).`);
