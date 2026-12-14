/**
 * Map Gift canvas post-filters. Pure (canvas in -> canvas out) transforms
 * applied to the MAP SNAPSHOT only — overlay text/QR/scale bar stay clean.
 * Every filter is deterministic and dependency-free so the same code runs
 * in the browser preview and in the Playwright render worker.
 *
 * `scale` = output canvas width / 1080 (the shared reference size) so
 * filter cell sizes stay visually consistent across resolutions.
 */

import type { FilterId, FilterParams } from './types';

export interface FilterContext {
	/** working canvas holding the map snapshot at output resolution */
	canvas: HTMLCanvasElement;
	/** output-width / 1080 scaling factor */
	scale: number;
	/** theme palette when available (water/roads/land) for quantizing filters */
	palette?: string[];
}

type FilterFn = (ctx: FilterContext, params: FilterParams) => void;

function clamp255(v: number): number {
	return v < 0 ? 0 : v > 255 ? 255 : v;
}

function hexToRgb(hex: string): [number, number, number] | null {
	const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
	if (!m) return null;
	const int = parseInt(m[1]!, 16);
	return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
	return `#${clamp255(Math.round(r)).toString(16).padStart(2, '0')}${clamp255(Math.round(g)).toString(16).padStart(2, '0')}${clamp255(Math.round(b)).toString(16).padStart(2, '0')}`;
}

function nearestPaletteColor(hex: string, palette: string[]): string {
	const rgb = hexToRgb(hex);
	if (!rgb || palette.length === 0) return hex;
	let best = hex;
	let bestDist = Infinity;
	for (const p of palette) {
		const prgb = hexToRgb(p);
		if (!prgb) continue;
		const d = (rgb[0] - prgb[0]) ** 2 + (rgb[1] - prgb[1]) ** 2 + (rgb[2] - prgb[2]) ** 2;
		if (d < bestDist) {
			bestDist = d;
			best = p;
		}
	}
	return best;
}

/** deterministic pseudo-noise in [0,1) — seeded so exports match previews */
function makeNoise(seed = 1337): () => number {
	let s = seed;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 4294967296;
	};
}

/** sample the average hex color of a rect region */
function averageColor(srcCtx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): string {
	const data = srcCtx.getImageData(Math.max(0, x | 0), Math.max(0, y | 0), Math.max(1, w | 0), Math.max(1, h | 0)).data;
	let r = 0;
	let g = 0;
	let b = 0;
	let n = 0;
	for (let i = 0; i < data.length; i += 4 * 7) {
		r += data[i]!;
		g += data[i + 1]!;
		b += data[i + 2]!;
		n++;
	}
	return rgbToHex(r / n, g / n, b / n);
}

/* ------------------------------------------------------------------ */
/* filters                                                             */
/* ------------------------------------------------------------------ */

/** Ben-Day / print halftone: dot size tracks local darkness, ink = sampled color quantized */
const halftone: FilterFn = ({ canvas, scale }, params) => {
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const cell = Math.max(3, Math.round((params.cell ?? 7) * scale));
	const snapshot = document.createElement('canvas');
	snapshot.width = canvas.width;
	snapshot.height = canvas.height;
	snapshot.getContext('2d')!.drawImage(canvas, 0, 0);
	const src = snapshot.getContext('2d')!;
	const out = canvas.getContext('2d')!;
	out.fillStyle = '#ffffff';
	out.fillRect(0, 0, canvas.width, canvas.height);
	for (let y = 0; y < canvas.height; y += cell) {
		for (let x = 0; x < canvas.width; x += cell) {
			const hex = averageColor(src, x, y, cell, cell);
			const rgb = hexToRgb(hex)!;
			const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
			const r = (cell / 2) * (1 - lum) * 1.35;
			if (r < 0.35) continue;
			out.fillStyle = nearestPaletteColor(hex, params.palette ?? []);
			out.beginPath();
			out.arc(x + cell / 2, y + cell / 2, r, 0, Math.PI * 2);
			out.fill();
		}
	}
};

/** chunky pixel quantize (8-bit base; also the base pass for lego) */
const pixel: FilterFn = ({ canvas, scale }, params) => {
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const cell = Math.max(4, Math.round((params.cell ?? 10) * scale));
	const snapshot = document.createElement('canvas');
	snapshot.width = canvas.width;
	snapshot.height = canvas.height;
	snapshot.getContext('2d')!.drawImage(canvas, 0, 0);
	const src = snapshot.getContext('2d')!;
	const out = canvas.getContext('2d')!;
	for (let y = 0; y < canvas.height; y += cell) {
		for (let x = 0; x < canvas.width; x += cell) {
			const w = Math.min(cell, canvas.width - x);
			const h = Math.min(cell, canvas.height - y);
			let hex = averageColor(src, x, y, w, h);
			if (params.palette?.length) hex = nearestPaletteColor(hex, params.palette);
			out.fillStyle = hex;
			out.fillRect(x, y, w, h);
		}
	}
};

/** LEGO brick: pixel quantize + stud circles with bevel highlight/shadow */
const lego: FilterFn = ({ canvas, scale }, params) => {
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const cell = Math.max(10, Math.round((params.cell ?? 26) * scale));
	const snapshot = document.createElement('canvas');
	snapshot.width = canvas.width;
	snapshot.height = canvas.height;
	snapshot.getContext('2d')!.drawImage(canvas, 0, 0);
	const src = snapshot.getContext('2d')!;
	const out = canvas.getContext('2d')!;
	for (let y = 0; y < canvas.height; y += cell) {
		for (let x = 0; x < canvas.width; x += cell) {
			const w = Math.min(cell, canvas.width - x);
			const h = Math.min(cell, canvas.height - y);
			let hex = averageColor(src, x, y, w, h);
			if (params.palette?.length) hex = nearestPaletteColor(hex, params.palette);
			// plate base with slight vertical bevel
			out.fillStyle = hex;
			out.fillRect(x, y, w, h);
			const rgb = hexToRgb(hex)!;
			out.fillStyle = `rgba(255,255,255,0.18)`;
			out.fillRect(x, y, w, Math.max(1, cell * 0.08));
			out.fillStyle = `rgba(0,0,0,0.18)`;
			out.fillRect(x, y + h - Math.max(1, cell * 0.08), w, Math.max(1, cell * 0.08));
			// stud
			const cx = x + w / 2;
			const cy = y + h / 2;
			const r = Math.min(w, h) * 0.3;
			if (r > 1.5) {
				const grad = out.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
				grad.addColorStop(0, rgbToHex(Math.min(255, rgb[0] + 38), Math.min(255, rgb[1] + 38), Math.min(255, rgb[2] + 38)));
				grad.addColorStop(0.75, hex);
				grad.addColorStop(1, rgbToHex(rgb[0] * 0.72, rgb[1] * 0.72, rgb[2] * 0.72));
				out.fillStyle = grad;
				out.beginPath();
				out.arc(cx, cy, r, 0, Math.PI * 2);
				out.fill();
				out.strokeStyle = 'rgba(0,0,0,0.22)';
				out.lineWidth = Math.max(1, cell * 0.03);
				out.stroke();
			}
			// brick seam grid
			out.strokeStyle = 'rgba(0,0,0,0.10)';
			out.lineWidth = 1;
			out.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
		}
	}
};

/** party rave: additive glow bloom + CRT scanlines + chromatic aberration */
const rave: FilterFn = ({ canvas, scale }, params) => {
	const out = canvas.getContext('2d');
	if (!out) return;
	const strength = params.strength ?? 0.85;

	// 1. chromatic aberration: shift red left, blue right via channel-isolated copies
	const shift = Math.max(2, Math.round(3 * scale));
	const snapshot = document.createElement('canvas');
	snapshot.width = canvas.width;
	snapshot.height = canvas.height;
	snapshot.getContext('2d')!.drawImage(canvas, 0, 0);
	const red = document.createElement('canvas');
	red.width = canvas.width;
	red.height = canvas.height;
	{
		const rc = red.getContext('2d')!;
		rc.drawImage(snapshot, -shift, 0);
		rc.globalCompositeOperation = 'multiply';
		rc.fillStyle = 'rgb(255,0,0)';
		rc.fillRect(0, 0, canvas.width, canvas.height);
	}
	const blue = document.createElement('canvas');
	blue.width = canvas.width;
	blue.height = canvas.height;
	{
		const bc = blue.getContext('2d')!;
		bc.drawImage(snapshot, shift, 0);
		bc.globalCompositeOperation = 'multiply';
		bc.fillStyle = 'rgb(0,255,255)';
		bc.fillRect(0, 0, canvas.width, canvas.height);
	}
	out.clearRect(0, 0, canvas.width, canvas.height);
	out.globalCompositeOperation = 'lighter';
	out.drawImage(red, 0, 0);
	out.drawImage(blue, 0, 0);
	out.globalCompositeOperation = 'source-over';

	// 2. glow bloom: blurred bright pass composited additively
	const glow = document.createElement('canvas');
	glow.width = canvas.width;
	glow.height = canvas.height;
	const gc = glow.getContext('2d')!;
	gc.filter = `blur(${Math.max(4, 10 * scale)}px) brightness(1.4) saturate(1.5)`;
	gc.drawImage(canvas, 0, 0);
	gc.filter = 'none';
	out.globalAlpha = 0.55 * strength;
	out.globalCompositeOperation = 'lighter';
	out.drawImage(glow, 0, 0);
	out.globalAlpha = 1;
	out.globalCompositeOperation = 'source-over';

	// 3. scanlines
	const lineEvery = Math.max(3, Math.round(4 * scale));
	out.fillStyle = 'rgba(0,0,0,0.22)';
	for (let y = 0; y < canvas.height; y += lineEvery) {
		out.fillRect(0, y, canvas.width, Math.max(1, Math.round(scale)));
	}
};

/** watercolor: soft bleed via layered offset blurs + edge wash */
const watercolor: FilterFn = ({ canvas, scale }, params) => {
	const out = canvas.getContext('2d');
	if (!out) return;
	const strength = params.strength ?? 0.8;
	const snapshot = document.createElement('canvas');
	snapshot.width = canvas.width;
	snapshot.height = canvas.height;
	snapshot.getContext('2d')!.drawImage(canvas, 0, 0);

	// layered blurred washes at increasing offsets/scales
	const layers = [
		{ dx: -3, dy: -2, blur: 6, alpha: 0.35 },
		{ dx: 3, dy: 2, blur: 9, alpha: 0.3 },
		{ dx: -1, dy: 3, blur: 14, alpha: 0.25 },
	];
	out.save();
	out.globalAlpha = 1;
	out.filter = 'none';
	// slight desaturate + brighten the base first (watercolor paper look)
	out.filter = `saturate(${0.85 - 0.15 * strength}) brightness(1.06) contrast(0.92)`;
	out.drawImage(snapshot, 0, 0);
	out.filter = 'none';
	for (const layer of layers) {
		out.globalAlpha = layer.alpha * strength;
		out.filter = `blur(${Math.max(2, layer.blur * scale)}px)`;
		out.drawImage(snapshot, layer.dx * scale, layer.dy * scale);
	}
	out.restore();
	out.filter = 'none';
	out.globalAlpha = 1;

	// pigment pooling: threshold darkening on mid-tone edges
	const img = out.getImageData(0, 0, canvas.width, canvas.height);
	const d = img.data;
	for (let i = 0; i < d.length; i += 4) {
		const lum = (0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!) / 255;
		if (lum > 0.45 && lum < 0.62) {
			const k = 0.9;
			d[i] = clamp255(d[i]! * k);
			d[i + 1] = clamp255(d[i + 1]! * k);
			d[i + 2] = clamp255(d[i + 2]! * k);
		}
	}
	out.putImageData(img, 0, 0);
};

/** risograph: two-tone quantize + channel misregistration + paper grain */
const risograph: FilterFn = ({ canvas, scale }, params) => {
	const out = canvas.getContext('2d');
	if (!out) return;
	const ink = params.palette?.[0] ?? '#f0428e';
	const paper = params.palette?.[1] ?? '#fdf6e3';
	const offset = Math.max(1, Math.round((params.offsetPx ?? 3) * scale));

	// quantize luminance to ink/paper, draw ink channel offset
	const snapshot = document.createElement('canvas');
	snapshot.width = canvas.width;
	snapshot.height = canvas.height;
	snapshot.getContext('2d')!.drawImage(canvas, 0, 0);
	const src = snapshot.getContext('2d')!;
	const img = src.getImageData(0, 0, canvas.width, canvas.height);
	const d = img.data;
	for (let i = 0; i < d.length; i += 4) {
		const lum = (0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!) / 255;
		if (lum > 0.55) {
			const prgb = hexToRgb(paper)!;
			d[i] = prgb[0];
			d[i + 1] = prgb[1];
			d[i + 2] = prgb[2];
		} else {
			const irgb = hexToRgb(ink)!;
			d[i] = irgb[0];
			d[i + 1] = irgb[1];
			d[i + 2] = irgb[2];
		}
	}
	src.putImageData(img, 0, 0);

	const irgb = hexToRgb(ink)!;
	const ghost = document.createElement('canvas');
	ghost.width = canvas.width;
	ghost.height = canvas.height;
	const ghostCtx = ghost.getContext('2d')!;
	ghostCtx.drawImage(src.canvas, offset, offset);
	const gimg = ghostCtx.getImageData(0, 0, canvas.width, canvas.height);
	const gd = gimg.data;
	for (let i = 0; i < gd.length; i += 4) {
		// isolate "ink" pixels of the ghost into a translucent second ink
		const isSecondInk = gd[i] === irgb[0] && gd[i + 1] === irgb[1] && gd[i + 2] === irgb[2];
		gd[i + 3] = isSecondInk ? 110 : 0;
	}
	ghostCtx.putImageData(gimg, 0, 0);

	out.fillStyle = paper;
	out.fillRect(0, 0, canvas.width, canvas.height);
	out.drawImage(src.canvas, 0, 0);
	out.drawImage(ghost, 0, 0);
};

/** film/paper grain: deterministic noise overlay */
const grain: FilterFn = ({ canvas, scale }, params) => {
	const out = canvas.getContext('2d');
	if (!out) return;
	const strength = params.strength ?? 0.35;
	const img = out.getImageData(0, 0, canvas.width, canvas.height);
	const d = img.data;
	const noise = makeNoise(1337);
	const amp = 42 * strength;
	for (let i = 0; i < d.length; i += 4) {
		const n = (noise() - 0.5) * amp;
		d[i] = clamp255(d[i]! + n);
		d[i + 1] = clamp255(d[i + 1]! + n);
		d[i + 2] = clamp255(d[i + 2]! + n);
	}
	out.putImageData(img, 0, 0);
	void scale;
};

/** warm paper wash: multiplies toward aged cream */
const paper: FilterFn = ({ canvas }, params) => {
	const out = canvas.getContext('2d');
	if (!out) return;
	const strength = params.strength ?? 0.75;
	out.save();
	out.globalCompositeOperation = 'multiply';
	out.globalAlpha = 0.25 + 0.45 * strength;
	const grad = out.createLinearGradient(0, 0, canvas.width, canvas.height);
	grad.addColorStop(0, '#f7ecd0');
	grad.addColorStop(0.5, '#f2e4c2');
	grad.addColorStop(1, '#e8d5ac');
	out.fillStyle = grad;
	out.fillRect(0, 0, canvas.width, canvas.height);
	out.restore();
};

const FILTERS: Record<FilterId, FilterFn | undefined> = {
	none: undefined,
	halftone,
	pixel,
	lego,
	rave,
	watercolor,
	risograph,
	grain,
	paper,
};

/** Apply a named filter to a canvas in place. Unknown/none = no-op. */
export function applyFilter(filterId: FilterId | undefined, fctx: FilterContext, params: FilterParams = {}): void {
	if (!filterId || filterId === 'none') return;
	const fn = FILTERS[filterId];
	if (!fn) return;
	try {
		fn(fctx, params);
	} catch (err) {
		console.error(`MapGift filter "${filterId}" failed:`, err);
	}
}

export const FILTER_IDS = Object.keys(FILTERS) as FilterId[];

export const FILTER_LABELS: Record<FilterId, string> = {
	none: 'None',
	halftone: 'Comic Halftone',
	pixel: 'Pixel 8-Bit',
	lego: 'LEGO Bricks',
	rave: 'Rave Glow / CRT',
	watercolor: 'Watercolor',
	risograph: 'Risograph',
	grain: 'Film Grain',
	paper: 'Aged Paper',
};
