(function (global) {
    'use strict';

    const LIMITS = Object.freeze({
        particles: 160,
        floats: 24,
        flights: 24
    });

    const PRESETS = Object.freeze({
        sparkle:  { colors: ['#fbbf24', '#fef08a', '#38bdf8', '#ffffff'], count: 16, speed: 120, gravity: 180, life: 0.55 },
        confetti: { colors: ['#f43f5e', '#fbbf24', '#34d399', '#38bdf8', '#a855f7'], count: 28, speed: 165, gravity: 240, life: 0.85 },
        harvest:  { colors: ['#fbbf24', '#34d399', '#fef08a', '#f97316'], count: 16, speed: 130, gravity: 240, life: 0.62 },
        water:    { colors: ['#38bdf8', '#7dd3fc', '#e0f2fe', '#0284c7'], count: 14, speed: 110, gravity: 300, life: 0.52 },
        plant:    { colors: ['#86efac', '#b9824e', '#4ade80', '#d97706'], count: 12, speed: 95,  gravity: 260, life: 0.48 },
        star:     { colors: ['#ffeb3b', '#fde047', '#38bdf8', '#f472b6'], count: 20, speed: 145, gravity: 190, life: 0.68 },
        dust:     { colors: ['#d6c3a5', '#e7d7be', '#b89f7d'], count: 10, speed: 75,  gravity: 140, life: 0.42 }
    });

    const VALID_REACTIONS = new Set(['pop', 'shake', 'glow', 'wobble', 'squish', 'hud-bump']);
    const PERF_SKIP_REACTIONS = new Set(['shake', 'wobble']);

    let canvas = null;
    let ctx = null;
    let rafId = null;
    let lastTime = 0;
    let pausedByCaller = false;
    let pausedByVisibility = false;
    let fallbackMode = null;

    function isPaused() {
        return pausedByCaller || pausedByVisibility;
    }

    const particles = [];
    const floats = [];
    const flights = [];
    const modeListeners = new Set();
    const boundToggles = new Set();
    const ambientHandles = new Set();
    const spriteCache = new Map();

    function hasDom() {
        return typeof document !== 'undefined' && Boolean(document.documentElement);
    }

    function prefersReducedMotion() {
        try {
            return Boolean(
                global && typeof global.matchMedia === 'function' &&
                global.matchMedia('(prefers-reduced-motion: reduce)').matches
            );
        } catch (_err) {
            return false;
        }
    }

    function getMode() {
        if (global.ArcadeProfile && typeof global.ArcadeProfile.getGraphicsMode === 'function') {
            return global.ArcadeProfile.getGraphicsMode();
        }
        if (fallbackMode === 'rich' || fallbackMode === 'performance') {
            return fallbackMode;
        }
        return prefersReducedMotion() ? 'performance' : 'rich';
    }

    function syncDocument() {
        const mode = getMode();
        if (hasDom()) {
            document.documentElement.dataset.graphics = mode;
        }
        syncToggleButtons(mode);
        return mode;
    }

    function syncToggleButtons(mode) {
        const effective = mode || getMode();
        const isRich = effective === 'rich';
        for (const entry of boundToggles) {
            const btn = entry.btn;
            if (!btn || (hasDom() && !document.contains(btn))) {
                boundToggles.delete(entry);
                continue;
            }
            btn.classList.toggle('is-rich', isRich);
            btn.classList.toggle('is-performance', !isRich);
            btn.setAttribute('aria-pressed', isRich ? 'true' : 'false');
            btn.title = isRich
                ? 'Graphics Mode: Rich (click for Performance mode)'
                : 'Graphics Mode: Performance (click for Rich mode)';
            if (entry.richLabel || entry.perfLabel) {
                btn.textContent = isRich ? (entry.richLabel || '✨ FX') : (entry.perfLabel || '⚡ Low');
                btn.setAttribute('aria-label', isRich ? 'Graphics: Rich' : 'Graphics: Performance');
            } else if (entry.compact) {
                btn.textContent = isRich ? '✨' : '⚡';
                btn.setAttribute('aria-label', isRich ? 'Graphics: Rich' : 'Graphics: Performance');
            } else {
                btn.textContent = isRich ? '✨ FX: Rich' : '⚡ FX: Perf';
            }
        }
    }

    function setMode(mode) {
        const normalized = (mode === 'rich' || mode === 'performance') ? mode : null;
        let effective;
        if (global.ArcadeProfile && typeof global.ArcadeProfile.setGraphicsMode === 'function') {
            effective = global.ArcadeProfile.setGraphicsMode(normalized);
        } else {
            fallbackMode = normalized;
            effective = getMode();
        }
        syncDocument();
        if (effective === 'performance') {
            particles.length = 0;
            // Complete any in-flight reward callbacks immediately so counters never miss a payout
            while (flights.length > 0) {
                const fl = flights.shift();
                if (fl && typeof fl.onArrive === 'function') {
                    try { fl.onArrive(); } catch (_err) {}
                }
            }
        }
        for (const handle of ambientHandles) {
            if (handle && typeof handle.sync === 'function') handle.sync(effective);
        }
        for (const fn of modeListeners) {
            try { fn(effective); } catch (_err) {}
        }
        return effective;
    }

    function toggleMode() {
        return setMode(getMode() === 'rich' ? 'performance' : 'rich');
    }

    function onModeChange(fn) {
        if (typeof fn !== 'function') return function () {};
        modeListeners.add(fn);
        return function () {
            modeListeners.delete(fn);
        };
    }

    function resolveEl(elOrId) {
        if (!hasDom()) return null;
        if (!elOrId) return null;
        if (typeof elOrId === 'string') return document.getElementById(elOrId);
        return elOrId;
    }

    function bindToggle(btnOrId, opts = {}) {
        const btn = resolveEl(btnOrId);
        if (!btn) return null;
        for (const existing of boundToggles) {
            if (existing.btn === btn) {
                syncToggleButtons(getMode());
                return btn;
            }
        }
        const entry = {
            btn,
            compact: Boolean(opts && opts.compact),
            richLabel: typeof (opts && opts.richLabel) === 'string' ? opts.richLabel : null,
            perfLabel: typeof (opts && opts.perfLabel) === 'string' ? opts.perfLabel : null
        };
        boundToggles.add(entry);
        btn.classList.add('fx-toggle-btn');
        btn.addEventListener('click', () => {
            toggleMode();
        });
        syncDocument();
        return btn;
    }

    function ensureCanvas() {
        if (!hasDom() || !document.body) return null;
        if (canvas && document.contains(canvas)) return canvas;
        canvas = document.createElement('canvas');
        canvas.id = 'arcade-fx-overlay';
        canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9000;';
        document.body.appendChild(canvas);
        ctx = canvas.getContext('2d');
        resizeCanvas();
        return canvas;
    }

    function resizeCanvas() {
        if (!canvas || !ctx || typeof window === 'undefined') return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, window.innerWidth || 1);
        const h = Math.max(1, window.innerHeight || 1);
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function getSprite(src) {
        if (!src || typeof Image === 'undefined') return null;
        if (spriteCache.has(src)) return spriteCache.get(src);
        const img = new Image();
        img.src = src;
        spriteCache.set(src, img);
        return img;
    }

    function centerOf(target) {
        if (!target) return null;
        if (typeof target.x === 'number' && typeof target.y === 'number') {
            return { x: target.x, y: target.y };
        }
        const el = resolveEl(target);
        if (!el || typeof el.getBoundingClientRect !== 'function') return null;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return null;
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }

    function ensureLoop() {
        if (isPaused() || rafId !== null || typeof requestAnimationFrame !== 'function') return;
        if (particles.length === 0 && floats.length === 0 && flights.length === 0) return;
        lastTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
        if (rafId !== null && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(rafId);
        }
        rafId = null;
    }

    function tick(now) {
        rafId = null;
        if (isPaused()) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        if (!ctx || !canvas) {
            particles.length = 0;
            floats.length = 0;
            flights.length = 0;
            return;
        }

        const w = window.innerWidth || canvas.width;
        const h = window.innerHeight || canvas.height;
        ctx.clearRect(0, 0, w, h);

        // 1. Particles
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life += dt;
            if (p.life >= p.maxLife) {
                particles.splice(i, 1);
                continue;
            }
            p.vy += p.gravity * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            const alpha = Math.max(0, 1 - p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 2. Flying reward icons
        for (let i = flights.length - 1; i >= 0; i--) {
            const fl = flights[i];
            fl.t += dt / fl.duration;
            if (fl.t < 0) continue;
            if (fl.t >= 1) {
                flights.splice(i, 1);
                if (fl.toEl) react(fl.toEl, 'hud-bump');
                if (typeof fl.onArrive === 'function') {
                    try { fl.onArrive(); } catch (_err) {}
                }
                continue;
            }
            const u = 1 - fl.t;
            const x = u * u * fl.startX + 2 * u * fl.t * fl.ctrlX + fl.t * fl.t * fl.targetX;
            const y = u * u * fl.startY + 2 * u * fl.t * fl.ctrlY + fl.t * fl.t * fl.targetY;
            const img = fl.iconSrc ? getSprite(fl.iconSrc) : null;
            if (img && img.complete && img.naturalWidth > 0) {
                ctx.drawImage(img, x - 12, y - 12, 24, 24);
            } else {
                ctx.font = '700 18px Fredoka, system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(fl.icon || '⭐', x, y);
            }
        }

        // 3. Floating reward/score text
        ctx.font = '700 17px Fredoka, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = floats.length - 1; i >= 0; i--) {
            const ft = floats[i];
            ft.life += dt;
            if (ft.life >= ft.maxLife) {
                floats.splice(i, 1);
                continue;
            }
            const progress = ft.life / ft.maxLife;
            const y = ft.y - progress * 38;
            ctx.globalAlpha = Math.max(0, 1 - progress);
            ctx.lineWidth = 4;
            ctx.strokeStyle = ft.stroke || 'rgba(15, 23, 42, 0.78)';
            ctx.strokeText(ft.text, ft.x, y);
            ctx.fillStyle = ft.color || '#fef08a';
            ctx.fillText(ft.text, ft.x, y);
        }
        ctx.globalAlpha = 1;

        if (particles.length > 0 || floats.length > 0 || flights.length > 0) {
            rafId = requestAnimationFrame(tick);
        }
    }

    function burst(x, y, preset = 'sparkle', opts = {}) {
        if (getMode() !== 'rich') return 0;
        if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
        if (hasDom()) ensureCanvas();
        const cfg = PRESETS[preset] || PRESETS.sparkle;
        const count = Math.max(1, Math.min(40, Number(opts.count) || cfg.count));
        const colors = Array.isArray(opts.colors) && opts.colors.length ? opts.colors : cfg.colors;
        for (let i = 0; i < count; i++) {
            if (particles.length >= LIMITS.particles) particles.shift();
            const angle = Math.random() * Math.PI * 2;
            const speed = (cfg.speed * 0.45) + Math.random() * (cfg.speed * 0.85);
            particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - (cfg.speed * 0.45),
                gravity: cfg.gravity,
                size: 2.8 + Math.random() * 3.8,
                color: colors[i % colors.length],
                life: 0,
                maxLife: cfg.life * (0.75 + Math.random() * 0.45)
            });
        }
        ensureLoop();
        return count;
    }

    function burstAtElement(elOrId, preset = 'sparkle', opts = {}) {
        const pt = centerOf(elOrId);
        if (!pt) return 0;
        return burst(pt.x, pt.y, preset, opts);
    }

    function floatText(x, y, text, opts = {}) {
        if (!text || !Number.isFinite(x) || !Number.isFinite(y)) return false;
        if (hasDom()) ensureCanvas();
        if (floats.length >= LIMITS.floats) floats.shift();
        floats.push({
            x,
            y,
            text: String(text),
            color: opts.color || '#fef08a',
            stroke: opts.stroke || 'rgba(15, 23, 42, 0.82)',
            life: 0,
            maxLife: Number(opts.duration) || 0.85
        });
        ensureLoop();
        return true;
    }

    function floatAtElement(elOrId, text, opts = {}) {
        const pt = centerOf(elOrId);
        if (!pt) return false;
        return floatText(pt.x, pt.y - 12, text, opts);
    }

    function flyToTarget(fromElOrPt, toElOrPt, opts = {}) {
        const onArrive = typeof opts.onArrive === 'function' ? opts.onArrive : null;
        const toEl = resolveEl(toElOrPt);
        if (getMode() !== 'rich') {
            if (toEl) react(toEl, 'hud-bump');
            if (onArrive) {
                try { onArrive(); } catch (_err) {}
            }
            return 0;
        }
        const fromPt = centerOf(fromElOrPt);
        const toPt = centerOf(toElOrPt);
        if (!fromPt || !toPt) {
            if (onArrive) {
                try { onArrive(); } catch (_err) {}
            }
            return 0;
        }
        if (hasDom()) ensureCanvas();
        const count = Math.max(1, Math.min(6, Number(opts.count) || 3));
        const duration = Number(opts.duration) || 0.56;
        for (let i = 0; i < count; i++) {
            if (flights.length >= LIMITS.flights) flights.shift();
            flights.push({
                startX: fromPt.x + (Math.random() - 0.5) * 18,
                startY: fromPt.y + (Math.random() - 0.5) * 12,
                ctrlX: (fromPt.x + toPt.x) * 0.5 + (Math.random() - 0.5) * 90,
                ctrlY: Math.min(fromPt.y, toPt.y) - 64 - Math.random() * 36,
                targetX: toPt.x,
                targetY: toPt.y,
                t: -i * 0.08,
                duration,
                icon: opts.icon || '⭐',
                iconSrc: opts.iconSrc || null,
                toEl,
                onArrive: i === count - 1 ? onArrive : null
            });
        }
        ensureLoop();
        return count;
    }

    function react(elOrId, type = 'pop') {
        const el = resolveEl(elOrId);
        if (!el || !VALID_REACTIONS.has(type)) return false;
        if (getMode() !== 'rich' && PERF_SKIP_REACTIONS.has(type)) return false;
        const cls = 'fx-' + type;
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
        const cleanup = () => {
            el.classList.remove(cls);
            el.removeEventListener('animationend', cleanup);
        };
        el.addEventListener('animationend', cleanup, { once: true });
        setTimeout(cleanup, 550);
        return true;
    }

    function ambientLayer(containerOrId, preset = 'stars') {
        const container = resolveEl(containerOrId);
        if (!container || !hasDom()) {
            return { destroy() {} };
        }
        const layer = document.createElement('div');
        layer.className = 'fx-ambient-layer fx-ambient-' + preset;
        layer.setAttribute('aria-hidden', 'true');
        const count = preset === 'clouds' ? 3 : 8;
        for (let i = 0; i < count; i++) {
            const dot = document.createElement('span');
            dot.className = 'fx-ambient-item';
            dot.style.left = ((i * 19 + 7) % 92) + '%';
            dot.style.top = ((i * 23 + 9) % 80) + '%';
            dot.style.animationDelay = (-i * 1.4).toFixed(1) + 's';
            layer.appendChild(dot);
        }
        container.appendChild(layer);
        const handle = {
            layer,
            sync(mode) {
                layer.hidden = mode !== 'rich';
                layer.style.animationPlayState = isPaused() ? 'paused' : '';
                const items = layer.querySelectorAll ? layer.querySelectorAll('.fx-ambient-item') : [];
                for (let i = 0; i < items.length; i++) {
                    items[i].style.animationPlayState = isPaused() ? 'paused' : '';
                }
            },
            destroy() {
                ambientHandles.delete(handle);
                if (layer.parentNode) layer.parentNode.removeChild(layer);
            }
        };
        handle.sync(getMode());
        ambientHandles.add(handle);
        return handle;
    }

    function syncAmbientPause() {
        const mode = getMode();
        for (const handle of ambientHandles) {
            if (handle && typeof handle.sync === 'function') {
                handle.sync(mode);
            }
        }
    }

    function pause() {
        pausedByCaller = true;
        stopLoop();
        syncAmbientPause();
    }

    function resume() {
        pausedByCaller = false;
        if (isPaused()) return;
        syncAmbientPause();
        ensureLoop();
    }

    function clear() {
        particles.length = 0;
        floats.length = 0;
        while (flights.length > 0) {
            const fl = flights.shift();
            if (fl && typeof fl.onArrive === 'function') {
                try { fl.onArrive(); } catch (_err) {}
            }
        }
        stopLoop();
        if (ctx && canvas) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }

    function getCounts() {
        return {
            particles: particles.length,
            floats: floats.length,
            flights: flights.length
        };
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('resize', resizeCanvas);
    }
    if (hasDom()) {
        document.addEventListener('visibilitychange', () => {
            pausedByVisibility = Boolean(document.hidden);
            if (isPaused()) {
                stopLoop();
                syncAmbientPause();
            } else {
                syncAmbientPause();
                ensureLoop();
            }
        });
        syncDocument();
    }

    global.ArcadeFX = {
        LIMITS,
        getMode,
        setMode,
        toggleMode,
        syncDocument,
        onModeChange,
        bindToggle,
        burst,
        burstAtElement,
        floatText,
        floatAtElement,
        flyToTarget,
        react,
        ambientLayer,
        pause,
        resume,
        clear,
        getCounts
    };
})(typeof window !== 'undefined' ? window : globalThis);
