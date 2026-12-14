import { db, uid, nowIso } from '../db';
import { renderJobs, designs, orders, orderItems, fulfillmentOrders, variants } from '../db/schema';
import { eq } from 'drizzle-orm';
import { getRouter } from './providers';
import type { ShipAddress, PrintLineItem, ShippingOption } from '@mapgift/print-providers';

export async function enqueueRender(designId: string): Promise<string> {
	const jobId = uid('job_');
	db.insert(renderJobs)
		.values({ id: jobId, designId, status: 'pending', createdAt: nowIso(), updatedAt: nowIso() })
		.run();
	db.update(designs).set({ status: 'rendering' }).where(eq(designs.id, designId)).run();
	return jobId;
}

/** Called by the worker callback when the 300 DPI print file is stored. */
export async function completeRender(jobId: string, printUrl: string, printMd5: string, previewUrl?: string): Promise<void> {
	const job = db.select().from(renderJobs).where(eq(renderJobs.id, jobId)).get();
	if (!job) return;
	db.update(renderJobs)
		.set({ status: 'done', printUrl, printMd5, previewUrl, updatedAt: nowIso() })
		.where(eq(renderJobs.id, jobId))
		.run();
	db.update(designs)
		.set({ status: 'ready', printUrl, printMd5, previewUrl })
		.where(eq(designs.id, job.designId))
		.run();

	// find unpaid orders whose items use this design -> try dispatching fulfillment
	const items = db.select().from(orderItems).where(eq(orderItems.designId, job.designId)).all();
	for (const item of items) {
		await tryDispatchFulfillment(item.orderId);
	}
}

export async function failRender(jobId: string, error: string): Promise<void> {
	const job = db.select().from(renderJobs).where(eq(renderJobs.id, jobId)).get();
	if (!job) return;
	db.update(renderJobs).set({ status: 'failed', error, updatedAt: nowIso() }).where(eq(renderJobs.id, jobId)).run();
	db.update(designs).set({ status: 'failed' }).where(eq(designs.id, job.designId)).run();
}

/**
 * Dispatch an order to the best print provider once every line's design
 * print file is ready. Idempotent: skips orders already fulfilling.
 */
export async function tryDispatchFulfillment(orderId: string): Promise<void> {
	const order = db.select().from(orders).where(eq(orders.id, orderId)).get();
	if (!order || order.status !== 'paid') return;

	const existing = db.select().from(fulfillmentOrders).where(eq(fulfillmentOrders.orderId, orderId)).all();
	if (existing.length > 0) return;

	const items = db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).all();
	const designRows = items.map((i) => db.select().from(designs).where(eq(designs.id, i.designId)).get());
	if (designRows.some((d) => !d || d.status !== 'ready' || !d.printUrl)) return; // still rendering

	const address = (order.shipTo ?? {}) as ShipAddress;
	const lineItems: PrintLineItem[] = items.map((i, idx) => {
		const variant = db.select().from(variants).where(eq(variants.id, i.variantId)).get();
		return {
			sku: variant?.id ?? `sku-${idx}`,
			quantity: i.quantity,
			providerRefs: (variant?.providerRefs as Record<string, string>) ?? {},
			asset: {
				url: designRows[idx]!.printUrl!,
				md5: designRows[idx]!.printMd5 ?? '',
				widthPx: 0,
				heightPx: 0,
			},
		};
	});

	const router = getRouter();
	const quotes = await router.quoteAll(
		{ address, currency: order.currency, items: lineItems },
		// mock first in dev; real providers ordered by env config
		process.env.FULFILLMENT_ORDER?.split(',') as never[] | undefined,
	);
	if (quotes.length === 0) return;
	const quote = quotes.reduce((best, q) => (q.totalMinor < best.totalMinor ? q : best));
	const shipping: ShippingOption = quote.shippingOptions[0] ?? { id: 'standard', label: 'Standard', priceMinor: 0, currency: order.currency };

	const resp = await router.createOrder(quote.provider, {
		reference: orderId,
		address,
		currency: order.currency,
		items: lineItems,
		shipping,
		callbackUrl: `${process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000'}/api/webhooks/print?provider=${quote.provider}`,
	});

	db.insert(fulfillmentOrders)
		.values({
			id: uid('fo_'),
			orderId,
			provider: quote.provider,
			externalId: resp.externalId,
			status: 'sent',
			shippingOptionId: shipping.id,
			updatedAt: nowIso(),
		})
		.run();
	db.update(orders).set({ status: 'fulfilling' }).where(eq(orders.id, orderId)).run();
}

/** Apply a normalized provider event to fulfillment state. */
export async function applyFulfillmentEvent(provider: string, externalId: string, status: string, extra: { tracking?: string; trackingUrl?: string; reason?: string }): Promise<void> {
	const rows = db.select().from(fulfillmentOrders).where(eq(fulfillmentOrders.externalId, externalId)).all();
	const row = rows.find((r) => r.provider === provider);
	if (!row) return;
	db.update(fulfillmentOrders)
		.set({ status, tracking: extra.tracking, trackingUrl: extra.trackingUrl, updatedAt: nowIso() })
		.where(eq(fulfillmentOrders.id, row.id))
		.run();

	const order = db.select().from(orders).where(eq(orders.id, row.orderId)).get();
	if (!order) return;
	if (status === 'shipped') db.update(orders).set({ status: 'shipped' }).where(eq(orders.id, order.id)).run();
	if (status === 'error' || status === 'cancelled') db.update(orders).set({ status: 'fulfilling' }).where(eq(orders.id, order.id)).run();
}
