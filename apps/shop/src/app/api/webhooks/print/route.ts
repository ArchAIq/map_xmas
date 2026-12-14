import { NextResponse } from 'next/server';
import { db, nowIso } from '@/db';
import { webhookEvents } from '@/db/schema';
import { getRouter, verifyCallbackSignature } from '@/lib/providers';
import { applyFulfillmentEvent } from '@/lib/fulfillment';

/**
 * Unified print-provider webhook intake:
 *  ?provider=cloudprinter — CloudSignal v2.1 (body.apikey == webhook key)
 *  ?provider=prodigi      — per-order CloudEvents callback (HMAC sig in query)
 *  ?provider=gelato       — dashboard webhook (x-gelato-signature header)
 *  ?provider=mock         — dev simulation POSTs
 */
export async function POST(req: Request): Promise<Response> {
	const url = new URL(req.url);
	const provider = url.searchParams.get('provider') ?? '';
	const body = await req.json().catch(() => null);
	if (!body) return NextResponse.json({ error: 'json body required' }, { status: 400 });

	const router = getRouter();
	let event = null;

	if (provider === 'cloudprinter') {
		event = router.get('cloudprinter').parseWebhook(Object.fromEntries(req.headers), body);
	} else if (provider === 'prodigi') {
		if (!verifyCallbackSignature(url.search, process.env.PRODIGI_CALLBACK_SECRET ?? 'dev-callback-secret')) {
			return NextResponse.json({ error: 'bad signature' }, { status: 401 });
		}
		event = router.get('prodigi').parseWebhook(Object.fromEntries(req.headers), body);
	} else if (provider === 'gelato') {
		event = router.get('gelato').parseWebhook(Object.fromEntries(req.headers), body);
	} else if (provider === 'mock') {
		event = router.get('mock').parseWebhook({}, body);
	} else {
		return NextResponse.json({ error: 'unknown provider' }, { status: 400 });
	}

	db.insert(webhookEvents).values({ provider, type: event?.type ?? 'ignored', payload: body, createdAt: nowIso() }).run();

	if (!event) return NextResponse.json({ received: true, ignored: true });

	await applyFulfillmentEvent(provider, event.externalId, event.type, {
		tracking: event.type === 'shipped' ? event.tracking : undefined,
		trackingUrl: event.type === 'shipped' ? event.trackingUrl : undefined,
		reason: event.type === 'cancelled' ? event.reason : event.type === 'error' ? event.cause : undefined,
	});

	// Cloudprinter ACK contract: 200/204; anything else triggers retries
	return new NextResponse(null, { status: 204 });
}
