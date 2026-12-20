(function () {
    'use strict';

    const P = window.ArcadeProfile || {};
    const FEATURE_KEYS = P.PAID_FEATURE_KEYS || {};
    const KEY_TEACHER_DASHBOARD = FEATURE_KEYS.TEACHER_DASHBOARD || 'teacher_dashboard';
    const KEY_AI_EXPLANATIONS = FEATURE_KEYS.AI_EXPLANATIONS || 'ai_explanations';
    const KEY_REPORT_EXPORTS = FEATURE_KEYS.REPORT_EXPORTS || 'report_exports';

    const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
    const offlineNotice = document.getElementById('offline-notice');
    const authSection = document.getElementById('auth-section');
    const dashboardSection = document.getElementById('dashboard-section');
    const emailStep = document.getElementById('email-step');
    const codeStep = document.getElementById('code-step');
    const emailInput = document.getElementById('adult-email-input');
    const codeInput = document.getElementById('adult-code-input');
    const authStatus = document.getElementById('auth-status');
    const dashStatus = document.getElementById('dash-status');
    const entContainer = document.getElementById('account-entitlements');
    const codesList = document.getElementById('class-codes-list');
    const profilesList = document.getElementById('linked-profiles-list');

    const teacherPanel = document.getElementById('teacher-dashboard-panel');
    const teacherFilterClass = document.getElementById('teacher-filter-class');
    const teacherFilterStatus = document.getElementById('teacher-filter-status');
    const teacherFilterGame = document.getElementById('teacher-filter-game');
    const teacherRosterWrap = document.getElementById('teacher-roster-table-wrap');
    const teacherSkillsWrap = document.getElementById('teacher-skills-table-wrap');
    const teacherMissedList = document.getElementById('teacher-missed-list');
    const teacherExportCsvBtn = document.getElementById('teacher-export-csv-btn');
    const teacherPrintBtn = document.getElementById('teacher-print-btn');

    const aiExplainPanel = document.getElementById('ai-explain-panel');
    const explainStatus = document.getElementById('explain-status');
    const explainResult = document.getElementById('explain-result');
    const explainText = document.getElementById('explain-text');
    const explainSteps = document.getElementById('explain-steps');

    const digestPanel = document.getElementById('digest-panel');
    const digestOptIn = document.getElementById('digest-optin-checkbox');
    const digestClassCodesWrap = document.getElementById('digest-class-codes-wrap');
    const digestEmailInput = document.getElementById('digest-email-input');
    const digestStatus = document.getElementById('digest-status');

    let currentEntitlements = [];
    let lastRosterData = null;
    let knownClassLinks = [];

    function setStatus(el, msg, isError) {
        if (!el) return;
        el.textContent = msg || '';
        el.classList.toggle('error', Boolean(isError));
    }

    if (!isHttp) {
        if (offlineNotice) offlineNotice.classList.remove('hidden');
        return;
    }

    async function apiFetch(path, options) {
        const res = await fetch(path, Object.assign({ credentials: 'same-origin' }, options || {}));
        const data = await res.json().catch(() => ({}));
        return { ok: res.ok, status: res.status, data };
    }

    function hasEnt(key) {
        return currentEntitlements.includes('*') || currentEntitlements.includes(key);
    }

    function renderEntitlements(entitlements) {
        currentEntitlements = Array.isArray(entitlements) ? entitlements : [];
        entContainer.innerHTML = '';
        const list = currentEntitlements.length > 0 ? currentEntitlements : ['core_free_13_games'];
        list.forEach((key) => {
            const span = document.createElement('span');
            span.className = 'badge-pill';
            span.textContent = key;
            entContainer.appendChild(span);
        });
        teacherPanel.classList.toggle('hidden', !hasEnt(KEY_TEACHER_DASHBOARD));
        aiExplainPanel.classList.toggle('hidden', !hasEnt(KEY_AI_EXPLANATIONS));
        digestPanel.classList.toggle('hidden', !hasEnt(KEY_REPORT_EXPORTS));
        teacherExportCsvBtn.classList.toggle('hidden', !hasEnt(KEY_REPORT_EXPORTS));
        teacherPrintBtn.classList.toggle('hidden', !hasEnt(KEY_REPORT_EXPORTS));
    }

    function renderTeacherDashboardView() {
        if (!lastRosterData) return;
        const selectedStatus = teacherFilterStatus.value || 'all';
        const selectedGame = teacherFilterGame.value || 'all';

        const students = (lastRosterData.students || []).filter((s) => {
            if (selectedGame !== 'all' && !(s.games && s.games[selectedGame] && s.games[selectedGame].sessions > 0)) {
                return false;
            }
            return true;
        });

        // Render roster table
        teacherRosterWrap.innerHTML = '';
        if (students.length === 0) {
            teacherRosterWrap.textContent = 'No students match the current filters.';
        } else {
            const table = document.createElement('table');
            table.className = 'data-table';
            table.innerHTML = '<thead><tr><th>Student (Nickname)</th><th>Profile ID</th><th>Class Code</th><th>Stars</th><th>Explorer XP</th><th>Mastery Ranks</th><th>Skills (Boost/Dev/Thrive)</th><th>Sessions</th></tr></thead>';
            const tbody = document.createElement('tbody');
            students.forEach((s) => {
                const tr = document.createElement('tr');
                const mr = s.masteryRanks || { gold: 0, silver: 0, bronze: 0 };
                const ss = s.skillSummary || { needsBoost: 0, developing: 0, thriving: 0 };
                [
                    s.nickname,
                    `${String(s.profileId).slice(0, 8)}…`,
                    s.classCode,
                    String(s.stars),
                    String(s.explorerXP),
                    `🥇${mr.gold} 🥈${mr.silver} 🥉${mr.bronze}`,
                    `${ss.needsBoost} / ${ss.developing} / ${ss.thriving}`,
                    String(s.totalSessions)
                ].forEach((cell) => {
                    const td = document.createElement('td');
                    td.textContent = cell;
                    tr.appendChild(td);
                });
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);
            teacherRosterWrap.appendChild(table);
        }

        // Render skills triage table
        teacherSkillsWrap.innerHTML = '';
        const skills = (lastRosterData.skillSummary || []).filter((sk) => {
            if (selectedStatus !== 'all' && sk.status !== selectedStatus) return false;
            return true;
        });
        if (skills.length === 0) {
            teacherSkillsWrap.textContent = 'No skill records match the selected status filter.';
        } else {
            const table = document.createElement('table');
            table.className = 'data-table';
            table.innerHTML = '<thead><tr><th>Skill Area</th><th>Accuracy</th><th>Status</th><th>Needs Boost</th><th>Developing</th><th>Thriving</th></tr></thead>';
            const tbody = document.createElement('tbody');
            skills.forEach((sk) => {
                const tr = document.createElement('tr');
                const tdId = document.createElement('td');
                tdId.textContent = sk.skillId;
                const tdAcc = document.createElement('td');
                tdAcc.textContent = sk.accuracy !== null ? `${sk.accuracy}% (${sk.correct}/${sk.attempted})` : '—';
                const tdSt = document.createElement('td');
                const badge = document.createElement('span');
                badge.className = `status-tag ${sk.status}`;
                badge.textContent = sk.status.replace('_', ' ');
                tdSt.appendChild(badge);
                tr.appendChild(tdId);
                tr.appendChild(tdAcc);
                tr.appendChild(tdSt);
                [sk.needsBoostCount, sk.developingCount, sk.thrivingCount].forEach((n) => {
                    const td = document.createElement('td');
                    td.textContent = String(n);
                    tr.appendChild(td);
                });
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);
            teacherSkillsWrap.appendChild(table);
        }

        // Render top missed items with 1-click "Explain" button if ai_explanations entitled
        teacherMissedList.innerHTML = '';
        const missed = (lastRosterData.topMissed || []).filter((m) => selectedGame === 'all' || m.gameId === selectedGame);
        if (missed.length === 0) {
            teacherMissedList.textContent = 'No missed items recorded yet.';
        } else {
            missed.forEach((m) => {
                const row = document.createElement('div');
                row.className = 'list-item';
                const info = document.createElement('span');
                info.textContent = `[G${m.grade} · ${m.gameId} · ${m.skillId}] ${m.prompt} → ${m.expectedAnswer} (${m.count}×)`;
                row.appendChild(info);
                if (hasEnt(KEY_AI_EXPLANATIONS)) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'arcade-btn secondary no-print';
                    btn.textContent = '💡 Explain';
                    btn.addEventListener('click', () => {
                        document.getElementById('explain-grade').value = String(m.grade || 3);
                        document.getElementById('explain-skill').value = m.skillId || '';
                        document.getElementById('explain-game').value = m.gameId || '';
                        document.getElementById('explain-prompt').value = m.prompt || '';
                        document.getElementById('explain-expected').value = m.expectedAnswer || '';
                        document.getElementById('explain-student').value = '';
                        aiExplainPanel.scrollIntoView({ behavior: 'smooth' });
                        document.getElementById('explain-submit-btn').click();
                    });
                    row.appendChild(btn);
                }
                teacherMissedList.appendChild(row);
            });
        }
    }

    async function loadTeacherRoster() {
        if (!hasEnt(KEY_TEACHER_DASHBOARD)) return;
        const code = teacherFilterClass.value || '';
        const qs = code ? `?classCode=${encodeURIComponent(code)}` : '';
        const res = await apiFetch(`/api/teacher/roster${qs}`, { method: 'GET' });
        if (!res.ok) return;
        lastRosterData = res.data;

        // Populate class filter options preserving selection
        const prevClass = teacherFilterClass.value;
        teacherFilterClass.innerHTML = '<option value="">All Class Codes</option>';
        (res.data.classLinks || []).forEach((c) => {
            const opt = document.createElement('option');
            opt.value = c.classCode;
            opt.textContent = c.label ? `${c.classCode} — ${c.label}` : c.classCode;
            teacherFilterClass.appendChild(opt);
        });
        teacherFilterClass.value = prevClass;

        // Populate game filter options
        const prevGame = teacherFilterGame.value;
        const gameSet = new Set();
        (res.data.students || []).forEach((s) => Object.keys(s.games || {}).forEach((g) => gameSet.add(g)));
        teacherFilterGame.innerHTML = '<option value="all">All Games</option>';
        Array.from(gameSet).sort().forEach((g) => {
            const opt = document.createElement('option');
            opt.value = g;
            opt.textContent = g;
            teacherFilterGame.appendChild(opt);
        });
        if (gameSet.has(prevGame)) teacherFilterGame.value = prevGame;

        renderTeacherDashboardView();
    }

    function renderDigestClassCheckboxes(selectedCodes) {
        if (!digestClassCodesWrap) return;
        digestClassCodesWrap.innerHTML = '';
        if (!Array.isArray(knownClassLinks) || knownClassLinks.length === 0) return;
        const chosen = new Set(Array.isArray(selectedCodes) ? selectedCodes : []);
        const title = document.createElement('span');
        title.style.fontWeight = '700';
        title.textContent = 'Include class codes (leave unchecked for all):';
        digestClassCodesWrap.appendChild(title);
        knownClassLinks.forEach((link) => {
            const label = document.createElement('label');
            label.style.cssText = 'display:inline-flex;align-items:center;gap:5px;';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.className = 'digest-code-cb';
            cb.value = link.class_code;
            cb.checked = chosen.has(link.class_code);
            label.appendChild(cb);
            label.appendChild(document.createTextNode(link.label ? `${link.class_code} (${link.label})` : link.class_code));
            digestClassCodesWrap.appendChild(label);
        });
    }

    async function loadDigestPreferences() {
        if (!hasEnt(KEY_REPORT_EXPORTS)) return;
        const res = await apiFetch('/api/digest/preferences', { method: 'GET' });
        if (!res.ok) return;
        digestOptIn.checked = Boolean(res.data.optIn);
        renderDigestClassCheckboxes(res.data.classCodes || []);
        setStatus(
            digestStatus,
            res.data.optIn ? 'Weekly digest is active (encrypted adult email saved).' : 'Weekly digest is currently off.',
            false
        );
    }

    async function loadDashboardData() {
        const res = await apiFetch('/api/class-link', { method: 'GET' });
        if (!res.ok) return;
        renderEntitlements(res.data.entitlements || []);

        codesList.innerHTML = '';
        const links = res.data.classLinks || [];
        knownClassLinks = links;
        if (links.length === 0) {
            codesList.textContent = 'No class codes created yet.';
        } else {
            links.forEach((link) => {
                const row = document.createElement('div');
                row.className = 'list-item';
                const left = document.createElement('div');
                const pill = document.createElement('span');
                pill.className = 'code-pill';
                pill.textContent = link.class_code;
                left.appendChild(pill);
                if (link.label) {
                    const lbl = document.createElement('span');
                    lbl.style.marginLeft = '10px';
                    lbl.textContent = link.label;
                    left.appendChild(lbl);
                }
                row.appendChild(left);

                if (hasEnt(KEY_TEACHER_DASHBOARD)) {
                    const editBtn = document.createElement('button');
                    editBtn.type = 'button';
                    editBtn.className = 'arcade-btn secondary';
                    editBtn.textContent = 'Edit Label';
                    editBtn.addEventListener('click', async () => {
                        const next = prompt(`Non-PII label for class code ${link.class_code}:`, link.label || '');
                        if (next === null) return;
                        const patchRes = await apiFetch('/api/teacher/class-label', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ classCode: link.class_code, label: next })
                        });
                        if (patchRes.ok) {
                            setStatus(dashStatus, `Updated label for ${link.class_code}.`, false);
                            loadDashboardData();
                        } else {
                            setStatus(dashStatus, patchRes.data.error || 'Could not update label.', true);
                        }
                    });
                    row.appendChild(editBtn);
                }
                codesList.appendChild(row);
            });
        }

        profilesList.innerHTML = '';
        const profiles = res.data.profiles || [];
        if (profiles.length === 0) {
            profilesList.textContent = 'No student devices linked yet.';
        } else {
            profiles.forEach((p) => {
                const row = document.createElement('div');
                row.className = 'list-item';
                const info = document.createElement('span');
                info.textContent = `Profile ${String(p.profile_id).slice(0, 8)}… · Code ${p.class_code} · Synced ${p.updated_at || 'recently'}`;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'arcade-btn secondary';
                btn.textContent = 'Unlink & Delete Cloud Copy';
                btn.addEventListener('click', async () => {
                    if (!confirm('Delete this synced cloud profile immediately?')) return;
                    const delRes = await apiFetch(`/api/profile/${encodeURIComponent(p.profile_id)}`, { method: 'DELETE' });
                    if (delRes.ok) {
                        setStatus(dashStatus, 'Linked profile deleted from cloud storage.', false);
                        loadDashboardData();
                    } else {
                        setStatus(dashStatus, delRes.data.error || 'Could not delete profile.', true);
                    }
                });
                row.appendChild(info);
                row.appendChild(btn);
                profilesList.appendChild(row);
            });
        }

        await loadTeacherRoster();
        await loadDigestPreferences();
    }

    async function refreshSession() {
        const res = await apiFetch('/api/auth/session', { method: 'GET' });
        if (res.ok && res.data && res.data.authenticated) {
            authSection.classList.add('hidden');
            dashboardSection.classList.remove('hidden');
            renderEntitlements(res.data.entitlements || []);
            await loadDashboardData();
            const qs = new URLSearchParams(window.location.search);
            if (qs.get('checkout') === 'success') {
                setStatus(dashStatus, 'Checkout completed! Entitlements update automatically via webhook.', false);
            }
        } else {
            dashboardSection.classList.add('hidden');
            authSection.classList.remove('hidden');
        }
    }

    document.getElementById('send-code-btn').addEventListener('click', async () => {
        const email = emailInput.value.trim();
        if (!email) {
            setStatus(authStatus, 'Enter a valid adult email address.', true);
            return;
        }
        setStatus(authStatus, 'Sending 6-digit code…', false);
        const res = await apiFetch('/api/auth/request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        if (!res.ok) {
            setStatus(authStatus, res.data.error || 'Could not send code.', true);
            return;
        }
        codeStep.classList.remove('hidden');
        setStatus(authStatus, res.data.devMode ? 'Dev mode: check server console for the 6-digit code.' : 'Check your email for the 6-digit sign-in code.', false);
        codeInput.focus();
    });

    document.getElementById('verify-code-btn').addEventListener('click', async () => {
        const email = emailInput.value.trim();
        const code = codeInput.value.trim();
        const res = await apiFetch('/api/auth/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, code })
        });
        if (!res.ok) {
            setStatus(authStatus, res.data.error || 'Invalid or expired code.', true);
            return;
        }
        codeInput.value = '';
        setStatus(authStatus, '', false);
        refreshSession();
    });

    document.getElementById('reset-email-btn').addEventListener('click', () => {
        codeStep.classList.add('hidden');
        codeInput.value = '';
        setStatus(authStatus, '', false);
        emailInput.focus();
    });

    document.getElementById('sign-out-btn').addEventListener('click', async () => {
        await apiFetch('/api/auth/logout', { method: 'POST' });
        refreshSession();
    });

    document.getElementById('create-code-btn').addEventListener('click', async () => {
        const label = document.getElementById('class-label-input').value.trim();
        const res = await apiFetch('/api/class-link', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ label })
        });
        if (!res.ok) {
            setStatus(dashStatus, res.data.error || 'Could not create class code.', true);
            return;
        }
        document.getElementById('class-label-input').value = '';
        setStatus(dashStatus, `Created class code: ${res.data.classCode}`, false);
        loadDashboardData();
    });

    teacherFilterClass.addEventListener('change', loadTeacherRoster);
    teacherFilterStatus.addEventListener('change', renderTeacherDashboardView);
    teacherFilterGame.addEventListener('change', renderTeacherDashboardView);
    document.getElementById('teacher-refresh-btn').addEventListener('click', loadTeacherRoster);

    teacherExportCsvBtn.addEventListener('click', () => {
        if (!lastRosterData || !Array.isArray(lastRosterData.students)) return;
        if (typeof P.buildCsv !== 'function' || typeof P.downloadCsvFile !== 'function') return;
        const rows = [['profile_id', 'class_code', 'nickname', 'stars', 'explorer_xp', 'total_sessions', 'badges']];
        lastRosterData.students.forEach((s) => {
            rows.push([s.profileId, s.classCode, s.nickname, s.stars, s.explorerXP, s.totalSessions, s.badgesCount]);
        });
        P.downloadCsvFile(P.buildCsv(rows), 'brainspark-classroom-report.csv');
    });

    teacherPrintBtn.addEventListener('click', () => window.print());

    document.getElementById('explain-submit-btn').addEventListener('click', async () => {
        const payload = {
            grade: Number(document.getElementById('explain-grade').value) || 3,
            skillId: document.getElementById('explain-skill').value.trim(),
            gameId: document.getElementById('explain-game').value.trim(),
            prompt: document.getElementById('explain-prompt').value.trim(),
            expectedAnswer: document.getElementById('explain-expected').value.trim(),
            studentAnswer: document.getElementById('explain-student').value.trim()
        };
        if (!payload.prompt || !payload.expectedAnswer) {
            setStatus(explainStatus, 'Enter both the question prompt and expected answer.', true);
            return;
        }
        setStatus(explainStatus, 'Generating explanation…', false);
        try {
            const res = await apiFetch('/api/explain', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!res.ok) {
                setStatus(explainStatus, res.data.error || 'Could not generate explanation.', true);
                return;
            }
            explainText.textContent = res.data.explanation || '';
            explainSteps.innerHTML = '';
            (res.data.steps || []).forEach((st) => {
                const li = document.createElement('li');
                li.textContent = st;
                explainSteps.appendChild(li);
            });
            explainResult.classList.remove('hidden');
            setStatus(
                explainStatus,
                res.data.fallback ? 'Showing static fallback guidance (live AI unavailable).' : 'Live explanation ready.',
                false
            );
        } catch {
            setStatus(explainStatus, 'Offline fallback: review the prompt and expected answer step by step.', true);
        }
    });

    document.getElementById('digest-save-btn').addEventListener('click', async () => {
        const optIn = Boolean(digestOptIn.checked);
        const email = digestEmailInput.value.trim();
        const classCodes = Array.from(document.querySelectorAll('.digest-code-cb:checked')).map((el) => el.value);
        const res = await apiFetch('/api/digest/preferences', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ optIn, email: optIn ? email : undefined, classCodes: optIn ? classCodes : [] })
        });
        if (!res.ok) {
            setStatus(digestStatus, res.data.error || 'Could not save digest preferences.', true);
            return;
        }
        digestEmailInput.value = '';
        setStatus(
            digestStatus,
            res.data.optIn ? 'Weekly digest enabled (email encrypted at rest).' : 'Weekly digest disabled and encrypted email erased immediately.',
            false
        );
    });

    document.getElementById('portal-reset-pin-btn').addEventListener('click', () => {
        const pinStatusEl = document.getElementById('portal-pin-status');
        if (window.ArcadeProfile && typeof window.ArcadeProfile.clearParentPin === 'function') {
            window.ArcadeProfile.clearParentPin();
            setStatus(pinStatusEl, 'Local Parent PIN cleared on this browser. All student stars and progress were preserved.', false);
        } else {
            setStatus(pinStatusEl, 'Profile module unavailable.', true);
        }
    });

    async function startCheckout(plan) {
        setStatus(dashStatus, 'Opening hosted Stripe Checkout…', false);
        const res = await apiFetch('/api/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan })
        });
        if (!res.ok || !res.data || !res.data.url) {
            setStatus(dashStatus, res.data.error || 'Checkout is unavailable right now.', true);
            return;
        }
        window.location.assign(res.data.url);
    }

    document.getElementById('checkout-family-btn').addEventListener('click', () => startCheckout('family'));
    document.getElementById('checkout-classroom-btn').addEventListener('click', () => startCheckout('classroom'));

    document.getElementById('delete-account-btn').addEventListener('click', async () => {
        if (!confirm('Permanently delete your adult account, encrypted digest email, all class codes, and all synced cloud profiles? This cannot be undone.')) {
            return;
        }
        const res = await apiFetch('/api/account/delete', { method: 'DELETE' });
        if (!res.ok) {
            setStatus(dashStatus, res.data.error || 'Could not delete cloud data.', true);
            return;
        }
        setStatus(authStatus, 'All cloud data has been permanently deleted.', false);
        refreshSession();
    });

    refreshSession();
})();
