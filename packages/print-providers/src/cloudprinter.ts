import { createHmac, timingSafeEqual } from 'node:crypto';
import { ProviderError } from './types';
import type { ProviderId, ProviderEvent, PrintProvider, QuoteRequest, QuoteResponse, OrderRequest, OrderResponse } from './types';

/**
 * Cloudprinter Core API v1.0 adapter.
 * POST JSON to https://api.cloudprinter.com/cloudcore/1.0/<endpoint>;
 * every body carries { apikey }. Orders require files[] with HTTPS URL +
 * md5sum. CloudSignal v2.1 webhooks carry a SEPARATE webhook api key in
 * the body ("apikey") — verified against WEBHOOK_API_KEY, not the core key.
 */
export class CloudprinterProvider implements PrintProvider {
	readonly id: ProviderId = 'cloudprinter';
	readonly label = 'Cloudprinter (380+ print shops, 104 countries)';

	private readonly baseUrl: string;

	constructor(
		private readonly apiKey: string,
		private readonly webhookApiKey: string,
	) {
		this.baseUrl = process.env.CLOUDPRINTER_BASE_URL ?? 'https://api.cloudprinter.com/cloudcore/1.0';
	}

	private async call<T>(endpoint: string, payload: Record<string, unknown>): Promise<T> {
		const resp = await fetch(`${this.baseUrl}/${endpoint}`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ apikey: this.apiKey, ...payload }),
		});
		const text = await resp.text();
		let json: unknown;
		try {
			json = text ? JSON.parse(text) : {};
		} catch {
			throw new ProviderError(this.id, `non-JSON response from ${endpoint}`, resp.status, text.slice(0, 500));
		}
		if (!resp.ok) {
			throw new ProviderError(this.id, `${endpoint} failed`, resp.status, json);
		}
		return json as T;
	}

	async countries(): Promise<string[]> {
		const resp = await this.call<{ countries?: { iso: string }[] }>('shipping/countries', {});
		return (resp.countries ?? []).map((c) => c.iso);
	}

	async quote(req: QuoteRequest): Promise<QuoteResponse> {
		const resp = await this.call<{
			price?: number;
			vat?: number;
			currency?: string;
			expire_date?: string;
			subtotals?: { shipments?: { quote?: string; shipment_options?: { key?: string; label?: string; price?: number; delivery_time?: { min_days?: number; max_days?: number } }[] }[] };
		}>('orders/quote', {
			country: req.address.country,
			state: req.address.country === 'US' ? req.address.state : undefined,
			currency: req.currency,
			items: req.items.map((item) => ({
				reference: item.sku,
				product: item.providerRefs.cloudprinter,
				count: item.quantity,
				options: {},
			})),
		});

		const shipments = resp.subtotals?.shipments ?? [];
		const options = shipments.flatMap((s) =>
			(s.shipment_options ?? []).map((o) => ({
				id: `cp-${o.key}`,
				label: o.label ?? o.key ?? 'Shipping',
				priceMinor: Math.round((o.price ?? 0) * 100),
				currency: resp.currency ?? req.currency,
				minDays: o.delivery_time?.min_days,
				maxDays: o.delivery_time?.max_days,
				token: s.quote,
			})),
		);

		return {
			provider: this.id,
			totalMinor: Math.round(((resp.price ?? 0) + (resp.vat ?? 0)) * 100),
			currency: resp.currency ?? req.currency,
			shippingOptions: options,
			expiresAt: resp.expire_date,
			quoteId: shipments[0]?.quote,
		};
	}

	async createOrder(req: OrderRequest): Promise<OrderResponse> {
		const resp = await this.call<{ order?: string; state?: string }>('orders/add', {
			reference: req.reference,
			email: req.address.email,
			addresses: [
				{
					type: 'customer',
					name: req.address.name,
					street1: req.address.line1,
					street2: req.address.line2,
					city: req.address.city,
					state: req.address.state,
					zip: req.address.postcode,
					country: req.address.country,
					phone: req.address.phone,
				},
			],
			items: req.items.map((item) => ({
				reference: item.sku,
				product: item.providerRefs.cloudprinter,
				count: item.quantity,
				shipping_level: req.shipping.token ?? req.shipping.id,
				options: {},
				files: [
					{
						location: 'print',
						url: item.asset.url,
						md5sum: item.asset.md5,
					},
				],
			})),
		});
		return { provider: this.id, externalId: resp.order ?? req.reference, status: resp.state ?? 'created' };
	}

	async cancelOrder(externalId: string): Promise<void> {
		await this.call('orders/cancel', { reference: externalId });
	}

	parseWebhook(_headers: Record<string, string>, body: unknown): ProviderEvent | null {
		const b = body as { apikey?: string; type?: string; order?: string; order_reference?: string; tracking?: string; url?: string; cause?: string; message?: string };
		if (!b?.apikey || !secretsEqual(b.apikey, this.webhookApiKey)) return null;

		const externalId = b.order ?? '';
		const reference = b.order_reference ?? '';
		switch (b.type) {
			case 'CloudprinterOrderValidated':
			case 'ItemValidated':
				return { type: 'validated', externalId, reference };
			case 'ItemProduce':
				return { type: 'in_production', externalId, reference };
			case 'ItemProduced':
			case 'ItemPacked':
				return { type: 'produced', externalId, reference };
			case 'ItemShipped':
			case 'ItemDeliveryStarted':
				return { type: 'shipped', externalId, reference, tracking: b.tracking, trackingUrl: b.url };
			case 'ItemDeliveryCompleted':
				return { type: 'shipped', externalId, reference, tracking: b.tracking, trackingUrl: b.url };
			case 'ItemCanceled':
				return { type: 'cancelled', externalId, reference, reason: b.message ?? b.cause };
			case 'ItemError':
			case 'ItemDeliveryFailed':
				return { type: 'error', externalId, reference, cause: b.cause ?? b.message };
			default:
				return null;
		}
	}
}

function secretsEqual(a: string, b: string): boolean {
	const ab = Buffer.from(a);
	const bb = Buffer.from(b);
	return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function signCallbackUrl(baseUrl: string, params: Record<string, string>, secret: string): string {
	const url = new URL(baseUrl);
	for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
	const sig = createHmac('sha256', secret).update(url.search).digest('hex');
	url.searchParams.set('sig', sig);
	return url.toString();
}

export function verifyCallbackSignature(search: string, secret: string): boolean {
	const params = new URLSearchParams(search);
	const sig = params.get('sig');
	if (!sig) return false;
	params.delete('sig');
	const expected = createHmac('sha256', secret).update(params.toString()).digest('hex');
	return secretsEqual(sig, expected);
}
