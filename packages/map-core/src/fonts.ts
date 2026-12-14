/**
 * Map Gift font catalog. All families are Google Fonts served under the
 * SIL Open Font License or Apache 2.0 — free for commercial print use.
 *
 * v1 loads families through the Google Fonts CSS API (injected per design
 * by ensureFontsLoaded); before commercial launch, vendor the woff2 files
 * into packages/map-core/fonts/ and swap loadGoogleCss() for local
 * @font-face (keeps zero font royalty + no third-party dependency).
 */

export type FontCategory =
	| 'serif'
	| 'sans'
	| 'display'
	| 'script'
	| 'pixel'
	| 'comic'
	| 'gothic'
	| 'techno'
	| 'retro';

export interface FontEntry {
	id: string;
	/** CSS font-family value (stack) used in canvas ctx.font */
	family: string;
	/** human label shown in the picker */
	label: string;
	category: FontCategory;
	/** families actually requested from Google Fonts (can include extra weights) */
	googleFamilies: string[];
	/** styles that look best with this font */
	pairsWithPacks?: string[];
}

export const FONT_CATALOG: FontEntry[] = [
	// serif — classic poster / vintage
	{ id: 'playfair', family: "'Playfair Display', serif", label: 'Playfair Display', category: 'serif', googleFamilies: ['Playfair+Display:wght@400;700;900'] },
	{ id: 'cormorant', family: "'Cormorant Garamond', serif", label: 'Cormorant Garamond', category: 'serif', googleFamilies: ['Cormorant+Garamond:wght@400;500;700'] },
	{ id: 'ebgaramond', family: "'EB Garamond', serif", label: 'EB Garamond', category: 'serif', googleFamilies: ['EB+Garamond:wght@400;500;700'] },
	{ id: 'lora', family: "'Lora', serif", label: 'Lora', category: 'serif', googleFamilies: ['Lora:wght@400;600;700'] },
	{ id: 'librebaskerville', family: "'Libre Baskerville', serif", label: 'Libre Baskerville', category: 'serif', googleFamilies: ['Libre+Baskerville:wght@400;700'] },
	{ id: 'cinzel', family: "'Cinzel', serif", label: 'Cinzel (Roman caps)', category: 'serif', googleFamilies: ['Cinzel:wght@400;700;900'], pairsWithPacks: ['vintage', 'fantasy'] },
	{ id: 'italiana', family: "'Italiana', serif", label: 'Italiana', category: 'serif', googleFamilies: ['Italiana'] },
	{ id: 'marcellus', family: "'Marcellus', serif", label: 'Marcellus', category: 'serif', googleFamilies: ['Marcellus'] },

	// sans — modern minimal
	{ id: 'outfit', family: "'Outfit', sans-serif", label: 'Outfit', category: 'sans', googleFamilies: ['Outfit:wght@300;500;700'] },
	{ id: 'inter', family: "'Inter', sans-serif", label: 'Inter', category: 'sans', googleFamilies: ['Inter:wght@300;500;700;900'] },
	{ id: 'montserrat', family: "'Montserrat', sans-serif", label: 'Montserrat', category: 'sans', googleFamilies: ['Montserrat:wght@300;500;700;900'] },
	{ id: 'jost', family: "'Jost', sans-serif", label: 'Jost', category: 'sans', googleFamilies: ['Jost:wght@300;500;700'], pairsWithPacks: ['bauhaus'] },
	{ id: 'spacegrotesk', family: "'Space Grotesk', sans-serif", label: 'Space Grotesk', category: 'sans', googleFamilies: ['Space+Grotesk:wght@300;500;700'] },

	// display — big poster titles
	{ id: 'bebas', family: "'Bebas Neue', sans-serif", label: 'Bebas Neue', category: 'display', googleFamilies: ['Bebas+Neue'] },
	{ id: 'oswald', family: "'Oswald', sans-serif", label: 'Oswald', category: 'display', googleFamilies: ['Oswald:wght@400;600;700'] },
	{ id: 'anton', family: "'Anton', sans-serif", label: 'Anton', category: 'display', googleFamilies: ['Anton'], pairsWithPacks: ['pinup', 'rave'] },
	{ id: 'archivoblack', family: "'Archivo Black', sans-serif", label: 'Archivo Black', category: 'display', googleFamilies: ['Archivo+Black'] },

	// script — romance / gift
	{ id: 'greatvibes', family: "'Great Vibes', cursive", label: 'Great Vibes', category: 'script', googleFamilies: ['Great+Vibes'] },
	{ id: 'parisienne', family: "'Parisienne', cursive", label: 'Parisienne', category: 'script', googleFamilies: ['Parisienne'] },
	{ id: 'dancing', family: "'Dancing Script', cursive", label: 'Dancing Script', category: 'script', googleFamilies: ['Dancing+Script:wght@400;700'] },
	{ id: 'pacifico', family: "'Pacifico', cursive", label: 'Pacifico', category: 'script', googleFamilies: ['Pacifico'], pairsWithPacks: ['pinup'] },

	// pixel — 8-bit
	{ id: 'pressstart', family: "'Press Start 2P', monospace", label: 'Press Start 2P', category: 'pixel', googleFamilies: ['Press+Start+2P'], pairsWithPacks: ['pixel'] },
	{ id: 'silkscreen', family: "'Silkscreen', monospace", label: 'Silkscreen', category: 'pixel', googleFamilies: ['Silkscreen:wght@400;700'], pairsWithPacks: ['pixel', 'lego'] },

	// comic
	{ id: 'bangers', family: "'Bangers', cursive", label: 'Bangers', category: 'comic', googleFamilies: ['Bangers'], pairsWithPacks: ['comic'] },
	{ id: 'luckiest', family: "'Luckiest Guy', cursive", label: 'Luckiest Guy', category: 'comic', googleFamilies: ['Luckiest+Guy'], pairsWithPacks: ['comic'] },

	// gothic — fantasy
	{ id: 'unifraktur', family: "'UnifrakturMaguntia', cursive", label: 'UnifrakturMaguntia', category: 'gothic', googleFamilies: ['UnifrakturMaguntia'], pairsWithPacks: ['fantasy', 'vintage'] },
	{ id: 'pirata', family: "'Pirata One', cursive", label: 'Pirata One', category: 'gothic', googleFamilies: ['Pirata+One'], pairsWithPacks: ['fantasy'] },

	// techno — rave / cyber
	{ id: 'orbitron', family: "'Orbitron', sans-serif", label: 'Orbitron', category: 'techno', googleFamilies: ['Orbitron:wght@400;700;900'], pairsWithPacks: ['rave', 'cyber'] },
	{ id: 'monoton', family: "'Monoton', cursive", label: 'Monoton', category: 'techno', googleFamilies: ['Monoton'], pairsWithPacks: ['rave'] },

	// retro
	{ id: 'righteous', family: "'Righteous', cursive", label: 'Righteous', category: 'retro', googleFamilies: ['Righteous'], pairsWithPacks: ['gta', 'retro'] },
	{ id: 'lobster', family: "'Lobster', cursive", label: 'Lobster', category: 'retro', googleFamilies: ['Lobster'] },
];

/** One-time dynamic loader for the Google Fonts CSS of a set of entries. */
const loadedFamilies = new Set<string>();

export function ensureFontsLoaded(entries: FontEntry[]): Promise<void> {
	const pending: string[] = [];
	for (const entry of entries) {
		for (const gf of entry.googleFamilies) {
			if (!loadedFamilies.has(gf)) {
				loadedFamilies.add(gf);
				pending.push(gf);
			}
		}
	}
	if (pending.length === 0 || typeof document === 'undefined') return Promise.resolve();

	const link = document.createElement('link');
	link.rel = 'stylesheet';
	link.href = `https://fonts.googleapis.com/css2?${pending.map((f) => `family=${f}`).join('&')}&display=swap`;
	document.head.appendChild(link);

	if (document.fonts?.ready) {
		return document.fonts.ready.then(() => undefined).catch(() => undefined);
	}
	return Promise.resolve();
}

export function ensureAllFontsLoaded(): Promise<void> {
	return ensureFontsLoaded(FONT_CATALOG);
}

export function getFontEntry(familyStack: string | undefined): FontEntry | undefined {
	if (!familyStack) return undefined;
	const normalized = familyStack.replace(/\s+/g, '').toLowerCase();
	return FONT_CATALOG.find((f) => f.family.replace(/\s+/g, '').toLowerCase() === normalized);
}
