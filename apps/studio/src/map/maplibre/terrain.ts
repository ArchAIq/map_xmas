import type maplibregl from 'maplibre-gl';

const DEM_SOURCE_ID = 'mapgift-terrain-dem';
const TERRAIN_LAYER_ID = 'mapgift-hillshade';

/**
 * 3D terrain + hillshade from free AWS Terrarium DEM tiles
 * (replaces the MapTiler hillshade the vintage bookmap style used).
 * Set terrain only in artistic mode — pitch/bearing + fill-extrusion is
 * where it visually matters; flat poster styles ignore it.
 */
export function ensureTerrain(map: maplibregl.Map, enabled: boolean, exaggeration = 1.2): void {
	if (!enabled) {
		try {
			map.setTerrain(null);
		} catch {
			/* style without dem source */
		}
		return;
	}

	if (!map.getSource(DEM_SOURCE_ID)) {
		map.addSource(DEM_SOURCE_ID, {
			type: 'raster-dem',
			tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
			encoding: 'terrarium',
			tileSize: 256,
			maxzoom: 14,
		});
	}
	if (!map.getLayer(TERRAIN_LAYER_ID)) {
		map.addLayer(
			{
				id: TERRAIN_LAYER_ID,
				type: 'hillshade',
				source: DEM_SOURCE_ID,
				paint: {
					'hillshade-exaggeration': 0.35,
					'hillshade-shadow-color': '#473b2a',
					'hillshade-highlight-color': '#fff8ea',
					'hillshade-accent-color': '#3a3125',
				},
			},
			firstSymbolLayerId(map) ?? undefined,
		);
	}
	map.setTerrain({ source: DEM_SOURCE_ID, exaggeration });
}

function firstSymbolLayerId(map: maplibregl.Map): string | undefined {
	const layers = map.getStyle().layers ?? [];
	return layers.find((l) => l.type === 'symbol')?.id;
}
