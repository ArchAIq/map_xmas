import {
	FONT_CATALOG,
	FILTER_IDS,
	FILTER_LABELS,
	PACK_LABELS,
	STYLE_REGISTRY,
	ensureFontsLoaded,
	getStyleEntry,
} from '@mapgift/map-core';
import type { StylePack, StyleEntry, ElementId, TypographyOverride, FilterId, PosterMask } from '@mapgift/map-core';
import { state, updateState, getSelectedArtisticTheme, subscribe } from '../core/store';
import { forceRefreshArtisticStyle } from '../map/map-init';

const PACKS: (StylePack | 'all')[] = [
	'all',
	'3d',
	'vintage',
	'gta',
	'lego',
	'pinup',
	'rave',
	'comic',
	'pixel',
	'ukiyo',
	'fantasy',
	'bauhaus',
	'artdeco',
	'watercolor',
	'woodtopo',
	'metro',
	'celestial',
	'riso',
	'thermal',
];

/**
 * Fundamentally-different styles get dedicated first-class buttons in
 * section 3, next to the Standard/Artistic toggle — one click applies the
 * exact style. Entry-level (not pack-level) so Vintage and Historical each
 * get their own button.
 */
const FEATURED_STYLES: { label: string; styleId: string }[] = [
	{ label: '3D City', styleId: '3d_clay' },
	{ label: 'LEGO', styleId: 'lego_classic' },
	{ label: 'Vintage', styleId: 'vintage_bookmap' },
	{ label: 'Historical', styleId: 'vintage_historical' },
	{ label: 'Game Maps', styleId: 'gta_vice' },
	{ label: 'Pixel', styleId: 'pixel_nes' },
	{ label: 'Party Rave', styleId: 'rave_acid' },
	{ label: 'Ukiyo-e', styleId: 'ukiyo_wave' },
];

const MASKS: PosterMask[] = ['none', 'circle', 'heart', 'arch', 'split'];
const MASK_LABELS: Record<PosterMask, string> = {
	none: 'Full Bleed',
	circle: 'Circle',
	heart: 'Heart',
	arch: 'Arch',
	split: 'Split Diptych',
};

const DRAGGABLE: { id: ElementId; label: string }[] = [
	{ id: 'compass', label: 'Compass' },
	{ id: 'scalebar', label: 'Scale Bar' },
	{ id: 'qr', label: 'QR' },
	{ id: 'attribution', label: 'Credits' },
];

const TYPE_ELEMENTS: { id: ElementId; label: string }[] = [
	{ id: 'title', label: 'Title' },
	{ id: 'subtitle', label: 'Subtitle' },
	{ id: 'country', label: 'Region Line' },
	{ id: 'coords', label: 'Coordinates' },
];

const CSS_MASKS: Record<PosterMask, string> = {
	none: '',
	circle: 'ellipse(50% 50% at 50% 50%)',
	heart:
		"path('M 50 88 C 20 66 8 48 8 32 C 8 16 20 8 32 8 C 41 8 47 13 50 20 C 53 13 59 8 68 8 C 80 8 92 16 92 32 C 92 48 80 66 50 88 Z')",
	arch: 'path(\'M 0 100 L 0 34 C 0 12 22 0 50 0 C 78 0 100 12 100 34 L 100 100 Z\')',
	split: 'polygon(0% 0%, 49% 0%, 49% 100%, 0% 100%, 0% 0%), polygon(51% 0%, 100% 0%, 100% 100%, 51% 100%, 51% 0%)',
};

let currentPack: StylePack | 'all' = 'all';
let dragMode = false;
const handles: HTMLElement[] = [];
const root = document.getElementById('section-mapgift');

function h(tag: string, cls = '', html?: string): HTMLElement {
	const el = document.createElement(tag);
	el.className = cls;
	if (html !== undefined) el.innerHTML = html;
	return el;
}

function label(text: string): HTMLElement {
	return h('span', 'label-sm', text);
}

function buildStyleGrid(container: HTMLElement): void {
	container.innerHTML = '';
	const entries = currentPack === 'all' ? STYLE_REGISTRY : STYLE_REGISTRY.filter((s) => s.pack === currentPack);
	for (const entry of entries) {
		const card = h(
			'button',
			`text-left p-2.5 rounded-xl border transition-all ${state.artisticTheme === entry.id ? 'border-accent bg-accent-light' : 'border-slate-100 bg-white hover:border-accent'}`,
		);
		const swatch = buildSwatch(entry);
		card.appendChild(swatch);
		card.appendChild(h('p', 'text-[10px] font-bold text-slate-900 leading-tight mt-1.5', entry.name));
		container.appendChild(card);
		card.addEventListener('click', () => void applyStyleEntry(entry));
	}
}

function buildSwatch(entry: StyleEntry): HTMLElement {
	const swatch = h('div', 'w-full h-8 rounded-lg overflow-hidden flex');
	const c = entry.palette;
	const cells = c
		? [c.bg, c.water, c.parks, c.road_motorway, c.road_primary, c.route]
		: ['#e7dfc4', '#d9d6ae', '#8f7f5b', '#6e5f42', '#d3cba0', '#5c4e33'];
	for (const color of cells) {
		swatch.appendChild(h('div', 'flex-1', '')).style.backgroundColor = color;
	}
	return swatch;
}

async function applyStyleEntry(entry: StyleEntry): Promise<void> {
	await ensureFontsLoaded(FONT_CATALOG);
	const fonts = entry.fonts ?? {};
	const familyOf = (id?: string) => FONT_CATALOG.find((f) => f.id === id)?.family;
	updateState({
		renderMode: 'artistic',
		artisticTheme: entry.id,
		filter: (entry.filter ?? 'none') as FilterId,
		filterParams: entry.filterParams ?? {},
		show3dBuildings: entry.enable?.buildings3d ?? false,
		terrainEnabled: entry.enable?.terrain ?? false,
		showGraticule: entry.enable?.graticule ?? false,
		dataCredits: entry.dataCredits ?? '',
		...(familyOf(fonts.title) ? { cityFont: familyOf(fonts.title) } : {}),
		...(familyOf(fonts.subtitle) ? { countryFont: familyOf(fonts.subtitle) } : {}),
		...(familyOf(fonts.coords) ? { coordsFont: familyOf(fonts.coords) } : {}),
	});
	// json-style themes need a full setStyle rebuild (year changes etc.)
	forceRefreshArtisticStyle(getSelectedArtisticTheme());
	buildStyleGrid(document.getElementById('mapgift-style-grid')!);
	buildFeaturedButtons();
	// entering the Historical style reveals the year slider — needs a panel
	// rebuild (also covers section-9 grid card clicks, not just featured)
	if (entry.id === 'vintage_historical' && root) buildPanel(root);
}
function buildFeaturedButtons(): void {
	const toggle = document.getElementById('mode-tile')?.parentElement;
	if (!toggle) return;
	let row = document.getElementById('mapgift-featured-styles');
	if (!row) {
		row = h('div', 'grid grid-cols-4 gap-2');
		row.id = 'mapgift-featured-styles';
		toggle.insertAdjacentElement('afterend', row);
	}
	row.innerHTML = '';

	for (const featured of FEATURED_STYLES) {
		const entry = getStyleEntry(featured.styleId);
		if (!entry) continue;
		const active = state.renderMode === 'artistic' && state.artisticTheme === featured.styleId;
		const btn = h(
			'button',
			`py-2.5 px-1 text-[10px] font-bold rounded-xl border text-center leading-tight transition-all ${active ? 'border-accent bg-accent text-white shadow-sm' : 'border-slate-100 bg-white text-slate-600 hover:border-accent hover:text-accent'}`,
			featured.label,
		);
		btn.title = entry.description;
		btn.addEventListener('click', () => void applyFeaturedStyle(featured));
		row.appendChild(btn);
	}
}

async function applyFeaturedStyle(featured: { label: string; styleId: string }): Promise<void> {
	const entry = getStyleEntry(featured.styleId);
	if (!entry) return;
	// apply first, then rebuild the whole panel so conditional controls that
	// depend on the active style (Historical year slider) appear immediately
	await applyStyleEntry(entry);
	currentPack = entry.pack;
	if (root) buildPanel(root);
}

function buildPanel(container: HTMLElement): void {
	container.innerHTML = '';

	// header
	const head = h('div', 'flex items-center justify-between');
	head.appendChild(h('h3', 'text-sm font-semibold text-slate-900', '9. Map Gift Studio'));
	head.appendChild(h('span', 'w-5 h-5 bg-slate-100 rounded-md flex items-center justify-center text-[10px] font-bold text-slate-400', '09'));
	container.appendChild(head);

	const body = h('div', 'space-y-4');
	container.appendChild(body);

	// --- style packs ---
	const packWrap = h('div', 'space-y-3');
	packWrap.appendChild(label('Gift Style Packs'));
	const chips = h('div', 'flex flex-wrap gap-1.5');
	for (const pack of PACKS) {
		const chip = h(
			'button',
			`px-2.5 py-1 text-[10px] font-bold rounded-full border transition-all ${currentPack === pack ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-100 hover:border-accent'}`,
			pack === 'all' ? 'All' : PACK_LABELS[pack],
		);
		chip.addEventListener('click', () => {
			currentPack = pack;
			buildPanel(container);
		});
		chips.appendChild(chip);
	}
	packWrap.appendChild(chips);

	const grid = h('div', 'grid grid-cols-2 gap-2');
	grid.id = 'mapgift-style-grid';
	packWrap.appendChild(grid);
	body.appendChild(packWrap);

	// --- composition extras ---
	const comp = h('div', 'space-y-3 pt-4 border-t border-slate-100');
	comp.appendChild(label('Poster Shape & Effects'));

	const maskSel = h('select', 'input-field cursor-pointer text-xs') as HTMLSelectElement;
	for (const m of MASKS) maskSel.add(new Option(MASK_LABELS[m], m));
	maskSel.value = state.mask ?? 'none';
	maskSel.addEventListener('change', () => {
		updateState({ mask: maskSel.value as PosterMask });
		applyPreviewMask();
	});
	comp.appendChild(wrapSelect('Crop Mask', maskSel));

	const filterSel = h('select', 'input-field cursor-pointer text-xs') as HTMLSelectElement;
	for (const f of FILTER_IDS) filterSel.add(new Option(FILTER_LABELS[f], f));
	filterSel.value = state.filter ?? 'none';
	filterSel.addEventListener('change', () => {
		const entry = getStyleEntry(state.artisticTheme);
		const defaults = filterSel.value === 'none' ? {} : entry?.filterParams ?? {};
		updateState({ filter: filterSel.value as FilterId, filterParams: { ...defaults } });
		buildPanel(container);
	});
	comp.appendChild(wrapSelect('Effect Filter', filterSel));

	if (state.filter && state.filter !== 'none') {
		const fp = state.filterParams ?? {};
		const slider = h('input', 'w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-accent') as HTMLInputElement;
		slider.type = 'range';
		slider.min = '2';
		slider.max = '40';
		slider.step = '1';
		slider.value = String(fp.cell ?? 8);
		const cellLabel = h('span', 'text-xs font-bold text-accent bg-accent-light px-2 py-0.5 rounded-full', String(fp.cell ?? 8));
		slider.addEventListener('input', () => {
			cellLabel.textContent = slider.value;
			updateState({ filterParams: { ...(state.filterParams ?? {}), cell: Number(slider.value) } });
		});
		const row = h('div', 'mt-2');
		row.appendChild(h('div', 'flex justify-between items-center mb-2', '')).append(label('Effect Size'), cellLabel);
		row.appendChild(slider);
		comp.appendChild(row);
	}

	const subtitleInput = h('input', 'input-field text-xs') as HTMLInputElement;
	subtitleInput.type = 'text';
	subtitleInput.placeholder = 'e.g. "Where we first met"';
	subtitleInput.value = state.subtitle ?? '';
	subtitleInput.addEventListener('input', () => updateState({ subtitle: subtitleInput.value }));
	comp.appendChild(wrapSelect('Subtitle', subtitleInput));

	// terrain
	const terrainWrap = h('div', 'flex items-center justify-between');
	terrainWrap.appendChild(h('span', 'label-sm mb-0', '3D Terrain (hillshade)'));
	const terrainToggle = h('input', 'sr-only peer') as HTMLInputElement;
	terrainToggle.type = 'checkbox';
	terrainToggle.checked = !!state.terrainEnabled;
	terrainToggle.addEventListener('change', () => updateState({ terrainEnabled: terrainToggle.checked }));
	const pill = h('label', 'relative inline-flex items-center cursor-pointer');
	pill.appendChild(terrainToggle);
	pill.appendChild(h('div', 'toggle-pill'));
	terrainWrap.appendChild(pill);
	comp.appendChild(terrainWrap);

	// historical year (visible only for the OHM historical style)
	if (state.artisticTheme === 'vintage_historical') {
		const yearWrap = h('div', 'mt-2');
		const yearRow = h('div', 'flex justify-between items-center mb-2');
		yearRow.appendChild(label('Historical Year'));
		const yearVal = h('span', 'text-xs font-bold text-accent bg-accent-light px-2 py-0.5 rounded-full', String(state.historicalYear ?? 1850));
		yearRow.appendChild(yearVal);
		const year = h('input', 'w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-accent') as HTMLInputElement;
		year.type = 'range';
		year.min = '1700';
		year.max = '2024';
		year.step = '1';
		year.value = String(state.historicalYear ?? 1850);
		year.addEventListener('change', () => {
			yearVal.textContent = year.value;
			updateState({ historicalYear: Number(year.value) });
			forceRefreshArtisticStyle(getSelectedArtisticTheme());
		});
		yearWrap.append(yearRow, year);
		comp.appendChild(yearWrap);
	}

	body.appendChild(comp);

	// --- typography ---
	const typo = h('div', 'space-y-3 pt-4 border-t border-slate-100');
	typo.appendChild(label('Typography'));
	for (const element of TYPE_ELEMENTS) {
		typo.appendChild(buildTypographyRow(element.id, element.label, container));
	}
	body.appendChild(typo);

	// --- free positioning ---
	const pos = h('div', 'space-y-3 pt-4 border-t border-slate-100');
	const posRow = h('div', 'flex items-center justify-between');
	posRow.appendChild(h('span', 'label-sm mb-0', 'Drag Elements on Poster'));
	const posToggle = h('input', 'sr-only peer') as HTMLInputElement;
	posToggle.type = 'checkbox';
	posToggle.checked = dragMode;
	posToggle.addEventListener('change', () => {
		dragMode = posToggle.checked;
		syncHandles();
	});
	const posPill = h('label', 'relative inline-flex items-center cursor-pointer');
	posPill.append(posToggle);
	posPill.appendChild(h('div', 'toggle-pill'));
	posRow.appendChild(posPill);
	pos.appendChild(posRow);
	pos.appendChild(h('p', 'text-[10px] text-slate-400 italic px-1', 'Title text drags directly on the poster. Toggle above for compass, scale bar, QR and credits handles.'));
	body.appendChild(pos);

	// --- buy ---
	const buy = h('div', 'pt-4 border-t border-slate-100');
	const buyBtn = h('button', 'w-full bg-slate-900 text-white font-bold py-3 px-6 rounded-2xl hover:bg-accent transition-all active:scale-[0.98]', 'Order This Print');
	buyBtn.addEventListener('click', () => {
		void handOffToShop();
	});
	buy.appendChild(buyBtn);
	body.appendChild(buy);

	buildStyleGrid(grid);
	syncHandles();
}

/**
 * Embedded-in-shop handoff: render a preview + snapshot the design and
 * postMessage it to the parent window. Standalone studio: opens the shop.
 */
async function handOffToShop(): Promise<void> {
	try {
		const { composePosterCanvas } = await import('../export/png-export');
		const canvas = await composePosterCanvas();
		const preview = canvas.toDataURL('image/png');
		const { designSnapshot } = await import('../core/store');
		const design = designSnapshot();

		if (window.parent && window.parent !== window) {
			window.parent.postMessage({ type: 'mapgift:design', design, preview }, '*');
			buyFeedback('Sent to checkout ✓');
			return;
		}
		window.open('/shop/design', '_blank');
	} catch (err) {
		console.error('design handoff failed:', err);
	}
}

function buyFeedback(msg: string): void {
	const btn = document.querySelector('#section-mapgift button.w-full');
	if (!btn) return;
	const original = btn.textContent;
	btn.textContent = msg;
	setTimeout(() => {
		if (btn) btn.textContent = original;
	}, 2000);
}

function wrapSelect(labelText: string, control: HTMLElement): HTMLElement {
	const wrap = h('div');
	wrap.appendChild(label(labelText));
	control.classList.add('mt-1');
	wrap.appendChild(control);
	return wrap;
}

function buildTypographyRow(element: ElementId, labelText: string, container: HTMLElement): HTMLElement {
	const row = h('div', 'p-2.5 rounded-xl border border-slate-100 bg-white space-y-2');
	const head = h('div', 'flex items-center justify-between');
	head.appendChild(h('span', 'text-[10px] font-bold uppercase tracking-wider text-slate-400', labelText));
	const resetBtn = h('button', 'text-[9px] font-bold text-slate-400 hover:text-accent', 'reset');
	resetBtn.addEventListener('click', () => {
		const typography = { ...(state.typography ?? {}) };
		delete typography[element];
		updateState({ typography });
		buildPanel(container);
	});
	head.appendChild(resetBtn);
	row.appendChild(head);

	const current: TypographyOverride = state.typography?.[element] ?? {};

	const fontSel = h('select', 'input-field cursor-pointer text-xs') as HTMLSelectElement;
	fontSel.add(new Option('Default', ''));
	const categories = new Map<string, string>();
	const byId = new Map(FONT_CATALOG.map((f) => [f.id, f]));
	for (const f of FONT_CATALOG) categories.set(f.category, f.category);
	for (const [cat] of categories) {
		const group = document.createElement('optgroup');
		group.label = cat;
		for (const f of FONT_CATALOG.filter((x) => x.category === cat)) group.appendChild(new Option(f.label, f.id));
		fontSel.appendChild(group);
	}
	const familyToId = (stack?: string) => FONT_CATALOG.find((f) => f.family === stack)?.id ?? '';
	fontSel.value = element === 'title' ? familyToId(current.fontFamily ?? state.cityFont) : element === 'coords' ? familyToId(current.fontFamily ?? state.coordsFont) : familyToId(current.fontFamily ?? state.countryFont);
	fontSel.addEventListener('change', () => {
		const family = byId.get(fontSel.value)?.family;
		writeTypography(element, family ? { fontFamily: family } : { fontFamily: undefined });
	});
	row.appendChild(fontSel);

	const sizeWrap = h('div', 'flex items-center space-x-2');
	const size = h('input', 'flex-1 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-accent') as HTMLInputElement;
	size.type = 'range';
	size.min = '8';
	size.max = '160';
	size.step = '2';
	const defaults: Record<ElementId, number> = { title: 64, subtitle: 22, country: 20, coords: 16, badge: 0, compass: 0, scalebar: 0, qr: 0, attribution: 0 };
	size.value = String(current.fontPx ?? defaults[element] ?? 16);
	const sizeVal = h('span', 'text-[10px] font-bold text-accent w-10 text-right', `${size.value}px`);
	size.addEventListener('input', () => {
		sizeVal.textContent = `${size.value}px`;
		writeTypography(element, { fontPx: Number(size.value) });
	});
	sizeWrap.append(size, sizeVal);
	row.appendChild(sizeWrap);

	const weightSel = h('select', 'input-field cursor-pointer text-xs') as HTMLSelectElement;
	for (const w of ['default', '300', '400', '500', '600', '700', '900']) weightSel.add(new Option(w === 'default' ? 'Weight' : w, w));
	weightSel.value = current.fontWeight ?? '';
	weightSel.addEventListener('change', () => writeTypography(element, weightSel.value ? { fontWeight: weightSel.value } : { fontWeight: undefined }));
	row.appendChild(weightSel);

	const spacing = h('input', 'w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-accent') as HTMLInputElement;
	spacing.type = 'range';
	spacing.min = '0';
	spacing.max = '0.6';
	spacing.step = '0.02';
	spacing.value = String(current.letterSpacingEm ?? (element === 'title' ? 0.25 : 0.4));
	spacing.addEventListener('input', () => writeTypography(element, { letterSpacingEm: Number(spacing.value) }));
	row.appendChild(spacing);

	const transformRow = h('div', 'flex items-center justify-between');
	transformRow.appendChild(h('span', 'label-sm mb-0', 'UPPERCASE'));
	const tToggle = h('input', 'sr-only peer') as HTMLInputElement;
	tToggle.type = 'checkbox';
	tToggle.checked = (current.transform ?? 'uppercase') === 'uppercase';
	tToggle.addEventListener('change', () => writeTypography(element, { transform: tToggle.checked ? 'uppercase' : 'none' }));
	const tPill = h('label', 'relative inline-flex items-center cursor-pointer');
	tPill.append(tToggle);
	tPill.appendChild(h('div', 'toggle-pill'));
	transformRow.appendChild(tPill);
	row.appendChild(transformRow);

	return row;
}

function writeTypography(element: ElementId, patch: TypographyOverride): void {
	const typography = { ...(state.typography ?? {}) };
	const merged = { ...(typography[element] ?? {}), ...patch };
	// drop cleared keys so "reset" semantics hold
	for (const [k, v] of Object.entries(merged)) if (v === undefined) delete (merged as Record<string, unknown>)[k];
	if (Object.keys(merged).length === 0) delete typography[element];
	else typography[element] = merged;
	updateState({ typography });
}

/* ------------------------------------------------------------------ */
/* live preview: mask clip + drag handles                              */
/* ------------------------------------------------------------------ */

function applyPreviewMask(): void {
	const css = CSS_MASKS[state.mask ?? 'none'];
	for (const id of ['map-preview', 'artistic-map']) {
		const el = document.getElementById(id);
		if (el) el.style.clipPath = css || '';
	}
}

function syncHandles(): void {
	const poster = document.getElementById('poster-container');
	if (!poster) return;
	for (const handle of handles) handle.remove();
	handles.length = 0;
	if (!dragMode) return;

	for (const spec of DRAGGABLE) {
		const enabled = isElementActive(spec.id);
		const defaults: Record<string, ElementPositionDefault> = {
			compass: { x: 1, y: 0 },
			scalebar: { x: 0, y: 1 },
			qr: { x: 0, y: 1 },
			attribution: { x: 1, y: 1 },
		};
		const pos: ElementPositionDefault = state.positions?.[spec.id] ?? defaults[spec.id]!;
		const handle = h(
			'div',
			'absolute z-30 px-1.5 py-0.5 rounded-full bg-slate-900/80 text-white text-[9px] font-bold cursor-move select-none',
			spec.label,
		);
		handle.style.left = `${pos.x * 100}%`;
		handle.style.top = `${pos.y * 100}%`;
		handle.style.transform = 'translate(-50%, -50%)';
		handle.addEventListener('pointerdown', (e) => {
			e.preventDefault();
			e.stopPropagation();
			const rect = poster.getBoundingClientRect();
			const move = (ev: PointerEvent) => {
				const x = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width));
				const y = Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height));
				handle.style.left = `${x * 100}%`;
				handle.style.top = `${y * 100}%`;
				updateState({ positions: { ...(state.positions ?? {}), [spec.id]: { x, y } } });
			};
			const up = () => {
				window.removeEventListener('pointermove', move);
				window.removeEventListener('pointerup', up);
			};
			window.addEventListener('pointermove', move);
			window.addEventListener('pointerup', up);
		});
		poster.appendChild(handle);
		handles.push(handle);
		if (!enabled) handle.style.opacity = '0.4';
	}
}

type ElementPositionDefault = { x: number; y: number };

function isElementActive(id: ElementId): boolean {
	switch (id) {
		case 'compass':
			return !!state.showCompassRose;
		case 'scalebar':
			return !!state.showScaleBar;
		case 'qr':
			return !!state.showQrCode;
		case 'attribution':
			return true;
		default:
			return false;
	}
}

/** Entry point — called from main.ts after setupControls(). */
export function setupMapGiftPanel(): void {
	if (!root) return;
	void ensureFontsLoaded(FONT_CATALOG);
	buildPanel(root);
	buildFeaturedButtons();
	applyPreviewMask();
	// keep featured active-state in sync with any theme/mode change (Cartis
	// controls mutate state without going through applyStyleEntry)
	subscribe(() => buildFeaturedButtons());
	// re-sync mask clip when switching render modes re-shows containers
	document.getElementById('mode-artistic')?.addEventListener('click', () => setTimeout(applyPreviewMask, 60));
	document.getElementById('mode-tile')?.addEventListener('click', () => setTimeout(applyPreviewMask, 60));
}

