'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';

/**
 * Design flow: embeds the studio (localhost:5173 in dev) and hands the
 * snapshot to this app via postMessage. Studio posts {type:'mapgift:design',
 * design, preview} when the customer clicks "Order This Print".
 */
const STUDIO_URL = process.env.NEXT_PUBLIC_STUDIO_URL ?? 'http://localhost:5173';

interface CheckoutResult {
	orderId: string;
	checkoutUrl: string;
	mode: string;
}

interface DesignPayload {
	type: string;
	design?: unknown;
	preview?: string;
}

export default function DesignPage(): React.ReactNode {
	const params = useSearchParams();
	const variantId = params.get('variant') ?? 'var_12x18_matte';
	const [design, setDesign] = useState<Record<string, unknown> | null>(null);
	const [preview, setPreview] = useState<string | undefined>();
	const [busy, setBusy] = useState(false);
	const [result, setResult] = useState<CheckoutResult | null>(null);
	const [error, setError] = useState<string | null>(null);
	const iframeRef = useRef<HTMLIFrameElement>(null);

	useEffect(() => {
		function onMessage(e: MessageEvent<DesignPayload>) {
			if (e.origin !== new URL(STUDIO_URL).origin) return;
			if (e.data?.type === 'mapgift:design' && e.data.design) {
				setDesign(e.data.design as Record<string, unknown>);
				setPreview(e.data.preview);
			}
		}
		window.addEventListener('message', onMessage);
		return () => window.removeEventListener('message', onMessage);
	}, []);

	async function checkout(e: React.FormEvent<HTMLFormElement>): Promise<void> {
		e.preventDefault();
		if (!design) {
			setError('Waiting for the studio — click "Order This Print" in the studio first.');
			return;
		}
		setBusy(true);
		setError(null);
		try {
			const fd = new FormData(e.currentTarget);
			const designSave = await fetch('/api/design', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ design, preview }),
			}).then((r) => r.json() as Promise<{ designId: string }>);

			const res = await fetch('/api/checkout', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					designId: designSave.designId,
					variantId,
					quantity: 1,
					email: fd.get('email'),
					address: {
						name: fd.get('name'),
						line1: fd.get('line1'),
						city: fd.get('city'),
						state: fd.get('state'),
						postcode: fd.get('postcode'),
						country: fd.get('country'),
					},
				}),
			}).then((r) => r.json() as Promise<CheckoutResult & { error?: string }>);

			if (res.error) setError(res.error);
			else if (res.mode === 'stripe') window.location.href = res.checkoutUrl;
			else {
				setResult(res);
				// mock checkout is instant: follow it through the dev pay page
				window.location.href = res.checkoutUrl;
			}
		} catch (err) {
			setError(String(err));
		} finally {
			setBusy(false);
		}
	}

	return (
		<main className="mx-auto max-w-6xl px-6 py-10">
			<h1 className="mb-2 text-3xl font-black">Make your Map Gift</h1>
			<p className="mb-6 text-sm text-slate-500">
				Pick a style pack, set title/fonts/effects in the studio below, then click “Order This Print” — the design
				snapshot comes straight back here for checkout and local printing.
			</p>

			<iframe
				ref={iframeRef}
				src={STUDIO_URL}
				title="Map Gift studio"
				className="h-[70vh] w-full rounded-2xl border border-slate-200 bg-white"
			/>

			<form onSubmit={checkout} className="card mt-8 p-6">
				<h2 className="mb-4 font-bold">Shipping &amp; checkout</h2>
				<div className="grid gap-3 sm:grid-cols-2">
					<input name="email" type="email" required placeholder="Email" className="input" />
					<input name="name" required placeholder="Full name" className="input" />
					<input name="line1" required placeholder="Address line" className="input" />
					<input name="city" required placeholder="City" className="input" />
					<input name="state" placeholder="State (US)" className="input" />
					<input name="postcode" required placeholder="Postcode" className="input" />
					<input name="country" required placeholder="Country (ISO-2, e.g. US)" defaultValue="US" className="input" maxLength={2} />
				</div>
				{error ? <p className="mt-3 text-sm text-red-500">{error}</p> : null}
				<button className="btn btn-primary mt-4 w-full" disabled={busy} type="submit">
					{busy ? 'Placing order…' : 'Order print'}
				</button>
				<p className="mt-2 text-center text-[11px] text-slate-400">
					Verified local fulfillment: Cloudprinter · Prodigi · Gelato. Maps © OpenStreetMap contributors.
				</p>
			</form>
		</main>
	);
}
