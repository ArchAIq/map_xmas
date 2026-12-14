import { ProviderError } from './types';
import type { ProviderId, PrintProvider, QuoteRequest, QuoteResponse, OrderRequest, OrderResponse } from './types';
import { CloudprinterProvider } from './cloudprinter';
import { ProdigiProvider } from './prodigi';
import { GelatoProvider } from './gelato';
import { MockProvider } from './mock';

/**
 * FulfillmentRouter — fans quotes out across enabled providers and picks
 * the cheapest winning option; order placement targets one provider.
 *
 * Routing preference per SKU x country lives in the shop DB
 * (variants.providerRefs + routing rules); this router is the generic
 * price/ETA tiebreaker + fan-out helper.
 */

export interface ProviderSet {
	cloudprinter?: CloudprinterProvider;
	prodigi?: ProdigiProvider;
	gelato?: GelatoProvider;
	mock?: MockProvider;
}

export class FulfillmentRouter {
	private readonly providers: Partial<Record<ProviderId, PrintProvider>>;

	constructor(set: ProviderSet) {
		this.providers = {};
		if (set.cloudprinter) this.providers.cloudprinter = set.cloudprinter;
		if (set.prodigi) this.providers.prodigi = set.prodigi;
		if (set.gelato) this.providers.gelato = set.gelato;
		if (set.mock) this.providers.mock = set.mock;
		if (Object.keys(this.providers).length === 0) {
			this.providers.mock = new MockProvider();
		}
	}

	enabled(): PrintProvider[] {
		return Object.values(this.providers).filter((p): p is PrintProvider => !!p);
	}

	get(provider: ProviderId): PrintProvider {
		const p = this.providers[provider];
		if (!p) throw new ProviderError(provider, 'provider not configured');
		return p;
	}

	/** Quotes from every enabled provider that answers; failures surface per-provider. */
	async quoteAll(req: QuoteRequest, providers?: ProviderId[]): Promise<QuoteResponse[]> {
		const targets = (providers ?? (Object.keys(this.providers) as ProviderId[]))
			.map((id) => this.providers[id])
			.filter((p): p is PrintProvider => !!p);

		const results = await Promise.allSettled(targets.map((p) => p.quote(req)));
		const quotes: QuoteResponse[] = [];
		const failures: string[] = [];
		results.forEach((r, i) => {
			if (r.status === 'fulfilled') quotes.push(r.value);
			else failures.push(String((r.reason as Error)?.message ?? r.reason));
		});
		if (quotes.length === 0 && failures.length > 0) {
			throw new ProviderError(targets[0]?.id ?? 'mock', `all providers failed: ${failures.join('; ')}`);
		}
		return quotes;
	}

	/** Best quote = cheapest totalMinor that covers all requested items. */
	bestQuote(req: QuoteRequest, providers?: ProviderId[]): Promise<QuoteResponse | null> {
		return this.quoteAll(req, providers).then((quotes) => {
			if (quotes.length === 0) return null;
			return quotes.reduce((best, q) => (q.totalMinor < best.totalMinor ? q : best));
		});
	}

	createOrder(provider: ProviderId, req: OrderRequest): Promise<OrderResponse> {
		return this.get(provider).createOrder(req);
	}

	cancelOrder(provider: ProviderId, externalId: string): Promise<void> {
		return this.get(provider).cancelOrder(externalId);
	}
}

export { CloudprinterProvider, ProdigiProvider, GelatoProvider, MockProvider };
export { verifyCallbackSignature } from './cloudprinter';
export * from './types';
