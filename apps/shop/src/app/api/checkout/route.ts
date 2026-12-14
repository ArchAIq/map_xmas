import { NextResponse } from 'next/server';
import { db, uid, nowIso } from '@/db';
import { orders, orderItems, variants, designs } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { enqueueRender } from '@/lib/fulfillment';

interface CheckoutBody {
	designId: string;
	variantId: string;
	quantity: number;
	email: string;
	address: {
		name: string;
		line1: string;
		line2?: string;
		city: string;
		state?: string;
		postcode: string;
		country: string;
		phone?: string;
	};
}

/**
 * Creates a paid order + render job and hands back a payment target:
 *  - Stripe Checkout URL when STRIPE_SECRET_KEY exists
 *  - /dev/pay/<orderId> local mock otherwise (keyless dev loop)
 *
 * In the mock path the order is marked paid immediately so fulfillment
 * proceeds without a Stripe round-trip; with Stripe, the webhook marks it.
 */
export async function POST(req: Request): Promise<Response> {
	const body = (await req.json()) as CheckoutBody;
	if (!body?.designId || !body?.variantId || !body?.email || !body?.address?.country) {
		return NextResponse.json({ error: 'designId, variantId, email, address required' }, { status: 400 });
	}

	const design = db.select().from(designs).where(eq(designs.id, body.designId)).get();
	const variant = db.select().from(variants).where(eq(variants.id, body.variantId)).get();
	if (!design || !variant) return NextResponse.json({ error: 'design/variant not found' }, { status: 404 });

	const quantity = Math.max(1, body.quantity ?? 1);
	const orderId = uid('ord_');
	const totalMinor = variant.priceMinor * quantity;

	db.insert(orders)
		.values({
			id: orderId,
			status: 'pending',
			email: body.email,
			shipTo: { ...body.address },
			currency: 'USD',
			totalMinor,
			createdAt: nowIso(),
		})
		.run();
	db.insert(orderItems)
		.values({ id: uid('oi_'), orderId, variantId: variant.id, designId: design.id, quantity, unitMinor: variant.priceMinor })
		.run();

	const stripeKey = process.env.STRIPE_SECRET_KEY;
	if (stripeKey) {
		const { default: Stripe } = await import('stripe');
		const stripe = new Stripe(stripeKey);
		const base = process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000';
		const session = await stripe.checkout.sessions.create({
			mode: 'payment',
			customer_email: body.email,
			line_items: [
				{
					quantity,
					price_data: {
						currency: 'usd',
						unit_amount: variant.priceMinor,
						product_data: { name: `Map Gift — ${variant.label}` },
					},
				},
			],
			metadata: { orderId },
			success_url: `${base}/orders/${orderId}`,
			cancel_url: `${base}/design`,
		});
		db.update(orders).set({ checkoutRef: session.id }).where(eq(orders.id, orderId)).run();
		return NextResponse.json({ orderId, checkoutUrl: session.url, mode: 'stripe' });
	}

	// mock checkout: mark paid + enqueue render immediately
	db.update(orders).set({ status: 'paid', checkoutRef: `mock:${orderId}` }).where(eq(orders.id, orderId)).run();
	await enqueueRender(design.id);
	return NextResponse.json({ orderId, checkoutUrl: `/dev/pay/${orderId}`, mode: 'mock' });
}

/** dev helper: list orders (no auth — dev only) */
export async function GET(): Promise<Response> {
	const rows = db.select().from(orders).orderBy(orders.createdAt).limit(50).all();
	const ids = rows.map((r) => r.id);
	const items = ids.length > 0 ? db.select().from(orderItems).where(inArray(orderItems.orderId, ids)).all() : [];
	return NextResponse.json({ orders: rows, items });
}
