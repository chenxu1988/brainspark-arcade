(function (global) {
    'use strict';

    const cachedEntitlements = new Map();

    function isHttpProtocol() {
        try {
            const proto = global.location && global.location.protocol;
            return proto === 'http:' || proto === 'https:';
        } catch {
            return false;
        }
    }

    function getAuthHeadersForProfile(profileId) {
        const headers = {};
        if (global.ArcadeProfile && typeof global.ArcadeProfile.getStudentTokenByProfileId === 'function') {
            const token = global.ArcadeProfile.getStudentTokenByProfileId(profileId);
            if (token) headers.Authorization = `Bearer ${token}`;
        }
        return headers;
    }

    const HttpStorageAdapter = Object.freeze({
        name: 'http-cloud',
        async pull(profileId) {
            if (!isHttpProtocol() || !profileId || typeof global.fetch !== 'function') return null;
            const headers = getAuthHeadersForProfile(profileId);
            if (!headers.Authorization) return null;
            try {
                const res = await global.fetch(`/api/profile/${encodeURIComponent(profileId)}`, {
                    method: 'GET',
                    credentials: 'same-origin',
                    headers
                });
                if (!res.ok) {
                    if (global.ArcadeDiagnostics && typeof global.ArcadeDiagnostics.logEvent === 'function') {
                        global.ArcadeDiagnostics.logEvent('sync', 'cloud_pull_http_error', { status: res.status });
                    }
                    return null;
                }
                const data = await res.json();
                if (Array.isArray(data && data.entitlements)) {
                    cachedEntitlements.set(profileId, data.entitlements);
                }
                return (data && data.snapshot && typeof data.snapshot === 'object') ? data.snapshot : null;
            } catch {
                if (global.ArcadeDiagnostics && typeof global.ArcadeDiagnostics.logEvent === 'function') {
                    global.ArcadeDiagnostics.logEvent('sync', 'cloud_pull_network_error', {});
                }
                return null;
            }
        },
        async push(profileId, snapshot) {
            if (!isHttpProtocol() || !profileId || typeof global.fetch !== 'function') {
                return { ok: false, skipped: true };
            }
            const headers = {
                'Content-Type': 'application/json',
                ...getAuthHeadersForProfile(profileId)
            };
            if (!headers.Authorization) return { ok: false, skipped: true };
            try {
                const res = await global.fetch(`/api/profile/${encodeURIComponent(profileId)}`, {
                    method: 'PUT',
                    credentials: 'same-origin',
                    headers,
                    body: JSON.stringify({ snapshot })
                });
                if (!res.ok) {
                    if (global.ArcadeDiagnostics && typeof global.ArcadeDiagnostics.logEvent === 'function') {
                        global.ArcadeDiagnostics.logEvent('sync', 'cloud_push_http_error', { status: res.status });
                    }
                    return { ok: false, status: res.status };
                }
                const data = await res.json().catch(() => ({}));
                if (Array.isArray(data && data.entitlements)) {
                    cachedEntitlements.set(profileId, data.entitlements);
                }
                return { ok: true, updatedAt: data.updatedAt || null };
            } catch {
                if (global.ArcadeDiagnostics && typeof global.ArcadeDiagnostics.logEvent === 'function') {
                    global.ArcadeDiagnostics.logEvent('sync', 'cloud_push_network_error', {});
                }
                return { ok: false, offline: true };
            }
        },
        hasEntitlement(featureKey, profile) {
            const key = String(featureKey || '').trim();
            if (!key) return false;
            const pid = profile && profile.profileId;
            const list = pid ? cachedEntitlements.get(pid) : null;
            if (Array.isArray(list) && (list.includes('*') || list.includes(key))) {
                return true;
            }
            return false;
        }
    });

    async function httpBankLoader(bankName) {
        if (!isHttpProtocol() || typeof global.fetch !== 'function') {
            throw new Error('Remote bank loading is unavailable offline or on file://');
        }
        const link = (global.ArcadeProfile && typeof global.ArcadeProfile.getCloudLink === 'function')
            ? global.ArcadeProfile.getCloudLink()
            : null;
        const headers = {};
        if (link && link.studentToken) {
            headers.Authorization = `Bearer ${link.studentToken}`;
        }
        const res = await global.fetch(`/api/banks/${encodeURIComponent(bankName)}`, {
            method: 'GET',
            credentials: 'same-origin',
            headers
        });
        if (!res.ok) {
            if (global.ArcadeDiagnostics && typeof global.ArcadeDiagnostics.logEvent === 'function') {
                global.ArcadeDiagnostics.logEvent('sync', 'remote_bank_http_error', { bankName, status: res.status });
            }
            throw new Error(`Failed to load remote bank "${bankName}" (${res.status})`);
        }
        const payload = await res.json();
        return payload && payload.data !== undefined ? payload.data : null;
    }

    function refreshAdapter() {
        if (!global.ArcadeProfile || !global.ArcadeDB) return false;
        if (!isHttpProtocol()) {
            global.ArcadeProfile.setStorageAdapter(null);
            global.ArcadeDB.setBankLoader(null);
            return false;
        }
        const link = typeof global.ArcadeProfile.getCloudLink === 'function'
            ? global.ArcadeProfile.getCloudLink()
            : { linked: false };
        if (link && link.linked) {
            global.ArcadeProfile.setStorageAdapter(HttpStorageAdapter);
            global.ArcadeDB.setBankLoader(httpBankLoader);
            return true;
        }
        global.ArcadeProfile.setStorageAdapter(null);
        global.ArcadeDB.setBankLoader(null);
        return false;
    }

    async function joinClassCode(rawCode) {
        if (!isHttpProtocol() || typeof global.fetch !== 'function') {
            return { ok: false, error: 'Cloud linking requires online HTTP access.' };
        }
        const code = String(rawCode || '').trim().toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(code)) {
            return { ok: false, error: 'Enter a 6-character class code (letters and numbers).' };
        }
        const profile = global.ArcadeProfile.loadProfile();
        try {
            const res = await global.fetch('/api/class-link/join', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    classCode: code,
                    profileId: profile.profileId,
                    snapshot: profile
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.studentToken) {
                return { ok: false, error: data.error || `Could not link class code (${res.status})` };
            }
            global.ArcadeProfile.setCloudLink({
                classCode: data.classCode || code,
                studentToken: data.studentToken,
                entitlements: Array.isArray(data.entitlements) ? data.entitlements : []
            });
            if (Array.isArray(data.entitlements)) {
                cachedEntitlements.set(profile.profileId, data.entitlements);
            }
            refreshAdapter();
            const syncRes = await global.ArcadeProfile.syncProfile();
            return {
                ok: true,
                classCode: data.classCode || code,
                entitlements: data.entitlements || [],
                sync: syncRes
            };
        } catch {
            return { ok: false, error: 'Network error while linking class code.' };
        }
    }

    function unlinkCurrentProfile() {
        if (global.ArcadeProfile && typeof global.ArcadeProfile.clearCloudLink === 'function') {
            const profile = global.ArcadeProfile.loadProfile();
            cachedEntitlements.delete(profile.profileId);
            global.ArcadeProfile.clearCloudLink();
        }
        refreshAdapter();
        return { ok: true };
    }

    function syncNow() {
        refreshAdapter();
        if (!global.ArcadeProfile || typeof global.ArcadeProfile.syncProfile !== 'function') {
            return Promise.resolve({ ok: false, skipped: true });
        }
        return global.ArcadeProfile.syncProfile();
    }

    function isLinked() {
        if (!isHttpProtocol() || !global.ArcadeProfile || typeof global.ArcadeProfile.getCloudLink !== 'function') {
            return false;
        }
        return Boolean(global.ArcadeProfile.getCloudLink().linked);
    }

    global.ArcadeCloud = {
        HttpStorageAdapter,
        isAvailable: isHttpProtocol,
        isLinked,
        refreshAdapter,
        joinClassCode,
        unlinkCurrentProfile,
        syncNow
    };

    refreshAdapter();
})(typeof window !== 'undefined' ? window : globalThis);
