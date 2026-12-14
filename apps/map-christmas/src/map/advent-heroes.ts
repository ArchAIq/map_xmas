import maplibregl from 'maplibre-gl';

/**
 * 24 Herois de l'Advent — animated 2D Catalan Christmas characters that
 * wander the streets of Barcelona on the Golden Era map.
 *
 * Each character spawns at a random point in the city and follows its own
 * endlessly regenerated itinerary of random waypoints, so over time every
 * character crosses the whole city on a different route.
 */

type HeroKind = 'human' | 'log' | 'animal';
type HeroHat = 'none' | 'crown' | 'halo' | 'hood' | 'cap' | 'barretina' | 'horns' | 'mitre';

interface HeroDef {
	id: string;
	/** Catalan name shown on hover */
	name: string;
	/** One-line role, used as the native tooltip */
	role: string;
	kind: HeroKind;
	robe: string;
	accent: string;
	skin: string;
	hat: HeroHat;
	prop: string;
	/** [min, max] walking speed in metres per second */
	speed: [number, number];
}

const HEROES: HeroDef[] = [
	{ id: 'tio', name: 'Tió de Nadal', role: 'Caga tió, caga torrons', kind: 'log', robe: '#8D5A2B', accent: '#C2410C', skin: '#F5D6B4', hat: 'none', prop: '', speed: [22, 38] },
	{ id: 'caganer', name: 'Caganer', role: 'El pessebre amagat', kind: 'human', robe: '#F8FAFC', accent: '#B91C1C', skin: '#F1C79A', hat: 'barretina', prop: '💩', speed: [18, 30] },
	{ id: 'pare-noel', name: 'Pare Noel', role: 'Treu la son; porta regals', kind: 'human', robe: '#B91C1C', accent: '#FEF3C7', skin: '#F3C9A5', hat: 'cap', prop: '🎁', speed: [30, 46] },
	{ id: 'melcior', name: 'Melcior', role: 'Rei de l’Orient', kind: 'human', robe: '#7C3AED', accent: '#FACC15', skin: '#D9A066', hat: 'crown', prop: '🎁', speed: [26, 40] },
	{ id: 'gaspar', name: 'Gaspar', role: 'Rei de l’Orient', kind: 'human', robe: '#0F766E', accent: '#FACC15', skin: '#C98B5A', hat: 'crown', prop: '🪙', speed: [26, 40] },
	{ id: 'baltasar', name: 'Baltasar', role: 'Rei de l’Orient', kind: 'human', robe: '#1E3A8A', accent: '#FACC15', skin: '#8C5A32', hat: 'crown', prop: '🪙', speed: [26, 40] },
	{ id: 'patge', name: 'Patge Reial', role: 'Recull les cartes dels infants', kind: 'human', robe: '#9333EA', accent: '#FDE68A', skin: '#E8B98A', hat: 'hood', prop: '📜', speed: [28, 44] },
	{ id: 'angel', name: 'Àngel Gabriel', role: 'Anuncia la bona nova', kind: 'human', robe: '#FEF9C3', accent: '#FDE047', skin: '#F7D9BC', hat: 'halo', prop: '🕊️', speed: [30, 50] },
	{ id: 'estrella', name: 'Estrella de l’Orient', role: 'Guia els Reis Mags', kind: 'human', robe: '#FACC15', accent: '#F59E0B', skin: '#FDE68A', hat: 'halo', prop: '⭐', speed: [34, 54] },
	{ id: 'maria', name: 'Maria', role: 'Mare de Jesús', kind: 'human', robe: '#2563EB', accent: '#DBEAFE', skin: '#F0C8A0', hat: 'hood', prop: '🤍', speed: [16, 26] },
	{ id: 'josep', name: 'Josep', role: 'Fuster de Natzaret', kind: 'human', robe: '#7C4A1E', accent: '#A16207', skin: '#DFAE7E', hat: 'none', prop: '🪵', speed: [16, 26] },
	{ id: 'jesus', name: 'Nen Jesús', role: 'El nadó del pessebre', kind: 'human', robe: '#FFFBEB', accent: '#FDE047', skin: '#F7D9BC', hat: 'halo', prop: '✨', speed: [14, 24] },
	{ id: 'pastoret', name: 'Pastoret', role: 'Guarda el ramat a la muntanya', kind: 'human', robe: '#B45309', accent: '#FCD34D', skin: '#E2B287', hat: 'cap', prop: '🐑', speed: [18, 32] },
	{ id: 'pastora', name: 'Pastora', role: 'Canta nadales al foc', kind: 'human', robe: '#9D174D', accent: '#FBCFE8', skin: '#F0C8A0', hat: 'barretina', prop: '🌸', speed: [18, 32] },
	{ id: 'llucifer', name: 'Llucifer', role: 'El dimoni dels Pastorets', kind: 'human', robe: '#7F1D1D', accent: '#EF4444', skin: '#F87171', hat: 'horns', prop: '🔱', speed: [28, 44] },
	{ id: 'rovello', name: 'Rovelló', role: 'Pastoret entremaliat', kind: 'human', robe: '#15803D', accent: '#BBF7D0', skin: '#E8B98A', hat: 'cap', prop: '🪨', speed: [26, 42] },
	{ id: 'lluquet', name: 'Lluquet', role: 'Company dels Pastorets', kind: 'human', robe: '#0E7490', accent: '#A5F3FC', skin: '#E2B287', hat: 'barretina', prop: '🧺', speed: [26, 42] },
	{ id: 'carboner', name: 'Carboner', role: 'Fa cagar el tió', kind: 'human', robe: '#44403C', accent: '#A8A29E', skin: '#C98B5A', hat: 'cap', prop: '🔥', speed: [20, 34] },
	{ id: 'pregoner', name: 'Pregoner', role: 'Anuncia la festa major', kind: 'human', robe: '#1F2937', accent: '#F59E0B', skin: '#DFAE7E', hat: 'cap', prop: '📯', speed: [24, 36] },
	{ id: 'escola', name: 'Escolà', role: 'Canta les caramelles', kind: 'human', robe: '#EA580C', accent: '#FED7AA', skin: '#F0C8A0', hat: 'cap', prop: '🎶', speed: [22, 34] },
	{ id: 'timbaler', name: 'Timbaler', role: 'Obre la cavalcada', kind: 'human', robe: '#166534', accent: '#DCFCE7', skin: '#D9A066', hat: 'cap', prop: '🥁', speed: [24, 38] },
	{ id: 'fanaler', name: 'Fanaler', role: 'Il·lumina el camí dels Reis', kind: 'human', robe: '#4C1D95', accent: '#FDE68A', skin: '#E8B98A', hat: 'hood', prop: '🏮', speed: [26, 40] },
	{ id: 'bou', name: 'El Bou', role: 'Escalfa el nadó amb l’alè', kind: 'animal', robe: '#92400E', accent: '#FDE68A', skin: '#A16207', hat: 'none', prop: '', speed: [18, 30] },
	{ id: 'mula', name: 'La Mula', role: 'Acompanya Maria i Josep', kind: 'animal', robe: '#78716C', accent: '#E7E5E4', skin: '#A8A29E', hat: 'none', prop: '', speed: [18, 30] },
];

/** Approximate Barcelona city-proper bounds — characters stay on land. */
const CITY = {
	minLat: 41.336,
	maxLat: 41.469,
	minLon: 2.058,
	maxLon: 2.232,
};

const METERS_PER_DEG_LAT = 110_574;

function metersPerDegLon(lat: number): number {
	return 111_320 * Math.cos((lat * Math.PI) / 180);
}

function isInCity(lat: number, lon: number): boolean {
	if (lat < CITY.minLat || lat > CITY.maxLat) return false;
	if (lon < CITY.minLon || lon > CITY.maxLon) return false;
	// Mediterranean: coast runs NE–SW. Approximate shoreline — anything
	// east of it is sea and no place for a walking hero.
	const coastLon =
		lat >= 41.375
			? 2.19 + (lat - 41.375) * ((2.225 - 2.19) / (41.43 - 41.375))
			: 2.19 + (lat - 41.375) * ((2.16 - 2.19) / (41.35 - 41.375));
	if (lon > coastLon) return false;
	return true;
}

function randomCityPoint(): { lat: number; lon: number } {
	for (let i = 0; i < 60; i++) {
		const lat = CITY.minLat + Math.random() * (CITY.maxLat - CITY.minLat);
		const lon = CITY.minLon + Math.random() * (CITY.maxLon - CITY.minLon);
		if (isInCity(lat, lon)) return { lat, lon };
	}
	return { lat: 41.3874, lon: 2.1686 }; // Plaça de Catalunya
}

/**
 * Builds the next leg of a walk: a random point far enough away to look
 * purposeful, biased towards the opposite half of the city so itineraries
 * genuinely cross it instead of circling one block.
 */
function nextWaypoint(from: { lat: number; lon: number }): { lat: number; lon: number } {
	let best = randomCityPoint();
	for (let i = 0; i < 24; i++) {
		const candidate = randomCityPoint();
		const dLat = (candidate.lat - from.lat) * METERS_PER_DEG_LAT;
		const dLon = (candidate.lon - from.lon) * metersPerDegLon(from.lat);
		const dist = Math.hypot(dLat, dLon);
		best = candidate;
		if (dist >= 900 && dist <= 6500) return candidate;
	}
	return best;
}

interface Walker {
	def: HeroDef;
	marker: maplibregl.Marker;
	element: HTMLDivElement;
	flip: HTMLDivElement;
	lat: number;
	lon: number;
	targetLat: number;
	targetLon: number;
	speed: number;
	facing: 1 | -1;
	/** metres still to walk on the whole itinerary */
	legsLeft: number;
}

let walkers: Walker[] = [];
let frameHandle = 0;
let lastFrame = 0;
let styleInjected = false;

function injectStyles(): void {
	if (styleInjected) return;
	styleInjected = true;
	const style = document.createElement('style');
	style.id = 'advent-heroes-style';
	style.textContent = `
.advent-hero {
	pointer-events: none;
	width: max-content;
	will-change: transform;
}
.advent-hero__flip {
	transform: scaleX(var(--facing, 1));
	transform-origin: 50% 100%;
}
.advent-hero svg {
	display: block;
	pointer-events: auto;
	cursor: help;
	filter: drop-shadow(0 3px 2px rgba(90, 55, 10, 0.3));
	animation: advent-bob var(--bob, 0.9s) ease-in-out infinite;
	animation-delay: var(--bob-delay, 0s);
}
.advent-hero__label {
	position: absolute;
	left: 50%;
	bottom: calc(100% + 2px);
	transform: translateX(-50%);
	padding: 2px 7px;
	border-radius: 999px;
	border: 1px solid #ca8a04;
	background: rgba(254, 252, 232, 0.96);
	color: #713f12;
	font: 600 10px/1.25 ui-sans-serif, system-ui, sans-serif;
	white-space: nowrap;
	opacity: 0;
	transition: opacity 0.16s ease;
	pointer-events: none;
}
.advent-hero:hover .advent-hero__label {
	opacity: 1;
}
.advent-hero .leg-l,
.advent-hero .leg-r {
	transform-box: fill-box;
	transform-origin: top center;
	animation: advent-step var(--bob, 0.9s) linear infinite;
}
.advent-hero .leg-r {
	animation-direction: reverse;
}
@keyframes advent-bob {
	0%, 100% { transform: translateY(0); }
	50% { transform: translateY(-2.5px); }
}
@keyframes advent-step {
	0%, 100% { transform: rotate(16deg); }
	50% { transform: rotate(-16deg); }
}
`;
	document.head.appendChild(style);
}

function hatMarkup(hat: HeroHat, accent: string): string {
	switch (hat) {
		case 'crown':
			return `<path d="M14 9 L18 3 L21 8 L24 2 L27 8 L30 3 L34 9 Z" fill="#FACC15" stroke="#B45309" stroke-width="1"/>
				<circle cx="24" cy="6" r="1.3" fill="#DC2626"/>`;
		case 'halo':
			return `<ellipse cx="24" cy="1.5" rx="10" ry="2.6" fill="none" stroke="#FACC15" stroke-width="2.4"/>`;
		case 'hood':
			return `<path d="M14 15 Q14 3 24 3 Q34 3 34 15 Q29 9 24 9 Q19 9 14 15 Z" fill="${accent}"/>`;
		case 'cap':
			return `<path d="M15 10 Q24 -2 33 10 Z" fill="${accent}" stroke="#7C2D12" stroke-width="0.8"/>
				<circle cx="33" cy="8" r="2.2" fill="#FEF3C7"/>`;
		case 'barretina':
			return `<path d="M15 10 Q17 3 24 3 Q31 3 33 10 Q24 6 15 10 Z" fill="#B91C1C"/>
				<path d="M32 9 q4 1 2 5" fill="none" stroke="#B91C1C" stroke-width="2"/>`;
		case 'horns':
			return `<path d="M15 8 L11 1 L18 5 Z" fill="#DC2626"/>
				<path d="M33 8 L37 1 L30 5 Z" fill="#DC2626"/>`;
		case 'mitre':
			return `<path d="M16 10 L24 -4 L32 10 Z" fill="${accent}" stroke="#B45309" stroke-width="1"/>`;
		default:
			return '';
	}
}

function humanSvg(def: HeroDef): string {
	const pants = def.hat === 'halo' ? def.accent : '#3F2A16';
	return `<svg width="40" height="58" viewBox="0 0 48 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
		<rect class="leg-l" x="17" y="45" width="6" height="19" rx="3" fill="${pants}"/>
		<rect class="leg-r" x="25" y="45" width="6" height="19" rx="3" fill="${pants}"/>
		<rect x="11" y="26" width="6" height="17" rx="3" fill="${def.robe}"/>
		<rect x="31" y="26" width="6" height="17" rx="3" fill="${def.robe}"/>
		<rect x="13" y="23" width="22" height="25" rx="8" fill="${def.robe}"/>
		<rect x="13" y="38" width="22" height="4" fill="${def.accent}" opacity="0.85"/>
		<circle cx="24" cy="16" r="9" fill="${def.skin}"/>
		<circle cx="21" cy="15" r="1.2" fill="#3F2A16"/>
		<circle cx="27" cy="15" r="1.2" fill="#3F2A16"/>
		${hatMarkup(def.hat, def.accent)}
		${def.prop ? `<text x="36" y="30" font-size="11">${def.prop}</text>` : ''}
	</svg>`;
}

function logSvg(def: HeroDef): string {
	return `<svg width="44" height="40" viewBox="0 0 52 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
		<rect class="leg-l" x="15" y="34" width="5" height="11" rx="2.5" fill="#5B3A1A"/>
		<rect class="leg-r" x="32" y="34" width="5" height="11" rx="2.5" fill="#5B3A1A"/>
		<rect x="6" y="14" width="40" height="22" rx="10" fill="${def.robe}"/>
		<ellipse cx="45" cy="25" rx="5" ry="10" fill="#A16A38"/>
		<ellipse cx="45" cy="25" rx="2.4" ry="6" fill="#C98B5A"/>
		<circle cx="17" cy="22" r="1.6" fill="#2B1A0C"/>
		<circle cx="25" cy="22" r="1.6" fill="#2B1A0C"/>
		<path d="M16 29 Q21 33 26 29" fill="none" stroke="#2B1A0C" stroke-width="1.4" stroke-linecap="round"/>
		<rect x="6" y="16" width="14" height="18" rx="4" fill="${def.accent}" opacity="0.9"/>
	</svg>`;
}

function animalSvg(def: HeroDef): string {
	const isOx = def.id === 'bou';
	return `<svg width="52" height="46" viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
		<rect class="leg-l" x="14" y="34" width="5" height="16" rx="2.5" fill="${def.skin}"/>
		<rect class="leg-r" x="22" y="34" width="5" height="16" rx="2.5" fill="${def.skin}"/>
		<rect x="36" y="34" width="5" height="16" rx="2.5" fill="${def.skin}"/>
		<rect x="44" y="34" width="5" height="16" rx="2.5" fill="${def.skin}"/>
		<ellipse cx="33" cy="27" rx="20" ry="11" fill="${def.robe}"/>
		<circle cx="53" cy="21" r="8" fill="${def.robe}"/>
		<circle cx="56" cy="19" r="1.3" fill="#1C1917"/>
		${isOx ? `<path d="M49 13 q-4 -6 1 -8 q3 3 2 8" fill="${def.accent}"/><path d="M58 13 q4 -6 -1 -8 q-3 3 -2 8" fill="${def.accent}"/>` : `<rect x="49" y="9" width="3" height="8" rx="1.5" fill="${def.robe}"/><rect x="56" y="9" width="3" height="8" rx="1.5" fill="${def.robe}"/>`}
		<path d="M14 22 q-6 -4 -3 -8" fill="none" stroke="${def.skin}" stroke-width="2.4" stroke-linecap="round"/>
	</svg>`;
}

function spriteSvg(def: HeroDef): string {
	if (def.kind === 'log') return logSvg(def);
	if (def.kind === 'animal') return animalSvg(def);
	return humanSvg(def);
}

function createWalker(def: HeroDef, map: maplibregl.Map): Walker {
	const spawn = randomCityPoint();

	const element = document.createElement('div');
	element.className = 'advent-hero';
	element.style.setProperty('--facing', '1');

	const label = document.createElement('span');
	label.className = 'advent-hero__label';
	label.textContent = def.name;

	const flip = document.createElement('div');
	flip.className = 'advent-hero__flip';
	flip.innerHTML = spriteSvg(def);
	flip.style.setProperty('--bob', `${(0.72 + Math.random() * 0.5).toFixed(2)}s`);
	flip.style.setProperty('--bob-delay', `${(-Math.random() * 2).toFixed(2)}s`);

	element.appendChild(label);
	element.appendChild(flip);
	element.title = `${def.name} — ${def.role}`;

	const marker = new maplibregl.Marker({ element, anchor: 'bottom' }).setLngLat([spawn.lon, spawn.lat]).addTo(map);

	const target = nextWaypoint(spawn);
	return {
		def,
		marker,
		element,
		flip,
		lat: spawn.lat,
		lon: spawn.lon,
		targetLat: target.lat,
		targetLon: target.lon,
		speed: def.speed[0] + Math.random() * (def.speed[1] - def.speed[0]),
		facing: 1,
		legsLeft: 1 + Math.floor(Math.random() * 4),
	};
}

function advance(walker: Walker, dt: number): void {
	const dLon = (walker.targetLon - walker.lon) * metersPerDegLon(walker.lat);
	const dLat = (walker.targetLat - walker.lat) * METERS_PER_DEG_LAT;
	const distance = Math.hypot(dLon, dLat);

	if (distance < 6) {
		if (walker.legsLeft <= 0) {
			walker.legsLeft = 2 + Math.floor(Math.random() * 3);
			walker.speed = walker.def.speed[0] + Math.random() * (walker.def.speed[1] - walker.def.speed[0]);
		}
		walker.legsLeft -= 1;
		const next = nextWaypoint({ lat: walker.lat, lon: walker.lon });
		walker.targetLat = next.lat;
		walker.targetLon = next.lon;
		return;
	}

	const step = Math.min(distance, walker.speed * dt);
	walker.lat += (dLat / distance) * step / METERS_PER_DEG_LAT;
	walker.lon += (dLon / distance) * step / metersPerDegLon(walker.lat);
	walker.marker.setLngLat([walker.lon, walker.lat]);

	const facing: 1 | -1 = dLon >= 0 ? 1 : -1;
	if (facing !== walker.facing) {
		walker.facing = facing;
		walker.flip.style.setProperty('--facing', String(facing));
	}

	// northern characters draw above southern ones
	walker.element.style.zIndex = String(1000 + Math.round(walker.lat * 10000));
}

function tick(now: number): void {
	const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.06) : 0.016;
	lastFrame = now;
	for (const walker of walkers) advance(walker, dt);
	frameHandle = requestAnimationFrame(tick);
}

/**
 * Spawns all 24 heroes on the given MapLibre map. Safe to call once;
 * calling again is a no-op until stopAdventHeroes() is used.
 */
export function startAdventHeroes(map: maplibregl.Map): void {
	if (walkers.length) return;
	injectStyles();
	walkers = HEROES.map((def) => createWalker(def, map));
	lastFrame = 0;
	frameHandle = requestAnimationFrame(tick);
}

/** Removes every hero and stops the animation loop. */
export function stopAdventHeroes(): void {
	cancelAnimationFrame(frameHandle);
	frameHandle = 0;
	for (const walker of walkers) walker.marker.remove();
	walkers = [];
}
