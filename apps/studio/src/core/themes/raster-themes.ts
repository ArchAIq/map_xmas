import type { RasterTheme } from '../../types/themes';

// Raster tile providers for Leaflet. CARTO basemaps now require API keys,
// so the palette raster themes serve OpenStreetMap tiles directly (dev use
// per OSM tile policy); production should move these to Protomaps PMTiles.
export const themes: Record<string, RasterTheme> = {
	standard: {
		name: "Classic Street",
		tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
		tileUrlNoLabels: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
		background: "#ffffff",
		textColor: "#000000",
		accent: "#3b82f6",
		overlayBg: "rgba(255, 255, 255, 0.8)",
		route: "#EF4444",
		description: "The classic OpenStreetMap look that everyone knows."
	},
	dark: {
		name: "Midnight Dark",
		tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
		tileUrlNoLabels: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
		background: "#111111",
		textColor: "#ffffff",
		accent: "#818cf8",
		overlayBg: "rgba(17, 17, 17, 0.85)",
		route: "#F97316",
		description: "Dark premium frame over classic OSM streets."
	},
	minimal: {
		name: "Minimal White",
		tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
		tileUrlNoLabels: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
		background: "#ffffff",
		textColor: "#000000",
		accent: "#6366f1",
		overlayBg: "rgba(255, 255, 255, 0.8)",
		route: "#3B82F6",
		description: "Clean, elegant, and light. Perfect for modern spaces."
	},
	voyager: {
		name: "Modern Voyager",
		tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
		tileUrlNoLabels: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
		background: "#ffffff",
		textColor: "#1e293b",
		accent: "#6366f1",
		overlayBg: "rgba(255, 255, 255, 0.85)",
		route: "#EF4444",
		description: "Classic colored streets with clear roads."
	},
	satellite: {
		name: "Satellite View",
		tileUrl: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
		tileUrlNoLabels: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
		background: "#000000",
		textColor: "#ffffff",
		accent: "#10b981",
		overlayBg: "rgba(0, 0, 0, 0.6)",
		route: "#EAB308",
		description: "High-resolution satellite imagery from above."
	}
};
