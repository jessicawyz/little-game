import { AREAS, type EraId } from './content';
import { FOSSIL_CHAPTERS } from './fauna-catalog';

export interface Point { x: number; z: number; }
type Location = { area: string; era: EraId };

export const isIceAge = ({ area, era }: Location) => area === 'mountains' && era === 'past';
export const regionLimit = (location: Location) => isIceAge(location) ? 44 : 26;
export const ICE_WATER = { x: -10, z: -19, radius: 6.5, height: -0.42 };
export const COAST_WATER = { x: -18, z: -8, radius: 21, height: 0.075 };
export const ICE_SHORE = { x: -7, z: -13 };
export const ICE_HOLLOW = { x: 16, z: -12 };

export function regionInfo(location: Location) {
  const area = AREAS.find(a => a.id === location.area)!;
  return isIceAge(location) ? {
    ...area, name: 'Mammoth Valley', short: 'Mammoth Valley', subtitle: 'Ice Age Eurasia · Follow fresh tracks to the meltwater.',
    color: '#b9c4c8', sky: '#c4dbe5',
  } : location.era === 'past' ? { ...area, subtitle: `${FOSSIL_CHAPTERS[area.id]} · ${area.subtitle}` } : area;
}

export function groundHeight(location: Location, x: number, z: number) {
  const wave = Math.sin(x * 0.16) * Math.cos(z * 0.15);
  const hill = (cx: number, cz: number, width: number) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / width ** 2);
  if (isIceAge(location)) return wave * 0.46 - hill(ICE_WATER.x, ICE_WATER.z, 6.8) * 2.65
    + hill(-19, -31, 8) * 5.5 + hill(28, -21, 12) * 4 + hill(26, 18, 10) * 3.4;
  if (location.area === 'grove') return wave * 0.22;
  if (location.area === 'coast') return wave * 0.25 + 0.07 * (Math.hypot(x - COAST_WATER.x, z - COAST_WATER.z) - COAST_WATER.radius);
  if (location.area === 'underwater') return wave * 0.7 - hill(-11, -9, 11) * 2;
  if (location.era === 'future') return wave * 0.46 + hill(-14, -10, 8) * 2.3 + hill(11, -13, 6) * 1.65;
  if (location.era === 'past') return wave * 0.62 - hill(-10, -10, 6) * 1.1 + hill(11, -16, 8) * 1.7;
  if (location.area === 'mountains') return wave * 0.55 + hill(14, -13, 11) * 3 + hill(-16, -14, 9) * 2.5;
  return wave * (location.area === 'forest' ? 0.65 : 0.3);
}

export function isSwimming(location: Location, { x, z }: Point) {
  if (isIceAge(location)) return Math.hypot(x - ICE_WATER.x, z - ICE_WATER.z) < ICE_WATER.radius;
  return location.area === 'underwater' || (location.area === 'coast' &&
    Math.hypot(x - COAST_WATER.x, z - COAST_WATER.z) < COAST_WATER.radius);
}

export interface Landmark extends Point { id: string; name: string; note: string; }
export const ICE_LANDMARKS: Landmark[] = [
  { id: 'mammoth-tracks', name: 'Fresh mammoth tracks', x: -1, z: 0, note: 'The prints lead north to Meltwater Pool. Smaller tracks follow the large ones.' },
  { id: 'meltwater-pool', name: 'Meltwater Pool', ...ICE_SHORE, note: 'The herd stops here to drink in the morning and again in the evening.' },
  { id: 'frost-hollow', name: 'Frost Hollow', ...ICE_HOLLOW, note: 'An arch of stone shelters the valley from wet weather. Look for tracks in its lee.' },
  { id: 'tundra-overlook', name: 'Tundra Overlook', x: -17, z: -29, note: 'From this ridge you can watch the herd without disturbing it.' },
];

export const landmarksIn = (location: Location) => isIceAge(location) ? ICE_LANDMARKS : [];
export const ICE_TRACKS: Point[] = Array.from({ length: 9 }, (_, i) => ({
  x: -1 - i * 0.65 + (i % 2 ? 0.55 : -0.55), z: -i * 1.5,
}));

// Named paths in the valley leave room to explore the edges without triggering travel.
export function iceExit({ x, z }: Point) {
  if (z <= -43.6 && Math.abs(x) < 5) return 'meadow';
  if (x >= 43.6 && Math.abs(z - 8) < 5) return 'forest';
}

export interface ForagePatch extends Point { id: number; food: string; }

export function foragePatches(location: Location): ForagePatch[] {
  const foods = location.area === 'coast' || location.area === 'underwater' ? ['kelp', 'nectar', 'seed']
    : location.area === 'mountains' ? ['crystal', 'clover', 'seed', 'apple']
    : ['clover', 'berry', 'apple', 'mushroom', 'seed', 'nectar'];
  const sites: Point[] = [{ x: 1.8, z: 3 }, { x: 2, z: 0 }, { x: -4, z: 4 }, { x: -3, z: -5 }];
  for (let i = 0; i < 12; i++) {
    const angle = i * 2.4 + 0.65;
    const radius = 10 + i * (isIceAge(location) ? 2.35 : 0.95);
    sites.push({ x: Math.cos(angle) * radius, z: Math.sin(angle) * radius });
  }
  return sites.map((point, id) => ({ ...point, id, food: foods[id % foods.length] }));
}
