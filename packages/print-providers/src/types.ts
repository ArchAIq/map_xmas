/**
 * Unified print-provider contracts. Every adapter (Cloudprinter,
 * Prodigi v5, Gelato v4, sandbox mock) implements the same surface so the
 * shop can route per SKU x destination without leaking vendor shapes.
 */

export type ProviderId = 'cloudprinter' | 'prodigi' | 'gelato' | 'mock';

export interface PrintAssetFile {
	/** HTTPS URL of the 300 DPI PDF/PNG (R2/S3) */
	url: string;
	/** MD5 hex — required by Cloudprinter, useful everywhere */
	md5: string;
	/** printed pixels width/height */
	widthPx: number;
	heightPx: number;
}

/** Normalized internal SKU (maps to per-provider catalog ids in the DB) */
export interface PrintLineItem {
	sku: string;
	quantity: number;
	providerRefs: Partial<Record<ProviderId, string>>;
	asset: PrintAssetFile;
}

export interface ShipAddress {
	name: string;
	line1: string;
	line2?: string;
	city: string;
	state?: string;
	postcode: string;
	country: string; // ISO-2
	email: string;
	phone?: string;
}

export interface QuoteRequest {
	address: ShipAddress;
	currency: string;
	items: PrintLineItem[];
}

export interface ShippingOption {
	id: string;
	label: string;
	priceMinor: number; // integer minor units (cents)
	currency: string;
	minDays?: number;
	maxDays?: number;
	/** provider-native token needed to place the order (quote hash / shipmentMethodUid) */
	token?: string;
}

export interface QuoteResponse {
	provider: ProviderId;
	/** total production + shipping for all items, minor units */
	totalMinor: number;
	currency: string;
	shippingOptions: ShippingOption[];
	expiresAt?: string; // ISO — Cloudprinter quotes expire in 48h
	/** raw provider quote id for order placement */
	quoteId?: string;
}

export interface OrderRequest {
	/** our order id, sent as merchant reference */
	reference: string;
	address: ShipAddress;
	currency: string;
	items: PrintLineItem[];
	/** chosen shipping option from a prior quote */
	shipping: ShippingOption;
	/** Prodigi: per-order webhook target (v5 has no global webhooks) */
	callbackUrl?: string;
}

export interface OrderResponse {
	provider: ProviderId;
	externalId: string;
	status: string;
}

export type ProviderEvent =
	| { type: 'validated'; externalId: string; reference: string }
	| { type: 'in_production'; externalId: string; reference: string }
	| { type: 'produced'; externalId: string; reference: string }
	| { type: 'shipped'; externalId: string; reference: string; tracking?: string; trackingUrl?: string }
	| { type: 'cancelled'; externalId: string; reference: string; reason?: string }
	| { type: 'error'; externalId: string; reference: string; cause?: string };

export interface PrintProvider {
	id: ProviderId;
	/** human label for admin UI */
	label: string;
	countries(): Promise<string[]>;
	quote(req: QuoteRequest): Promise<QuoteResponse>;
	createOrder(req: OrderRequest): Promise<OrderResponse>;
	cancelOrder(externalId: string): Promise<void>;
	/** verify + normalize an inbound webhook body into a ProviderEvent */
	parseWebhook(headers: Record<string, string>, body: unknown): ProviderEvent | null;
}

export class ProviderError extends Error {
	constructor(
		public provider: ProviderId,
		message: string,
		public status?: number,
		public detail?: unknown,
	) {
		super(`[${provider}] ${message}`);
		this.name = 'ProviderError';
	}
}

export const CENTS = (amount: number): number => Math.round(amount * 100);
