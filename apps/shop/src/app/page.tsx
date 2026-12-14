import { db } from '@/db';
import { products, variants } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { seedIfEmpty } from '@/db/seed';

export const dynamic = 'force-dynamic';

const STYLE_COUNT = 73; // Cartis built-ins + Map Gift packs

export default function Home(): React.ReactNode {
	seedIfEmpty();
	const product = db.select().from(products).limit(1).get();
	const variantsAll = product ? db.select().from(variants).where(eq(variants.productId, product.id)).all() : [];

	return (
		<main className="mx-auto max-w-5xl px-6 py-16">
			<header className="mb-14 text-center">
				<h1 className="text-5xl font-black tracking-tight">Map Gift</h1>
				<p className="mt-2 text-xl font-bold text-accent">Make your Map Gift</p>
				<p className="mt-4 text-lg text-slate-600">
					Design a personalized map poster in {STYLE_COUNT}+ styles — 3D city, vintage atlas, LEGO bricks, GTA neon,
					rave glow and more. Printed by verified local shops and shipped worldwide.
				</p>
				<div className="mt-8 flex justify-center gap-4">
					<a className="btn btn-primary" href="/design">
						Make your Map Gift
					</a>
					<a className="btn" href="/orders" style={{ background: '#fff', border: '1px solid #e2e8f0', padding: '0.9rem 1.6rem' }}>
						Track an order
					</a>
				</div>
			</header>

			<section className="grid gap-4 sm:grid-cols-2">
				{variantsAll.map((v) => (
					<div key={v.id} className="card p-6">
						<h2 className="font-bold">{v.label}</h2>
						<p className="mt-1 text-sm text-slate-500">
							{v.sizeW}×{v.sizeH}in · {v.paper} paper {v.frame !== 'none' ? `· ${v.frame} frame` : ''}
						</p>
						<p className="mt-3 text-xl font-black">${(v.priceMinor / 100).toFixed(2)}</p>
						<a className="btn btn-primary mt-4 w-full" href={`/design?variant=${v.id}`}>
							Personalize
						</a>
					</div>
				))}
			</section>

			<footer className="mt-16 text-center text-xs text-slate-400">
				Maps © OpenStreetMap contributors. Prints are Produced Works under the ODbL — attribution ships on every poster.
			</footer>
		</main>
	);
}
