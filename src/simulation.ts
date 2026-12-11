import { ANIMALS, AREAS, DECORATIONS, ERAS, FOODS, REQUESTS, type EraId, type Species } from './content';
import { ICE_LANDMARKS, regionInfo, regionLimit, type ForagePatch } from './habitats';
import { ACTIVITY_LABELS, type Activity } from './wildlife';
import { NEW_SPECIES } from './fauna-catalog';

export const GROVE_CAP = 12;
export const DAY_SECONDS = 360;
export interface Bond { hearts: number; fedDay: number; playedDay: number; }
export interface DailyRequest { id: string; species: string; food: string; quantity: number; reward: number; title: string; description: string; completed: boolean; }
export interface GroveAnimal { id: string; species: string; stage: 'adult' | 'egg' | 'baby' | 'expecting'; bornDay: number; readyDay: number; generation: number; }
export interface Decoration { id: string; x: number; z: number; }
export type Weather = 'clear' | 'rain' | 'mist' | 'snow';
export interface State {
  version: 1;
  day: number;
  hour: number;
  area: string;
  era: EraId;
  weather: Weather;
  player: { x: number; z: number; yaw: number };
  sneaking: boolean;
  swimming: boolean;
  riding: string;
  inventory: Record<string, number>;
  forageDays: Record<string, number>;
  bonds: Record<string, Bond>;
  discovered: string[];
  observations: Partial<Record<string, Activity[]>>;
  landmarks: string[];
  visited: string[];
  erasVisited: EraId[];
  requests: DailyRequest[];
  grove: GroveAnimal[];
  decorations: Decoration[];
  photos: { id: string; day: number; area: string; era: EraId }[];
  gathering: boolean;
  settings: { sound: boolean; quality: 'Medium' | 'High'; reducedMotion: boolean; volume: number };
  stats: { foraged: number; gamesPlayed: number; requestsCompleted: number; distance: number };
}
export interface TestHooks {
  teleport(area: string, era: string): void;
  giveItem(id: string, quantity: number): void;
  setHearts(id: string, hearts: number): void;
  advanceTime(time: { hours?: number; days?: number }): void;
  setWeather(type: Weather): void;
  getState(): State;
  readonly fps: number;
  fillGrove(): void;
  getRenderStats(): { calls: number; triangles: number; geometries: number; textures: number; animals: number };
  getWildlife(): { id: string; x: number; z: number; activity: Activity; screen: { x: number; y: number } | null }[];
  getFirefly(): { x: number; y: number } | null;
}
export interface Result { ok: boolean; message: string; }
const result = (ok: boolean, message: string): Result => ({ ok, message });
const getSpecies = (id: string) => {
  const species = ANIMALS.find(a => a.id === id);
  if (!species) throw new Error(`Unknown species: ${id}`);
  return species;
};
export const season = (day: number) => ['Spring', 'Summer', 'Autumn', 'Winter'][Math.floor((day - 1) / 7) % 4];
export const bondName = (hearts: number) => hearts >= 10 ? 'Kindred' : hearts >= 7 ? 'Devoted' : hearts >= 4 ? 'Companion' : hearts >= 1 ? 'Acquainted' : 'Curious';

export function generateRequests(day: number): DailyRequest[] {
  return REQUESTS.map((template, i) => {
    const species = ANIMALS[(day + i * 2 - 1) % 6];
    return { ...template, id: `${day}-${template.id}`, species: species.id, food: species.favorite, completed: false };
  });
}

export function createState(): State {
  return {
    version: 1, day: 1, hour: 7.5, area: 'mountains', era: 'past', weather: 'clear',
    player: { x: 0, z: 5, yaw: Math.PI }, sneaking: false, swimming: false, riding: '',
    inventory: Object.fromEntries(FOODS.map(f => [f.id, 0])), forageDays: {},
    bonds: Object.fromEntries(ANIMALS.map(a => [a.id, { hearts: 0, fedDay: 0, playedDay: 0 }])),
    discovered: [], observations: {}, landmarks: [], visited: ['mountains'], erasVisited: ['past'], requests: generateRequests(1),
    grove: [], decorations: [], photos: [], gathering: false,
    settings: { sound: false, quality: 'Medium', reducedMotion: false, volume: 0.25 },
    stats: { foraged: 0, gamesPlayed: 0, requestsCompleted: 0, distance: 0 },
  };
}

export function addHearts(state: State, id: string, amount: number) {
  getSpecies(id);
  if (!Number.isFinite(amount)) throw new Error('Friendship gain must be finite');
  state.bonds[id].hearts = Math.round(Math.max(0, Math.min(10, state.bonds[id].hearts + amount)) * 1000) / 1000;
}

export function discover(state: State, id: string) {
  getSpecies(id);
  if (!state.discovered.includes(id)) state.discovered.push(id);
}

export function recordObservation(state: State, id: string, activity: Activity): Result {
  const species = getSpecies(id);
  const notes = state.observations[id] ??= [];
  if (notes.includes(activity)) return result(false, `${ACTIVITY_LABELS[activity]} is already in your Wildex.`);
  discover(state, id);
  notes.push(activity);
  return result(true, `Wildex: ${species.name} · ${ACTIVITY_LABELS[activity]}.`);
}

export const forageKey = (state: State, patch: ForagePatch) => `${state.area}/${state.era}/patch-${patch.id}`;

export function gather(state: State, patch: ForagePatch): Result {
  const key = forageKey(state, patch);
  if (state.forageDays[key] === state.day) return result(false, 'This patch needs a new dawn to regrow.');
  const food = FOODS.find(f => f.id === patch.food);
  if (!food) throw new Error(`Unknown resource: ${patch.food}`);
  state.forageDays[key] = state.day;
  state.inventory[food.id] = (state.inventory[food.id] ?? 0) + 2;
  state.stats.foraged += 2;
  return result(true, `Gathered 2 ${food.name.toLowerCase()}.`);
}

export function foodReaction(species: Species, food: string): 'favorite' | 'liked' | 'disliked' {
  return species.favorite === food ? 'favorite' : species.likes.includes(food) ? 'liked' : 'disliked';
}

export function wildlifeUnlocks(state: State) {
  const kindred = Object.values(state.bonds).filter(b => b.hearts >= 10).length;
  return {
    rare: state.visited.length >= 3 && kindred >= 1,
    legendary: state.day >= 15 && kindred >= 5 && state.visited.length >= 5 && state.erasVisited.length === 3,
  };
}

export function isUnlocked(state: State, species: Species): boolean {
  return species.rarity === 'common' || wildlifeUnlocks(state)[species.rarity];
}

export function feed(state: State, id: string, food: string): Result {
  const species = getSpecies(id);
  if (!isUnlocked(state, species)) return result(false, 'This shy soul is not ready to meet you yet.');
  if (!FOODS.some(f => f.id === food) || !(state.inventory[food] > 0)) return result(false, 'Gather that treat first.');
  const bond = state.bonds[id];
  if (bond.fedDay === state.day) return result(false, 'A full tummy! Try another treat tomorrow.');
  state.inventory[food]--;
  bond.fedDay = state.day;
  const reaction = foodReaction(species, food);
  addHearts(state, id, ({ favorite: 2, liked: 1, disliked: -0.25 }[reaction]) * (species.rarity === 'legendary' ? 0.2 : 1));
  discover(state, id);
  return result(true, `${species.name}: ${reaction} treat${reaction === 'favorite' ? '! A happy little heart.' : reaction === 'liked' ? '. A lovely nibble.' : '. Perhaps something else next time.'}`);
}

export function play(state: State, id: string, score: number): Result {
  const species = getSpecies(id);
  if (!isUnlocked(state, species)) return result(false, 'This shy soul needs more time.');
  if (!Number.isFinite(score) || score < 0 || score > 1) throw new Error('Invalid mini-game score');
  if (state.bonds[id].playedDay === state.day) return result(false, 'A lovely game! Come play again tomorrow.');
  state.bonds[id].playedDay = state.day;
  addHearts(state, id, 0.6 * score * (species.rarity === 'legendary' ? 0.2 : 1));
  state.stats.gamesPlayed++;
  discover(state, id);
  return result(true, 'Three little sparks. One growing friendship.');
}

export function completeRequest(state: State, id: string): Result {
  const request = state.requests.find(r => r.id === id);
  if (!request || request.completed) return result(false, 'That wish is already fulfilled or has drifted away.');
  if (!(state.inventory[request.food] >= request.quantity)) return result(false, 'A few more treats are needed for this wish.');
  state.inventory[request.food] -= request.quantity;
  request.completed = true;
  state.stats.requestsCompleted++;
  addHearts(state, request.species, request.reward);
  discover(state, request.species);
  return result(true, 'Wish fulfilled. The wild remembers your kindness.');
}

export function inviteToGrove(state: State, id: string): Result {
  const species = getSpecies(id);
  if (state.bonds[id].hearts < 10) return result(false, 'Reach ten hearts to become Kindred first.');
  if (state.grove.some(a => a.id === `${id}-founder`)) return result(false, 'Your friend is already settled in the Grove.');
  if (state.grove.length >= GROVE_CAP) return result(false, 'The Grove is full. Release a companion before inviting another.');
  state.grove.push({ id: `${id}-founder`, species: id, stage: 'adult', bornDay: state.day, readyDay: state.day, generation: 0 });
  discover(state, id);
  return result(true, `${species.name} has found a place to belong.`);
}

export function decorate(state: State, id: string, x: number, z: number): Result {
  if (!DECORATIONS.some(d => d.id === id) || !Number.isInteger(x) || !Number.isInteger(z) || x < 0 || x > 4 || z < 0 || z > 4) return result(false, 'Choose a clear patch inside the Grove.');
  if (state.decorations.some(d => d.x === x && d.z === z)) return result(false, 'Something lovely is already growing there.');
  state.decorations.push({ id, x, z });
  return result(true, 'A little more like your Grove.');
}

export function canBreed(state: State, id: string): boolean {
  return state.bonds[id].hearts >= 10 &&
    state.grove.some(a => a.species === id && a.stage === 'adult') &&
    state.grove.filter(a => a.stage === 'adult').length >= 2 &&
    state.decorations.some(d => d.id === 'nest') && state.grove.length < GROVE_CAP &&
    !state.grove.some(a => a.species === id && a.stage !== 'adult');
}

export function startFamily(state: State, id: string): Result {
  const species = getSpecies(id);
  if (!canBreed(state, id)) return result(false, 'A family needs two settled companions, a mossy nest, ten hearts and room in the Grove.');
  state.grove.push({
    id: `${id}-little-${state.day}-${state.grove.length}`, species: id,
    stage: species.egg ? 'egg' : 'expecting', bornDay: state.day, readyDay: state.day + 2, generation: 1,
  });
  return result(true, species.egg ? 'A tiny egg! It will hatch in two dawns.' : 'A little one is on the way. Return in two dawns.');
}

export function hatchEgg(state: State, id: string): Result {
  const egg = state.grove.find(a => a.id === id);
  if (!egg || !['egg', 'expecting'].includes(egg.stage) || state.day < egg.readyDay) return result(false, 'This little life needs a little more time.');
  egg.stage = 'baby';
  egg.bornDay = state.day;
  egg.readyDay = state.day + 3;
  return result(true, 'A new little heartbeat in the Grove.');
}

export function growBabies(state: State) {
  for (const animal of state.grove) {
    if ((animal.stage === 'egg' || animal.stage === 'expecting') && state.day >= animal.readyDay) hatchEgg(state, animal.id);
    else if (animal.stage === 'baby' && state.day >= animal.readyDay) animal.stage = 'adult';
  }
}

export function advanceTime(state: State, hours: number) {
  if (!Number.isFinite(hours) || hours < 0 || hours > 24 * 365) throw new Error('Time must advance by 0–365 days');
  const target = state.hour + hours;
  const days = Math.floor(target / 24);
  state.hour = target % 24;
  for (let i = 0; i < days; i++) {
    state.day++;
    state.requests = generateRequests(state.day);
    state.weather = season(state.day) === 'Winter' && state.day % 3 === 0 ? 'snow' : state.day % 4 === 0 ? 'rain' : state.day % 6 === 0 ? 'mist' : 'clear';
    growBabies(state);
  }
}

export function travel(state: State, area: string, era: string): Result {
  if (!AREAS.some(a => a.id === area) || !ERAS.some(e => e.id === era)) return result(false, 'That path has not been found.');
  state.area = area;
  state.era = era as EraId;
  state.player = { x: 0, z: 5, yaw: Math.PI };
  state.swimming = area === 'underwater';
  state.riding = '';
  if (!state.visited.includes(area)) state.visited.push(area);
  if (!state.erasVisited.includes(state.era)) state.erasVisited.push(state.era);
  return result(true, `${regionInfo(state).name} · ${ERAS.find(e => e.id === era)!.name}`);
}

export function simulateDay(state: State) {
  const friends = ANIMALS.slice(0, 6);
  for (const species of friends) {
    state.inventory[species.favorite] = (state.inventory[species.favorite] ?? 0) + 10;
    feed(state, species.id, species.favorite);
    play(state, species.id, 1);
    if (state.bonds[species.id].hearts >= 10) inviteToGrove(state, species.id);
  }
  for (const request of state.requests) {
    state.inventory[request.food] = (state.inventory[request.food] ?? 0) + request.quantity;
    completeRequest(state, request.id);
  }
  if (!state.decorations.length) decorate(state, 'nest', 2, 2);
  for (const species of friends) if (canBreed(state, species.id)) startFamily(state, species.id);
  advanceTime(state, 24);
}

export function saveGame(state: State): string { return JSON.stringify(state); }

export function loadGame(raw: string): State {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') throw new Error('Save is not an object');
  const s = parsed as State;
  const finite = (n: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): n is number => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
  const species = (id: unknown) => typeof id === 'string' && ANIMALS.some(a => a.id === id);
  const unique = (values: unknown[]): boolean => new Set(values).size === values.length;
  const stringArray = (values: unknown, valid: (id: unknown) => boolean): values is string[] => Array.isArray(values) && values.every(valid) && unique(values);
  const era = (id: unknown) => ERAS.some(e => e.id === id);
  const area = (id: unknown) => AREAS.some(a => a.id === id);
  const limit = regionLimit(s) + 3;
  if (s.version !== 1 || !Number.isInteger(s.day) || !finite(s.day, 1) || !finite(s.hour, 0, 24) || s.hour === 24 || !area(s.area) || !era(s.era) ||
      !['clear', 'rain', 'mist', 'snow'].includes(s.weather) || !s.player || !finite(s.player.x, -limit, limit) || !finite(s.player.z, -limit, limit) || !finite(s.player.yaw, -1000, 1000) ||
      typeof s.sneaking !== 'boolean' || typeof s.swimming !== 'boolean' || (s.riding !== '' && !species(s.riding)) || typeof s.gathering !== 'boolean') throw new Error('Invalid world state in save');
  if (!s.inventory || typeof s.inventory !== 'object' || Object.entries(s.inventory).some(([id, n]) => !FOODS.some(f => f.id === id) || !Number.isInteger(n) || !finite(n))) throw new Error('Invalid inventory in save');
  if (!s.forageDays || typeof s.forageDays !== 'object' || Object.entries(s.forageDays).some(([key, day]) => !/^(meadow|forest|mountains|coast|underwater|grove)\/(past|present|future)\/(?:-?\d+,-?\d+|patch-\d+)$/.test(key) || !Number.isInteger(day) || !finite(day, 1, s.day))) throw new Error('Invalid forage patches in save');
  if (!s.bonds || typeof s.bonds !== 'object' || Array.isArray(s.bonds) || Object.entries(s.bonds).some(([id, b]) => {
    if (!species(id)) return true;
    return !b || !finite(b.hearts, 0, 10) || !Number.isInteger(b.fedDay) || !finite(b.fedDay, 0, s.day) || !Number.isInteger(b.playedDay) || !finite(b.playedDay, 0, s.day);
  })) throw new Error('Invalid friendships in save');
  for (const { id } of NEW_SPECIES) if (!Object.hasOwn(s.bonds, id)) s.bonds[id] = { hearts: 0, fedDay: 0, playedDay: 0 };
  if (s.observations === undefined && s.landmarks === undefined && !Object.hasOwn(s.bonds, 'woolly-rhino'))
    s.bonds['woolly-rhino'] = { hearts: 0, fedDay: 0, playedDay: 0 };
  if (ANIMALS.some(a => !Object.hasOwn(s.bonds, a.id))) throw new Error('Missing friendships in save');
  if (!stringArray(s.discovered, species) || !stringArray(s.visited, area) || !stringArray(s.erasVisited, era)) throw new Error('Invalid discoveries in save');
  if (s.observations === undefined) s.observations = {};
  if (s.landmarks === undefined) s.landmarks = [];
  if (!s.observations || typeof s.observations !== 'object' || Array.isArray(s.observations) ||
      Object.entries(s.observations).some(([id, notes]) => !s.discovered.includes(id) ||
        !stringArray(notes, a => typeof a === 'string' && Object.hasOwn(ACTIVITY_LABELS, a))) ||
      !stringArray(s.landmarks, id => ICE_LANDMARKS.some(l => l.id === id))) throw new Error('Invalid field notes in save');
  if (!Array.isArray(s.requests) || s.requests.length !== REQUESTS.length || !unique(s.requests.map(r => r.id)) || s.requests.some(r =>
    !r || !generateRequests(s.day).some(expected => expected.id === r.id && expected.food === r.food && expected.species === r.species && expected.quantity === r.quantity && expected.reward === r.reward && expected.title === r.title && expected.description === r.description) || typeof r.completed !== 'boolean')) throw new Error('Invalid requests in save');
  if (!Array.isArray(s.grove) || s.grove.length > GROVE_CAP || !unique(s.grove.map(a => a.id)) || s.grove.some(a => !a || typeof a.id !== 'string' || !species(a.species) || !['egg', 'expecting', 'baby', 'adult'].includes(a.stage) || !finite(a.bornDay, 1) || !finite(a.readyDay, 1) || !Number.isInteger(a.generation) || !finite(a.generation))) throw new Error('Invalid Grove in save');
  if (!Array.isArray(s.decorations) || s.decorations.length > 25 || !unique(s.decorations.map(d => `${d.x},${d.z}`)) || s.decorations.some(d => !d || !DECORATIONS.some(t => t.id === d.id) || !Number.isInteger(d.x) || !finite(d.x, 0, 4) || !Number.isInteger(d.z) || !finite(d.z, 0, 4))) throw new Error('Invalid decoration in save');
  if (!Array.isArray(s.photos) || s.photos.length > 24 || s.photos.some(p => !p || typeof p.id !== 'string' || !finite(p.day, 1) || !area(p.area) || !era(p.era))) throw new Error('Invalid memories in save');
  if (!s.settings || typeof s.settings.sound !== 'boolean' || typeof s.settings.reducedMotion !== 'boolean' || !['Medium', 'High'].includes(s.settings.quality) || !finite(s.settings.volume, 0, 1) ||
      !s.stats || ['foraged', 'gamesPlayed', 'requestsCompleted', 'distance'].some(key => !finite(s.stats[key as keyof State['stats']]))) throw new Error('Invalid settings or stats in save');
  return s;
}
