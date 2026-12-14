import { ProviderError } from './types';
import type { ProviderId, ProviderEvent, PrintProvider, QuoteRequest, QuoteResponse, OrderRequest, OrderResponse } from './types';

/**
 * Gelato Orders API v4 adapter. order.gelatoapis.com + product catalog at
 * product.gelatoapis.com, auth X-API-KEY. Test mode = create orders with
 * orderType "draft" (validates payload/pricing without production).
 * Webhooks configured dashboard-side: order_status_updated,
 * order_item_status_updated, order_item_tracking_code_updated.
 */
export class GelatoProvider implements PrintProvider {
	readonly id: ProviderId = 'gelato';
	readonly label = 'Gelato v4 (250+ local hubs, 32 countries)';

	constructor(
		private readonly apiKey: string,
		private readonly webhookSecret: string,
	) {}

	private async call<T>(method: 'POST' | 'GET', host: 'order' | 'product', path: string, body?: unknown): Promise<T> {
		const baseUrl = host === 'order' ? 'https://order.gelatoapis.com' : 'https://product.gelatoapis.com';
		const resp = await fetch(`${baseUrl}${path}`, {
			method,
			headers: {
				'X-API-KEY': this.apiKey,
				'content-type': 'application/json',
			},
			body: body ? JSON.stringify(body) : undefined,
		});
		const json = (await resp.json().catch(() => ({}))) as unknown;
		if (!resp.ok) {
			throw new ProviderError(this.id, `${path} failed`, resp.status, json);
		}
		return json as T;
	}

	async countries(): Promise<string[]> {
		return [
			'US', 'CA', 'GB', 'DE', 'FR', 'NL', 'BE', 'ES', 'IT', 'AT', 'CH', 'SE', 'NO', 'DK', 'FI', 'PL', 'PT', 'IE', 'CZ', 'GR',
			'HU', 'RO', 'BG', 'HR', 'SK', 'SI', 'EE', 'LV', 'LT', 'LU', 'MT', 'CY', 'AU', 'NZ', 'JP',
		];
	}

	async quote(req: QuoteRequest): Promise<QuoteResponse> {
		const resp = await this.call<{
			items?: { priceTotalMinor?: number }[];
			shipmentMethods?: { shipmentMethodUid?: string; priceMinor?: number; currency?: string; deliveryTimeMinDays?: number; deliveryTimeMaxDays?: number }[];
		}>('POST', 'order', '/v4/orders:quote', {
			orderReferenceId: `quote-${Date.now()}`,
			currency: req.currency,
			recipient: {
				country: req.address.country,
				state: req.address.state,
				city: req.address.city,
				postcode: req.address.postcode,
				street1: req.address.line1,
				name: req.address.name,
			},
			products: req.items.map((item) => ({
				itemReferenceId: item.sku,
				productUid: item.providerRefs.gelato,
				quantity: item.quantity,
				files: [{ type: 'default', url: item.asset.url }],
			})),
		});

		const itemsTotal = (resp.items ?? []).reduce((acc, it) => acc + (it.priceTotalMinor ?? 0), 0);
		const shippingOptions = (resp.shipmentMethods ?? []).map((m) => ({
			id: m.shipmentMethodUid ?? 'normal',
			label: m.shipmentMethodUid ?? 'Shipping',
			priceMinor: m.priceMinor ?? 0,
			currency: m.currency ?? req.currency,
			minDays: m.deliveryTimeMinDays,
			maxDays: m.deliveryTimeMaxDays,
			token: m.shipmentMethodUid,
		}));

		return {
			provider: this.id,
			totalMinor: itemsTotal + (shippingOptions[0]?.priceMinor ?? 0),
			currency: req.currency,
			shippingOptions,
		};
	}

	async createOrder(req: OrderRequest): Promise<OrderResponse> {
		const isTest = process.env.GELATO_TEST_MODE === 'true';
		const resp = await this.call<{ orderId?: string; orderStatus?: string }>('POST', 'order', '/v4/orders', {
			orderType: isTest ? 'draft' : 'order',
			orderReferenceId: req.reference,
			customerReferenceId: req.address.email,
			currency: req.currency,
			shipmentMethodUid: req.shipping.token ?? 'normal',
			shippingAddress: {
				name: req.address.name,
				street1: req.address.line1,
				street2: req.address.line2,
				city: req.address.city,
				state: req.address.state,
				postcode: req.address.postcode,
				country: req.address.country,
				email: req.address.email,
				phone: req.address.phone,
			},
			items: req.items.map((item) => ({
				itemReferenceId: item.sku,
				productUid: item.providerRefs.gelato,
				quantity: item.quantity,
				files: [{ type: 'default', url: item.asset.url, hashMd5: item.asset.md5 }],
			})),
		});
		return { provider: this.id, externalId: resp.orderId ?? req.reference, status: resp.orderStatus ?? 'created' };
	}

	/** Gelato has no public cancel endpoint in v4 — cancellation is dashboard-side. */
	async cancelOrder(): Promise<void> {
		throw new ProviderError(this.id, 'cancellation must be done in the Gelato dashboard');
	}

	parseWebhook(headers: Record<string, string>, body: unknown): ProviderEvent | null {
		if (this.webhookSecret) {
			const got = headers['x-gelato-signature'] ?? headers['X-Gelato-Signature'] ?? '';
			if (!got) return null;
			// exact secret-sharing scheme configured in dashboard; compare as-is
			if (got !== this.webhookSecret) return null;
		}
		const b = body as { webhookNotificationType?: string; orderId?: string; orderReferenceId?: string; orderStatus?: string; trackingCode?: string; trackingUrl?: string; reason?: string };
		const externalId = b.orderId ?? '';
		const reference = b.orderReferenceId ?? '';
		switch (b.webhookNotificationType) {
			case 'order_status_updated':
			case 'order_item_status_updated': {
				const status = (b.orderStatus ?? '').toLowerCase();
				if (status.includes('cancel')) return { type: 'cancelled', externalId, reference };
				if (status.includes('error') || status.includes('failed')) return { type: 'error', externalId, reference, cause: b.reason };
				if (status.includes('ship')) return { type: 'shipped', externalId, reference, tracking: b.trackingCode, trackingUrl: b.trackingUrl };
				if (status.includes('print') || status.includes('production')) return { type: 'in_production', externalId, reference };
				return { type: 'validated', externalId, reference };
			}
			case 'order_item_tracking_code_updated':
				return { type: 'shipped', externalId, reference, tracking: b.trackingCode, trackingUrl: b.trackingUrl };
			default:
				return null;
		}
	}
}
