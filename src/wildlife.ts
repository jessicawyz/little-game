import type { Species } from './content';
import type { AnimalRig } from './field-models';
import type { Habit } from './fauna-catalog';
import { COAST_WATER, ICE_HOLLOW, ICE_SHORE, ICE_WATER, isIceAge, type Point } from './habitats';
import type { State } from './simulation';

export const ACTIVITY_LABELS = {
  grazing: 'Grazing', drinking: 'Drinking', resting: 'Resting', perching: 'Perching',
  swimming: 'Swimming', hiding: 'Seeking cover', exploring: 'Exploring', traveling: 'On the move',
  bounding: 'Bounding', stalking: 'Stalking', digging: 'Digging', climbing: 'Climbing',
  pecking: 'Pecking', soaring: 'Soaring', diving: 'Diving', wading: 'Wading', basking: 'Basking',
  paddling: 'Paddling', gliding: 'Gliding', jetting: 'Jetting', pulsing: 'Pulsing',
  fluttering: 'Fluttering', displaying: 'Displaying', scuttling: 'Scuttling', browsing: 'Browsing',
} as const;
export type Activity = keyof typeof ACTIVITY_LABELS;
interface Intent extends Point { activity: Activity; speed: number; lift: number; }
type Conditions = Pick<State, 'area' | 'era' | 'hour' | 'weather' | 'player' | 'sneaking'>;

export const coastalSwimmer = (species: Species) => species.habit === 'paddle' || species.detail === 'porpoise';

const HABITS: Record<Habit, { activity: Activity; radius: number; speed: number; height?: number }> = {
  browse: { activity: 'grazing', radius: 4.3, speed: 1.65 },
  dash: { activity: 'bounding', radius: 4.9, speed: 3.4 },
  stalk: { activity: 'stalking', radius: 4.5, speed: 2.4 },
  burrow: { activity: 'digging', radius: 2.7, speed: 1.37 },
  bound: { activity: 'bounding', radius: 3.4, speed: 2.15 },
  climb: { activity: 'climbing', radius: 4.4, speed: 2.3, height: .68 },
  peck: { activity: 'pecking', radius: 3.6, speed: 2.0 },
  soar: { activity: 'soaring', radius: 6.3, speed: 3.05, height: 2.5 },
  dive: { activity: 'diving', radius: 5.5, speed: 2.75, height: 1.65 },
  wade: { activity: 'wading', radius: 4.6, speed: 1.45 },
  bask: { activity: 'basking', radius: 2.8, speed: .85 },
  paddle: { activity: 'paddling', radius: 5.6, speed: 2.1, height: .5 },
  glide: { activity: 'gliding', radius: 5.9, speed: 2.25, height: .86 },
  jet: { activity: 'jetting', radius: 4.1, speed: 2.35, height: .76 },
  pulse: { activity: 'pulsing', radius: 3.7, speed: 1.45, height: 1.12 },
  flutter: { activity: 'fluttering', radius: 4.45, speed: 2.66, height: 1.25 },
  display: { activity: 'displaying', radius: 3.8, speed: 1.5 },
  scuttle: { activity: 'scuttling', radius: 4.2, speed: 2.2 },
};

export function wildlifeIntent(species: Species, home: Point, at: Point, phase: number, state: Conditions, resident: boolean, hearts: number): Intent {
  const { hour, weather } = state;
  const daylight = hour >= 6 && hour < 19;
  const { habit, schedule, energy, form, detail } = species;
  const wet = weather === 'rain' || weather === 'snow';
  const shy = ['hare', 'rodent', 'frog'].includes(form);
  const aquatic = !resident && (state.area === 'underwater' || state.area === 'coast' && coastalSwimmer(species));
  const near = Math.hypot(state.player.x - at.x, state.player.z - at.z);
  const activeHour = schedule === 'any' || (schedule === 'day' && daylight) || (schedule === 'night' && !daylight) ||
    (schedule === 'twilight' && ((hour >= 5 && hour < 10) || (hour >= 16 && hour < 22)));
  const atHome = (activity: Activity, x = 0, z = 0, speed = 1.4, lift = 0): Intent =>
    ({ x: home.x + x, z: home.z + z, activity, speed, lift });

  if (species.id === 'woolly-mammoth' && isIceAge(state) && !resident) {
    const gathering = (hour >= 7 && hour < 10) || (hour >= 16 && hour < 19);
    if (wet) return { x: ICE_HOLLOW.x + (home.x + 2) * 0.65, z: ICE_HOLLOW.z + home.z * 0.6, activity: 'resting', speed: 1.85, lift: 0 };
    if (gathering) {
      const dx = ICE_SHORE.x + (home.x + 2) * 0.9 - ICE_WATER.x, dz = ICE_SHORE.z + home.z * 0.55 - ICE_WATER.z;
      const bank = Math.max(1, (ICE_WATER.radius + 0.15) / Math.hypot(dx, dz));
      return { x: ICE_WATER.x + dx * bank, z: ICE_WATER.z + dz * bank, activity: 'drinking', speed: 1.85, lift: 0 };
    }
    return atHome(daylight ? 'grazing' : 'resting', 0, 0, 1.65);
  }
  if (species.id === 'woolly-rhino' && isIceAge(state) && !resident)
    return wet || !daylight ? atHome('resting', 6, 2, 1.4)
      : atHome('grazing', Math.sin(Math.floor(hour / 2)) * 5, -Math.cos(Math.floor(hour / 2)) * 6, 1.6);
  if (shy && !resident && hearts < 4 && !state.sneaking && near < 3) {
    const dx = home.x - state.player.x, dz = home.z - state.player.z;
    const distance = Math.hypot(dx, dz);
    return atHome('hiding', distance > 0 ? dx / distance * 4 : 4, distance > 0 ? dz / distance * 4 : 0, 3.2);
  }
  const roam = HABITS[habit];
  const radius = roam.radius * (resident ? .36 : .75 + energy * .24);
  const angle = (aquatic || habit === 'soar' || habit === 'flutter' || habit === 'dive'
    ? hour * (.94 + energy * .35) : Math.floor(hour * energy * .82) * 1.91) + phase;
  if (!aquatic && (!activeHour || wet && !(detail === 'thunder' || ['wade', 'paddle', 'scuttle'].includes(habit)))) {
    const perching = form === 'bird' || habit === 'flutter' || detail === 'griffin';
    return atHome(perching ? 'perching' : 'resting', -radius * .51, radius * .28, roam.speed * .75,
      perching && detail === 'crest' ? .93 : perching ? .45 : 0);
  }
  const slower = aquatic && !activeHour ? .55 : 1;
  const height = (roam.height ?? 0) * (habit === 'dive' ? Math.max(.08, Math.sin(angle * 2.8)) : .68 + .32 * Math.sin(angle * 2.1));
  const activity = form === 'longneck' ? 'browsing' : roam.activity;
  if (!resident && state.area === 'coast' && (habit === 'wade' || habit === 'scuttle')) {
    const arc = Math.atan2(home.z - COAST_WATER.z, home.x - COAST_WATER.x) + .19 * Math.sin(angle);
    const tideLine = COAST_WATER.radius + (habit === 'scuttle' ? 1.65 : .15) + Math.cos(angle);
    return { x: COAST_WATER.x + Math.cos(arc) * tideLine, z: COAST_WATER.z + Math.sin(arc) * tideLine, activity, speed: roam.speed * energy, lift: 0 };
  }
  return atHome(activity, Math.cos(angle) * radius, Math.sin(angle) * radius * (habit === 'wade' ? .63 : 1), roam.speed * energy * slower, height);
}

type Reaction = 'feed' | 'refuse' | 'play' | undefined;

export function poseAnimal(rig: AnimalRig, species: Species, activity: Activity, clock: number, walking: boolean, reduced: boolean, reaction?: Reaction, pulse = 0) {
  const t = clock * species.energy;
  const gait = t * (species.habit === 'dash' ? 11 : species.habit === 'bound' ? 8.8 : 6);
  const wave = Math.sin(gait), swing = Math.cos(gait);
  const playing = reaction === 'play';
  const digging = activity === 'digging' || playing && species.habit === 'burrow';
  const pecking = activity === 'pecking' || playing && species.habit === 'peck';
  const porpoiseDive = species.detail === 'porpoise' && activity === 'diving';
  const airborne = activity === 'soaring' || activity === 'diving' && !porpoiseDive || activity === 'fluttering';
  const water = porpoiseDive || ['paddling', 'gliding', 'jetting', 'pulsing'].includes(activity);
  const bounce = (species.habit === 'bound' || species.habit === 'dash') && walking;
  const display = activity === 'displaying' || playing && species.habit === 'display';
  const nod = activity === 'grazing' || activity === 'browsing' || activity === 'drinking' || activity === 'wading';
  const bodyLift = reduced ? 0 : bounce ? .18 * Math.max(0, wave) : activity === 'pulsing' ? Math.sin(t * 3.2) * .16
    : walking ? Math.abs(wave) * .05 : 0;
  if (rig.head) {
    const head = rig.head.rotation;
    head.x = reduced ? 0 : reaction && !playing ? pulse * (reaction === 'refuse' ? -.45 : .42)
      : playing && species.detail === 'unicorn' ? pulse * .43
      : digging ? .23 + Math.abs(wave) * .38 : pecking ? Math.pow(Math.max(0, Math.sin(gait * 1.7)), 4) * .64
      : nod ? (activity === 'drinking' ? .42 : activity === 'browsing' ? -.18 : .28) + .13 * Math.sin(gait * .38)
      : display ? Math.sin(gait * .43) * .27 : playing ? Math.sin(gait) * pulse * .25
      : species.habit === 'stalk' && walking ? .12 : Math.sin(t * 2.2) * .066;
    head.y = reduced ? 0 : reaction === 'refuse' ? Math.sin(gait * 2) * pulse * .36 : display ? Math.sin(t * 2.1) * .37 : Math.sin(t * 1.25) * .085;
  }
  for (const [i, leg] of rig.legs.entries()) {
    const alternate = i === 0 || i === 3 || i === 5 || i === 6 ? -1 : 1;
    const front = i >= rig.legs.length / 2;
    leg.rotation.x = reduced ? 0 : digging && front ? -.37 + wave * alternate * .45
      : airborne ? -.36 + swing * .1 : bounce ? (front ? swing : -wave) * .52
      : walking ? alternate * wave * (activity === 'stalking' ? .25 : .44) : Math.sin(gait * .24) * .03;
    leg.rotation.y = !reduced && activity === 'scuttling' ? alternate * wave * .42 : 0;
  }
  for (const [i, wing] of rig.wings.entries()) {
    const side = wing.position.x < 0 ? -1 : 1;
    const phase = i >= 2 ? 1.8 : 0;
    const folded = species.form === 'bird' || species.detail === 'griffin' ? -.83 : -.25;
    wing.rotation.z = reduced ? (airborne || water ? 0 : side * folded)
      : side * (activity === 'fluttering' ? Math.sin(gait * 2.9) * .89
        : activity === 'soaring' ? Math.sin(gait * .71) * .38 : activity === 'diving' && airborne ? -.31 + Math.sin(gait * 1.7) * .5
        : water ? Math.sin(gait * .76 + phase) * (activity === 'gliding' ? .28 : .58) : folded + pulse * .39);
    wing.rotation.y = !reduced && water ? side * Math.cos(gait * .74 + phase) * .2 : 0;
  }
  if (rig.tail) {
    rig.tail.rotation.y = reduced ? 0 : Math.sin(gait * (water ? .82 : .44)) * (porpoiseDive ? .06 : water ? .42 : display ? .34 : .15);
    rig.tail.rotation.x = reduced ? 0 : porpoiseDive ? wave * .42 : bounce ? swing * .24 : Math.sin(gait * .54) * .068;
  }
  for (const [i, arm] of rig.arms.entries()) {
    arm.rotation.x = reduced ? 0 : activity === 'jetting' ? Math.sin(gait * .77 + i * .43) * .39
      : activity === 'pulsing' ? Math.sin(t * 3.2 + i * .11) * .27 : display ? -.22 - wave * .21 : swing * .12;
    arm.rotation.y = reduced ? 0 : activity === 'scuttling' ? Math.sin(gait + i) * .36 : Math.cos(t * 2.1 + i * .68) * .16;
  }
  if (rig.mantle) {
    const swell = reduced || (activity !== 'pulsing' && activity !== 'jetting') ? 0 : Math.sin(t * (activity === 'pulsing' ? 3.2 : 5.1)) * .15;
    rig.mantle.scale.set(1 + swell, 1 - swell * .70, 1 + swell);
  }
  const pitch = reduced ? 0 : activity === 'diving' && walking ? .35 * Math.cos(t * 2.2)
    : activity === 'basking' ? -.06 : activity === 'stalking' ? .09 : display && species.detail === 'sloth' ? -.31 * Math.max(0, wave) : 0;
  const roll = reduced ? 0 : activity === 'paddling' && species.form === 'weasel' ? Math.cos(t * 2.5) * .48
    : airborne || water ? Math.sin(t * 2.2) * .085 : walking ? wave * .045 : 0;
  return { lift: bodyLift, pitch, roll };
}
