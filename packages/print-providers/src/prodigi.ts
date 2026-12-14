import { randomUUID } from 'node:crypto';
import { ProviderError } from './types';
import { signCallbackUrl } from './cloudprinter';
import type { ProviderId, ProviderEvent, PrintProvider, QuoteRequest, QuoteResponse, OrderRequest, OrderResponse } from './types';

/**
 * Prodigi Print API v5 adapter. Live https://api.prodigi.com, sandbox
 * https://api.sandbox.prodigi.com (sandbox_ prefixed keys, orders never
 * charged). Auth via X-API-Key; order creation supports Idempotency-Key.
 * v5 has NO global webhooks — each order carries its own callbackUrl
 * (HMAC-signed by signCallbackUrl, verified in the shop's webhook route).
 */
export class ProdigiProvider implements PrintProvider {
	readonly id: ProviderId = 'prodigi';
	readonly label = 'Prodigi v5 (museum-grade framed art, US/UK/EU/AU labs)';

	constructor(
		private readonly apiKey: string,
		private readonly callbackSecret: string,
		private readonly callbackBaseUrl: string,
	) {}

	private get baseUrl(): string {
		if (process.env.PRODIGI_BASE_URL) return process.env.PRODIGI_BASE_URL;
		return this.apiKey.startsWith('sandbox_') ? 'https://api.sandbox.prodigi.com' : 'https://api.prodigi.com';
	}

	private async call<T>(method: string, path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
		const headers: Record<string, string> = {
			'X-API-Key': this.apiKey,
			'content-type': 'application/json',
		};
		if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
		const resp = await fetch(`${this.baseUrl}${path}`, {
			method,
			headers,
			body: body ? JSON.stringify(body) : undefined,
		});
		const json = (await resp.json().catch(() => ({}))) as { outcome?: string; message?: string; error?: unknown };
		if (!resp.ok || (json.outcome && json.outcome !== 'created' && json.outcome !== 'ok')) {
			throw new ProviderError(this.id, json.message ?? `${path} failed`, resp.status, json);
		}
		return json as T;
	}

	async countries(): Promise<string[]> {
		return ['US', 'GB', 'AU', 'CA', 'DE', 'FR', 'NL', 'IE', 'ES', 'IT', 'NZ', 'NO', 'SE', 'DK', 'FI', 'AT', 'BE', 'CH', 'PL', 'PT'];
	}

	async quote(req: QuoteRequest): Promise<QuoteResponse> {
		const resp = await this.call<{
			quotes?: {
				id?: string;
				created?: string;
				shipping?: { carrier?: string; service?: string; cost?: { amount?: number; currency?: string }; estimatedDeliveryDays?: { minDays?: number; maxDays?: number } }[];
			}[];
		}>('POST', '/v5/quotes', {
			country: req.address.country,
			state: req.address.state,
			currencyCode: req.currency,
			items: req.items.map((item) => ({
				sku: item.providerRefs.prodigi ?? item.sku,
				quantity: item.quantity,
				assets: [{ url: item.asset.url }],
			})),
		});

		const quote = resp.quotes?.[0];
		const shippingOptions = (quote?.shipping ?? []).map((s, i) => ({
			id: `prodigi-${i}`,
			label: `${s.carrier ?? ''} ${s.service ?? ''}`.trim() || 'Shipping',
			priceMinor: Math.round((s.cost?.amount ?? 0) * 100),
			currency: s.cost?.currency ?? req.currency,
			minDays: s.estimatedDeliveryDays?.minDays,
			maxDays: s.estimatedDeliveryDays?.maxDays,
			token: quote?.id,
		}));

		return {
			provider: this.id,
			totalMinor: shippingOptions[0]?.priceMinor ?? 0,
			currency: req.currency,
			shippingOptions,
			quoteId: quote?.id,
		};
	}

	async createOrder(req: OrderRequest): Promise<OrderResponse> {
		const callbackUrl = req.callbackUrl
			? signCallbackUrl(req.callbackUrl, { orderId: req.reference }, this.callbackSecret)
			: undefined;
		const idempotencyKey = randomUUID();

		const resp = await this.call<{ order?: { id?: string; status?: string } }>(
			'POST',
			'/v5/orders',
			{
				idempotencyKey,
				callbackUrl,
				customerReference: req.reference,
				email: req.address.email,
				country: req.address.country,
				state: req.address.state,
				currencyCode: req.currency,
				shippingMethod: req.shipping.token,
				recipient: {
					name: req.address.name,
					companyName: undefined,
					address: {
						line1: req.address.line1,
						line2: req.address.line2,
						town: req.address.city,
						postcode: req.address.postcode,
						country: req.address.country,
						state: req.address.state,
					},
					phoneNumber: req.address.phone,
				},
				items: req.items.map((item) => ({
					reference: item.sku,
					sku: item.providerRefs.prodigi ?? item.sku,
					quantity: item.quantity,
					assets: [{ url: item.asset.url }],
				})),
			},
			idempotencyKey,
		);

		return { provider: this.id, externalId: resp.order?.id ?? req.reference, status: resp.order?.status ?? 'created' };
	}

	async cancelOrder(externalId: string): Promise<void> {
		await this.call('POST', `/v5/orders/${encodeURIComponent(externalId)}/cancellations`);
	}

	/** CloudEvents envelope; signature already verified by caller via verifyCallbackSignature */
	parseWebhook(_headers: Record<string, string>, body: unknown): ProviderEvent | null {
		const b = body as { type?: string; data?: { order?: { id?: string; reference?: string; status?: string; shipments?: { trackingNumber?: string; trackingUrl?: string }[] } } };
		const data = b?.data?.order;
		if (!b?.type || !data) return null;
		const externalId = data.id ?? '';
		const reference = data.reference ?? '';
		const tracking = data.shipments?.[0];

		if (b.type.endsWith('order.cancelled')) return { type: 'cancelled', externalId, reference };
		if (b.type.endsWith('order.paused')) return { type: 'error', externalId, reference, cause: 'paused' };
		if (b.type.endsWith('shipment.dispatched') || b.type.endsWith('shipment.delivered')) {
			return { type: 'shipped', externalId, reference, tracking: tracking?.trackingNumber, trackingUrl: tracking?.trackingUrl };
		}
		if (b.type.endsWith('order.status_changed')) {
			const status = (data.status ?? '').toLowerCase();
			if (status.includes('cancel')) return { type: 'cancelled', externalId, reference };
			if (status.includes('ship')) return { type: 'shipped', externalId, reference, tracking: tracking?.trackingNumber, trackingUrl: tracking?.trackingUrl };
			if (status.includes('print') || status.includes('product')) return { type: 'in_production', externalId, reference };
			return { type: 'validated', externalId, reference };
		}
		return null;
	}
}
