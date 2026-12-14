import { db } from '@/db';
import { orders } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

/**
 * Dev mock payment: with no STRIPE_SECRET_KEY, checkout lands here and
 * "paying" marks the order paid + enqueues the render job (the real path
 * does this from the Stripe webhook).
 */
export default async function DevPayPage({ params }: { params: Promise<{ orderId: string }> }): Promise<React.ReactNode> {
	const { orderId } = await params;
	const order = db.select().from(orders).where(eq(orders.id, orderId)).get();
	if (!order) notFound();

	return (
		<main className="mx-auto max-w-md px-6 py-20 text-center">
			<h1 className="text-2xl font-black">Dev checkout</h1>
			<p className="mt-2 text-sm text-slate-500">
				No Stripe key configured — this page simulates a successful payment for order {orderId}.
			</p>
			<a className="btn btn-primary mt-8" href={`/dev/pay/${orderId}/confirm`}>
				Pay ${(order.totalMinor / 100).toFixed(2)} (mock)
			</a>
		</main>
	);
}
