(function (global) {
    'use strict';

    const STATES = Object.freeze({
        MENU: 'MENU',
        PLAYING: 'PLAYING',
        PAUSED: 'PAUSED',
        ENDED: 'ENDED'
    });

    const VALID_GRADES = new Set([3, 4, 5]);

    function parseGrade(raw) {
        const n = Number(raw);
        return VALID_GRADES.has(n) ? n : 3;
    }

    function parseGradeFromSearch(search) {
        try {
            const params = new URLSearchParams(search || '');
            const raw = params.get('grade');
            return parseGrade(raw);
        } catch {
            return 3;
        }
    }

    function isEditableTarget(target) {
        if (!target) return false;
        const tag = String(target.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
        if (target.isContentEditable) return true;
        return false;
    }

    function setHidden(el, hidden, modalMode) {
        if (!el || !el.classList || typeof el.classList.toggle !== 'function') return;
        if (modalMode === 'active') {
            el.classList.toggle('active', !hidden);
        } else {
            el.classList.toggle('hidden', Boolean(hidden));
        }
    }

    function isSkillFastTracked(skillId, activeGrade) {
        return Boolean(
            global.ArcadeProfile &&
            typeof global.ArcadeProfile.isFastTrackActive === 'function' &&
            global.ArcadeProfile.isFastTrackActive(skillId, String(activeGrade))
        );
    }

    function updateFastTrackHud(show, badgeElOrId) {
        let badgeEl = null;
        if (badgeElOrId && typeof badgeElOrId === 'object' && badgeElOrId.classList) {
            badgeEl = badgeElOrId;
        } else if (global.document && typeof global.document.getElementById === 'function') {
            const id = typeof badgeElOrId === 'string' ? badgeElOrId : 'fast-track-hud-badge';
            badgeEl = global.document.getElementById(id);
        }
        if (!badgeEl || !badgeEl.classList || typeof badgeEl.classList.toggle !== 'function') return;
        badgeEl.classList.toggle('hidden', !show);
    }

    function renderPracticeBanner(options = {}) {
        const opts = options && typeof options === 'object' ? options : {};
        const targetDoc = opts.document || global.document || null;
        const bannerId = opts.bannerId || 'practice-missed-banner';
        let banner = opts.bannerEl || (targetDoc && typeof targetDoc.getElementById === 'function'
            ? targetDoc.getElementById(bannerId)
            : null);

        const isActive = typeof opts.active === 'boolean'
            ? opts.active
            : Boolean(global.ArcadeProfile && typeof global.ArcadeProfile.getPracticeParam === 'function' && global.ArcadeProfile.getPracticeParam());

        if (!isActive) {
            if (banner && banner.classList) banner.classList.add('hidden');
            return 0;
        }

        let count = 0;
        if (typeof opts.count === 'number') {
            count = opts.count;
        } else if (typeof opts.getCount === 'function') {
            count = Number(opts.getCount()) || 0;
        } else if (opts.gameId && global.ArcadeProfile && typeof global.ArcadeProfile.getMissedItems === 'function') {
            count = global.ArcadeProfile.getMissedItems(opts.gameId).length;
        }

        if (count <= 0 && opts.hideWhenEmpty) {
            if (banner && banner.classList) banner.classList.add('hidden');
            return 0;
        }

        if (!banner && opts.createIfMissing && targetDoc && typeof targetDoc.createElement === 'function') {
            banner = targetDoc.createElement('div');
            banner.id = bannerId;
            banner.className = 'practice-missed-banner';
            if (opts.anchorEl && opts.anchorEl.parentNode) {
                opts.anchorEl.parentNode.insertBefore(banner, opts.anchorEl);
            } else if (opts.parentEl && typeof opts.parentEl.appendChild === 'function') {
                opts.parentEl.appendChild(banner);
            }
        }

        if (!banner) return count;

        const emptyText = typeof opts.emptyText === 'string'
            ? opts.emptyText
            : '🎯 Smart Review (All caught up!)';
        const text = count > 0
            ? (typeof opts.formatText === 'function' ? opts.formatText(count) : `🎯 Smart Review (${count} to review)`)
            : emptyText;

        banner.innerText = text;
        if (banner.classList) banner.classList.remove('hidden');
        if (banner.style && banner.style.display === 'none') {
            banner.style.display = '';
        }
        return count;
    }

    function create(config = {}) {
        const cfg = config && typeof config === 'object' ? config : {};
        const els = cfg.elements && typeof cfg.elements === 'object' ? cfg.elements : {};
        const doc = cfg.document || global.document || null;
        const modalMode = cfg.modalMode === 'active' ? 'active' : 'hidden';

        const initialGrade = parseGradeFromSearch(
            typeof cfg.search === 'string'
                ? cfg.search
                : (global.location ? global.location.search : '')
        );

        let state = STATES.MENU;
        let currentGrade = initialGrade;

        const timeouts = new Set();
        const intervals = new Set();
        const rafs = new Set();
        const cleanupFns = [];

        function stopSpeechNow() {
            if (cfg.sound && typeof cfg.sound.stopSpeech === 'function') {
                try { cfg.sound.stopSpeech(); } catch {}
            }
            if (global.ArcadeAudio && typeof global.ArcadeAudio.stopSpeech === 'function') {
                try { global.ArcadeAudio.stopSpeech(); } catch {}
            }
        }

        function clearAllTimers() {
            timeouts.forEach(id => {
                try { global.clearTimeout(id); } catch {}
            });
            timeouts.clear();
            intervals.forEach(id => {
                try { global.clearInterval(id); } catch {}
            });
            intervals.clear();
            rafs.forEach(id => {
                if (typeof global.cancelAnimationFrame === 'function') {
                    try { global.cancelAnimationFrame(id); } catch {}
                }
            });
            rafs.clear();
        }

        function managedSetTimeout(fn, ms) {
            let id = null;
            id = global.setTimeout(() => {
                timeouts.delete(id);
                if (typeof fn === 'function') fn();
            }, ms);
            timeouts.add(id);
            return { type: 'timeout', id };
        }

        function managedSetInterval(fn, ms) {
            const id = global.setInterval(() => {
                if (typeof fn === 'function') fn();
            }, ms);
            intervals.add(id);
            return { type: 'interval', id };
        }

        function managedRequestAnimationFrame(fn) {
            if (typeof global.requestAnimationFrame !== 'function') {
                return managedSetTimeout(() => { if (typeof fn === 'function') fn(Date.now()); }, 16);
            }
            let id = null;
            id = global.requestAnimationFrame((ts) => {
                rafs.delete(id);
                if (typeof fn === 'function') fn(ts);
            });
            rafs.add(id);
            return { type: 'raf', id };
        }

        function clearFromPool(pool, id, clearFn) {
            if (!pool.has(id)) return false;
            pool.delete(id);
            if (typeof clearFn === 'function') {
                try { clearFn(id); } catch {}
            }
            return true;
        }

        const timerPools = {
            timeout: { pool: timeouts, clear: (id) => global.clearTimeout(id) },
            interval: { pool: intervals, clear: (id) => global.clearInterval(id) },
            raf: { pool: rafs, clear: (id) => { if (typeof global.cancelAnimationFrame === 'function') global.cancelAnimationFrame(id); } }
        };

        function clearTimer(handle) {
            if (handle === null || handle === undefined) return;
            if (typeof handle === 'object' && handle.type && timerPools[handle.type]) {
                const entry = timerPools[handle.type];
                clearFromPool(entry.pool, handle.id, entry.clear);
                return;
            }
            Object.values(timerPools).forEach(entry => {
                clearFromPool(entry.pool, handle, entry.clear);
            });
        }

        function syncModalVisibility() {
            setHidden(els.menuScreen, state !== STATES.MENU, modalMode);
            setHidden(els.pauseModal, state !== STATES.PAUSED, modalMode);
            setHidden(els.endModal, state !== STATES.ENDED, modalMode);
        }

        function syncGradeUI() {
            if (els.gradeSelect) {
                els.gradeSelect.value = String(currentGrade);
            }
            if (els.gradeButtons && typeof els.gradeButtons.forEach === 'function') {
                els.gradeButtons.forEach(btn => {
                    if (!btn || !btn.classList) return;
                    const btnGrade = Number(btn.dataset && btn.dataset.grade);
                    btn.classList.toggle('active', btnGrade === currentGrade);
                });
            }
        }

        function setGrade(grade) {
            const next = parseGrade(grade);
            currentGrade = next;
            syncGradeUI();
            if (typeof cfg.onGradeChange === 'function') {
                cfg.onGradeChange(currentGrade);
            }
            return currentGrade;
        }

        function start() {
            clearAllTimers();
            stopSpeechNow();
            state = STATES.PLAYING;
            syncModalVisibility();
            if (typeof cfg.onStart === 'function') {
                cfg.onStart(currentGrade);
            }
            return state;
        }

        function pause() {
            if (state !== STATES.PLAYING) return state;
            if (typeof cfg.canPause === 'function' && !cfg.canPause()) {
                return state;
            }
            clearAllTimers();
            stopSpeechNow();
            state = STATES.PAUSED;
            syncModalVisibility();
            if (typeof cfg.onPause === 'function') {
                cfg.onPause();
            }
            return state;
        }

        function resume() {
            if (state !== STATES.PAUSED) return state;
            state = STATES.PLAYING;
            syncModalVisibility();
            if (typeof cfg.onResume === 'function') {
                cfg.onResume();
            }
            return state;
        }

        function togglePause() {
            if (state === STATES.PLAYING) return pause();
            if (state === STATES.PAUSED) return resume();
            return state;
        }

        function restart() {
            clearAllTimers();
            stopSpeechNow();
            state = STATES.PLAYING;
            syncModalVisibility();
            if (typeof cfg.onRestart === 'function') {
                cfg.onRestart(currentGrade);
            } else if (typeof cfg.onStart === 'function') {
                cfg.onStart(currentGrade);
            }
            return state;
        }

        function end(result) {
            if (state === STATES.ENDED) return state;
            clearAllTimers();
            stopSpeechNow();
            state = STATES.ENDED;
            syncModalVisibility();
            if (typeof cfg.onEnd === 'function') {
                cfg.onEnd(result);
            }
            return state;
        }

        function returnToMenu() {
            clearAllTimers();
            stopSpeechNow();
            state = STATES.MENU;
            syncModalVisibility();
            if (typeof cfg.onReturnToMenu === 'function') {
                cfg.onReturnToMenu();
            }
            return state;
        }

        function addListener(el, type, fn) {
            if (!el || typeof el.addEventListener !== 'function') return;
            el.addEventListener(type, fn);
            cleanupFns.push(() => {
                if (typeof el.removeEventListener === 'function') {
                    el.removeEventListener(type, fn);
                }
            });
        }

        addListener(els.startBtn, 'click', () => start());
        addListener(els.restartBtn, 'click', () => restart());
        addListener(els.pauseBtn, 'click', (e) => {
            togglePause();
            if (e && e.currentTarget && typeof e.currentTarget.blur === 'function') {
                e.currentTarget.blur();
            }
        });
        addListener(els.resumeBtn, 'click', () => resume());
        addListener(els.pauseMenuBtn, 'click', () => returnToMenu());
        addListener(els.endMenuBtn, 'click', () => returnToMenu());
        addListener(els.hubBtn, 'click', () => {
            clearAllTimers();
            stopSpeechNow();
            if (typeof cfg.onHubExit === 'function') {
                cfg.onHubExit();
            }
        });

        if (els.gradeSelect) {
            addListener(els.gradeSelect, 'change', (e) => {
                setGrade(e && e.target ? e.target.value : els.gradeSelect.value);
            });
        }
        if (els.gradeButtons && typeof els.gradeButtons.forEach === 'function') {
            els.gradeButtons.forEach(btn => {
                addListener(btn, 'click', () => {
                    if (btn && btn.dataset && btn.dataset.grade !== undefined) {
                        setGrade(btn.dataset.grade);
                    }
                });
            });
        }

        function handleKeydown(e) {
            if (!e) return;
            const target = e.target || (doc ? doc.activeElement : null);
            if (e.key === 'Escape') {
                if (state === STATES.PLAYING || state === STATES.PAUSED) {
                    togglePause();
                }
                return;
            }
            if (state !== STATES.PLAYING) return;
            if (isEditableTarget(target)) return;

            if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
                if (typeof cfg.onChoiceKey === 'function') {
                    cfg.onChoiceKey(Number(e.key) - 1, e);
                }
                return;
            }
            if (e.key === 'Enter') {
                if (typeof cfg.onEnterKey === 'function') {
                    cfg.onEnterKey(e);
                }
            }
        }

        if (doc) {
            addListener(doc, 'keydown', handleKeydown);
        }

        syncModalVisibility();
        syncGradeUI();

        const api = {
            get grade() { return currentGrade; },
            set grade(val) { setGrade(val); },
            getInitialGrade() { return initialGrade; },
            setGrade,
            getState() { return state; },
            start,
            pause,
            resume,
            togglePause,
            restart,
            end,
            returnToMenu,
            setTimeout: managedSetTimeout,
            setInterval: managedSetInterval,
            requestAnimationFrame: managedRequestAnimationFrame,
            clearTimer,
            clearAllTimers,
            stopSpeech: stopSpeechNow,
            updatePracticeBanner(opts = {}) {
                return renderPracticeBanner({
                    document: doc,
                    bannerEl: els.practiceBanner,
                    gameId: cfg.gameId,
                    ...opts
                });
            },
            destroy() {
                clearAllTimers();
                stopSpeechNow();
                cleanupFns.forEach(fn => { try { fn(); } catch {} });
                cleanupFns.length = 0;
            }
        };

        return api;
    }

    global.ArcadeShell = {
        STATES,
        parseGrade,
        renderPracticeBanner,
        isSkillFastTracked,
        updateFastTrackHud,
        create
    };
})(typeof window !== 'undefined' ? window : globalThis);
