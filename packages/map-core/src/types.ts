/**
 * Map Gift — shared design-state extensions layered on top of the Cartis
 * state schema. Everything here is JSON-serializable so a whole design
 * (Cartis SAVED_KEYS + these fields) round-trips browser -> cart -> render
 * worker without loss.
 */

export type ElementId =
	| 'title'
	| 'subtitle'
	| 'country'
	| 'coords'
	| 'badge'
	| 'compass'
	| 'scalebar'
	| 'qr'
	| 'attribution';

export interface ElementPosition {
	x: number; // normalized 0..1 of poster width
	y: number; // normalized 0..1 of poster height
}

export type PosterMask = 'none' | 'circle' | 'heart' | 'arch' | 'split';

export type TextTransform = 'uppercase' | 'none';

export interface TypographyOverride {
	/** CSS font-family stack, must exist in FONT_CATALOG to show in picker */
	fontFamily?: string;
	/** px at the 1080px reference size; scales with poster text scale */
	fontPx?: number;
	fontWeight?: string;
	/** em, matching the renderer's tracked-letter-spacing convention */
	letterSpacingEm?: number;
	transform?: TextTransform;
}

export type FilterId =
	| 'none'
	| 'halftone'
	| 'pixel'
	| 'lego'
	| 'rave'
	| 'watercolor'
	| 'risograph'
	| 'grain'
	| 'paper';

export interface FilterParams {
	/** cell size in reference-1080 px (scaled to output like overlay text) */
	cell?: number;
	/** explicit palette for quantizing filters; sampled from theme when absent */
	palette?: string[];
	/** 0..1 strength for soft filters */
	strength?: number;
	/** misregistration offset px for risograph */
	offsetPx?: number;
}

/** Fields appended to the studio CartisState */
export interface MapGiftStateExtension {
	/** poster crop mask applied to the map layer (overlay/text stays whole) */
	mask?: PosterMask;
	/** normalized positions per overlay element; missing = renderer default */
	positions?: Partial<Record<ElementId, ElementPosition>>;
	/** per-element typography overrides */
	typography?: Partial<Record<ElementId, TypographyOverride>>;
	/** optional subtitle line under the title */
	subtitle?: string;
	/** canvas post-filter applied to the map snapshot only */
	filter?: FilterId;
	filterParams?: FilterParams;
	/** 3D terrain (raster-dem hillshade surface) under extruded buildings */
	terrainEnabled?: boolean;
	terrainExaggeration?: number;
	/** OpenHistoricalMap year for the vintage historical style (e.g. 1850) */
	historicalYear?: number;
	/** style pack grouping for the picker */
	stylePack?: string;
	/** per-style extra data credits shown under the OSM attribution */
	dataCredits?: string;
}

export type MapGiftState = MapGiftStateExtension;

/** Keys owned by Map Gift; merged into the studio persistence whitelist. */
export const MAP_GIFT_SAVED_KEYS = [
	'mask',
	'positions',
	'typography',
	'subtitle',
	'filter',
	'filterParams',
	'terrainEnabled',
	'terrainExaggeration',
	'historicalYear',
	'stylePack',
	'dataCredits',
] as const;

export const DEFAULT_EXTENSION: Required<Pick<MapGiftStateExtension, 'mask' | 'positions' | 'typography' | 'subtitle' | 'filter' | 'filterParams' | 'terrainEnabled' | 'terrainExaggeration' | 'historicalYear'>> = {
	mask: 'none',
	positions: {},
	typography: {},
	subtitle: '',
	filter: 'none',
	filterParams: {},
	terrainEnabled: false,
	terrainExaggeration: 1.2,
	historicalYear: 1850,
};
