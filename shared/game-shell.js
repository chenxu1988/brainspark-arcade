(function (global) {
    'use strict';

    const STATES = Object.freeze({
        MENU: 'MENU',
        PLAYING: 'PLAYING',
        PAUSED: 'PAUSED',
        ENDED: 'ENDED'
    });

    const VALID_GRADES = new Set([3, 4, 5]);

    function hasGrade6Entitlement() {
        const P = global.ArcadeProfile;
        const key = P && P.PAID_FEATURE_KEYS && P.PAID_FEATURE_KEYS.GRADE6_PLUS;
        return Boolean(key && typeof P.hasEntitlement === 'function' && P.hasEntitlement(key));
    }

    function shouldLoadGrade6Bank(options = {}) {
        if (!hasGrade6Entitlement()) return false;
        const opts = (options && typeof options === 'object') ? options : {};
        const gradeNum = Number(opts.grade);
        if (gradeNum === 6) return true;
        if (gradeNum !== 5 || opts.practiceMode) return false;
        const skillIds = Array.isArray(opts.skillIds) ? opts.skillIds : [];
        return skillIds.some((id) => isSkillFastTracked(id, 5));
    }

    function mountGrade6Option(targetEl, options = {}) {
        if (!targetEl || !hasGrade6Entitlement()) return null;
        const opts = (options && typeof options === 'object') ? options : {};
        const doc = opts.document || global.document;
        if (!doc || typeof doc.createElement !== 'function') return null;

        const isSelect = String(targetEl.tagName || '').toUpperCase() === 'SELECT';
        const value = String(opts.value !== undefined ? opts.value : '6');

        if (isSelect) {
            let opt = typeof targetEl.querySelector === 'function'
                ? targetEl.querySelector(`option[value="${value}"]`)
                : null;
            if (!opt) {
                opt = doc.createElement('option');
                opt.value = value;
                opt.textContent = String(opts.label || '🌌 Grade 6+');
                if (typeof targetEl.appendChild === 'function') {
                    targetEl.appendChild(opt);
                }
            }
            if (opts.syncUrlGrade !== false
                && global.ArcadeProfile
                && typeof global.ArcadeProfile.getGradeParam === 'function'
                && global.ArcadeProfile.getGradeParam() === '6') {
                targetEl.value = value;
            }
            return opt;
        }

        let btn = typeof targetEl.querySelector === 'function'
            ? targetEl.querySelector(`[data-grade="${value}"]`)
            : null;
        if (!btn) {
            btn = doc.createElement('button');
            btn.type = 'button';
            btn.className = String(opts.className || 'arcade-tab grade-btn');
            if (btn.dataset) btn.dataset.grade = value;
            btn.textContent = String(opts.label || 'Grade 6+');
            if (typeof targetEl.appendChild === 'function') {
                targetEl.appendChild(btn);
            }
        }
        return btn;
    }

    function parseGrade(raw) {
        const n = Number(raw);
        if (VALID_GRADES.has(n)) return n;
        if (n === 6 && hasGrade6Entitlement()) return 6;
        return 3;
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

    function isMissionMode(search) {
        try {
            const rawSearch = typeof search === 'string'
                ? search
                : (global.location ? global.location.search : '');
            const params = new URLSearchParams(rawSearch || '');
            return params.get('mission') === '1';
        } catch {
            return false;
        }
    }

    function applyMissionEndCta(endModalEl, options = {}) {
        const opts = (options && typeof options === 'object') ? options : {};
        const active = typeof opts.active === 'boolean'
            ? opts.active
            : isMissionMode(opts.search);
        if (!active) return 0;

        const targets = [];
        if (opts.endHubBtn) targets.push(opts.endHubBtn);
        if (endModalEl && typeof endModalEl.querySelectorAll === 'function') {
            const links = endModalEl.querySelectorAll('a[href$="index.html"]');
            if (links && links.length) {
                for (let i = 0; i < links.length; i++) {
                    if (!targets.includes(links[i])) targets.push(links[i]);
                }
            }
        }
        targets.forEach((el) => {
            if (!el) return;
            el.textContent = '🏠 Back to Mission';
            if (el.classList && typeof el.classList.add === 'function') {
                el.classList.add('mission-return-cta');
            }
        });
        return targets.length;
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

    function defaultItemKey(item) {
        if (!item || typeof item !== 'object') return '';
        return String(item.scheduleKey || item.key || item.id || item.templateId || item.prompt || '').trim();
    }

    function matchesGrade(item, targetGrade) {
        if (!item || typeof item !== 'object') return false;
        if (item.grade === undefined || item.grade === null) return true;
        return Number(item.grade) === targetGrade;
    }

    function shuffleWithRng(list, rng) {
        const arr = list.slice();
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    function buildPacedQueue(options = {}) {
        const opts = (options && typeof options === 'object') ? options : {};
        const gameId = opts.gameId ? String(opts.gameId).trim() : '';
        const grade = parseGrade(opts.grade);
        const count = Math.max(0, Math.floor(Number(opts.count) || 0));
        if (count === 0) return [];

        const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
        const resolveKey = typeof opts.resolveKey === 'function' ? opts.resolveKey : defaultItemKey;
        const practiceMode = Boolean(opts.practiceMode);

        const rawFresh = Array.isArray(opts.freshItems) ? opts.freshItems.filter((it) => matchesGrade(it, grade)) : [];
        const rawMissed = Array.isArray(opts.missedItems) ? opts.missedItems.filter((it) => matchesGrade(it, grade)) : [];

        let rawDue;
        if (Array.isArray(opts.dueItems)) {
            rawDue = opts.dueItems.filter((it) => matchesGrade(it, grade));
        } else if (gameId && global.ArcadeProfile && typeof global.ArcadeProfile.getDueScheduleItems === 'function') {
            const dueEntries = global.ArcadeProfile.getDueScheduleItems({
                gameId,
                grade,
                now: opts.now
            });
            if (typeof opts.resolveDueItem === 'function') {
                rawDue = dueEntries
                    .map((entry) => opts.resolveDueItem(entry))
                    .filter((it) => it && matchesGrade(it, grade));
            } else {
                const byKey = new Map();
                rawFresh.forEach((it) => {
                    const k = resolveKey(it);
                    if (k) {
                        byKey.set(k, it);
                        byKey.set(`${gameId}:g${grade}:${k}`, it);
                    }
                    if (it.templateId) {
                        byKey.set(`${gameId}:g${grade}:${it.templateId}`, it);
                    }
                });
                rawDue = dueEntries
                    .map((entry) => byKey.get(entry.key) || null)
                    .filter((it) => it && matchesGrade(it, grade));
            }
        } else {
            rawDue = [];
        }

        const queue = [];
        const seen = new Set();

        function tryPush(item) {
            if (!item || queue.length >= count) return false;
            if (!matchesGrade(item, grade)) return false;
            const k = resolveKey(item);
            if (k && seen.has(k)) return false;
            if (k) seen.add(k);
            queue.push(item);
            return true;
        }

        if (practiceMode) {
            for (let i = 0; i < rawMissed.length && queue.length < count; i++) {
                tryPush(rawMissed[i]);
            }
            for (let i = 0; i < rawDue.length && queue.length < count; i++) {
                tryPush(rawDue[i]);
            }
        } else {
            const dueCap = Math.floor(count * 0.5);
            let dueAdded = 0;
            for (let i = 0; i < rawDue.length && dueAdded < dueCap && queue.length < count; i++) {
                if (tryPush(rawDue[i])) dueAdded++;
            }
        }

        if (queue.length < count && rawFresh.length > 0) {
            const remainingFresh = rawFresh.filter((it) => {
                const k = resolveKey(it);
                return !k || !seen.has(k);
            });

            const nonFastTracked = [];
            const fastTracked = [];
            remainingFresh.forEach((it) => {
                if (it.skillId && isSkillFastTracked(it.skillId, grade)) {
                    fastTracked.push(it);
                } else {
                    nonFastTracked.push(it);
                }
            });

            const fillFromPool = (pool) => {
                if (pool.length === 0 || queue.length >= count) return;
                const candidateSkillIds = Array.isArray(opts.skillIds) && opts.skillIds.length > 0
                    ? opts.skillIds
                    : Array.from(new Set(pool.map((it) => it.skillId).filter(Boolean)));

                const canWeight = candidateSkillIds.length > 1 &&
                    global.ArcadeProfile &&
                    typeof global.ArcadeProfile.pickWeightedSkill === 'function';

                if (canWeight) {
                    const buckets = new Map();
                    const untagged = [];
                    pool.forEach((it) => {
                        if (it.skillId) {
                            if (!buckets.has(it.skillId)) buckets.set(it.skillId, []);
                            buckets.get(it.skillId).push(it);
                        } else {
                            untagged.push(it);
                        }
                    });
                    buckets.forEach((arr, sid) => buckets.set(sid, shuffleWithRng(arr, rng)));
                    const shuffledUntagged = shuffleWithRng(untagged, rng);

                    while (queue.length < count) {
                        const availableSkills = candidateSkillIds.filter((sid) => {
                            const b = buckets.get(sid);
                            return b && b.length > 0;
                        });
                        if (availableSkills.length === 0) break;
                        const pickedSkill = global.ArcadeProfile.pickWeightedSkill(availableSkills, { rng });
                        const bucket = buckets.get(pickedSkill) || buckets.get(availableSkills[0]);
                        const nextItem = bucket.shift();
                        if (nextItem) tryPush(nextItem);
                    }
                    for (let i = 0; i < shuffledUntagged.length && queue.length < count; i++) {
                        tryPush(shuffledUntagged[i]);
                    }
                } else {
                    const shuffled = shuffleWithRng(pool, rng);
                    for (let i = 0; i < shuffled.length && queue.length < count; i++) {
                        tryPush(shuffled[i]);
                    }
                }
            };

            fillFromPool(nonFastTracked);
            if (queue.length < count) {
                fillFromPool(fastTracked);
            }
        }

        return queue;
    }

    function createPacer(defaultOptions = {}) {
        const base = (defaultOptions && typeof defaultOptions === 'object') ? { ...defaultOptions } : {};
        return {
            buildQueue(overrides = {}) {
                return buildPacedQueue({ ...base, ...(overrides && typeof overrides === 'object' ? overrides : {}) });
            },
            getDueEntries(now) {
                if (!base.gameId || !global.ArcadeProfile || typeof global.ArcadeProfile.getDueScheduleItems !== 'function') {
                    return [];
                }
                return global.ArcadeProfile.getDueScheduleItems({
                    gameId: base.gameId,
                    grade: base.grade,
                    now
                });
            }
        };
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

        const searchStr = typeof cfg.search === 'string'
            ? cfg.search
            : (global.location ? global.location.search : '');
        const initialGrade = parseGradeFromSearch(searchStr);
        const missionActive = isMissionMode(searchStr);

        let state = STATES.MENU;
        let currentGrade = initialGrade;
        let bankLoadSeq = 0;
        let runStartMs = 0;
        const diagGameId = String(cfg.gameId || 'unknown');

        function getDiag() {
            return global.ArcadeDiagnostics || null;
        }

        function resolveRunMode() {
            if (missionActive) return 'daily_mission';
            try {
                const params = new URLSearchParams(global.location ? global.location.search : '');
                if (params.get('practice') === '1' || params.get('smartReview') === '1') return 'smart_review';
            } catch {}
            return 'normal';
        }

        function emitDiagEvent(type, name, data) {
            const diag = getDiag();
            if (diag && typeof diag.logEvent === 'function') {
                diag.logEvent(type, name, data, { gameId: diagGameId });
            }
        }

        if (getDiag() && typeof getDiag().setGameId === 'function') {
            getDiag().setGameId(diagGameId);
        }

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

        function invalidatePendingBankLoads() {
            bankLoadSeq++;
        }

        function loadGrade6Bank(bankName, options = {}) {
            const opts = (options && typeof options === 'object') ? options : {};
            const isValid = typeof opts.isValid === 'function' ? opts.isValid : (b) => Boolean(b);
            const onReady = typeof opts.onReady === 'function' ? opts.onReady : null;
            const onFallback = typeof opts.onFallback === 'function' ? opts.onFallback : null;
            const onDone = typeof opts.onDone === 'function' ? opts.onDone : null;

            const finishFallback = () => {
                if (onFallback) onFallback();
                if (onDone) onDone(null);
                return { ok: false, cancelled: false, bank: null };
            };

            if (!hasGrade6Entitlement() || !global.ArcadeDB || typeof global.ArcadeDB.ensureBank !== 'function') {
                return Promise.resolve(finishFallback());
            }

            if (!opts.force && Object.prototype.hasOwnProperty.call(global.ArcadeDB, bankName)) {
                const cached = global.ArcadeDB[bankName];
                if (isValid(cached)) {
                    if (onReady) onReady(cached);
                    if (onDone) onDone(cached);
                    return Promise.resolve({ ok: true, cancelled: false, bank: cached });
                }
            }

            const seq = ++bankLoadSeq;
            let loaderPromise;
            try {
                loaderPromise = Promise.resolve(global.ArcadeDB.ensureBank(bankName, opts));
            } catch {
                return Promise.resolve(finishFallback());
            }
            return loaderPromise
                .then((bank) => {
                    if (seq !== bankLoadSeq) {
                        return { ok: false, cancelled: true, bank: null };
                    }
                    if (isValid(bank)) {
                        if (onReady) onReady(bank);
                        if (onDone) onDone(bank);
                        return { ok: true, cancelled: false, bank };
                    }
                    return finishFallback();
                })
                .catch(() => {
                    if (seq !== bankLoadSeq) {
                        return { ok: false, cancelled: true, bank: null };
                    }
                    return finishFallback();
                });
        }

        function start() {
            invalidatePendingBankLoads();
            clearAllTimers();
            stopSpeechNow();
            if (global.ArcadeFX && typeof global.ArcadeFX.clear === 'function') global.ArcadeFX.clear();
            if (global.ArcadeFX && typeof global.ArcadeFX.resume === 'function') global.ArcadeFX.resume();
            state = STATES.PLAYING;
            runStartMs = Date.now();
            emitDiagEvent('funnel', 'game_start', {
                grade: currentGrade,
                mode: resolveRunMode()
            });
            if (getDiag() && typeof getDiag().startFpsMonitor === 'function') {
                getDiag().startFpsMonitor(diagGameId);
            }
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
            invalidatePendingBankLoads();
            clearAllTimers();
            stopSpeechNow();
            if (getDiag() && typeof getDiag().stopFpsMonitor === 'function') {
                getDiag().stopFpsMonitor();
            }
            if (global.ArcadeFX && typeof global.ArcadeFX.pause === 'function') global.ArcadeFX.pause();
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
            if (getDiag() && typeof getDiag().startFpsMonitor === 'function') {
                getDiag().startFpsMonitor(diagGameId);
            }
            if (global.ArcadeFX && typeof global.ArcadeFX.resume === 'function') global.ArcadeFX.resume();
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
            invalidatePendingBankLoads();
            clearAllTimers();
            stopSpeechNow();
            if (global.ArcadeFX && typeof global.ArcadeFX.clear === 'function') global.ArcadeFX.clear();
            if (global.ArcadeFX && typeof global.ArcadeFX.resume === 'function') global.ArcadeFX.resume();
            state = STATES.PLAYING;
            runStartMs = Date.now();
            emitDiagEvent('funnel', 'game_start', {
                grade: currentGrade,
                mode: resolveRunMode(),
                restarted: true
            });
            if (getDiag() && typeof getDiag().startFpsMonitor === 'function') {
                getDiag().startFpsMonitor(diagGameId);
            }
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
            invalidatePendingBankLoads();
            clearAllTimers();
            stopSpeechNow();
            if (getDiag() && typeof getDiag().stopFpsMonitor === 'function') {
                getDiag().stopFpsMonitor();
            }
            const durationMs = runStartMs > 0 ? Math.max(0, Date.now() - runStartMs) : 0;
            runStartMs = 0;
            const resObj = (result && typeof result === 'object') ? result : {};
            emitDiagEvent('funnel', 'game_complete', {
                grade: currentGrade,
                mode: resObj.isPracticeDrill ? 'practice_drill' : resolveRunMode(),
                durationMs,
                ...(typeof resObj.score === 'number' ? { score: resObj.score } : {}),
                ...(typeof resObj.accuracy === 'number' ? { accuracy: Math.round(resObj.accuracy) } : {}),
                ...(typeof resObj.missedCount === 'number' ? { missedCount: resObj.missedCount } : {})
            });
            state = STATES.ENDED;
            syncModalVisibility();
            if (missionActive) {
                applyMissionEndCta(els.endModal, { active: true, endHubBtn: els.endHubBtn });
            }
            if (typeof cfg.onEnd === 'function') {
                cfg.onEnd(result);
            }
            return state;
        }

        function returnToMenu() {
            const prevState = state;
            invalidatePendingBankLoads();
            clearAllTimers();
            stopSpeechNow();
            if (getDiag() && typeof getDiag().stopFpsMonitor === 'function') {
                getDiag().stopFpsMonitor();
            }
            if (runStartMs > 0 && (prevState === STATES.PLAYING || prevState === STATES.PAUSED)) {
                emitDiagEvent('funnel', 'game_abandon', {
                    grade: currentGrade,
                    mode: resolveRunMode(),
                    durationMs: Math.max(0, Date.now() - runStartMs),
                    fromState: prevState
                });
            }
            runStartMs = 0;
            if (global.ArcadeFX && typeof global.ArcadeFX.clear === 'function') global.ArcadeFX.clear();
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
            invalidatePendingBankLoads();
            clearAllTimers();
            stopSpeechNow();
            if (global.ArcadeFX && typeof global.ArcadeFX.clear === 'function') global.ArcadeFX.clear();
            if (getDiag() && typeof getDiag().stopFpsMonitor === 'function') {
                getDiag().stopFpsMonitor();
            }
            if (runStartMs > 0 && (state === STATES.PLAYING || state === STATES.PAUSED)) {
                emitDiagEvent('funnel', 'game_abandon', {
                    grade: currentGrade,
                    mode: resolveRunMode(),
                    durationMs: Math.max(0, Date.now() - runStartMs),
                    fromState: 'HUB_EXIT'
                });
                runStartMs = 0;
            }
            if (typeof cfg.onHubExit === 'function') {
                cfg.onHubExit();
            }
        });

        // DIAG-1: Mount "Report Issue" trigger inside Pause modal
        if (els.pauseModal && doc && typeof doc.createElement === 'function' && typeof els.pauseModal.querySelector === 'function') {
            const pauseHost = els.pauseModal.querySelector('.arcade-modal-card, .modal-card, .modal-content, .modal-box') || els.pauseModal;
            if (pauseHost && !pauseHost.querySelector('.diag-pause-btn') && typeof pauseHost.appendChild === 'function') {
                const reportBtn = doc.createElement('button');
                reportBtn.type = 'button';
                reportBtn.className = 'arcade-btn secondary diag-pause-btn';
                reportBtn.textContent = '🐛 Report Issue';
                addListener(reportBtn, 'click', () => {
                    const diag = getDiag();
                    if (diag && typeof diag.openBugModal === 'function') {
                        diag.openBugModal({ gameId: diagGameId });
                    }
                });
                pauseHost.appendChild(reportBtn);
            }
        }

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
            const diag = getDiag();
            if (diag && typeof diag.isBugModalOpen === 'function' && diag.isBugModalOpen()) {
                return;
            }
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
        if (missionActive) {
            applyMissionEndCta(els.endModal, { active: true, endHubBtn: els.endHubBtn });
        }

        const api = {
            get grade() { return currentGrade; },
            set grade(val) { setGrade(val); },
            getInitialGrade() { return initialGrade; },
            isMissionMode() { return missionActive; },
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
            loadGrade6Bank,
            invalidatePendingBankLoads,
            updatePracticeBanner(opts = {}) {
                return renderPracticeBanner({
                    document: doc,
                    bannerEl: els.practiceBanner,
                    gameId: cfg.gameId,
                    ...opts
                });
            },
            renderFarmRewardBar(result = {}) {
                return renderFarmRewardBar(els.endModal, result);
            },
            destroy() {
                invalidatePendingBankLoads();
                clearAllTimers();
                stopSpeechNow();
                cleanupFns.forEach(fn => { try { fn(); } catch {} });
                cleanupFns.length = 0;
            }
        };

        return api;
    }

    function renderFarmRewardBar(container, result = {}) {
        if (!container) return null;
        const doc = container.ownerDocument || global.document;
        if (!doc || typeof doc.createElement !== 'function') return null;

        const opts = (result && typeof result === 'object') ? result : {};
        const isPracticeDrill = Boolean(opts.isPracticeDrill);
        const runCoins = Math.max(0, Math.floor(Number(opts.farmCoinsEarned ?? opts.coinsEarned ?? 0) || 0));
        const questCoins = Math.max(0, Math.floor(Number(opts.questCoinsEarned ?? 0) || 0));
        const chestCoins = Math.max(0, Math.floor(Number(opts.dailyChestCoins ?? 0) || 0));
        const totalCoins = isPracticeDrill ? 0 : (runCoins + questCoins + chestCoins);
        const diminished = Boolean(opts.farmCoinsDiminished);
        const farmHref = (typeof opts.farmHref === 'string' && opts.farmHref.trim())
            ? opts.farmHref.trim()
            : '../arcade-farm/index.html';
        const nowMs = typeof opts.nowMs === 'number' ? opts.nowMs : Date.now();

        let readySummary = null;
        if (global.ArcadeProfile && typeof global.ArcadeProfile.getFarmReadySummary === 'function') {
            try {
                readySummary = global.ArcadeProfile.getFarmReadySummary(nowMs);
            } catch {
                readySummary = null;
            }
        }

        const host = container.querySelector('.arcade-modal-card, .modal-card, .modal-content, .modal-box, .end-card') || container;
        let bar = host.querySelector('.farm-reward-bar') || container.querySelector('.farm-reward-bar');
        if (!bar) {
            bar = doc.createElement('div');
            bar.className = 'farm-reward-bar';
            bar.setAttribute('aria-label', 'Arcade Farm Reward');
            const anchorRef = host.querySelector('.modal-actions, .end-actions, .btn-row, .button-row, .actions');
            if (anchorRef && anchorRef.parentNode === host && typeof host.insertBefore === 'function') {
                host.insertBefore(bar, anchorRef);
            } else {
                host.appendChild(bar);
            }
        }

        // Rebuild children cleanly (works in both real DOM and lightweight mock DOM)
        if (Array.isArray(bar.children)) {
            bar.children.length = 0;
        }
        bar.innerHTML = '';

        const info = doc.createElement('div');
        info.className = 'farm-reward-info';

        const coinLine = doc.createElement('span');
        coinLine.className = 'farm-reward-coins';
        const energyRestored = Math.max(0, Math.floor(Number(opts.farmEnergyRestored ?? 0) || 0));
        const farmEnergy = (opts.farmEnergy && typeof opts.farmEnergy === 'object') ? opts.farmEnergy : null;
        if (isPracticeDrill) {
            coinLine.textContent = '🪙 Practice Drill · 0 Farm Coins';
        } else if (energyRestored > 0) {
            coinLine.textContent = `🪙 +${totalCoins} Farm Coins · ⚡ +${energyRestored} Energy`;
        } else if (farmEnergy && farmEnergy.max > 0 && farmEnergy.current >= farmEnergy.max) {
            coinLine.textContent = `🪙 +${totalCoins} Farm Coins · ⚡ Energy Full`;
        } else {
            coinLine.textContent = `🪙 +${totalCoins} Farm Coins`;
        }
        info.appendChild(coinLine);

        const notes = [];
        if (!isPracticeDrill) {
            if (questCoins > 0) notes.push(`+${questCoins} Quest`);
            if (chestCoins > 0) notes.push(`+${chestCoins} Daily Chest`);
            if (diminished) notes.push('50% rate after 8 daily runs');
        }
        if (notes.length > 0) {
            const subLine = doc.createElement('span');
            subLine.className = 'farm-reward-sub';
            subLine.textContent = notes.join(' · ');
            info.appendChild(subLine);
        }
        bar.appendChild(info);

        const cta = doc.createElement('a');
        cta.className = 'arcade-btn secondary farm-cta-btn';
        cta.setAttribute('href', farmHref);

        let badgeText = '';
        if (readySummary) {
            if (readySummary.totalReady > 0) {
                badgeText = `🌾 ${readySummary.totalReady} ready!`;
            } else if (readySummary.starterOnly) {
                badgeText = '🌱 Start Your Farm!';
            } else if (readySummary.neighborChoresLeft > 0) {
                badgeText = '👋 Neighbors';
            }
        }

        const ctaLabel = doc.createElement('span');
        ctaLabel.textContent = '🌾 Visit Arcade Farm';
        cta.appendChild(ctaLabel);

        if (badgeText) {
            const badge = doc.createElement('span');
            badge.className = 'farm-ready-badge';
            badge.textContent = badgeText;
            cta.appendChild(badge);
        }

        bar.appendChild(cta);
        return bar;
    }

    global.ArcadeShell = {
        STATES,
        parseGrade,
        hasGrade6Entitlement,
        shouldLoadGrade6Bank,
        mountGrade6Option,
        isMissionMode,
        applyMissionEndCta,
        renderPracticeBanner,
        renderFarmRewardBar,
        isSkillFastTracked,
        updateFastTrackHud,
        buildPacedQueue,
        createPacer,
        create
    };
})(typeof window !== 'undefined' ? window : globalThis);
