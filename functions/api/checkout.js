import { jsonResponse, parseJsonBody, requireAdultSession } from './_lib/auth.js';

export async function onRequestPost(context) {
    const { request, env } = context;
    const { session, errorResponse } = await requireAdultSession(request, env);
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(request);
    if (!body) return jsonResponse({ error: 'Invalid JSON body' }, 400);

    const plan = String(body.plan || '').trim().toLowerCase();
    let priceId = '';
    if (plan === 'family') priceId = env.STRIPE_PRICE_FAMILY || '';
    else if (plan === 'classroom') priceId = env.STRIPE_PRICE_CLASSROOM || '';
    else return jsonResponse({ error: 'Plan must be "family" or "classroom"' }, 400);

    if (!env.STRIPE_SECRET_KEY || !priceId) {
        return jsonResponse({ error: 'Stripe checkout is not configured' }, 503);
    }

    const origin = new URL(request.url).origin;
    const params = new URLSearchParams();
    params.set('mode', 'subscription');
    params.set('client_reference_id', session.adultId);
    params.set('line_items[0][price]', priceId);
    params.set('line_items[0][quantity]', '1');
    params.set('metadata[adult_id]', session.adultId);
    params.set('metadata[price_id]', priceId);
    params.set('metadata[plan]', plan);
    params.set('subscription_data[metadata][adult_id]', session.adultId);
    params.set('subscription_data[metadata][price_id]', priceId);
    params.set('success_url', `${origin}/parent.html?checkout=success`);
    params.set('cancel_url', `${origin}/parent.html?checkout=cancel`);

    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params.toString()
    });

    const data = await stripeRes.json().catch(() => null);
    if (!stripeRes.ok || !data || !data.url) {
        return jsonResponse(
            { error: (data && data.error && data.error.message) || 'Could not create checkout session' },
            502
        );
    }

    return jsonResponse(
        { url: data.url, sessionId: data.id },
        200,
        { 'Set-Cookie': session.setCookieHeader }
    );
}
