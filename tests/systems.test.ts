import { describe, expect, it } from 'vitest';
import { ANIMALS, AREAS, BODY_PLANS, ERAS, FOODS, REQUESTS, validateContent } from '../src/content';
import { buildAnimal, buildForage, type AnimalRig } from '../src/field-models';
import { NEW_SPECIES } from '../src/fauna-catalog';
import { fieldPattern, gameFor } from '../src/field-games';
import { createHash } from 'node:crypto';
import { Box3, Mesh, SkinnedMesh, Vector3, type BufferGeometry } from 'three';
import { COAST_WATER, foragePatches, ICE_HOLLOW, ICE_SHORE, isSwimming } from '../src/habitats';
import { coastalSwimmer, poseAnimal, wildlifeIntent } from '../src/wildlife';
import {
  addHearts, advanceTime, canBreed, completeRequest, createState, decorate, gather, recordObservation,
  discover, feed, foodReaction, generateRequests, growBabies, hatchEgg,
  inviteToGrove, isUnlocked, loadGame, play, saveGame, simulateDay,
  startFamily, season, type State, GROVE_CAP,
} from '../src/simulation';

function geometrySignature(geometry: BufferGeometry) {
  const bounds = geometry.boundingBox!;
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3()).length();
  const positions = geometry.getAttribute('position');
  const values = new Int32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    values[i * 3] = Math.round((positions.getX(i) - center.x) / size * 10000);
    values[i * 3 + 1] = Math.round((positions.getY(i) - center.y) / size * 10000);
    values[i * 3 + 2] = Math.round((positions.getZ(i) - center.z) / size * 10000);
  }
  return createHash('sha256').update(Buffer.from(values.buffer)).digest('hex');
}

describe('content contract', () => {
  it('validates every species, food, request, area, era and working body plan', () => {
    expect(validateContent()).toEqual([]);
    expect(ANIMALS).toHaveLength(97);
    for (const animal of ANIMALS) expect(BODY_PLANS).toContain(animal.body);
    expect(new Set(ANIMALS.map(a => a.id)).size).toBe(ANIMALS.length);
    expect(AREAS.length).toBeGreaterThanOrEqual(5);
    expect(ERAS.length).toBeGreaterThanOrEqual(2);
    expect(FOODS.length).toBeGreaterThan(3);
    expect(REQUESTS.length).toBeGreaterThan(2);
  });
  it('adds exactly 50 species, with newcomers in every era and terrain', () => {
    expect(NEW_SPECIES).toHaveLength(50);
    for (const [era, count] of [['past', 18], ['present', 18], ['future', 14]] as const) {
      const newcomers = NEW_SPECIES.filter(a => a.era === era);
      expect(newcomers).toHaveLength(count);
      for (const area of AREAS) expect(newcomers.filter(a => a.area === area.id).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('rejects invalid values, missing fields, broken plans and forbidden vocabulary', () => {
    const invalid = structuredClone(ANIMALS);
    Object.assign(invalid[0], { name: 'human village', body: 'missing', favorite: 'missing', rarity: 'invalid' });
    expect(validateContent(invalid).length).toBeGreaterThanOrEqual(4);
  });
  it('constructs unique, nonempty geometry for every species independently of color and overall size', () => {
    const models = new Map<string, string>();
    for (const animal of ANIMALS) {
      const object = buildAnimal(animal);
      object.updateMatrixWorld(true);
      const size = new Box3().setFromObject(object).getSize(new Vector3());
      expect(size.x, animal.id).toBeGreaterThan(0.1);
      expect(size.y, animal.id).toBeGreaterThan(0.1);
      expect(size.z, animal.id).toBeGreaterThan(0.1);
      expect([size.x, size.y, size.z].every(Number.isFinite), animal.id).toBe(true);
      let triangles = 0;
      object.traverse(child => {
        if (child instanceof Mesh) {
          const signature = geometrySignature(child.geometry);
          expect(models.get(signature), `${animal.id} shares geometry with ${models.get(signature)}`).toBeUndefined();
          models.set(signature, animal.id);
          triangles += (child.geometry.index?.count ?? child.geometry.getAttribute('position').count) / 3;
          if (child.geometry.userData.disposable) child.geometry.dispose();
        }
      });
      expect(triangles, animal.id).toBeGreaterThan(100);
    }
  });
  it('gives every forage resource its own colored geometry', () => {
    const models = new Set<string>();
    for (const food of FOODS) {
      const geometry = buildForage(food.id);
      const vertices = geometry.getAttribute('position');
      expect(vertices.count, food.id).toBeGreaterThan(100);
      expect(geometry.getAttribute('color').count).toBe(vertices.count);
      models.add(geometrySignature(geometry));
      geometry.dispose();
    }
    expect(models.size).toBe(8);
  });
  it('assigns every species a playable field challenge with species and day variation', () => {
    const types = new Set<string>();
    const titles = new Set<string>();
    for (const animal of ANIMALS) {
      const game = gameFor(animal);
      types.add(game.kind);
      titles.add(game.title);
      const patterns = Array.from({ length: 12 }, (_, i) => fieldPattern(animal, i + 1));
      expect(patterns.every(pattern => pattern.length === 3 && pattern.every(i => game.options[i]))).toBe(true);
      expect(new Set(patterns.map(pattern => pattern.join(''))).size).toBeGreaterThan(3);
    }
    expect(types).toEqual(new Set(['trace', 'recall', 'match', 'align']));
    expect(titles.size).toBeGreaterThan(20);
  });
});

describe('friendship and food', () => {
  it('clamps hearts, rejects nonfinite inputs and exposes three food reactions', () => {
    const state = createState();
    const animal = ANIMALS[0];
    expect(foodReaction(animal, animal.favorite)).toBe('favorite');
    expect(foodReaction(animal, animal.likes[0])).toBe('liked');
    expect(foodReaction(animal, FOODS.find(f => f.id !== animal.favorite && !animal.likes.includes(f.id))!.id)).toBe('disliked');
    addHearts(state, animal.id, 100);
    expect(state.bonds[animal.id].hearts).toBe(10);
    addHearts(state, animal.id, -100);
    expect(state.bonds[animal.id].hearts).toBe(0);
    expect(() => addHearts(state, animal.id, NaN)).toThrow();
  });
  it('consumes food, applies reactions, limits daily gains and rewards play', () => {
    const state = createState();
    const animal = ANIMALS[0];
    state.inventory[animal.favorite] = 50;
    expect(feed(state, animal.id, animal.favorite).ok).toBe(true);
    const once = state.bonds[animal.id].hearts;
    expect(feed(state, animal.id, animal.favorite).ok).toBe(false);
    expect(state.bonds[animal.id].hearts).toBe(once);
    expect(play(state, animal.id, 1).ok).toBe(true);
    expect(state.bonds[animal.id].hearts).toBeGreaterThan(once);
    expect(feed(state, animal.id, 'missing').ok).toBe(false);
  });
});

describe('daily requests', () => {
  it('deterministically generates, completes once, and refreshes at midnight', () => {
    const state = createState();
    expect(generateRequests(1)).toEqual(generateRequests(1));
    const request = state.requests[0];
    state.inventory[request.food] = request.quantity;
    expect(completeRequest(state, request.id).ok).toBe(true);
    expect(completeRequest(state, request.id).ok).toBe(false);
    const yesterday = state.requests.map(r => r.id);
    advanceTime(state, 24);
    expect(state.day).toBe(2);
    expect(state.requests.map(r => r.id)).not.toEqual(yesterday);
    expect(state.requests.every(r => !r.completed)).toBe(true);
  });
  it('does not consume unavailable food or accept unknown requests', () => {
    const state = createState();
    state.inventory = {};
    expect(completeRequest(state, state.requests[0].id).ok).toBe(false);
    expect(completeRequest(state, 'missing').ok).toBe(false);
  });
});

describe('time, weather and seasons', () => {
  it('crosses midnight precisely, cycles all seasons, and produces winter snow', () => {
    const state = createState();
    state.hour = 23;
    advanceTime(state, 1);
    expect([state.day, state.hour]).toEqual([2, 0]);
    advanceTime(state, 24 * 6);
    expect(season(state.day)).toBe('Summer');
    expect(state.weather).toBe('rain');
    advanceTime(state, 24 * 7);
    expect(season(state.day)).toBe('Autumn');
    advanceTime(state, 24 * 9);
    expect([state.day, season(state.day), state.weather]).toEqual([24, 'Winter', 'snow']);
    advanceTime(state, 24 * 5);
    expect(season(state.day)).toBe('Spring');
  });
});

describe('Grove and lifecycle', () => {
  it('requires Kindred, habitat, two companions and capacity before a family', () => {
    const state = createState();
    const species = ANIMALS[0];
    expect(inviteToGrove(state, species.id).ok).toBe(false);
    addHearts(state, species.id, 10);
    expect(inviteToGrove(state, species.id).ok).toBe(true);
    expect(canBreed(state, species.id)).toBe(false);
    addHearts(state, ANIMALS[1].id, 10);
    inviteToGrove(state, ANIMALS[1].id);
    expect(decorate(state, 'nest', 2, 2).ok).toBe(true);
    expect(canBreed(state, species.id)).toBe(true);
    expect(startFamily(state, species.id).ok).toBe(true);
    expect(startFamily(state, species.id).ok).toBe(false);
    advanceTime(state, 48);
    expect(state.grove.some(a => a.stage === 'baby')).toBe(true);
    advanceTime(state, 72);
    expect(state.grove.filter(a => a.species === species.id && a.stage === 'adult').length).toBe(2);
  });
  it('hatches eggs only when ready and grows babies without exceeding capacity', () => {
    const state = createState();
    const species = ANIMALS.find(a => a.egg)!;
    addHearts(state, species.id, 10);
    addHearts(state, ANIMALS[0].id, 10);
    inviteToGrove(state, species.id);
    inviteToGrove(state, ANIMALS[0].id);
    decorate(state, 'nest', 1, 1);
    expect(startFamily(state, species.id).ok).toBe(true);
    const egg = state.grove.find(a => a.stage === 'egg')!;
    expect(hatchEgg(state, egg.id).ok).toBe(false);
    advanceTime(state, 48);
    expect(state.grove.find(a => a.id === egg.id)?.stage).toBe('baby');
    advanceTime(state, 72);
    growBabies(state);
    expect(state.grove.find(a => a.id === egg.id)?.stage).toBe('adult');
    for (const animal of ANIMALS) {
      addHearts(state, animal.id, 10);
      inviteToGrove(state, animal.id);
    }
    expect(state.grove.length).toBe(GROVE_CAP);
    expect(startFamily(state, species.id).ok).toBe(false);
  });
});

describe('unlock rules and persistence', () => {
  it('gates rare and legendary encounters behind exploration and bonds', () => {
    const state = createState();
    const rare = ANIMALS.find(a => a.rarity === 'rare')!;
    const legendary = ANIMALS.find(a => a.rarity === 'legendary')!;
    expect(isUnlocked(state, rare)).toBe(false);
    expect(isUnlocked(state, legendary)).toBe(false);
    AREAS.forEach(area => { state.visited.push(area.id); });
    ANIMALS.slice(0, 5).forEach(a => { addHearts(state, a.id, 10); discover(state, a.id); });
    state.erasVisited = ERAS.map(e => e.id);
    state.day = 15;
    expect(isUnlocked(state, rare)).toBe(true);
    expect(isUnlocked(state, legendary)).toBe(true);
  });
  it('round-trips the full state and rejects corrupted, malformed or unsupported saves', () => {
    const state = createState();
    addHearts(state, ANIMALS[0].id, 5);
    advanceTime(state, 12);
    expect(loadGame(saveGame(state))).toEqual(state);
    for (const value of ['not json', '{}', '{"version":999}', JSON.stringify({ ...state, day: -1 }), JSON.stringify({ ...state, inventory: { berry: -5 } })]) {
      expect(() => loadGame(value)).toThrow();
    }
    expect(() => advanceTime(state, -1)).toThrow();
  });
  it('preserves older trails and saves new observations and valley positions beyond the old boundary', () => {
    const state = createState();
    state.era = 'present';
    state.area = 'meadow';
    state.player.x = 23;
    state.forageDays['meadow/present/4,1'] = state.day;
    const { observations, landmarks, bonds: { 'woolly-rhino': _newSpecies, ...bonds }, ...legacy } = state;
    expect(loadGame(JSON.stringify({ ...legacy, bonds }))).toEqual(state);
    state.era = 'past';
    state.area = 'mountains';
    state.player.x = 39;
    expect(recordObservation(state, 'woolly-mammoth', 'drinking').ok).toBe(true);
    expect(recordObservation(state, 'woolly-mammoth', 'drinking').ok).toBe(false);
    expect(loadGame(saveGame(state))).toEqual(state);
    expect(() => loadGame(JSON.stringify({ ...state, observations: { 'woolly-mammoth': ['flying'] } }))).toThrow('Invalid field notes');
  });
  it('fills new wildlife bonds without changing the prior roster’s friendships', () => {
    const state = createState();
    addHearts(state, 'woolly-mammoth', 4);
    discover(state, 'woolly-mammoth');
    const oldBonds = Object.fromEntries(Object.entries(state.bonds).filter(([id]) => !NEW_SPECIES.some(a => a.id === id)));
    const restored = loadGame(JSON.stringify({ ...state, bonds: oldBonds }));
    expect(restored).toEqual(state);
    expect(restored.bonds['cave-bear'].hearts).toBe(0);
  });
});

describe('wildlife habitats', () => {
  it('leads the herd to water at dawn and to shelter in wet weather, while sneaking reassures shy wildlife', () => {
    const state = createState(), mammoth = ANIMALS.find(a => a.id === 'woolly-mammoth')!;
    const home = { x: -2, z: 0 };
    expect(wildlifeIntent(mammoth, home, home, 0, state, false, 0)).toMatchObject({ ...ICE_SHORE, activity: 'drinking' });
    expect(wildlifeIntent(mammoth, home, home, 0, { ...state, weather: 'snow' }, false, 0)).toMatchObject({ ...ICE_HOLLOW, activity: 'resting' });
    expect(wildlifeIntent(mammoth, home, home, 0, { ...state, hour: 12 }, false, 0)).toMatchObject({ ...home, activity: 'grazing' });
    const rabbit = ANIMALS[0], close = { ...state, player: { ...state.player, x: 0, z: 0 } };
    expect(wildlifeIntent(rabbit, home, home, 0, close, false, 0).activity).toBe('hiding');
    expect(wildlifeIntent(rabbit, home, home, 0, { ...close, sneaking: true }, false, 0).activity).toBe('bounding');
  });
  it('gathers only the patch resource and regrows it at dawn', () => {
    const state = createState(), [patch, next] = foragePatches(state);
    expect(gather(state, patch).ok).toBe(true);
    expect(gather(state, patch).ok).toBe(false);
    expect(state.inventory[patch.food]).toBe(2);
    expect(state.inventory[next.food]).toBe(0);
    advanceTime(state, 24);
    expect(gather(state, patch).ok).toBe(true);
    expect(loadGame(saveGame(state)).inventory[patch.food]).toBe(4);
  });
  it('keeps nearshore swimmers in the water and tide-line wildlife near the edge', () => {
    const state = { ...createState(), area: 'coast', hour: 12 };
    const swimmers = ANIMALS.filter(a => a.area === 'coast' && coastalSwimmer(a));
    for (const animal of swimmers) {
      const home = { x: -9, z: 0 };
      for (let phase = 0; phase < 12; phase++) expect(isSwimming(state, wildlifeIntent(animal, home, home, phase, state, false, 0))).toBe(true);
    }
    const bird = ANIMALS.find(a => a.id === 'oystercatcher')!;
    const shore = { x: 2, z: -4 };
    const target = wildlifeIntent(bird, shore, shore, 2, state, false, 0);
    expect(target.activity).toBe('wading');
    expect(Math.abs(Math.hypot(target.x - COAST_WATER.x, target.z - COAST_WATER.z) - COAST_WATER.radius)).toBeLessThan(1.5);
  });
  it.each([
    ['woolly-mammoth', 'drinking', (rig: AnimalRig) => rig.head!.rotation.x],
    ['aurora-phoenix', 'soaring', (rig: AnimalRig) => rig.wings[0].rotation.z],
    ['harbor-porpoise', 'diving', (rig: AnimalRig) => rig.tail!.rotation.x],
    ['moon-jelly', 'pulsing', (rig: AnimalRig) => rig.mantle!.scale.x - 1],
  ] as const)('animates %s and holds the same joint still with gentler motion', (id, activity, axis) => {
    const species = ANIMALS.find(a => a.id === id)!;
    const animal = buildAnimal(species, true);
    const rig: AnimalRig = animal.userData.rig;
    poseAnimal(rig, species, activity, .12, true, false);
    const start = axis(rig);
    poseAnimal(rig, species, activity, .68, true, false);
    expect(axis(rig)).not.toBeCloseTo(start);
    expect(poseAnimal(rig, species, activity, .68, true, true)).toEqual({ lift: 0, pitch: 0, roll: 0 });
    expect(axis(rig)).toBe(0);
    const mesh = animal.children[0] as SkinnedMesh;
    mesh.geometry.dispose();
    mesh.skeleton.dispose();
  });
});

function assertFinite(value: unknown, path = 'state'): void {
  expect(value, path).not.toBeUndefined();
  if (typeof value === 'number') expect(Number.isFinite(value), path).toBe(true);
  if (Array.isArray(value)) value.forEach((v, i) => assertFinite(v, `${path}.${i}`));
  else if (value !== null && typeof value === 'object') Object.entries(value).forEach(([key, v]) => assertFinite(v, `${path}.${key}`));
}

describe('60-day unattended simulation', () => {
  it('refreshes requests, sustains bounded bonds, produces grown offspring and respects the cap', () => {
    const state = createState();
    let previous = '';
    let sawBaby = false;
    let sawGrown = false;
    for (let day = 0; day < 60; day++) {
      const current = state.requests.map(r => r.id).join(',');
      expect(current).not.toBe(previous);
      previous = current;
      simulateDay(state);
      sawBaby ||= state.grove.some(a => a.stage === 'baby');
      sawGrown ||= state.grove.some(a => a.generation > 0 && a.stage === 'adult');
      expect(state.grove.length).toBeLessThanOrEqual(GROVE_CAP);
      Object.values(state.bonds).forEach(b => expect(b.hearts).toBeGreaterThanOrEqual(0));
      Object.values(state.bonds).forEach(b => expect(b.hearts).toBeLessThanOrEqual(10));
      assertFinite(state);
      expect(loadGame(saveGame(state))).toEqual(state);
    }
    expect(sawBaby).toBe(true);
    expect(sawGrown).toBe(true);
    expect(state.stats.requestsCompleted).toBeGreaterThan(30);
  });
});

describe('relationship balance', () => {
  function daysToKindred(state: State, id: string): number {
    for (let day = 1; day <= 30; day++) {
      const species = ANIMALS.find(a => a.id === id)!;
      state.inventory[species.favorite] = 5;
      feed(state, id, species.favorite);
      play(state, id, 1);
      if (state.bonds[id].hearts >= 10) return day;
      advanceTime(state, 24);
    }
    return Infinity;
  }
  it('reaches common Kindred in 3–5 days and legendary Kindred in 15–25 days', () => {
    const common = ANIMALS.find(a => a.rarity === 'common')!;
    const legendary = ANIMALS.find(a => a.rarity === 'legendary')!;
    expect(daysToKindred(createState(), common.id)).toBeGreaterThanOrEqual(3);
    expect(daysToKindred(createState(), common.id)).toBeLessThanOrEqual(5);
    const state = createState();
    state.day = 15;
    state.visited = AREAS.map(a => a.id);
    state.erasVisited = ERAS.map(e => e.id);
    ANIMALS.slice(0, 5).forEach(a => addHearts(state, a.id, 10));
    const days = daysToKindred(state, legendary.id);
    expect(days).toBeGreaterThanOrEqual(15);
    expect(days).toBeLessThanOrEqual(25);
  });
});
