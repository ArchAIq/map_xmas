import { redirect } from 'next/navigation';
import { db, nowIso } from '@/db';
import { orders, orderItems } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { enqueueRender } from '@/lib/fulfillment';

export const dynamic = 'force-dynamic';

/** Mock payment confirmation: marks paid, enqueues render, goes to order page. */
export default async function DevPayConfirm({ params }: { params: Promise<{ orderId: string }> }): Promise<never> {
	const { orderId } = await params;
	const order = db.select().from(orders).where(eq(orders.id, orderId)).get();
	if (!order) redirect('/orders');

	if (order.status === 'pending') {
		db.update(orders).set({ status: 'paid', checkoutRef: `mock:${orderId}` }).where(eq(orders.id, orderId)).run();
		const items = db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).all();
		for (const item of items) await enqueueRender(item.designId);
	}
	void nowIso;
	redirect(`/orders/${orderId}`);
}
