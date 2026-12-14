import { db } from '@/db';
import { products, variants } from '@/db/schema';
import { uid, nowIso } from './index';

/**
 * Dev catalog seed: one flagship product with the core SKU matrix
 * (12x18 matte unframed, 18x24 matte unframed, 18x24 framed black).
 * providerRefs map to real catalog ids once vendor accounts exist;
 * empty refs work with the sandbox mock provider.
 */
export function seedIfEmpty(): void {
	const existing = db.select().from(products).limit(1).get();
	if (existing) return;

	db.insert(products).values({ id: 'map_poster', name: 'Personalized Map Poster', description: 'Custom map print in 73+ styles' }).run();

	const skus = [
		{ id: 'var_12x18_matte', label: 'Classic 12×18" Print', w: 12, h: 18, paper: 'matte 200gsm', frame: 'none', price: 2900 },
		{ id: 'var_18x24_matte', label: 'Gallery 18×24" Print', w: 18, h: 24, paper: 'matte 250gsm', frame: 'none', price: 4900 },
		{
			id: 'var_18x24_frame_black',
			label: 'Gallery 18×24" — Black Frame',
			w: 18,
			h: 24,
			paper: 'matte 250gsm',
			frame: 'black wood',
			price: 8900,
		},
	];
	for (const sku of skus) {
		db.insert(variants)
			.values({
				id: sku.id,
				productId: 'map_poster',
				label: sku.label,
				sizeW: sku.w,
				sizeH: sku.h,
				paper: sku.paper,
				frame: sku.frame,
				priceMinor: sku.price,
				providerRefs: {
					cloudprinter: `poster_${sku.w}x${sku.h}`,
					prodigi: `GLOBAL-POS-${sku.w}x${sku.h}`,
					gelato: `poster_${sku.w}x${sku.h}_matte`,
				},
			})
			.run();
	}
	void uid;
	void nowIso;
}
