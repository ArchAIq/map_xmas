import { chromium } from 'playwright';
import type { Browser, Page } from 'playwright';

/**
 * Map Gift render worker.
 *
 * Polls the shop for pending render jobs, drives the studio's render page
 * in headless Chromium (WYSIWYG: same composePosterCanvas pipeline as the
 * browser preview), and posts the encoded PNG/PDF/preview back to the
 * shop, which stores them and dispatches fulfillment.
 *
 * Env: SHOP_URL (default http://localhost:3000), STUDIO_URL (default
 * http://localhost:5173), RENDER_CALLBACK_TOKEN, PRINT_DPI (default 300).
 */

interface RenderJob {
	id: string;
	designId: string;
	status: string;
}

interface ClaimResponse {
	job?: RenderJob | null;
	sizeIn?: { w: number; h: number } | null;
}

interface RenderResultPayload {
	jobId: string;
	status: 'running' | 'done' | 'failed';
	printPdfB64?: string;
	printPngB64?: string;
	previewPngB64?: string;
	error?: string;
}

const SHOP_URL = process.env.SHOP_URL ?? 'http://localhost:3000';
const STUDIO_URL = process.env.STUDIO_URL ?? 'http://localhost:5173';
const TOKEN = process.env.RENDER_CALLBACK_TOKEN ?? 'dev-render-token';
const PRINT_DPI = Number(process.env.PRINT_DPI ?? 300);
const POLL_MS = Number(process.env.RENDER_POLL_MS ?? 4000);

let browser: Browser | null = null;

async function postToShop(payload: RenderResultPayload): Promise<void> {
	const resp = await fetch(`${SHOP_URL}/api/render-jobs`, {
		method: 'POST',
		headers: { 'content-type': 'application/json', 'x-render-token': TOKEN },
		body: JSON.stringify(payload),
	});
	if (!resp.ok) {
		throw new Error(`shop rejected render result (${resp.status}): ${await resp.text()}`);
	}
}

async function claimJob(): Promise<{ job: RenderJob | null; sizeIn?: { w: number; h: number } | null }> {
	try {
		const resp = await fetch(`${SHOP_URL}/api/render-jobs`);
		if (!resp.ok) return { job: null };
		const json = (await resp.json()) as ClaimResponse;
		return { job: json.job ?? null, sizeIn: json.sizeIn };
	} catch {
		return { job: null }; // shop not up yet
	}
}

/** physical pixel size: variant inches from the shop claim (or design px) at PRINT_DPI */
function printSize(state: Record<string, unknown>, sizeIn?: { w: number; h: number } | null): { width: number; height: number } {
	if (sizeIn?.w && sizeIn?.h) {
		return { width: Math.round(sizeIn.w * PRINT_DPI), height: Math.round(sizeIn.h * PRINT_DPI) };
	}
	// design state already carries px at implicit 300 DPI
	return { width: Number(state.width ?? 1080), height: Number(state.height ?? 1080) };
}

async function renderJob(job: RenderJob, sizeIn?: { w: number; h: number } | null): Promise<void> {
	await postToShop({ jobId: job.id, status: 'running' });

	const design = await fetch(`${SHOP_URL}/api/design?id=${encodeURIComponent(job.designId)}`).then(
		(r) => r.json() as Promise<{ designJson: Record<string, unknown> }>,
	);
	const size = printSize(design.designJson ?? {}, sizeIn);

	const page: Page = await browser!.newPage({ viewport: { width: 1600, height: 1200 } });
	try {
		// inject the design up-front: page runs on the studio origin, so a
		// same-origin fetch of the shop API would hit CORS
		await page.addInitScript((designJson) => {
			(window as unknown as { __mapgiftDesign?: unknown }).__mapgiftDesign = designJson;
		}, design.designJson);

		const url = `${STUDIO_URL}/render.html?shop=${encodeURIComponent(SHOP_URL)}&design=${encodeURIComponent(job.designId)}&w=${size.width}&h=${size.height}`;
		await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

		// render.ts sets this when the pipeline finishes (or fails)
		await page.waitForFunction('window.__mapgiftRenderResult !== undefined', undefined, { timeout: 180000, polling: 1000 });
		const result = await page.evaluate('window.__mapgiftRenderResult') as { pdfB64?: string; pngB64?: string; previewB64?: string; error?: string };

		if (result.error) {
			await postToShop({ jobId: job.id, status: 'failed', error: result.error });
			return;
		}
		if (!result.pngB64 && !result.pdfB64) {
			await postToShop({ jobId: job.id, status: 'failed', error: 'renderer produced no asset' });
			return;
		}

		await postToShop({
			jobId: job.id,
			status: 'done',
			printPdfB64: result.pdfB64,
			printPngB64: result.pngB64,
			previewPngB64: result.previewB64,
		});
		console.log(`[worker] job ${job.id} done (${size.width}x${size.height}px)`);
	} catch (err) {
		await postToShop({ jobId: job.id, status: 'failed', error: String(err) }).catch(() => {});
		console.error(`[worker] job ${job.id} failed:`, err);
	} finally {
		await page.close().catch(() => {});
	}
}

async function main(): Promise<void> {
	console.log(`[worker] starting — shop ${SHOP_URL}, studio ${STUDIO_URL}, dpi ${PRINT_DPI}`);
	browser = await chromium.launch({ headless: true });

	// graceful shutdown
	let running = true;
	process.on('SIGINT', () => {
		running = false;
	});

	while (running) {
		const claim = await claimJob();
		if (claim.job) {
			try {
				await renderJob(claim.job, claim.sizeIn);
			} catch (err) {
				console.error('[worker] unexpected error:', err);
			}
			continue; // check for more work immediately
		}
		await new Promise((r) => setTimeout(r, POLL_MS));
	}

	await browser.close().catch(() => {});
	process.exit(0);
}

void main();
