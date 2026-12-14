import type maplibregl from 'maplibre-gl';
import type { ArtisticTheme } from '../../types/themes';

const LAYER_ID = 'buildings-3d-layer';

/**
 * Reuses the procedural style's 'openfreemap' vector source when present,
 * otherwise falls back to the first vector source in the current style
 * (json-style pack themes like GTA/vintage bring their own sources).
 * 'building' with render_height/render_min_height is the standard
 * OpenMapTiles schema (https://openmaptiles.org/schema/#building).
 */
export function ensure3DBuildings(map: maplibregl.Map, visible: boolean, theme: ArtisticTheme): void {
	const sourceId = resolveBuildingSource(map);
	if (!sourceId) return;

	if (!map.getLayer(LAYER_ID)) {
		map.addLayer({
			id: LAYER_ID,
			type: 'fill-extrusion',
			source: sourceId,
			'source-layer': 'building',
			minzoom: 14,
			layout: { visibility: visible ? 'visible' : 'none' },
			paint: {
				'fill-extrusion-color': theme.road_default || '#cccccc',
				'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8],
				'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
				'fill-extrusion-opacity': 0.85,
			},
		});
	} else {
		map.setLayoutProperty(LAYER_ID, 'visibility', visible ? 'visible' : 'none');
		map.setPaintProperty(LAYER_ID, 'fill-extrusion-color', theme.road_default || '#cccccc');
	}
}

function resolveBuildingSource(map: maplibregl.Map): string | null {
	if (map.getSource('openfreemap')) return 'openfreemap';
	const sources = map.getStyle().sources ?? {};
	for (const [id, spec] of Object.entries(sources)) {
		const s = spec as { type?: string };
		if (s?.type === 'vector') return id;
	}
	return null;
}
