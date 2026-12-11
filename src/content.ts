import { NEW_SPECIES, originalProfile, type LegacySpeciesId } from './fauna-catalog';

export const BODY_PLANS = ['rabbit', 'fox', 'deer', 'bird', 'turtle', 'squirrel', 'bear', 'feline', 'otter', 'fish', 'seal', 'longneck', 'horned', 'frog', 'reptile', 'invertebrate'] as const;
export type BodyPlan = typeof BODY_PLANS[number];
export type EraId = 'past' | 'present' | 'future';
export type Rarity = 'common' | 'rare' | 'legendary';
export interface Species extends ReturnType<typeof originalProfile> {
  id: string;
  name: string;
  body: BodyPlan;
  area: string;
  era: EraId;
  color: string;
  accent: string;
  favorite: string;
  likes: string[];
  rarity: Rarity;
  egg: boolean;
  rideable: boolean;
  size: number;
  description: string;
}

export const ERAS: { id: EraId; name: string; subtitle: string; color: string }[] = [
  { id: 'past', name: 'Rootwild', subtitle: 'Ancient', color: '#cfb57b' },
  { id: 'present', name: 'Evergreen', subtitle: 'Present', color: '#c4e5ac' },
  { id: 'future', name: 'Starbloom', subtitle: 'Beyond', color: '#d9c8f4' },
];

export const AREAS = [
  { id: 'meadow', name: 'Dewdrop Meadow', short: 'Meadow', subtitle: 'Where small friendships take root.', color: '#8fae65', sky: '#c9ded8', water: false, icon: '✿' },
  { id: 'forest', name: 'Lanternwood', short: 'Forest', subtitle: 'Follow the glow between the leaves.', color: '#688767', sky: '#b4cbb9', water: false, icon: '♠' },
  { id: 'mountains', name: 'Sunstone Ridge', short: 'Ridge', subtitle: 'A little closer to the clouds.', color: '#a3a393', sky: '#d6dfe4', water: false, icon: '△' },
  { id: 'coast', name: 'Opal Tide', short: 'Coast', subtitle: 'The shore has stories of its own.', color: '#d3c7a2', sky: '#bfdedc', water: true, icon: '≈' },
  { id: 'underwater', name: 'The Sunken Garden', short: 'Reef', subtitle: 'Let the quiet carry you.', color: '#669b9c', sky: '#83bec5', water: true, icon: '◌' },
  { id: 'grove', name: 'Home Grove', short: 'Grove', subtitle: 'A place to belong. A place to bloom.', color: '#95a971', sky: '#d7dfca', water: false, icon: '⌂' },
];

export const FOODS = [
  { id: 'berry', name: 'Dewberries', color: '#c67f91', description: 'Sweet little drops of the morning.' },
  { id: 'clover', name: 'Soft clover', color: '#98bc77', description: 'Tender leaves still kissed with dew.' },
  { id: 'apple', name: 'Sun apples', color: '#dcb078', description: 'A golden crunch of late summer.' },
  { id: 'mushroom', name: 'Mooncaps', color: '#b6a2be', description: 'Earthy and wonderfully fragrant.' },
  { id: 'kelp', name: 'Silk kelp', color: '#73a98e', description: 'Fresh fronds that sway with the tide.' },
  { id: 'nectar', name: 'Bloom nectar', color: '#e5c27c', description: 'A tiny sip of wildflower sweetness.' },
  { id: 'seed', name: 'Starseeds', color: '#bfa17a', description: 'Small treasures tucked into the grass.' },
  { id: 'crystal', name: 'Sugar quartz', color: '#b9c9e8', description: 'Edible mineral blooms from the ridge.' },
];

type AnimalRow = [LegacySpeciesId, string, BodyPlan, string, EraId, string, string, string, Rarity?, number?];
const rows: AnimalRow[] = [
  ['moss-rabbit', 'Moss Rabbit', 'rabbit', 'meadow', 'present', '#c4b39b', '#ede1c7', 'clover'],
  ['ember-fox', 'Ember Fox', 'fox', 'meadow', 'present', '#cc885d', '#f0d7b4', 'berry'],
  ['fallow-deer', 'Fallow Deer', 'deer', 'meadow', 'present', '#b79572', '#ecdbc0', 'apple', 'common', 1.35],
  ['blue-finch', 'Blue Finch', 'bird', 'meadow', 'present', '#819fa6', '#efd6a3', 'seed', 'common', 0.65],
  ['clover-tortoise', 'Clover Tortoise', 'turtle', 'meadow', 'present', '#90a17b', '#c6bb85', 'mushroom', 'common', 0.8],
  ['copper-squirrel', 'Copper Squirrel', 'squirrel', 'meadow', 'present', '#b58a66', '#e3c9a0', 'seed', 'common', 0.8],
  ['fern-bear', 'Fern Bear', 'bear', 'forest', 'present', '#8d7b66', '#c4b49a', 'berry', 'common', 1.45],
  ['dusk-lynx', 'Dusk Lynx', 'feline', 'forest', 'present', '#a69a87', '#e3d8ba', 'mushroom'],
  ['moss-frog', 'Moss Frog', 'frog', 'forest', 'present', '#8ba378', '#d2d7a1', 'nectar', 'common', 0.7],
  ['amber-owl', 'Amber Owl', 'bird', 'forest', 'present', '#9e8369', '#ecce93', 'seed'],
  ['cloud-ibex', 'Cloud Ibex', 'deer', 'mountains', 'present', '#a7a69a', '#f0e9ce', 'crystal', 'common', 1.2],
  ['snow-hare', 'Snow Hare', 'rabbit', 'mountains', 'present', '#e6e5d7', '#b4bac2', 'clover'],
  ['ridge-eagle', 'Ridge Eagle', 'bird', 'mountains', 'present', '#928a7b', '#e8d8a8', 'seed', 'rare', 1.1],
  ['pebble-otter', 'Pebble Otter', 'otter', 'coast', 'present', '#9b8b75', '#dbcfb3', 'kelp'],
  ['opal-seal', 'Opal Seal', 'seal', 'coast', 'present', '#b3bfc0', '#ece7d7', 'kelp', 'common', 1.1],
  ['coral-tern', 'Coral Tern', 'bird', 'coast', 'present', '#dfded0', '#d8a584', 'seed'],
  ['ribbon-ray', 'Ribbon Ray', 'fish', 'underwater', 'present', '#9ca5c3', '#d9d4db', 'kelp', 'common', 1.4],
  ['jade-turtle', 'Jade Turtle', 'turtle', 'underwater', 'present', '#7ba597', '#d4c997', 'kelp', 'common', 1.25],
  ['lantern-fish', 'Lantern Fish', 'fish', 'underwater', 'present', '#dfb67a', '#f4e4b7', 'nectar'],
  ['grove-dove', 'Grove Dove', 'bird', 'grove', 'present', '#cfceba', '#e6ceaa', 'seed'],
  ['bloom-hare', 'Bloom Hare', 'rabbit', 'grove', 'present', '#c6b6a8', '#e9cecb', 'clover'],
  ['fern-longneck', 'Fern Longneck', 'longneck', 'meadow', 'past', '#92a584', '#d6cf9e', 'clover', 'common', 1.8],
  ['dawn-runner', 'Dawn Runner', 'bird', 'meadow', 'past', '#c3a078', '#ecd8aa', 'seed', 'common', 1.1],
  ['amber-horn', 'Amber Horn', 'horned', 'forest', 'past', '#a99d77', '#e4cea3', 'mushroom', 'common', 1.5],
  ['ancient-frog', 'Ancient Frog', 'frog', 'forest', 'past', '#839c85', '#cccca1', 'nectar'],
  ['woolly-mammoth', 'Woolly Mammoth', 'bear', 'mountains', 'past', '#a88e72', '#e0cfac', 'apple', 'common', 2],
  ['sabre-lynx', 'Scimitar Cat', 'feline', 'mountains', 'past', '#bba783', '#e7d7b7', 'crystal', 'rare', 1.3],
  ['sailback', 'Placodus', 'horned', 'coast', 'past', '#9eac8a', '#e2c29c', 'kelp', 'common', 1.6],
  ['dawn-turtle', 'Dawn Turtle', 'turtle', 'coast', 'past', '#98a895', '#c3b087', 'kelp', 'common', 1.3],
  ['spiral-nautilus', 'Spiral Ammonite', 'fish', 'underwater', 'past', '#bf9e91', '#ecd4b4', 'nectar'],
  ['ancient-fin', 'Ancient Fin', 'fish', 'underwater', 'past', '#85a5a3', '#d8cf9f', 'kelp', 'common', 1.6],
  ['mossback', 'Mossback', 'turtle', 'grove', 'past', '#a4a885', '#d8cb9d', 'clover', 'common', 1.2],
  ['dawn-squirrel', 'Dawn Squirrel', 'squirrel', 'grove', 'past', '#af947b', '#dec7a4', 'seed'],
  ['petal-deer', 'Petal Deer', 'deer', 'meadow', 'future', '#c4a4b9', '#f0d9ce', 'nectar', 'rare', 1.35],
  ['starlit-hare', 'Starlit Hare', 'rabbit', 'meadow', 'future', '#c0c5de', '#f0d9e3', 'crystal'],
  ['moon-fox', 'Moon Fox', 'fox', 'forest', 'future', '#a6a4cc', '#ded3eb', 'berry', 'rare'],
  ['bloom-owl', 'Bloom Owl', 'bird', 'forest', 'future', '#c2b1d0', '#f0d8c6', 'nectar'],
  ['aurora-ibex', 'Aurora Ibex', 'deer', 'mountains', 'future', '#a8c6c8', '#e5d8f0', 'crystal', 'rare', 1.4],
  ['crystal-hare', 'Crystal Hare', 'rabbit', 'mountains', 'future', '#c5c6e2', '#f1e3d5', 'crystal'],
  ['opal-otter', 'Opal Otter', 'otter', 'coast', 'future', '#aac5c5', '#edddcd', 'kelp', 'rare'],
  ['dream-seal', 'Dream Seal', 'seal', 'coast', 'future', '#c1b6d2', '#e5e2e8', 'nectar', 'common', 1.2],
  ['lumen-ray', 'Lumen Ray', 'fish', 'underwater', 'future', '#b9b8d5', '#f0dfc7', 'crystal', 'rare', 1.5],
  ['star-turtle', 'Star Turtle', 'turtle', 'underwater', 'future', '#acc6b3', '#e2cfeb', 'kelp'],
  ['celestial-stag', 'Celestial Stag', 'deer', 'grove', 'future', '#c9c4e3', '#f5dcad', 'crystal', 'legendary', 1.8],
  ['aurora-phoenix', 'Aurora Phoenix', 'bird', 'mountains', 'future', '#d1b3c2', '#f0d295', 'nectar', 'legendary', 1.7],
  ['tide-guardian', 'Tide Guardian', 'longneck', 'underwater', 'past', '#91b7b0', '#e4dcaf', 'kelp', 'legendary', 1.7],
  ['woolly-rhino', 'Woolly Rhinoceros', 'horned', 'mountains', 'past', '#7c6c61', '#c8af95', 'clover', 'common', 1.75],
];

export const ANIMALS: Species[] = [
  ...rows.map(([id, name, body, area, era, color, accent, favorite, rarity = 'common', size = 1]) => ({
    id, name, body, area, era, color, accent, favorite, rarity, size,
    egg: !['woolly-rhino', 'ancient-fin', 'tide-guardian'].includes(id) && ['bird', 'turtle', 'fish', 'longneck', 'horned', 'frog'].includes(body),
    rideable: ['deer', 'bear', 'longneck', 'horned', 'seal'].includes(body),
    ...originalProfile(id),
  })),
  ...NEW_SPECIES,
].map(animal => ({ ...animal, likes: [FOODS[(FOODS.findIndex(f => f.id === animal.favorite) + 1) % FOODS.length].id] }));

export const REQUESTS = [
  { id: 'snack', title: 'A little pick-me-up', description: 'A few sweet bites would make today brighter.', quantity: 2, reward: 0.6 },
  { id: 'picnic', title: 'A quiet picnic', description: 'Gather something lovely to share beneath the leaves.', quantity: 3, reward: 0.8 },
  { id: 'treasure', title: 'A favorite little thing', description: 'Find a tasty treasure tucked into the wild.', quantity: 2, reward: 0.7 },
];

export const DECORATIONS = [
  { id: 'nest', name: 'Mossy nest', icon: '◉', description: 'A soft beginning for a little one.', color: '#bba17b' },
  { id: 'flowers', name: 'Wildflower patch', icon: '✿', description: 'A pocket of color for wandering friends.', color: '#cf9aaf' },
  { id: 'crystals', name: 'Moonstone cluster', icon: '◇', description: 'A little glow after the sun drifts away.', color: '#b4bcdb' },
  { id: 'pond', name: 'Lily pond', icon: '≈', description: 'A place to pause and watch the ripples.', color: '#89b6b0' },
  { id: 'log', name: 'Fallen timber', icon: '▬', description: 'A cozy perch for a quiet afternoon.', color: '#ab8d6c' },
];

export function validateContent(animals: Species[] = ANIMALS): string[] {
  const errors: string[] = [];
  const banned = /\b(humans?|persons?|people|man|men|woman|women|villages?|houses?|roads?|cars?|cities|towns?|farmers?|buildings?)\b/i;
  const ids = new Set<string>();
  const checkText = (value: object, label: string) => {
    if (banned.test(JSON.stringify(value))) errors.push(`${label}: forbidden vocabulary`);
  };
  for (const animal of animals) {
    if (ids.has(animal.id)) errors.push(`Duplicate species ${animal.id}`);
    ids.add(animal.id);
    for (const key of ['id', 'name', 'body', 'area', 'era', 'color', 'accent', 'favorite', 'description'] as const) {
      if (typeof animal[key] !== 'string' || !animal[key].length) errors.push(`${animal.id}: missing ${key}`);
    }
    if (!BODY_PLANS.includes(animal.body)) errors.push(`${animal.id}: missing body plan`);
    if (!AREAS.some(a => a.id === animal.area) || !ERAS.some(e => e.id === animal.era)) errors.push(`${animal.id}: invalid habitat`);
    if (!['common', 'rare', 'legendary'].includes(animal.rarity)) errors.push(`${animal.id}: invalid rarity`);
    if (!Number.isFinite(animal.size) || animal.size <= 0 || animal.size > 3) errors.push(`${animal.id}: invalid size`);
    if (!animal.identity || !Array.isArray(animal.anatomy) || animal.anatomy.length !== 3 ||
      animal.anatomy.some(n => !Number.isFinite(n) || n <= 0) || !Number.isFinite(animal.energy) || animal.energy <= 0) errors.push(`${animal.id}: invalid field profile`);
    if (!FOODS.some(f => f.id === animal.favorite) || !Array.isArray(animal.likes) || !animal.likes.length || animal.likes.some(id => !FOODS.some(f => f.id === id) || id === animal.favorite)) errors.push(`${animal.id}: invalid foods`);
    if (typeof animal.egg !== 'boolean' || typeof animal.rideable !== 'boolean') errors.push(`${animal.id}: invalid traits`);
    if (!/^#[a-f\d]{6}$/i.test(animal.color) || !/^#[a-f\d]{6}$/i.test(animal.accent)) errors.push(`${animal.id}: invalid palette`);
    checkText(animal, animal.id);
  }
  for (const food of FOODS) {
    if (!food.id || !food.name || !food.description || !/^#[a-f\d]{6}$/i.test(food.color)) errors.push(`Invalid food ${food.id}`);
    checkText(food, food.id);
  }
  for (const request of REQUESTS) {
    if (!request.id || !request.title || !request.description || request.quantity <= 0 || request.reward <= 0) errors.push(`Invalid request ${request.id}`);
    checkText(request, request.id);
  }
  for (const entry of [...AREAS, ...ERAS, ...DECORATIONS]) checkText(entry, entry.id);
  return errors;
}
