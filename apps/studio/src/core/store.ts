import { defaultState, SAVED_KEYS } from '../types/state';
import type { CartisState } from '../types/state';
import { loadPersistedState, persistState } from './persistence';
import { themes } from './themes/raster-themes';
import { artisticThemes } from './themes/artistic-themes';
import { loadCustomThemes } from './themes/custom-themes';
import type { RasterTheme, ArtisticTheme } from '../types/themes';
import type { StyleEntry } from '@mapgift/map-core';
import { getStyleEntry } from '@mapgift/map-core';

type Observer = (state: CartisState) => void;

export interface StudioStore {
	state: CartisState;
	updateState(partial: Partial<CartisState>): void;
	subscribe(callback: Observer): void;
	/** replace the whole persisted design (cart restore / worker render) */
	restore(design: Partial<CartisState>): void;
	snapshot(): Partial<CartisState>;
}

/**
 * Store factory — one store per studio instance. The shared singleton below
 * keeps the original Cartis module-level API working (`state`, `updateState`,
 * `subscribe`); the factory shape lets the shop and render worker embed
 * multiple independent studio instances on one page.
 */
export function createStudioStore(options: { persist?: boolean } = {}): StudioStore {
	const doPersist = options.persist !== false;
	const stateValue: CartisState = { ...defaultState, ...(doPersist ? loadPersistedState(SAVED_KEYS) : {}) };
	const observers: Observer[] = [];

	function notify(): void {
		for (const cb of observers) cb(stateValue);
	}

	return {
		state: stateValue,
		updateState(partial) {
			Object.assign(stateValue, partial);
			if (doPersist) persistState(stateValue, SAVED_KEYS);
			notify();
		},
		subscribe(callback) {
			observers.push(callback);
			callback(stateValue);
		},
		restore(design) {
			// reset to defaults, then apply the incoming design on top
			for (const key of SAVED_KEYS) delete (stateValue as unknown as Record<string, unknown>)[key as string];
			Object.assign(stateValue, defaultState, design);
			if (doPersist) persistState(stateValue, SAVED_KEYS);
			notify();
		},
		snapshot() {
			const snap: Record<string, unknown> = {};
			const source = stateValue as unknown as Record<string, unknown>;
			for (const key of SAVED_KEYS) snap[key as string] = source[key as string];
			return snap as Partial<CartisState>;
		},
	};
}

const defaultStore = createStudioStore();

export const state: CartisState = defaultStore.state;

export function updateState(partial: Partial<CartisState>): void {
	defaultStore.updateState(partial);
}

export function subscribe(callback: Observer): void {
	defaultStore.subscribe(callback);
}

export function restoreDesign(design: Partial<CartisState>): void {
	defaultStore.restore(design);
}

export function designSnapshot(): Partial<CartisState> {
	return defaultStore.snapshot();
}

export function getSelectedTheme(): RasterTheme {
	return themes[state.theme] ?? themes.minimal!;
}

/**
 * Resolves the active artistic theme. Style-pack entries from
 * @mapgift/map-core are adapted into the Cartis ArtisticTheme shape;
 * jsonStyle entries carry their builder through the theme so the map
 * layer can setStyle from it (see map-init applyArtisticStyleInternal).
 */
export function getSelectedArtisticTheme(currentState: CartisState = state): ArtisticTheme {
	if (currentState.artisticTheme?.startsWith('custom_')) {
		const custom = loadCustomThemes();
		const found = custom[currentState.artisticTheme];
		if (found) return found;
	}
	const packEntry: StyleEntry | undefined = getStyleEntry(currentState.artisticTheme);
	if (packEntry) {
		if (packEntry.palette) {
			return {
				name: packEntry.id,
				description: packEntry.description,
				...packEntry.palette,
				dataCredits: packEntry.dataCredits,
			};
		}
		// json-style entry: name/desc only; the style spec is built elsewhere
		return {
			name: packEntry.id,
			description: packEntry.description,
			bg: '#ffffff',
			text: '#000000',
			water: '#dbe7ea',
			parks: '#ddeccd',
			road_motorway: '#666666',
			road_primary: '#777777',
			road_secondary: '#888888',
			road_default: '#999999',
			route: '#EF4444',
			jsonStyle: packEntry.jsonStyle,
			dataCredits: packEntry.dataCredits,
		};
	}
	return artisticThemes[currentState.artisticTheme] ?? artisticThemes.cyber_noir!;
}
