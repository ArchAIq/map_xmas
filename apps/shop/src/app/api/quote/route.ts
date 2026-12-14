import { NextResponse } from 'next/server';
import { db } from '@/db';
import { variants } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getRouter } from '@/lib/providers';
import type { ShipAddress } from '@mapgift/print-providers';

interface QuoteBody {
	variantId: string;
	quantity: number;
	address: ShipAddress;
	currency?: string;
}

/** Live fulfillment quotes across all configured providers for one line item. */
export async function POST(req: Request): Promise<Response> {
	const body = (await req.json()) as QuoteBody;
	if (!body?.variantId || !body?.address?.country) {
		return NextResponse.json({ error: 'variantId and address.country required' }, { status: 400 });
	}

	const variant = db.select().from(variants).where(eq(variants.id, body.variantId)).get();
	if (!variant) return NextResponse.json({ error: 'variant not found' }, { status: 404 });

	const router = getRouter();
	const quotes = await router
		.quoteAll({
			address: body.address,
			currency: body.currency ?? 'USD',
			items: [
				{
					sku: variant.id,
					quantity: body.quantity ?? 1,
					providerRefs: (variant.providerRefs as Record<string, string>) ?? {},
					asset: { url: 'https://quote-placeholder.invalid/a.pdf', md5: '', widthPx: 0, heightPx: 0 },
				},
			],
		})
		.catch(() => []);

	// production price base = our retail margin anchor; provider quotes = shipping+print sanity
	return NextResponse.json({
		retailMinor: variant.priceMinor,
		quotes: quotes.map((q) => ({
			provider: q.provider,
			totalMinor: q.totalMinor,
			currency: q.currency,
			shippingOptions: q.shippingOptions,
			expiresAt: q.expiresAt,
		})),
	});
}
