export const ALL_GAME_IDS = Object.freeze([
    'plane',
    'dino',
    'astro_math',
    'word_quest',
    'fraction_dash',
    'science_explorer',
    'life_math',
    'castle_siege',
    'logic_patterns',
    'star_market',
    'story_detective',
    'us_states',
    'spelling_bee'
]);

export const CORE_FREE_FEATURES = new Set([
    'core_games',
    'grade_3',
    'grade_4',
    'grade_5',
    'local_profile',
    'daily_quests',
    'star_shop',
    'sticker_album',
    'smart_review',
    'parent_report',
    ...ALL_GAME_IDS
]);

export const PAID_FEATURE_KEYS = Object.freeze({
    CLOUD_SYNC: 'cloud_sync',
    MULTI_DEVICE_FAMILY: 'multi_device_family',
    EXTENDED_OER_BANKS: 'extended_oer_banks',
    GRADE6_PLUS: 'grade6_plus',
    REPORT_EXPORTS: 'report_exports',
    AI_EXPLANATIONS: 'ai_explanations',
    TEACHER_DASHBOARD: 'teacher_dashboard'
});

export const FAMILY_ENTITLEMENTS = Object.freeze([
    PAID_FEATURE_KEYS.CLOUD_SYNC,
    PAID_FEATURE_KEYS.MULTI_DEVICE_FAMILY,
    PAID_FEATURE_KEYS.EXTENDED_OER_BANKS,
    PAID_FEATURE_KEYS.GRADE6_PLUS,
    PAID_FEATURE_KEYS.REPORT_EXPORTS,
    PAID_FEATURE_KEYS.AI_EXPLANATIONS
]);

export const CLASSROOM_ENTITLEMENTS = Object.freeze([
    ...FAMILY_ENTITLEMENTS,
    PAID_FEATURE_KEYS.TEACHER_DASHBOARD
]);

export const SEAT_CAPS = Object.freeze({
    free: 0,
    family: 5,
    classroom: 35
});

export function getEntitlementsForPrice(priceId, env = {}) {
    const id = String(priceId || '').trim();
    if (!id) return [];
    if (env.STRIPE_PRICE_CLASSROOM && id === env.STRIPE_PRICE_CLASSROOM) {
        return [...CLASSROOM_ENTITLEMENTS];
    }
    if (env.STRIPE_PRICE_FAMILY && id === env.STRIPE_PRICE_FAMILY) {
        return [...FAMILY_ENTITLEMENTS];
    }
    return [];
}

export function getSeatCapForEntitlements(entitlements = []) {
    const list = Array.isArray(entitlements) ? entitlements : [];
    if (list.includes('*') || list.includes(PAID_FEATURE_KEYS.TEACHER_DASHBOARD)) {
        return SEAT_CAPS.classroom;
    }
    if (list.includes(PAID_FEATURE_KEYS.CLOUD_SYNC) || list.includes(PAID_FEATURE_KEYS.MULTI_DEVICE_FAMILY)) {
        return SEAT_CAPS.family;
    }
    return SEAT_CAPS.free;
}

export function isEntitled(featureKey, activeEntitlements = []) {
    const key = String(featureKey || '').trim();
    if (!key) return false;
    if (CORE_FREE_FEATURES.has(key) || key.startsWith('core_')) return true;
    const list = Array.isArray(activeEntitlements) ? activeEntitlements : [];
    return list.includes('*') || list.includes(key);
}

export async function getActiveEntitlements(env, adultId) {
    if (!env || !env.DB || !adultId) return [];
    const { results } = await env.DB.prepare(
        `SELECT feature_key FROM entitlements
         WHERE adult_id = ?
           AND status = 'active'
           AND (expires_at IS NULL OR expires_at > datetime('now'))`
    ).bind(adultId).all();
    const seen = new Set();
    for (const row of results || []) {
        if (row && row.feature_key) seen.add(String(row.feature_key));
    }
    return Array.from(seen).sort();
}

export async function invalidateClassCachesForAdult(env, adultId) {
    if (!env || !env.DB || !env.KV || !adultId) return;
    const { results } = await env.DB.prepare(
        'SELECT class_code FROM class_links WHERE adult_id = ?'
    ).bind(adultId).all();
    for (const row of results || []) {
        if (row && row.class_code) {
            await env.KV.delete(`class:${row.class_code}`);
        }
    }
}
