import { db } from '@/db';
import { orders, fulfillmentOrders } from '@/db/schema';
import { desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export default function OrdersPage(): React.ReactNode {
	const rows = db.select().from(orders).orderBy(desc(orders.createdAt)).limit(20).all();
	const fulfillments = db.select().from(fulfillmentOrders).all();

	return (
		<main className="mx-auto max-w-3xl px-6 py-14">
			<h1 className="mb-8 text-3xl font-black">Your orders</h1>
			{rows.length === 0 ? <p className="text-slate-500">No orders yet — design a map to get started.</p> : null}
			<div className="space-y-3">
				{rows.map((o) => {
					const fo = fulfillments.find((f) => f.orderId === o.id);
					return (
						<a key={o.id} href={`/orders/${o.id}`} className="card block p-5 hover:border-indigo-300">
							<div className="flex items-center justify-between">
								<div>
									<p className="font-bold">{o.id}</p>
									<p className="text-sm text-slate-500">
										{o.createdAt.slice(0, 10)} · ${(o.totalMinor / 100).toFixed(2)}
									</p>
								</div>
								<div className="text-right">
									<p className="text-xs font-bold uppercase tracking-wider text-indigo-600">{o.status}</p>
									{fo ? (
										<p className="text-xs text-slate-400">
											{fo.provider} · {fo.status}
											{fo.tracking ? ` · ${fo.tracking}` : ''}
										</p>
									) : null}
								</div>
							</div>
						</a>
					);
				})}
			</div>
		</main>
	);
}
