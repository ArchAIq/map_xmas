import {
	FulfillmentRouter,
	CloudprinterProvider,
	ProdigiProvider,
	GelatoProvider,
	MockProvider,
	verifyCallbackSignature,
} from '@mapgift/print-providers';

/**
 * Provider bootstrap from env. No keys configured -> the sandbox mock runs
 * the whole flow keyless in dev.
 */
export function getRouter(): FulfillmentRouter {
	return new FulfillmentRouter({
		cloudprinter: process.env.CLOUDPRINTER_API_KEY
			? new CloudprinterProvider(process.env.CLOUDPRINTER_API_KEY, process.env.CLOUDPRINTER_WEBHOOK_KEY ?? '')
			: undefined,
		prodigi: process.env.PRODIGI_API_KEY
			? new ProdigiProvider(
					process.env.PRODIGI_API_KEY,
					process.env.PRODIGI_CALLBACK_SECRET ?? 'dev-callback-secret',
					`${process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000'}/api/webhooks/print?provider=prodigi`,
				)
			: undefined,
		gelato: process.env.GELATO_API_KEY
			? new GelatoProvider(process.env.GELATO_API_KEY, process.env.GELATO_WEBHOOK_SECRET ?? '')
			: undefined,
		mock: new MockProvider(),
	});
}

export { verifyCallbackSignature };
export const hasStripe = !!process.env.STRIPE_SECRET_KEY;
