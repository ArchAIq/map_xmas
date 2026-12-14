import '../style.css';

import { restoreDesign, getSelectedTheme, getSelectedArtisticTheme, state } from './core/store';
import { initMap, updateArtisticStyle, waitForArtisticIdle, waitForTilesLoad, updateMapTilt } from './map/map-init';
import { composePosterCanvas } from './export/png-export';
import { ensureAllFontsLoaded } from '@mapgift/map-core';
import { updateMarkerStyles, updateRouteStyles } from './map/map-init';

/**
 * Headless render entry used by the Playwright worker. Loads a design from
 * the shop API, restores it into the studio state, renders at print
 * resolution and exposes the result for page.evaluate():
 *
 *   window.__mapgiftRenderResult = { pdfB64, pngB64, previewB64 } | { error }
 *
 * Query params: ?shop=<shop base>&design=<designId>[&w=<px>&h=<px>]
 */

interface RenderResult {
	pdfB64?: string;
	pngB64?: string;
	previewB64?: string;
	error?: string;
}

declare global {
	interface Window {
		__mapgiftRenderResult?: RenderResult;
	}
}

const statusEl = document.getElementById('status');

function setStatus(msg: string): void {
	if (statusEl) statusEl.textContent = msg;
}

async function run(): Promise<void> {
	try {
		const params = new URLSearchParams(window.location.search);
		const shop = params.get('shop') ?? 'http://localhost:3000';
		const designId = params.get('design');
		if (!designId) throw new Error('design id required');

		setStatus('loading design…');
		// worker injects window.__mapgiftDesign via addInitScript (no CORS);
		// direct browser use falls back to the shop API.
		let designJson: Record<string, unknown> | null = (window as unknown as { __mapgiftDesign?: Record<string, unknown> }).__mapgiftDesign ?? null;
		if (!designJson) {
			const design = await fetch(`${shop}/api/design?id=${encodeURIComponent(designId)}`)
				.then((r) => r.json() as Promise<{ designJson: Record<string, unknown>; error?: string }>);
			if (design.error || !design.designJson) throw new Error(design.error ?? 'design not found');
			designJson = design.designJson;
		}

		await ensureAllFontsLoaded();
		restoreDesign(designJson as never);

		// worker size override (px at target DPI)
		const w = params.get('w');
		const h = params.get('h');
		if (w && h) {
			state.width = Number(w);
			state.height = Number(h);
		}

		const rasterTheme = getSelectedTheme();
		initMap('map-preview', [state.lat, state.lon], state.zoom, rasterTheme.tileUrl);

		setStatus('preparing map…');
		if (state.renderMode === 'artistic') {
			updateArtisticStyle(getSelectedArtisticTheme());
			updateMapTilt(state.pitch ?? 0, state.bearing ?? 0);
			await waitForArtisticIdle(45000);
		} else {
			await waitForTilesLoad(45000);
		}

		// markers + route styling participate in the 2D re-draw inside capture
		updateMarkerStyles(state);
		updateRouteStyles(state);

		setStatus('composing poster…');
		// mark maps idle: composePosterCanvas resizes the artistic container
		// itself and awaits map idle internally.
		const canvas = await composePosterCanvas(state.width, state.height);

		setStatus('encoding PNG…');
		const pngB64 = canvas.toDataURL('image/png').split(',')[1] ?? '';

		setStatus('encoding preview…');
		const previewScale = Math.min(1, 720 / Math.max(canvas.width, canvas.height));
		const previewCanvas = document.createElement('canvas');
		previewCanvas.width = Math.round(canvas.width * previewScale);
		previewCanvas.height = Math.round(canvas.height * previewScale);
		previewCanvas.getContext('2d')!.drawImage(canvas, 0, 0, previewCanvas.width, previewCanvas.height);
		const previewB64 = previewCanvas.toDataURL('image/jpeg', 0.8).split(',')[1] ?? '';

		setStatus('encoding PDF…');
		let pdfB64: string | undefined;
		try {
			const { jsPDF } = await import('jspdf');
			const dpi = state.exportDpi ?? 300;
			const widthIn = canvas.width / dpi;
			const heightIn = canvas.height / dpi;
			const pdf = new jsPDF({
				orientation: widthIn >= heightIn ? 'landscape' : 'portrait',
				unit: 'in',
				format: [Math.max(widthIn, heightIn), Math.min(widthIn, heightIn)],
				compress: true,
			});
			pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, widthIn, heightIn);
			pdfB64 = btoa(pdf.output('datauristring').split(',')[1] ?? '');
		} catch (pdfErr) {
			console.warn('PDF encoding failed (PNG-only result):', pdfErr);
		}

		window.__mapgiftRenderResult = { pdfB64, pngB64, previewB64 };
		setStatus('done');
	} catch (err) {
		console.error(err);
		window.__mapgiftRenderResult = { error: String(err) };
		setStatus(`error: ${String(err)}`);
	}
}

void run();
