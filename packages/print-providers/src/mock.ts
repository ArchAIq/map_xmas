import { ProviderError } from './types';
import type { ProviderId, ProviderEvent, PrintProvider, QuoteRequest, QuoteResponse, OrderRequest, OrderResponse, ShippingOption } from './types';

/**
 * In-memory sandbox mock provider — the whole shop flow runs keyless in
 * dev: quotes always succeed, orders progress through a scripted
 * lifecycle, and emitMockWebhook() drives the shop's webhook route.
 */
export class MockProvider implements PrintProvider {
	readonly id: ProviderId = 'mock';
	readonly label = 'Sandbox Mock (dev only)';

	private orders = new Map<string, string>();

	async countries(): Promise<string[]> {
		return ['*'];
	}

	async quote(req: QuoteRequest): Promise<QuoteResponse> {
		const production = req.items.reduce((acc, i) => acc + 1499 * i.quantity, 0);
		const options: ShippingOption[] = [
			{ id: 'mock-standard', label: 'Mock Standard (3-5 days)', priceMinor: 599, currency: req.currency, minDays: 3, maxDays: 5, token: 'mock-standard' },
			{ id: 'mock-express', label: 'Mock Express (1-2 days)', priceMinor: 1499, currency: req.currency, minDays: 1, maxDays: 2, token: 'mock-express' },
		];
		return {
			provider: this.id,
			totalMinor: production + options[0]!.priceMinor,
			currency: req.currency,
			shippingOptions: options,
		};
	}

	async createOrder(req: OrderRequest): Promise<OrderResponse> {
		const externalId = `mock_${req.reference}`;
		this.orders.set(externalId, 'validated');
		return { provider: this.id, externalId, status: 'validated' };
	}

	async cancelOrder(externalId: string): Promise<void> {
		this.orders.set(externalId, 'cancelled');
	}

	parseWebhook(_headers: Record<string, string>, body: unknown): ProviderEvent | null {
		return body as ProviderEvent;
	}

	/** simulate the lifecycle: validated -> in_production -> produced -> shipped */
	emitMockWebhook(reference: string, externalId: string, stage: ProviderEvent['type'], tracking?: string): ProviderEvent {
		switch (stage) {
			case 'validated':
				return { type: 'validated', externalId, reference };
			case 'in_production':
				return { type: 'in_production', externalId, reference };
			case 'produced':
				return { type: 'produced', externalId, reference };
			case 'shipped':
				return { type: 'shipped', externalId, reference, tracking: tracking ?? 'MOCKTRACK0001', trackingUrl: 'https://example.com/track/mock' };
			case 'cancelled':
				return { type: 'cancelled', externalId, reference, reason: 'mock cancel' };
			case 'error':
				return { type: 'error', externalId, reference, cause: 'mock error' };
			default:
				throw new ProviderError(this.id, 'unknown stage');
		}
	}
}
