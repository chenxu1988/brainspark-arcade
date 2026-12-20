import { verifyStripeSignature } from './_lib/crypto.js';
import { jsonResponse } from './_lib/auth.js';
import { getEntitlementsForPrice, invalidateClassCachesForAdult } from './_lib/entitlements.js';

function extractPriceId(obj) {
    if (!obj || typeof obj !== 'object') return '';
    if (obj.metadata && obj.metadata.price_id) return String(obj.metadata.price_id);
    if (obj.items && Array.isArray(obj.items.data) && obj.items.data[0] && obj.items.data[0].price) {
        return String(obj.items.data[0].price.id || '');
    }
    if (obj.plan && obj.plan.id) return String(obj.plan.id);
    return '';
}

function mapStripeStatus(stripeStatus) {
    const s = String(stripeStatus || 'active').toLowerCase();
    if (s === 'active' || s === 'trialing') return 'active';
    if (s === 'canceled' || s === 'cancelled') return 'canceled';
    return 'expired';
}

async function resolveAdultIdBySub(env, explicitId, subId) {
    if (explicitId) return explicitId;
    if (!subId) return '';
    const found = await env.DB.prepare(
        'SELECT adult_id FROM entitlements WHERE stripe_sub_id = ? LIMIT 1'
    ).bind(subId).first();
    return (found && found.adult_id) ? String(found.adult_id) : '';
}

export async function onRequestPost(context) {
    const { request, env } = context;
    if (!env.STRIPE_WEBHOOK_SECRET) {
        return jsonResponse({ error: 'Webhook secret not configured' }, 503);
    }

    const rawBody = await request.text();
    const sigHeader = request.headers.get('Stripe-Signature') || '';
    const valid = await verifyStripeSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET);
    if (!valid) {
        return jsonResponse({ error: 'Invalid Stripe signature' }, 400);
    }

    let event;
    try {
        event = JSON.parse(rawBody);
    } catch {
        return jsonResponse({ error: 'Invalid event JSON' }, 400);
    }

    const eventId = String((event && event.id) || '').trim();
    const eventType = String((event && event.type) || '').trim();
    const obj = (event && event.data && event.data.object) || {};
    if (!eventId || !eventType) {
        return jsonResponse({ error: 'Malformed Stripe event' }, 400);
    }

    // Idempotency guard
    const existing = await env.DB.prepare(
        'SELECT event_id FROM stripe_events WHERE event_id = ?'
    ).bind(eventId).first();
    if (existing) {
        return jsonResponse({ received: true, duplicate: true });
    }

    await env.DB.prepare(
        "INSERT INTO stripe_events (event_id, processed_at) VALUES (?, datetime('now'))"
    ).bind(eventId).run();

    if (
        eventType === 'checkout.session.completed' ||
        eventType === 'customer.subscription.created' ||
        eventType === 'customer.subscription.updated'
    ) {
        const subId = eventType === 'checkout.session.completed'
            ? (obj.subscription ? String(obj.subscription) : null)
            : (obj.id ? String(obj.id) : null);
        const customerId = obj.customer ? String(obj.customer) : null;
        const explicitAdultId = String(obj.client_reference_id || (obj.metadata && obj.metadata.adult_id) || '').trim();
        const adultId = await resolveAdultIdBySub(env, explicitAdultId, subId);

        const priceId = extractPriceId(obj);
        const featureKeys = getEntitlementsForPrice(priceId, env);
        const status = eventType === 'checkout.session.completed'
            ? 'active'
            : mapStripeStatus(obj.status);
        const expiresAt = obj.current_period_end
            ? new Date(Number(obj.current_period_end) * 1000).toISOString()
            : null;

        if (adultId && featureKeys.length > 0) {
            // Revoke any previously active entitlements no longer included in the updated plan (e.g. Classroom -> Family downgrade)
            if (eventType === 'customer.subscription.updated') {
                const { results: currentRows } = await env.DB.prepare(
                    "SELECT feature_key FROM entitlements WHERE adult_id = ? AND status = 'active'"
                ).bind(adultId).all();
                const nextSet = new Set(featureKeys);
                for (const row of currentRows || []) {
                    if (row && row.feature_key && !nextSet.has(row.feature_key)) {
                        await env.DB.prepare(
                            "UPDATE entitlements SET status = 'canceled', updated_at = datetime('now') WHERE adult_id = ? AND feature_key = ?"
                        ).bind(adultId, row.feature_key).run();
                    }
                }
            }

            for (const featureKey of featureKeys) {
                await env.DB.prepare(
                    `INSERT INTO entitlements (adult_id, feature_key, status, stripe_customer_id, stripe_sub_id, expires_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
                     ON CONFLICT(adult_id, feature_key) DO UPDATE SET
                       status = excluded.status,
                       stripe_customer_id = COALESCE(excluded.stripe_customer_id, entitlements.stripe_customer_id),
                       stripe_sub_id = COALESCE(excluded.stripe_sub_id, entitlements.stripe_sub_id),
                       expires_at = excluded.expires_at,
                       updated_at = datetime('now')`
                ).bind(adultId, featureKey, status, customerId, subId, expiresAt).run();
            }
            await invalidateClassCachesForAdult(env, adultId);
        }
    } else if (eventType === 'customer.subscription.deleted') {
        const subId = obj.id ? String(obj.id) : null;
        const explicitAdultId = String((obj.metadata && obj.metadata.adult_id) || '').trim();
        const adultId = await resolveAdultIdBySub(env, explicitAdultId, subId);
        if (subId) {
            await env.DB.prepare(
                "UPDATE entitlements SET status = 'canceled', updated_at = datetime('now') WHERE stripe_sub_id = ?"
            ).bind(subId).run();
        } else if (adultId) {
            await env.DB.prepare(
                "UPDATE entitlements SET status = 'canceled', updated_at = datetime('now') WHERE adult_id = ?"
            ).bind(adultId).run();
        }
        if (adultId) {
            await invalidateClassCachesForAdult(env, adultId);
        }
    }

    return jsonResponse({ received: true, duplicate: false });
}
