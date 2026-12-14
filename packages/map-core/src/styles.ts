/**
 * Map Gift style registry. Extends the Cartis palette system with:
 *  - palette styles (colors over the shared OpenFreeMap procedural renderer)
 *  - full-JSON MapLibre styles (vintage bookmap, historical OHM)
 *  - composite styles (palette + canvas post-filter + auto-enabled layers)
 *
 * Everything here is data — the studio renderer and the render worker both
 * consume the same registry, so previews and paid exports match.
 */

import type { FilterId, FilterParams } from './types';

/** OpenMapTiles-schema color palette — same shape as Cartis ArtisticTheme colors. */
export interface ArtisticPalette {
	bg: string;
	text: string;
	water: string;
	parks: string;
	road_motorway: string;
	road_primary: string;
	road_secondary: string;
	road_tertiary?: string;
	road_residential?: string;
	road_default: string;
	route: string;
	gradient_color?: string;
}

export type StylePack =
	| '3d'
	| 'vintage'
	| 'gta'
	| 'lego'
	| 'pinup'
	| 'rave'
	| 'comic'
	| 'pixel'
	| 'ukiyo'
	| 'fantasy'
	| 'bauhaus'
	| 'artdeco'
	| 'watercolor'
	| 'woodtopo'
	| 'metro'
	| 'celestial'
	| 'riso'
	| 'thermal';

export interface StyleAutoFlags {
	buildings3d?: boolean;
	terrain?: boolean;
	graticule?: boolean;
	historical?: boolean;
}

/** Loose MapLibre style-spec shape (keeps map-core free of maplibre deps). */
export type JsonStyleSpec = Record<string, unknown>;

export interface StyleEntry {
	id: string;
	name: string;
	pack: StylePack;
	description: string;
	palette?: ArtisticPalette;
	jsonStyle?: (opts: { historicalYear?: number }) => JsonStyleSpec;
	filter?: FilterId;
	filterParams?: FilterParams;
	enable?: StyleAutoFlags;
	/** suggested font ids from the catalog */
	fonts?: { title?: string; subtitle?: string; coords?: string };
	dataCredits?: string;
}

const OFM_VECTOR_URL = 'https://tiles.openfreemap.org/planet';
const OHM_TILES = 'https://vtiles.openhistoricalmap.org/maps/osm/{z}/{x}/{y}.pbf';
const GLYPHS = 'https://fonts.openmobtiles.org/{fontstack}/{range}.pbf'.replace('openmobtiles', 'openmaptiles');

/* ------------------------------------------------------------------ */
/* 3D city materials                                                   */
/* ------------------------------------------------------------------ */

const CLAY: ArtisticPalette = {
	bg: '#efe6d8', text: '#5b5248', water: '#bcd0d8', parks: '#d9cbae',
	road_motorway: '#b5987a', road_primary: '#c2a98d', road_secondary: '#cbb79e', road_tertiary: '#d2c2ab', road_residential: '#d8cab6',
	road_default: '#d3c3ac', route: '#c96f4a',
};
const ARCH_WHITE: ArtisticPalette = {
	bg: '#f7f7f5', text: '#3c3c3c', water: '#dfe7ea', parks: '#e9ede7',
	road_motorway: '#c9c9c9', road_primary: '#d4d4d4', road_secondary: '#dcdcda', road_tertiary: '#e2e2e0', road_residential: '#e8e8e6',
	road_default: '#e3e3e1', route: '#e05656',
};
const DAYLIGHT: ArtisticPalette = {
	bg: '#eef3ec', text: '#41504a', water: '#a9cfdd', parks: '#c4ddba',
	road_motorway: '#e8a04c', road_primary: '#f0b95e', road_secondary: '#f3c97e', road_tertiary: '#f6d594', road_residential: '#faf0d0',
	road_default: '#f2cd86', route: '#4f8fd3',
};
const TOY: ArtisticPalette = {
	bg: '#fbeee6', text: '#7a4a58', water: '#9fd8e8', parks: '#bfe8b0',
	road_motorway: '#f2766b', road_primary: '#ff9d76', road_secondary: '#ffb98c', road_tertiary: '#ffd0a8', road_residential: '#ffe8c9',
	road_default: '#ffb684', route: '#5fa8e8',
};
const NEON3D: ArtisticPalette = {
	bg: '#0b0b16', text: '#d6e5ff', water: '#101c33', parks: '#12251f',
	road_motorway: '#ff2d78', road_primary: '#b44dff', road_secondary: '#5f6bff', road_tertiary: '#2fa4a9', road_residential: '#1f2c4d',
	road_default: '#2a375e', route: '#39ffd0', gradient_color: '#05050c',
};

/* ------------------------------------------------------------------ */
/* GTA-inspired (original palettes — no Rockstar assets/trademarks)    */
/* ------------------------------------------------------------------ */

const GTA_VICE: ArtisticPalette = {
	bg: '#16b8c8', text: '#fff3f8', water: '#0d92c9', parks: '#5fd9a0',
	road_motorway: '#ffffff', road_primary: '#ffe9f2', road_secondary: '#ffcfe4', road_tertiary: '#ffb3d4', road_residential: '#f9a0c5',
	road_default: '#ff9ecb', route: '#ffe14d', gradient_color: '#ff70a6',
};
const GTA_SANTOS: ArtisticPalette = {
	bg: '#c9b98a', text: '#4a3d28', water: '#5aa0b8', parks: '#8fae5e',
	road_motorway: '#f5efdc', road_primary: '#efe5c8', road_secondary: '#e4d6ae', road_tertiary: '#d9c79a', road_residential: '#cdb98a',
	road_default: '#dcc99b', route: '#d84b2f', gradient_color: '#e0a33c',
};
const GTA_HUD: ArtisticPalette = {
	bg: '#1c1f26', text: '#e8f1ff', water: '#14263a', parks: '#1b3527',
	road_motorway: '#54b4ff', road_primary: '#3d86d9', road_secondary: '#356bb0', road_tertiary: '#2d5588', road_residential: '#28415f',
	road_default: '#2d4a6b', route: '#ffd23e', gradient_color: '#0a0d14',
};

/* ------------------------------------------------------------------ */
/* wave-2 palettes                                                     */
/* ------------------------------------------------------------------ */

const LEGO_PRIMARY: ArtisticPalette = {
	bg: '#f4f1e8', text: '#2b2b2b', water: '#2f7dd1', parks: '#4caf50',
	road_motorway: '#d32f2f', road_primary: '#ff9800', road_secondary: '#ffc107', road_tertiary: '#ffeb3b', road_residential: '#e0e0e0',
	road_default: '#dcdcd4', route: '#e91e63',
};
const PINUP_MIAMI: ArtisticPalette = {
	bg: '#fdf1e0', text: '#33415c', water: '#7fc8c9', parks: '#f9c8b6',
	road_motorway: '#ef6f6c', road_primary: '#f79862', road_secondary: '#fac07e', road_tertiary: '#fbd9a0', road_residential: '#fdeecb',
	road_default: '#f8c48c', route: '#e85a71', gradient_color: '#ffd9a0',
};
const PINUP_PARIS: ArtisticPalette = {
	bg: '#f6eadd', text: '#4a3b52', water: '#a9c7c9', parks: '#dfc6b8',
	road_motorway: '#c65f7d', road_primary: '#d3839a', road_secondary: '#dfa3b1', road_tertiary: '#e9bcc6', road_residential: '#f2d8de',
	road_default: '#e2a9b6', route: '#8f5f9e',
};
const RAVE_ACID: ArtisticPalette = {
	bg: '#050505', text: '#eaffea', water: '#071a10', parks: '#0c2416',
	road_motorway: '#c8ff00', road_primary: '#7dff2a', road_secondary: '#3aff8f', road_tertiary: '#1fd6a8', road_residential: '#124a38',
	road_default: '#194a3a', route: '#ff36c7', gradient_color: '#020202',
};
const RAVE_UV: ArtisticPalette = {
	bg: '#070312', text: '#efe6ff', water: '#120a2e', parks: '#191244',
	road_motorway: '#00f0ff', road_primary: '#ff00e0', road_secondary: '#8a2dff', road_tertiary: '#4b1fae', road_residential: '#241354',
	road_default: '#2c1a66', route: '#efff04', gradient_color: '#030109',
};
const COMIC: ArtisticPalette = {
	bg: '#fff8ec', text: '#161616', water: '#4fc3f7', parks: '#8bc34a',
	road_motorway: '#ffca28', road_primary: '#ffb300', road_secondary: '#ff8f00', road_tertiary: '#fb8c00', road_residential: '#ffe0b2',
	road_default: '#ffcc80', route: '#f44336',
};
const PIXEL_NES: ArtisticPalette = {
	bg: '#fcfcfc', text: '#3f3f3f', water: '#3cbcfc', parks: '#58d854',
	road_motorway: '#f83800', road_primary: '#f87858', road_secondary: '#fca044', road_tertiary: '#fce8a4', road_residential: '#fce0a8',
	road_default: '#f8b800', route: '#f83800',
};
const PIXEL_SNES: ArtisticPalette = {
	bg: '#e8e8d0', text: '#423c30', water: '#5c94fc', parks: '#6cbf5c',
	road_motorway: '#c85a34', road_primary: '#e08a4a', road_secondary: '#eea86a', road_tertiary: '#f6c48c', road_residential: '#f2e0b8',
	road_default: '#eaa85e', route: '#a040a8',
};
const PIXEL_GAMEBOY: ArtisticPalette = {
	bg: '#9bbc0f', text: '#0f380f', water: '#306230', parks: '#8bac0f',
	road_motorway: '#0f380f', road_primary: '#306230', road_secondary: '#306230', road_tertiary: '#4a6a2a', road_residential: '#6a8a3a',
	road_default: '#426842', route: '#0f380f',
};
const UKIYO: ArtisticPalette = {
	bg: '#f2ecd8', text: '#3a2d3a', water: '#1d4e89', parks: '#7d9b76',
	road_motorway: '#b03a2e', road_primary: '#c46b52', road_secondary: '#d1946e', road_tertiary: '#ddbc94', road_residential: '#ecd9b8',
	road_default: '#d9a86e', route: '#b03a2e',
};
const FANTASY: ArtisticPalette = {
	bg: '#efe3c4', text: '#43351f', water: '#8fae9e', parks: '#c9bd8f',
	road_motorway: '#6e5326', road_primary: '#7d6231', road_secondary: '#8b7040', road_tertiary: '#988050', road_residential: '#a68e60',
	road_default: '#8d723f', route: '#8e3b2f',
};
const BAUHAUS: ArtisticPalette = {
	bg: '#f5f0e6', text: '#1a1a1a', water: '#2b6cb0', parks: '#e53e3e',
	road_motorway: '#ecc94b', road_primary: '#2f2f2f', road_secondary: '#4a4a4a', road_tertiary: '#6a6a6a', road_residential: '#9a9a9a',
	road_default: '#4a4a4a', route: '#e53e3e',
};
const ARTDECO: ArtisticPalette = {
	bg: '#101820', text: '#d9b45b', water: '#0d2b36', parks: '#123a2e',
	road_motorway: '#f0d488', road_primary: '#c9a44c', road_secondary: '#a8863c', road_tertiary: '#82692e', road_residential: '#4d3f22',
	road_default: '#6b5626', route: '#e8c56a', gradient_color: '#060a10',
};
const WATERCOLOR_DAWN: ArtisticPalette = {
	bg: '#fdf6ee', text: '#5d5348', water: '#accbdd', parks: '#d9e4c5',
	road_motorway: '#e8a091', road_primary: '#eeb49f', road_secondary: '#f2c6ad', road_tertiary: '#f6d6bc', road_residential: '#faead6',
	road_default: '#f0c3a2', route: '#c9869e',
};
const WOOD_TOPO: ArtisticPalette = {
	bg: '#e8d6b8', text: '#5a4632', water: '#a8c0c0', parks: '#d2b98a',
	road_motorway: '#8a5a3a', road_primary: '#9c6a45', road_secondary: '#aa7a52', road_tertiary: '#b88a60', road_residential: '#c69a70',
	road_default: '#a87850', route: '#b5552d',
};
const METRO: ArtisticPalette = {
	bg: '#ffffff', text: '#1a1a2e', water: '#d6eaf8', parks: '#eafaf1',
	road_motorway: '#e74c3c', road_primary: '#2980b9', road_secondary: '#27ae60', road_tertiary: '#f39c12', road_residential: '#bdc3c7',
	road_default: '#d5d8dc', route: '#8e44ad',
};
const CELESTIAL: ArtisticPalette = {
	bg: '#0e1530', text: '#dde6ff', water: '#0a1024', parks: '#131c3a',
	road_motorway: '#f5d76e', road_primary: '#c8b06a', road_secondary: '#9a8a55', road_tertiary: '#6e6240', road_residential: '#464030',
	road_default: '#57503a', route: '#ffe28a', gradient_color: '#060b1c',
};
const THERMAL: ArtisticPalette = {
	bg: '#1a0d3c', text: '#ffffff', water: '#2d1b69', parks: '#4b1f7e',
	road_motorway: '#ffffff', road_primary: '#ffd24d', road_secondary: '#ff8c1a', road_tertiary: '#e8511a', road_residential: '#8f1a1a',
	road_default: '#c2331a', route: '#ffffff',
};
const VINTAGE_SEPIA: ArtisticPalette = {
	bg: '#f0e6cc', text: '#5c5648', water: '#c8c4a4', parks: '#d9d0a8',
	road_motorway: '#6e5f42', road_primary: '#7c6c4c', road_secondary: '#8a7a58', road_tertiary: '#978765', road_residential: '#a4946f',
	road_default: '#8f7f5b', route: '#8e3b2f',
};

/* ------------------------------------------------------------------ */
/* JSON styles                                                         */
/* ------------------------------------------------------------------ */

/**
 * Vintage "bookmap" street style (port of viking2917/bookmap, MIT):
 * parchment paper fill, warm sea, dual coastline shadow lines, ink roads.
 * The 'paper' fill-pattern image is registered at runtime by the studio's
 * styleimagemissing handler; until it loads MapLibre renders the flat bg.
 */
function vintageBookmapStyle(): JsonStyleSpec {
	return {
		version: 8,
		name: 'MapGift Vintage Bookmap',
		sources: {
			openfreemap: { type: 'vector', url: OFM_VECTOR_URL },
		},
		layers: [
			{ id: 'bg', type: 'background', paint: { 'background-color': '#e7dfc4', 'background-opacity': 1 } },
			{
				id: 'vintage-paper', type: 'background', paint: { 'background-pattern': 'paper', 'background-opacity': 0.85 },
			},
			{
				id: 'vintage-water', type: 'fill', source: 'openfreemap', 'source-layer': 'water',
				paint: { 'fill-color': '#d9d6ae', 'fill-opacity': 0.9 },
			},
			{
				id: 'vintage-water-halo-n', type: 'line', source: 'openfreemap', 'source-layer': 'water',
				paint: { 'line-color': 'rgba(37,37,37,0.41)', 'line-width': 2.5, 'line-translate': [-1.2, -1.2] },
			},
			{
				id: 'vintage-water-halo-s', type: 'line', source: 'openfreemap', 'source-layer': 'water',
				paint: { 'line-color': 'rgba(255,251,235,0.9)', 'line-width': 1, 'line-translate': [1.2, 1.2] },
			},
			{
				id: 'vintage-park', type: 'fill', source: 'openfreemap', 'source-layer': 'park',
				paint: { 'fill-color': '#d3cba0', 'fill-opacity': 0.7 },
			},
			{ id: 'vintage-building', type: 'fill', source: 'openfreemap', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': '#d8cba8', 'fill-opacity': 0.75 } },
			{ id: 'vintage-road-default', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['!', ['match', ['get', 'class'], ['motorway', 'primary', 'secondary', 'tertiary', 'residential'], true, false]], paint: { 'line-color': '#8f7f5b', 'line-width': 0.6 } },
			{ id: 'vintage-road-residential', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'residential'], paint: { 'line-color': '#978765', 'line-width': 0.9 } },
			{ id: 'vintage-road-tertiary', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'tertiary'], paint: { 'line-color': '#8a7a58', 'line-width': 1.2 } },
			{ id: 'vintage-road-secondary', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'secondary'], paint: { 'line-color': '#7c6c4c', 'line-width': 1.6 } },
			{ id: 'vintage-road-primary', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'primary'], paint: { 'line-color': '#6e5f42', 'line-width': 2.2 } },
			{ id: 'vintage-road-motorway', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'motorway'], paint: { 'line-color': '#5c4e33', 'line-width': 3.0 } },
		],
	};
}

/**
 * Historical style over OpenHistoricalMap tiles with year filtering via
 * @openhistoricalmap/maplibre-gl-dates (loaded at runtime by the studio;
 * filterByDate is invoked with state.historicalYear).
 */
function historicalStyle(year?: number): JsonStyleSpec {
	return {
		version: 8,
		name: `MapGift Historical ${year ?? ''}`.trim(),
		glyphs: GLYPHS,
		sources: {
			ohm: { type: 'vector', tiles: [OHM_TILES], 'maxzoom': 8 },
		},
		layers: [
			{ id: 'bg', type: 'background', paint: { 'background-color': '#e7dfc4' } },
			{ id: 'hist-paper', type: 'background', paint: { 'background-pattern': 'paper', 'background-opacity': 0.8 } },
			{
				id: 'hist-water', type: 'fill', source: 'ohm', 'source-layer': 'water',
				filter: ['all', ['has', 'class'], ['==', ['get', 'class'], 'ocean']],
				paint: { 'fill-color': '#cfc9a4', 'fill-opacity': 0.5 },
			},
			{
				id: 'hist-admin-lines', type: 'line', source: 'ohm', 'source-layer': 'boundaries',
				paint: { 'line-color': 'rgba(92,86,72,0.7)', 'line-width': 1.4, 'line-dasharray': [4, 2] },
			},
			{
				id: 'hist-country-labels', type: 'symbol', source: 'ohm', 'source-layer': 'place',
				filter: ['==', ['get', 'class'], 'country'],
				layout: {
					'text-field': ['get', 'name'],
					'text-font': ['Noto Serif Bold'],
					'text-size': 14,
					'text-transform': 'uppercase',
					'text-letter-spacing': 0.18,
				},
				paint: { 'text-color': '#4a4438', 'text-halo-color': 'rgba(231,223,196,0.85)', 'text-halo-width': 1.4 },
			},
		],
	};
}

/* ------------------------------------------------------------------ */
/* differentiated style blocks (per-style MapLibre layer recipes)      */
/* ------------------------------------------------------------------ */

/**
 * "Separate blocks": each of these styles gets its own MapLibre layer
 * recipe instead of the shared procedural stack — different layer sets,
 * patterns, casings, emphasis (transit vs roads vs contours). Runtime
 * pattern images ('paper', 'wave', 'hatch', 'stars') are registered by
 * the studio's styleimagemissing handler; missing images degrade to flat
 * fills. Palettes stay on the entry for swatches/overlay text/route.
 */

function ofmStyle(layers: JsonStyleSpec['layers'], withGlyphs = false): JsonStyleSpec {
	return {
		version: 8,
		...(withGlyphs ? { glyphs: GLYPHS } : {}),
		sources: { openfreemap: { type: 'vector', url: OFM_VECTOR_URL } },
		layers: layers as unknown as JsonStyleSpec['layers'],
	} as JsonStyleSpec;
}

type L = Record<string, unknown>;

const roadCls = ['motorway', 'primary', 'secondary', 'tertiary', 'residential'] as const;

/** casing+core road pair per class; widths scale by class index */
function roads(p: { motorway: string; primary: string; secondary: string; tertiary?: string; residential?: string; default: string }, opts: { casing?: string; casingW?: number; dash?: number[]; hideResidential?: boolean } = {}): L[] {
	const w = [3, 2.2, 1.6, 1.2, 0.8];
	const out: L[] = [];
	roadCls.forEach((cls, i) => {
		if (opts.hideResidential && cls === 'residential') return;
		const color = (p as Record<string, string | undefined>)[cls] ?? p.default;
		const width = w[i] ?? 0.8;
		if (opts.casing) {
			out.push({ id: `road-${cls}-casing`, type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], cls], paint: { 'line-color': opts.casing, 'line-width': width + (opts.casingW ?? 2), ...(opts.dash ? { 'line-dasharray': opts.dash } : {}) } });
		}
		out.push({ id: `road-${cls}`, type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], cls], paint: { 'line-color': color, 'line-width': width } });
	});
	// service/minor
	out.push({ id: 'road-minor', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['!', ['match', ['get', 'class'], [...roadCls], true, false]], paint: { 'line-color': p.default, 'line-width': 0.5 } });
	return out;
}

function fillLayer(id: string, sourceLayer: string, color: string, extra: Record<string, unknown> = {}): L {
	return { id, type: 'fill', source: 'openfreemap', 'source-layer': sourceLayer, paint: { 'fill-color': color, ...extra } };
}

const DIFFERENTIATED: Record<string, () => JsonStyleSpec> = {
	// Pinup: cream casing double-line roads, paper bg, pastel flats
	pinup_miami: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#fdf1e0', 'background-pattern': 'paper', 'background-opacity': 0.9 } },
		fillLayer('water', 'water', '#7fc8c9'),
		fillLayer('park', 'park', '#f9c8b6'),
		fillLayer('building', 'building', '#f6dcc4', { 'fill-opacity': 0.6 }),
		...roads(PINUP_MIAMI as never, { casing: '#fdf1e0', casingW: 2.5, hideResidential: false }),
	]),
	pinup_paris: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#f6eadd', 'background-pattern': 'paper', 'background-opacity': 0.9 } },
		fillLayer('water', 'water', '#a9c7c9'),
		fillLayer('park', 'park', '#dfc6b8'),
		fillLayer('building', 'building', '#ecdcd0', { 'fill-opacity': 0.6 }),
		...roads(PINUP_PARIS as never, { casing: '#f6eadd', casingW: 2.2 }),
	]),
	// Comic: heavy ink casings, white buildings with black outlines
	comic_benday: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#fff8ec' } },
		fillLayer('water', 'water', '#4fc3f7'),
		fillLayer('park', 'park', '#8bc34a'),
		{ id: 'building', type: 'fill', source: 'openfreemap', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': '#ffffff', 'fill-outline-color': '#161616', 'fill-opacity': 0.95 } },
		...roads(COMIC as never, { casing: '#161616', casingW: 2.2 }),
	]),
	// Ukiyo-e: wave-pattern water, washi land, vermilion roads, gold coast
	ukiyo_wave: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#f2ecd8', 'background-pattern': 'paper', 'background-opacity': 0.85 } },
		{ id: 'water', type: 'fill', source: 'openfreemap', 'source-layer': 'water', paint: { 'fill-color': '#1d4e89', 'fill-pattern': 'wave', 'fill-opacity': 0.9 } },
		fillLayer('park', 'park', '#7d9b76', { 'fill-opacity': 0.55 }),
		{ id: 'coast-gold', type: 'line', source: 'openfreemap', 'source-layer': 'water', paint: { 'line-color': '#c9a227', 'line-width': 1.2 } },
		...roads(UKIYO as never, { casing: '#3a2d3a', casingW: 1.6 }),
	]),
	// Fantasy: hatched water + forest, dashed dirt paths, parchment
	fantasy_parchment: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#efe3c4', 'background-pattern': 'paper', 'background-opacity': 0.9 } },
		{ id: 'water', type: 'fill', source: 'openfreemap', 'source-layer': 'water', paint: { 'fill-color': '#8fae9e', 'fill-pattern': 'hatch', 'fill-opacity': 0.8 } },
		{ id: 'park', type: 'fill', source: 'openfreemap', 'source-layer': 'park', paint: { 'fill-color': '#a89e6d', 'fill-pattern': 'hatch', 'fill-opacity': 0.6 } },
		...roads(FANTASY as never, { dash: [2.5, 1.8], hideResidential: true }),
	]),
	// Bauhaus: flat primaries, uniform hairline grid, POI dots
	bauhaus_primary: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#f5f0e6' } },
		fillLayer('water', 'water', '#2b6cb0'),
		fillLayer('park', 'park', '#e53e3e', { 'fill-opacity': 0.85 }),
		{ id: 'road-motorway', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'motorway'], paint: { 'line-color': '#ecc94b', 'line-width': 1.4 } },
		{ id: 'road-primary', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'primary'], paint: { 'line-color': '#2f2f2f', 'line-width': 1.4 } },
		{ id: 'road-secondary', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'secondary'], paint: { 'line-color': '#4a4a4a', 'line-width': 1.4 } },
		{ id: 'road-tertiary', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'tertiary'], paint: { 'line-color': '#6a6a6a', 'line-width': 1.4 } },
		{ id: 'road-residential', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'residential'], paint: { 'line-color': '#9a9a9a', 'line-width': 1.4 } },
		{ id: 'road-minor', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['!', ['match', ['get', 'class'], [...roadCls], true, false]], paint: { 'line-color': '#9a9a9a', 'line-width': 0.8 } },
		{ id: 'poi-dots', type: 'circle', source: 'openfreemap', 'source-layer': 'place', filter: ['<=', ['get', 'rank'], 10], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2.5, 10, 6], 'circle-color': '#ecc94b', 'circle-stroke-color': '#1a1a1a', 'circle-stroke-width': 1 } },
	]),
	// Art Deco: obsidian, emerald water with gold coast, gold-core roads
	artdeco_gold: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#101820' } },
		fillLayer('water', 'water', '#0d2b36'),
		fillLayer('park', 'park', '#123a2e'),
		{ id: 'coast-gold', type: 'line', source: 'openfreemap', 'source-layer': 'water', paint: { 'line-color': '#c9a44c', 'line-width': 1.4, 'line-blur': 0.4 } },
		...roads(ARTDECO as never, { casing: '#4d3f22', casingW: 2 }),
	]),
	// Watercolor: double-fill pigment bleed, fat white road halos
	watercolor_dawn: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#fdf6ee', 'background-pattern': 'paper', 'background-opacity': 0.75 } },
		fillLayer('water', 'water', '#accbdd', { 'fill-opacity': 0.6 }),
		fillLayer('water-bleed', 'water', '#accbdd', { 'fill-opacity': 0.35 }),
		fillLayer('park', 'park', '#d9e4c5', { 'fill-opacity': 0.5 }),
		fillLayer('park-bleed', 'park', '#c8dab0', { 'fill-opacity': 0.3 }),
		...roads(WATERCOLOR_DAWN as never, { casing: 'rgba(253,246,238,0.7)', casingW: 4 }),
	]),
	// Wood: birch flats + carved roads; terrain hillshade does the "layers"
	wood_topo: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#e8d6b8', 'background-pattern': 'paper', 'background-opacity': 0.5 } },
		fillLayer('water', 'water', '#a8c0c0', { 'fill-opacity': 0.85 }),
		fillLayer('park', 'park', '#d2b98a', { 'fill-opacity': 0.7 }),
		...roads(WOOD_TOPO as never, { casing: '#f2e5cd', casingW: 1.6 }),
	]),
	// Metro: transit-first — vivid lines over a pale gray street skeleton
	metro_diagram: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#ffffff' } },
		fillLayer('water', 'water', '#d6eaf8'),
		fillLayer('park', 'park', '#eafaf1'),
		{ id: 'street-minor', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['!=', ['get', 'class'], 'motorway'], paint: { 'line-color': '#d5d8dc', 'line-width': 0.7 } },
		{ id: 'street-major', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'motorway'], paint: { 'line-color': '#b2b8c2', 'line-width': 2 } },
		{ id: 'transit-casing', type: 'line', source: 'openfreemap', 'source-layer': 'transit', paint: { 'line-color': '#ffffff', 'line-width': 4.6 } },
		{ id: 'transit-lines', type: 'line', source: 'openfreemap', 'source-layer': 'transit', paint: { 'line-color': ['coalesce', ['get', 'route_color'], '#e74c3c'], 'line-width': 2.6, 'line-opacity': 0.95 } },
		{ id: 'stations', type: 'circle', source: 'openfreemap', 'source-layer': 'transit_stop', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 2, 14, 5], 'circle-color': '#ffffff', 'circle-stroke-color': '#1a1a2e', 'circle-stroke-width': 1.5 } },
	]),
	// Celestial: starfield bg, faint gold streets, serif gold labels
	celestial_night: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#0e1530', 'background-pattern': 'stars', 'background-opacity': 1 } },
		fillLayer('water', 'water', '#0a1024'),
		fillLayer('park', 'park', '#131c3a'),
		...roads(CELESTIAL as never, {}),
		{ id: 'place-labels', type: 'symbol', source: 'openfreemap', 'source-layer': 'place', filter: ['<=', ['get', 'rank'], 8], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Serif Bold'], 'text-size': 11, 'text-letter-spacing': 0.2 }, paint: { 'text-color': '#f5d76e', 'text-halo-color': 'rgba(14,21,48,0.8)', 'text-halo-width': 1.2 } },
	], true),
	// Risograph: two-ink flats on paper pattern
	riso_pop: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#fdf6e3', 'background-pattern': 'paper', 'background-opacity': 0.85 } },
		fillLayer('water', 'water', '#f0428e', { 'fill-opacity': 0.25 }),
		fillLayer('park', 'park', '#f0428e', { 'fill-opacity': 0.12 }),
		...roads({ motorway: '#f0428e', primary: '#f0428e', secondary: '#c2306f', tertiary: '#c2306f', residential: '#d8d0b8', default: '#cfc6ab' } as never, {}),
	]),
	// Thermal: violet void, white skeleton majors, hillshade = heat bands
	thermal_ir: () => ofmStyle([
		{ id: 'bg', type: 'background', paint: { 'background-color': '#1a0d3c' } },
		fillLayer('water', 'water', '#2d1b69'),
		fillLayer('park', 'park', '#4b1f7e'),
		{ id: 'road-motorway', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'motorway'], paint: { 'line-color': '#ffffff', 'line-width': 2.4 } },
		{ id: 'road-primary', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'primary'], paint: { 'line-color': '#ffd24d', 'line-width': 1.8 } },
		{ id: 'road-secondary', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'secondary'], paint: { 'line-color': '#ff8c1a', 'line-width': 1.2 } },
	]),
};

export function differentiatedStyle(entryId: string): (() => JsonStyleSpec) | undefined {
	return DIFFERENTIATED[entryId];
}

/* ------------------------------------------------------------------ */
/* registry                                                            */
/* ------------------------------------------------------------------ */

function paletteEntry(
	id: string, name: string, pack: StylePack, description: string, palette: ArtisticPalette,
	extra: Partial<StyleEntry> = {},
): StyleEntry {
	return { id, name, pack, description, palette, ...extra };
}

export const STYLE_REGISTRY: StyleEntry[] = [
	// --- 3D City ---
	paletteEntry('3d_clay', '3D Clay Model', '3d', 'Hand-modeled clay city with soft extruded buildings', CLAY, {
		enable: { buildings3d: true }, fonts: { title: 'marcellus' },
	}),
	paletteEntry('3d_architect', '3D Architectural White', '3d', 'Studio-white architectural model', ARCH_WHITE, {
		enable: { buildings3d: true }, fonts: { title: 'outfit' },
	}),
	paletteEntry('3d_daylight', '3D Daylight Pastel', '3d', 'Sunlit pastel neighborhood with terrain', DAYLIGHT, {
		enable: { buildings3d: true, terrain: true }, fonts: { title: 'jost' },
	}),
	paletteEntry('3d_toy', '3D Isometric Toy', '3d', 'Playful toy-block city, candy colors', TOY, {
		enable: { buildings3d: true }, fonts: { title: 'righteous' },
	}),
	paletteEntry('3d_neon', '3D Night Neon', '3d', 'Night city with neon-lit towers', NEON3D, {
		enable: { buildings3d: true }, fonts: { title: 'orbitron' },
	}),

	// --- Vintage ---
	{
		id: 'vintage_bookmap', name: 'Vintage Bookmap', pack: 'vintage',
		description: 'Antique atlas: parchment texture, coast shadows, ink roads',
		jsonStyle: () => vintageBookmapStyle(),
		filter: 'paper', filterParams: { strength: 0.5 },
		enable: { graticule: true },
		fonts: { title: 'cinzel', subtitle: 'italiana', coords: 'ebgaramond' },
		dataCredits: '',
	},
	{
		id: 'vintage_historical', name: 'Historical Year Map', pack: 'vintage',
		description: 'OpenHistoricalMap with a draggable year — borders of any era',
		jsonStyle: (opts) => historicalStyle(opts.historicalYear),
		enable: { graticule: true, historical: true },
		fonts: { title: 'unifraktur', subtitle: 'ebgaramond', coords: 'ebgaramond' },
		dataCredits: '© OpenHistoricalMap contributors',
	},
	paletteEntry('vintage_sepia', 'Vintage Sepia', 'vintage', 'Warm sepia minimal map with paper wash', VINTAGE_SEPIA, {
		filter: 'paper', filterParams: { strength: 0.65 }, enable: { graticule: true },
		fonts: { title: 'cinzel', coords: 'ebgaramond' },
	}),

	// --- GTA-inspired ---
	paletteEntry('gta_vice', 'Vice Neon Coast', 'gta', '80s pastel neon coastline, chrome-pink roads', GTA_VICE, {
		filter: 'rave', filterParams: { strength: 0.35 }, fonts: { title: 'monoton', coords: 'righteous' },
	}),
	paletteEntry('gta_santos', 'Sunset Santos', 'gta', 'Sun-bleached west-coast ochre and haze', GTA_SANTOS, {
		filter: 'grain', filterParams: { strength: 0.3 }, fonts: { title: 'anton', coords: 'righteous' },
	}),
	paletteEntry('gta_hud', 'Tactical HUD', 'gta', 'In-game tactical map look: dark grid, glowing routes', GTA_HUD, {
		fonts: { title: 'orbitron', coords: 'spacegrotesk' },
	}),

	// --- LEGO ---
	paletteEntry('lego_classic', 'LEGO Bricks', 'lego', 'Map rebuilt from plastic bricks with real studs', LEGO_PRIMARY, {
		filter: 'lego', filterParams: { cell: 26, palette: ['#f4f1e8', '#2f7dd1', '#4caf50', '#d32f2f', '#ff9800', '#ffc107', '#e0e0e0'] },
		fonts: { title: 'silkscreen', coords: 'pressstart' },
	}),

	// --- Pinup / 1950s travel ---
	paletteEntry('pinup_miami', 'Pinup Miami', 'pinup', '1950s travel poster: coral, turquoise, cream grain', PINUP_MIAMI, {
		filter: 'grain', filterParams: { strength: 0.4 }, fonts: { title: 'pacifico', subtitle: 'anton', coords: 'oswald' },
	}),
	paletteEntry('pinup_paris', 'Pinup Riviera', 'pinup', 'Riviera travel print: rose, sand, sage', PINUP_PARIS, {
		filter: 'paper', filterParams: { strength: 0.5 }, fonts: { title: 'parisienne', subtitle: 'marcellus', coords: 'oswald' },
	}),

	// --- Party Rave ---
	paletteEntry('rave_acid', 'Rave Acid', 'rave', 'Acid-house flyer: lime glow, CRT scanlines', RAVE_ACID, {
		filter: 'rave', filterParams: { strength: 1 }, fonts: { title: 'monoton', subtitle: 'orbitron', coords: 'orbitron' },
	}),
	paletteEntry('rave_uv', 'Rave UV', 'rave', 'UV blacklight: magenta/cyan glow on void black', RAVE_UV, {
		filter: 'rave', filterParams: { strength: 0.9 }, fonts: { title: 'bangers', subtitle: 'monoton', coords: 'orbitron' },
	}),

	// --- Comic ---
	paletteEntry('comic_benday', 'Comic Ben-Day', 'comic', 'Ink outlines + Ben-Day halftone dots', COMIC, {
		filter: 'halftone', filterParams: { cell: 7 }, fonts: { title: 'bangers', coords: 'luckiest' },
	}),

	// --- Pixel ---
	paletteEntry('pixel_nes', '8-Bit NES', 'pixel', 'NES palette pixel map', PIXEL_NES, {
		filter: 'pixel', filterParams: { cell: 8, palette: ['#fcfcfc', '#f8f8f8', '#bcbcbc', '#7c7c7c', '#3cbcfc', '#0078f8', '#0058f8', '#58d854', '#00a844', '#f83800', '#e45c10', '#f8b800', '#3f3f3f'] },
		fonts: { title: 'pressstart', coords: 'silkscreen' },
	}),
	paletteEntry('pixel_snes', '16-Bit SNES', 'pixel', 'SNES-era soft pixel map', PIXEL_SNES, {
		filter: 'pixel', filterParams: { cell: 9 }, fonts: { title: 'silkscreen', coords: 'silkscreen' },
	}),
	paletteEntry('pixel_gameboy', 'Game Boy', 'pixel', 'Four-shade green handheld classic', PIXEL_GAMEBOY, {
		filter: 'pixel', filterParams: { cell: 10, palette: ['#9bbc0f', '#8bac0f', '#306230', '#0f380f'] },
		fonts: { title: 'pressstart', coords: 'silkscreen' },
	}),

	// --- Ukiyo-e ---
	paletteEntry('ukiyo_wave', 'Ukiyo-e Woodblock', 'ukiyo', 'Prussian-blue seas, vermilion roads, washi paper', UKIYO, {
		filter: 'paper', filterParams: { strength: 0.7 }, enable: { graticule: true },
		fonts: { title: 'italiana', coords: 'ebgaramond' },
	}),

	// --- Fantasy ---
	paletteEntry('fantasy_parchment', 'Fantasy Parchment', 'fantasy', 'Quest-map parchment with inked coastlines', FANTASY, {
		filter: 'paper', filterParams: { strength: 0.75 }, enable: { graticule: true },
		fonts: { title: 'pirata', subtitle: 'unifraktur', coords: 'ebgaramond' },
	}),

	// --- Bauhaus / Art Deco ---
	paletteEntry('bauhaus_primary', 'Bauhaus Grid', 'bauhaus', 'Primary-color geometric modernism', BAUHAUS, {
		fonts: { title: 'jost', coords: 'jost' },
	}),
	paletteEntry('artdeco_gold', 'Art Deco Gold', 'artdeco', 'Gilded lines on obsidian and emerald', ARTDECO, {
		filter: 'grain', filterParams: { strength: 0.25 }, fonts: { title: 'cinzel', coords: 'italiana' },
	}),

	// --- Watercolor ---
	paletteEntry('watercolor_dawn', 'Watercolor Dawn', 'watercolor', 'Soft pigment-bleed wash on cotton paper', WATERCOLOR_DAWN, {
		filter: 'watercolor', filterParams: { strength: 0.85 }, fonts: { title: 'greatvibes', subtitle: 'lora', coords: 'lora' },
	}),

	// --- Laser-cut wood ---
	paletteEntry('wood_topo', 'Laser-Cut Wood', 'woodtopo', 'Layered birch/walnut contour aesthetic', WOOD_TOPO, {
		enable: { terrain: true }, fonts: { title: 'marcellus', coords: 'lora' },
	}),

	// --- Metro ---
	paletteEntry('metro_diagram', 'Metro Transit', 'metro', 'Transit-diagram: white ground, vivid lines', METRO, {
		fonts: { title: 'montserrat', coords: 'inter' },
	}),

	// --- Celestial ---
	paletteEntry('celestial_night', 'Celestial Night', 'celestial', 'City glow under a night-sky star chart', CELESTIAL, {
		filter: 'grain', filterParams: { strength: 0.5 }, enable: { graticule: true },
		fonts: { title: 'cinzel', coords: 'italiana' },
	}),

	// --- Risograph ---
	paletteEntry('riso_pop', 'Risograph Pop', 'riso', 'Two-ink misregistered fluorescent print', LEGO_PRIMARY, {
		filter: 'risograph', filterParams: { palette: ['#f0428e', '#fdf6e3'], offsetPx: 3 },
		fonts: { title: 'archivoblack', coords: 'spacegrotesk' },
	}),

	// --- Thermal ---
	paletteEntry('thermal_ir', 'Thermal Infrared', 'thermal', 'FLIR-style heat palette', THERMAL, {
		filter: 'pixel', filterParams: { cell: 5, palette: ['#1a0d3c', '#2d1b69', '#4b1f7e', '#8f1a1a', '#c2331a', '#e8511a', '#ff8c1a', '#ffd24d', '#ffffff'] },
		fonts: { title: 'spacegrotesk', coords: 'inter' },
	}),
];

/** attach the differentiated layer recipes to their registry entries */
for (const entry of STYLE_REGISTRY) {
	const builder = DIFFERENTIATED[entry.id];
	if (builder) entry.jsonStyle = builder;
}

export const PACK_LABELS: Record<StylePack, string> = {
	'3d': '3D City',
	vintage: 'Vintage & Historical',
	gta: 'Game Maps',
	lego: 'LEGO',
	pinup: 'Pinup Travel',
	rave: 'Party Rave',
	comic: 'Comic',
	pixel: 'Pixel',
	ukiyo: 'Ukiyo-e',
	fantasy: 'Fantasy',
	bauhaus: 'Bauhaus',
	artdeco: 'Art Deco',
	watercolor: 'Watercolor',
	woodtopo: 'Wood',
	metro: 'Metro',
	celestial: 'Celestial',
	riso: 'Risograph',
	thermal: 'Thermal',
};

export function getStyleEntry(id: string): StyleEntry | undefined {
	return STYLE_REGISTRY.find((s) => s.id === id);
}

/** Total style count incl. Cartis built-ins (34 artistic + 5 raster). */
export const TOTAL_STYLE_COUNT = STYLE_REGISTRY.length + 34 + 5;
