import { revokeSession } from '../_lib/auth.js';

export async function onRequestPost(context) {
    return revokeSession(context.request, context.env);
}
