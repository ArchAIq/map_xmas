declare module '@openhistoricalmap/maplibre-gl-dates' {
	/** Patches a MapLibre map instance with filterByDate(dateStr) support. */
	export function patch(map: unknown): void;
	const _default: { patch: typeof patch };
	export default _default;
}
