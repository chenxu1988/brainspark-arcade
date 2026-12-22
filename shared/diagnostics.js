(function (global) {
    'use strict';

    const SESSION_STORAGE_KEY = 'arcadeDiagSessionId';
    const BUILD_ID = 'v2.2-diag';
    const ENDPOINT = '/api/diagnostics';
    const MAX_BREADCRUMBS = 50;
    const MAX_BATCH_EVENTS = 20;
    const MAX_PAYLOAD_BYTES = 16384;
    const FLUSH_INTERVAL_MS = 30000;
    const MAX_NOTE_LENGTH = 280;
    const MAX_STACK_LENGTH = 600;
    const ALLOWED_TYPES = new Set(['error', 'funnel', 'runtime', 'sync', 'farm']);
    const FORBIDDEN_KEYS = new Set([
        'name',
        'studentname',
        'playername',
        'username',
        'email',
        'emailhash',
        'profileid',
        'adultid',
        'token',
        'devicetoken',
        'studenttoken',
        'cookie',
        'authorization',
        'password',
        'pin',
        'phone',
        'ip'
    ]);
    const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

    const breadcrumbs = [];
    const queue = [];
    let sessionId = null;
    let activeGameId = 'hub';
    let flushTimer = null;
    let flushing = false;
    let fpsRafId = null;
    let fpsLastTs = 0;
    let fpsSlowStreak = 0;
    let fpsEmittedForRun = false;
    let modalEl = null;
    let modalOpen = false;
    let modalEscapeHandler = null;
    let initialized = false;

    function isHttpOrigin() {
        try {
            const proto = global.location && global.location.protocol;
            return proto === 'http:' || proto === 'https:';
        } catch {
            return false;
        }
    }

    function generateSessionId() {
        try {
            if (global.crypto && typeof global.crypto.randomUUID === 'function') {
                return global.crypto.randomUUID();
            }
            if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
                const bytes = new Uint8Array(16);
                global.crypto.getRandomValues(bytes);
                return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
            }
        } catch {}
        return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    }

    function getSessionId() {
        if (sessionId) return sessionId;
        try {
            if (global.sessionStorage && typeof global.sessionStorage.getItem === 'function') {
                const existing = global.sessionStorage.getItem(SESSION_STORAGE_KEY);
                if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) {
                    sessionId = existing;
                    return sessionId;
                }
                sessionId = generateSessionId();
                global.sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
                return sessionId;
            }
        } catch {}
        sessionId = generateSessionId();
        return sessionId;
    }

    function redactText(raw, maxLen = MAX_STACK_LENGTH) {
        if (raw === null || raw === undefined) return '';
        const str = String(raw).replace(EMAIL_RE, '[redacted-email]');
        return str.length > maxLen ? `${str.slice(0, maxLen)}…` : str;
    }

    function sanitizeData(value, depth = 0) {
        if (depth > 4) return '[truncated]';
        if (value === null || value === undefined) return null;
        if (typeof value === 'boolean') return value;
        if (typeof value === 'number') return Number.isFinite(value) ? value : null;
        if (typeof value === 'string') return redactText(value, MAX_STACK_LENGTH);
        if (Array.isArray(value)) {
            return value.slice(0, 30).map((item) => sanitizeData(item, depth + 1));
        }
        if (typeof value === 'object') {
            const out = {};
            const keys = Object.keys(value).slice(0, 30);
            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
                if (FORBIDDEN_KEYS.has(normalized)) continue;
                out[key.slice(0, 64)] = sanitizeData(value[key], depth + 1);
            }
            return out;
        }
        return null;
    }

    function detectCoarseBrowser(ua) {
        const s = String(ua || '').toLowerCase();
        if (s.includes('edg/')) return 'edge';
        if (s.includes('firefox/')) return 'firefox';
        if (s.includes('chrome/') || s.includes('crios/')) return 'chrome';
        if (s.includes('safari/')) return 'safari';
        return 'other';
    }

    function detectCoarseOs(ua) {
        const s = String(ua || '').toLowerCase();
        if (s.includes('cros')) return 'chromeos';
        if (s.includes('iphone') || s.includes('ipad') || s.includes('ipod')) return 'ios';
        if (s.includes('android')) return 'android';
        if (s.includes('windows')) return 'windows';
        if (s.includes('mac os') || s.includes('macintosh')) return 'macos';
        if (s.includes('linux')) return 'linux';
        return 'other';
    }

    function getDeviceContext() {
        const nav = global.navigator || {};
        const ua = nav.userAgent || '';
        const touch = Boolean(
            (nav.maxTouchPoints && nav.maxTouchPoints > 0) ||
            ('ontouchstart' in global)
        );
        let graphicsMode = 'unknown';
        try {
            if (global.ArcadeProfile && typeof global.ArcadeProfile.getGraphicsMode === 'function') {
                graphicsMode = String(global.ArcadeProfile.getGraphicsMode() || 'unknown');
            }
        } catch {}
        let ttsAvailable = false;
        try {
            ttsAvailable = Boolean(global.speechSynthesis && typeof global.speechSynthesis.speak === 'function');
        } catch {}
        return {
            vw: typeof global.innerWidth === 'number' ? Math.round(global.innerWidth) : 0,
            vh: typeof global.innerHeight === 'number' ? Math.round(global.innerHeight) : 0,
            dpr: typeof global.devicePixelRatio === 'number' ? Number(global.devicePixelRatio.toFixed(2)) : 1,
            input: touch ? 'touch' : 'mouse',
            browser: detectCoarseBrowser(ua),
            os: detectCoarseOs(ua),
            graphicsMode,
            ttsAvailable,
            origin: isHttpOrigin() ? 'http' : 'file'
        };
    }

    function getSanitizedProfileSummary() {
        const summary = { gameId: activeGameId };
        try {
            if (global.ArcadeProfile && typeof global.ArcadeProfile.load === 'function') {
                const p = global.ArcadeProfile.load();
                if (p && typeof p === 'object') {
                    summary.stars = Number(p.stars) || 0;
                    summary.totalRuns = Number(p.totalRuns) || 0;
                    summary.streak = p.streak && typeof p.streak.current === 'number' ? p.streak.current : 0;
                    summary.missedCount = Array.isArray(p.missedLog) ? p.missedLog.length : 0;
                    if (p.farm && typeof p.farm === 'object') {
                        summary.farmCoins = Number(p.farm.coins) || 0;
                        summary.farmLevel = Number(p.farm.level) || 1;
                        summary.farmPlots = Array.isArray(p.farm.plots) ? p.farm.plots.length : 0;
                    }
                }
            }
        } catch {}
        return summary;
    }

    function byteLengthUtf8(str) {
        try {
            if (typeof TextEncoder === 'function') {
                return new TextEncoder().encode(str).length;
            }
        } catch {}
        return String(str || '').length * 2;
    }

    function pushBreadcrumb(entry) {
        breadcrumbs.push(entry);
        while (breadcrumbs.length > MAX_BREADCRUMBS) {
            breadcrumbs.shift();
        }
    }

    function logEvent(type, name, data = {}, options = {}) {
        try {
            const safeType = ALLOWED_TYPES.has(type) ? type : 'runtime';
            const safeName = String(name || 'event').trim().slice(0, 64) || 'event';
            const gameId = String(options.gameId || activeGameId || 'hub').trim().slice(0, 64) || 'hub';
            const ts = Date.now();
            const cleanData = sanitizeData(data);

            const entry = {
                type: safeType,
                name: safeName,
                gameId,
                ts,
                data: cleanData
            };
            pushBreadcrumb(entry);

            if (!isHttpOrigin()) return entry;

            queue.push(entry);
            while (queue.length > MAX_BREADCRUMBS) {
                queue.shift();
            }

            if (options.immediate || safeType === 'error' || queue.length >= MAX_BATCH_EVENTS) {
                flush({ useBeacon: Boolean(options.useBeacon) });
            }
            return entry;
        } catch {
            return null;
        }
    }

    function buildEventBatchPayload(events) {
        const slice = events.slice(0, MAX_BATCH_EVENTS);
        const context = getDeviceContext();
        let chosen = slice.slice();
        while (chosen.length > 0) {
            const payload = {
                kind: 'events',
                sessionId: getSessionId(),
                buildId: BUILD_ID,
                context,
                events: chosen
            };
            const json = JSON.stringify(payload);
            if (byteLengthUtf8(json) <= MAX_PAYLOAD_BYTES) {
                return { json, count: chosen.length };
            }
            chosen.pop();
        }
        return null;
    }

    function sendPayload(json, useBeacon) {
        if (!isHttpOrigin()) return Promise.resolve(false);
        try {
            if (useBeacon && global.navigator && typeof global.navigator.sendBeacon === 'function') {
                const blob = typeof Blob === 'function'
                    ? new Blob([json], { type: 'application/json' })
                    : json;
                const sent = global.navigator.sendBeacon(ENDPOINT, blob);
                if (sent) return Promise.resolve(true);
            }
            if (typeof global.fetch === 'function') {
                return global.fetch(ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: json,
                    keepalive: Boolean(useBeacon),
                    credentials: 'same-origin'
                }).then((res) => Boolean(res && res.ok)).catch(() => false);
            }
        } catch {}
        return Promise.resolve(false);
    }

    function flush(options = {}) {
        if (!isHttpOrigin() || queue.length === 0) return Promise.resolve(false);
        if (flushing && !options.useBeacon) return Promise.resolve(false);
        const batch = buildEventBatchPayload(queue);
        if (!batch || batch.count === 0) {
            queue.length = 0;
            return Promise.resolve(false);
        }
        queue.splice(0, batch.count);
        flushing = true;
        return sendPayload(batch.json, Boolean(options.useBeacon))
            .finally(() => {
                flushing = false;
                if (queue.length >= MAX_BATCH_EVENTS) {
                    flush({ useBeacon: false });
                }
            });
    }

    function buildBugSnapshot(note = '') {
        const cleanNote = redactText(String(note || '').trim(), MAX_NOTE_LENGTH);
        const context = {
            ...getDeviceContext(),
            summary: getSanitizedProfileSummary()
        };
        let crumbs = breadcrumbs.slice(-MAX_BREADCRUMBS);
        while (crumbs.length >= 0) {
            const payload = {
                kind: 'bug_report',
                sessionId: getSessionId(),
                buildId: BUILD_ID,
                gameId: activeGameId || 'hub',
                note: cleanNote,
                context,
                breadcrumbs: crumbs
            };
            const json = JSON.stringify(payload);
            if (byteLengthUtf8(json) <= MAX_PAYLOAD_BYTES || crumbs.length === 0) {
                return { payload, json };
            }
            crumbs = crumbs.slice(Math.max(1, Math.floor(crumbs.length / 2)));
        }
        return { payload: {}, json: '{}' };
    }

    function submitBugReport(note = '') {
        const { json } = buildBugSnapshot(note);
        if (!isHttpOrigin()) {
            return Promise.resolve({ ok: false, offline: true, json });
        }
        return sendPayload(json, false).then((ok) => ({ ok, offline: !ok, json }));
    }

    function startFpsMonitor(gameId) {
        stopFpsMonitor();
        if (gameId) activeGameId = String(gameId);
        fpsEmittedForRun = false;
        fpsSlowStreak = 0;
        fpsLastTs = 0;
        if (typeof global.requestAnimationFrame !== 'function') return;

        function tick(now) {
            if (fpsLastTs > 0) {
                const dt = now - fpsLastTs;
                if (dt > 120 && dt < 2000) {
                    fpsSlowStreak++;
                    if (fpsSlowStreak >= 5 && !fpsEmittedForRun) {
                        fpsEmittedForRun = true;
                        logEvent('runtime', 'fps_drop', {
                            maxFrameMs: Math.round(dt),
                            streak: fpsSlowStreak
                        });
                    }
                } else {
                    fpsSlowStreak = 0;
                }
            }
            fpsLastTs = now;
            fpsRafId = global.requestAnimationFrame(tick);
        }
        fpsRafId = global.requestAnimationFrame(tick);
    }

    function stopFpsMonitor() {
        if (fpsRafId !== null && typeof global.cancelAnimationFrame === 'function') {
            try { global.cancelAnimationFrame(fpsRafId); } catch {}
        }
        fpsRafId = null;
        fpsLastTs = 0;
        fpsSlowStreak = 0;
    }

    function closeBugModal() {
        if (!modalEl) return;
        modalEl.classList.add('hidden');
        modalOpen = false;
        if (modalEscapeHandler && global.document && typeof global.document.removeEventListener === 'function') {
            global.document.removeEventListener('keydown', modalEscapeHandler, true);
        }
        modalEscapeHandler = null;
    }

    function openBugModal(options = {}) {
        const doc = global.document;
        if (!doc || !doc.body || typeof doc.createElement !== 'function') return null;
        if (options && options.gameId) {
            activeGameId = String(options.gameId);
        }
        if (!modalEl) {
            modalEl = doc.createElement('div');
            modalEl.id = 'diag-bug-modal';
            modalEl.className = 'diag-modal-backdrop hidden';
            modalEl.setAttribute('role', 'dialog');
            modalEl.setAttribute('aria-modal', 'true');
            modalEl.setAttribute('aria-labelledby', 'diag-modal-title');
            modalEl.innerHTML = [
                '<div class="diag-modal-card">',
                '  <div class="diag-modal-header">',
                '    <h2 id="diag-modal-title">🐛 Report a Bug</h2>',
                '    <button type="button" class="diag-close-btn" id="diag-close-btn" aria-label="Close">✕</button>',
                '  </div>',
                '  <p class="diag-modal-desc">Help improve BrainSpark Arcade! This attaches your last 50 anonymous diagnostic events and device info. Please do not enter names, emails, or personal info.</p>',
                '  <label class="diag-label" for="diag-note-input">What happened? (optional, max 280 chars)</label>',
                '  <textarea id="diag-note-input" class="diag-textarea" rows="3" maxlength="280" placeholder="Example: Button froze after answering question 5..."></textarea>',
                '  <div id="diag-status" class="diag-status" aria-live="polite"></div>',
                '  <div class="diag-modal-actions">',
                '    <button type="button" class="arcade-btn" id="diag-send-btn">📤 Send Report</button>',
                '    <button type="button" class="arcade-btn secondary" id="diag-copy-btn">📋 Copy Debug JSON</button>',
                '    <button type="button" class="arcade-btn secondary" id="diag-cancel-btn">Cancel</button>',
                '  </div>',
                '</div>'
            ].join('\n');
            doc.body.appendChild(modalEl);

            const closeBtn = modalEl.querySelector('#diag-close-btn');
            const cancelBtn = modalEl.querySelector('#diag-cancel-btn');
            const sendBtn = modalEl.querySelector('#diag-send-btn');
            const copyBtn = modalEl.querySelector('#diag-copy-btn');
            const noteInput = modalEl.querySelector('#diag-note-input');
            const statusEl = modalEl.querySelector('#diag-status');

            if (closeBtn) closeBtn.addEventListener('click', closeBugModal);
            if (cancelBtn) cancelBtn.addEventListener('click', closeBugModal);
            modalEl.addEventListener('click', (e) => {
                if (e.target === modalEl) closeBugModal();
            });

            if (sendBtn) {
                sendBtn.addEventListener('click', () => {
                    const note = noteInput ? noteInput.value : '';
                    sendBtn.disabled = true;
                    if (statusEl) statusEl.textContent = 'Sending anonymous diagnostic snapshot…';
                    submitBugReport(note).then((res) => {
                        sendBtn.disabled = false;
                        if (res.ok) {
                            if (statusEl) statusEl.textContent = '✅ Sent! Thanks for helping debug BrainSpark Arcade.';
                            if (noteInput) noteInput.value = '';
                        } else if (statusEl) {
                            statusEl.textContent = '⚠️ Offline or unable to upload. Click "Copy Debug JSON" to share manually.';
                        }
                    });
                });
            }

            if (copyBtn) {
                copyBtn.addEventListener('click', () => {
                    const note = noteInput ? noteInput.value : '';
                    const { json } = buildBugSnapshot(note);
                    if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
                        global.navigator.clipboard.writeText(json).then(() => {
                            if (statusEl) statusEl.textContent = '📋 Debug JSON copied to clipboard!';
                        }).catch(() => {
                            if (statusEl) statusEl.textContent = 'Copy blocked by browser — try again.';
                        });
                    } else if (statusEl) {
                        statusEl.textContent = 'Clipboard unavailable in this browser.';
                    }
                });
            }
        }

        const statusEl = modalEl.querySelector('#diag-status');
        if (statusEl) statusEl.textContent = '';
        modalEl.classList.remove('hidden');
        modalOpen = true;

        modalEscapeHandler = function (e) {
            if (e && e.key === 'Escape' && modalOpen) {
                if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
                if (typeof e.preventDefault === 'function') e.preventDefault();
                closeBugModal();
            }
        };
        if (typeof doc.addEventListener === 'function') {
            doc.addEventListener('keydown', modalEscapeHandler, true);
        }

        const noteInput = modalEl.querySelector('#diag-note-input');
        if (noteInput && typeof noteInput.focus === 'function') {
            noteInput.focus();
        }
        return modalEl;
    }

    function init() {
        if (initialized) return;
        initialized = true;
        getSessionId();

        if (typeof global.addEventListener === 'function') {
            global.addEventListener('error', (ev) => {
                if (!ev) return;
                const err = ev.error;
                logEvent('error', 'window_error', {
                    message: redactText(ev.message || (err && err.message) || 'Unknown error', 300),
                    source: redactText(ev.filename || '', 160),
                    line: Number(ev.lineno) || 0,
                    col: Number(ev.colno) || 0,
                    stack: redactText(err && err.stack ? err.stack : '', MAX_STACK_LENGTH)
                }, { immediate: true });
            });

            global.addEventListener('unhandledrejection', (ev) => {
                const reason = ev && ev.reason;
                const msg = (reason && typeof reason === 'object' && reason.message)
                    ? reason.message
                    : String(reason || 'Unhandled promise rejection');
                const stack = (reason && typeof reason === 'object' && reason.stack) ? reason.stack : '';
                logEvent('error', 'unhandled_rejection', {
                    message: redactText(msg, 300),
                    stack: redactText(stack, MAX_STACK_LENGTH)
                }, { immediate: true });
            });

            global.addEventListener('pagehide', () => {
                flush({ useBeacon: true });
            });
        }

        if (global.document && typeof global.document.addEventListener === 'function') {
            global.document.addEventListener('visibilitychange', () => {
                if (global.document.visibilityState === 'hidden') {
                    flush({ useBeacon: true });
                }
            });
        }

        if (isHttpOrigin() && typeof global.setInterval === 'function') {
            flushTimer = global.setInterval(() => {
                if (queue.length > 0) flush({ useBeacon: false });
            }, FLUSH_INTERVAL_MS);
        }
    }

    function setGameId(gameId) {
        if (gameId) activeGameId = String(gameId).trim().slice(0, 64) || 'hub';
    }

    const api = Object.freeze({
        BUILD_ID,
        MAX_BREADCRUMBS,
        MAX_BATCH_EVENTS,
        MAX_PAYLOAD_BYTES,
        init,
        setGameId,
        getSessionId,
        getDeviceContext,
        logEvent,
        logError(name, err, extra = {}) {
            const message = (err && err.message) ? err.message : String(err || name || 'error');
            const stack = (err && err.stack) ? err.stack : '';
            return logEvent('error', name || 'app_error', {
                message: redactText(message, 300),
                stack: redactText(stack, MAX_STACK_LENGTH),
                ...extra
            }, { immediate: true });
        },
        flush,
        startFpsMonitor,
        stopFpsMonitor,
        buildBugSnapshot,
        submitBugReport,
        openBugModal,
        closeBugModal,
        isBugModalOpen() { return modalOpen; },
        getBreadcrumbs() { return breadcrumbs.slice(); },
        getQueueLength() { return queue.length; },
        _sanitizeData: sanitizeData,
        _redactText: redactText
    });

    global.ArcadeDiagnostics = api;
    init();
})(typeof window !== 'undefined' ? window : globalThis);
