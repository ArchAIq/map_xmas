import type { ArtisticTheme } from '../../types/themes';

// Christmas edition: single built-in MapLibre palette — Golden Era only.
export const artisticThemes: Record<string, ArtisticTheme> = {
	golden_era: {
		name: "Golden Era",
		description: "Rich yellows and deep browns recalling classic cartography",
		bg: "#FEFCE8",
		text: "#713F12",
		water: "#FEF08A",
		parks: "#FDE047",
		road_motorway: "#854D0E",
		road_primary: "#A16207",
		road_secondary: "#CA8A04",
		road_tertiary: "#EAB308",
		road_residential: "#FACC15",
		road_default: "#CA8A04",
		route: "#3B82F6"
	},
};
