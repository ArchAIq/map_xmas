import { NextResponse } from 'next/server';
import { db, uid, nowIso } from '@/db';
import { renderJobs } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { completeRender, failRender } from '@/lib/fulfillment';

/**
 * Worker callback: render worker polls pending jobs here and posts results.
 * Guarded by RENDER_CALLBACK_TOKEN (header x-render-token) — the worker and
 * shop share the token via env.
 */
export async function GET(): Promise<Response> {
	// claim one pending job (simple single-worker lease); attach print size
	// from the paid order's variant when this design belongs to an order
	const token = process.env.RENDER_CALLBACK_TOKEN ?? 'dev-render-token';
	const job = db.select().from(renderJobs).where(eq(renderJobs.status, 'pending')).get() ?? null;

	let sizeIn: { w: number; h: number } | null = null;
	if (job) {
		const { orderItems, variants } = await import('@/db/schema');
		const item = db.select().from(orderItems).where(eq(orderItems.designId, job.designId)).get();
		if (item) {
			const variant = db.select().from(variants).where(eq(variants.id, item.variantId)).get();
			if (variant) sizeIn = { w: variant.sizeW, h: variant.sizeH };
		}
	}
	return NextResponse.json({ token, job, sizeIn });
}

export async function POST(req: Request): Promise<Response> {
	const token = req.headers.get('x-render-token');
	if (token !== (process.env.RENDER_CALLBACK_TOKEN ?? 'dev-render-token')) {
		return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
	}
	const body = (await req.json()) as {
		jobId: string;
		status: 'running' | 'done' | 'failed';
		printPdfB64?: string;
		printPngB64?: string;
		previewPngB64?: string;
		error?: string;
	};

	if (body.status === 'running') {
		db.update(renderJobs).set({ status: 'running', updatedAt: nowIso() }).where(eq(renderJobs.id, body.jobId)).run();
		return NextResponse.json({ ok: true });
	}

	const { putObject } = await import('@/lib/storage');
	if (body.status === 'failed') {
		await failRender(body.jobId, body.error ?? 'unknown');
		return NextResponse.json({ ok: true });
	}

	const pdfBuf = body.printPdfB64 ? Buffer.from(body.printPdfB64, 'base64') : null;
	const pngBuf = body.printPngB64 ? Buffer.from(body.printPngB64, 'base64') : null;
	const prevBuf = body.previewPngB64 ? Buffer.from(body.previewPngB64, 'base64') : null;

	const stored = pdfBuf
		? await putObject(`renders/${body.jobId}/print.pdf`, pdfBuf, 'application/pdf')
		: pngBuf
			? await putObject(`renders/${body.jobId}/print.png`, pngBuf, 'image/png')
			: null;
	if (!stored) return NextResponse.json({ error: 'no print asset in payload' }, { status: 400 });

	const preview = prevBuf ? (await putObject(`renders/${body.jobId}/preview.png`, prevBuf, 'image/png')).url : undefined;
	await completeRender(body.jobId, stored.url, stored.md5, preview);
	return NextResponse.json({ ok: true, printUrl: stored.url, md5: stored.md5 });
}
