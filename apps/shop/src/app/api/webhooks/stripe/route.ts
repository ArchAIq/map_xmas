import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { db, nowIso } from '@/db';
import { orders, orderItems, webhookEvents } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { enqueueRender } from '@/lib/fulfillment';

/**
 * Stripe webhook: on checkout.session.completed mark paid + enqueue render.
 * Signature verified with STRIPE_WEBHOOK_SECRET (required in production).
 */
export async function POST(req: Request): Promise<Response> {
	const stripeKey = process.env.STRIPE_SECRET_KEY;
	const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
	if (!stripeKey || !webhookSecret) {
		return NextResponse.json({ error: 'stripe not configured' }, { status: 400 });
	}

	const { default: Stripe } = await import('stripe');
	const stripe = new Stripe(stripeKey);
	const payload = await req.text();
	const sig = req.headers.get('stripe-signature') ?? '';

	let event: Stripe.Event;
	try {
		event = stripe.webhooks.constructEvent(payload, sig, webhookSecret);
	} catch (err) {
		return NextResponse.json({ error: `signature failed: ${String(err)}` }, { status: 400 });
	}

	db.insert(webhookEvents).values({ provider: 'stripe', type: event.type, payload: event as unknown, createdAt: nowIso() }).run();

	if (event.type === 'checkout.session.completed') {
		const session = event.data.object as Stripe.Checkout.Session;
		const orderId = session.metadata?.orderId;
		if (orderId) {
			db.update(orders).set({ status: 'paid', checkoutRef: session.id }).where(eq(orders.id, orderId)).run();
			const rows = db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).all();
			for (const row of rows) await enqueueRender(row.designId);
		}
	}

	return NextResponse.json({ received: true });
}
