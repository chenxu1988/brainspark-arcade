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

console.log('test-fx OK: graphicsMode defaults, overrides, caps, and clear invariants passed.');
