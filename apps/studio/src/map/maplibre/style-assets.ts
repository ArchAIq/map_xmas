/**
 * Runtime style assets generated procedurally — zero third-party
 * licensing risk (the original bookmap paper texture had undocumented
 * Pixabay provenance, so Map Gift generates its own parchment).
 */

/** deterministic noise so previews and worker renders match exactly */
function seededNoise(seed: number): () => number {
	let s = seed;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 4294967296;
	};
}

/** 128x128 aged-parchment tile as a data URL (for fill-pattern 'paper') */
export function makePaperTextureDataURL(size = 128): string {
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d')!;
	ctx.fillStyle = '#efe6cd';
	ctx.fillRect(0, 0, size, size);

	const noise = seededNoise(42);
	const img = ctx.getImageData(0, 0, size, size);
	const d = img.data;
	for (let i = 0; i < d.length; i += 4) {
		const n = (noise() - 0.5) * 22;
		d[i] = Math.max(0, Math.min(255, d[i]! + n));
		d[i + 1] = Math.max(0, Math.min(255, d[i + 1]! + n * 0.9));
		d[i + 2] = Math.max(0, Math.min(255, d[i + 2]! + n * 0.7));
	}
	ctx.putImageData(img, 0, 0);

	// subtle fiber blotches
	for (let k = 0; k < 26; k++) {
		const x = noise() * size;
		const y = noise() * size;
		const r = 2 + noise() * 9;
		ctx.fillStyle = noise() > 0.5 ? 'rgba(120,100,60,0.05)' : 'rgba(255,250,235,0.07)';
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
	}
	return canvas.toDataURL('image/png');
}

/** 64x64 transparent tile with white wave arcs — tinted by fill-color beneath */
export function makeWaveTextureDataURL(size = 64): string {
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d')!;
	ctx.clearRect(0, 0, size, size);
	ctx.strokeStyle = 'rgba(255,255,255,0.35)';
	ctx.lineWidth = 2;
	for (let row = 0; row < 2; row++) {
		for (let col = 0; col < 2; col++) {
			const cx = col * (size / 2) + size / 4;
			const cy = row * (size / 2) + size / 4;
			ctx.beginPath();
			ctx.arc(cx, cy + 6, size / 4.5, Math.PI * 1.15, Math.PI * 1.85);
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(cx, cy + 10, size / 7, Math.PI * 1.15, Math.PI * 1.85);
			ctx.stroke();
		}
	}
	return canvas.toDataURL('image/png');
}

/** 48x48 transparent tile with diagonal ink hatch lines */
export function makeHatchTextureDataURL(size = 48): string {
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d')!;
	ctx.clearRect(0, 0, size, size);
	ctx.strokeStyle = 'rgba(255,255,255,0.4)';
	ctx.lineWidth = 1.5;
	for (let d = -size; d < size * 2; d += 8) {
		ctx.beginPath();
		ctx.moveTo(d, 0);
		ctx.lineTo(d + size, size);
		ctx.stroke();
	}
	return canvas.toDataURL('image/png');
}

/** 96x96 transparent tile with scattered star points */
export function makeStarsTextureDataURL(size = 96): string {
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d')!;
	ctx.clearRect(0, 0, size, size);
	const noise = seededNoise(777);
	for (let i = 0; i < 26; i++) {
		const x = noise() * size;
		const y = noise() * size;
		const r = 0.4 + noise() * 1.1;
		ctx.fillStyle = `rgba(245,215,110,${0.25 + noise() * 0.55})`;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
	}
	return canvas.toDataURL('image/png');
}

/** image ids the vintage/pattern styles may reference */
export const RUNTIME_STYLE_IMAGES: Record<string, () => string> = {
	paper: makePaperTextureDataURL,
	wave: makeWaveTextureDataURL,
	hatch: makeHatchTextureDataURL,
	stars: makeStarsTextureDataURL,
};
