import { db } from '@/db';
import { orders, orderItems, variants, designs, fulfillmentOrders, renderJobs } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }): Promise<React.ReactNode> {
	const { id } = await params;
	const order = db.select().from(orders).where(eq(orders.id, id)).get();
	if (!order) notFound();

	const items = db.select().from(orderItems).where(eq(orderItems.orderId, id)).all();
	const variantIds = items.map((i) => i.variantId);
	const designIds = items.map((i) => i.designId);
	const variantsRows = variantIds.length > 0 ? db.select().from(variants).where(inArray(variants.id, variantIds)).all() : [];
	const designsRows = designIds.length > 0 ? db.select().from(designs).where(inArray(designs.id, designIds)).all() : [];
	const fo = db.select().from(fulfillmentOrders).where(eq(fulfillmentOrders.orderId, id)).all();
	const jobs = designIds.length > 0 ? db.select().from(renderJobs).where(inArray(renderJobs.designId, designIds)).all() : [];

	return (
		<main className="mx-auto max-w-3xl px-6 py-14">
			<h1 className="mb-1 text-3xl font-black">Order {order.id}</h1>
			<p className="mb-8 text-sm uppercase tracking-widest font-bold text-indigo-600">{order.status}</p>

			<section className="space-y-3">
				{items.map((item) => {
					const variant = variantsRows.find((v) => v.id === item.variantId);
					const design = designsRows.find((d) => d.id === item.designId);
					const job = jobs.find((j) => j.designId === item.designId);
					return (
						<div key={item.id} className="card p-5">
							<div className="flex items-center justify-between">
								<div>
									<p className="font-bold">{variant?.label ?? item.variantId}</p>
									<p className="text-sm text-slate-500">× {item.quantity}</p>
								</div>
								<p className="font-black">${((item.unitMinor * item.quantity) / 100).toFixed(2)}</p>
							</div>
							{design?.previewUrl ? (
								<img src={design.previewUrl} alt="Design preview" className="mt-3 max-h-64 rounded-xl border border-slate-100" />
							) : null}
							<p className="mt-2 text-xs text-slate-400">
								render: {job?.status ?? 'queued'}
								{design?.status === 'ready' ? ' ✓ print file ready' : ''}
							</p>
						</div>
					);
				})}
			</section>

			{fo.length > 0 ? (
				<section className="card mt-6 p-5">
					<h2 className="mb-2 font-bold">Fulfillment</h2>
					{fo.map((f) => (
						<div key={f.id} className="text-sm text-slate-600">
							<p>
								<span className="font-bold">{f.provider}</span> · {f.status} {f.externalId ? `· ${f.externalId}` : ''}
							</p>
							{f.tracking ? (
								<p>
									Tracking: <span className="font-bold">{f.tracking}</span>
									{f.trackingUrl ? (
										<>
											{' '}
											<a href={f.trackingUrl} className="text-indigo-500 underline">
												track
											</a>
										</>
									) : null}
								</p>
							) : null}
						</div>
					))}
				</section>
			) : null}

			<p className="mt-8 text-center text-xs text-slate-400">
				Maps © OpenStreetMap contributors · Printed by verified local partners
			</p>
		</main>
	);
}
