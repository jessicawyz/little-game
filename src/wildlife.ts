import type { Species } from './content';
import { ICE_HOLLOW, ICE_SHORE, ICE_WATER, isIceAge, type Point } from './habitats';
import type { State } from './simulation';

export const ACTIVITY_LABELS = {
  grazing: 'Grazing', drinking: 'Drinking', resting: 'Resting', perching: 'Perching',
  swimming: 'Swimming', hiding: 'Seeking cover', exploring: 'Exploring', traveling: 'On the move',
} as const;
export type Activity = keyof typeof ACTIVITY_LABELS;
interface Intent extends Point { activity: Activity; speed: number; lift: number; }
type Conditions = Pick<State, 'area' | 'era' | 'hour' | 'weather' | 'player' | 'sneaking'>;

export function wildlifeIntent(species: Species, home: Point, at: Point, phase: number, state: Conditions, resident: boolean, hearts: number): Intent {
  const { hour, weather } = state;
  const daylight = hour >= 6 && hour < 19;
  const wet = weather === 'rain' || weather === 'snow';
  const shy = ['rabbit', 'squirrel', 'frog'].includes(species.body);
  const aquatic = species.body === 'fish' || state.area === 'underwater';
  const bird = species.body === 'bird';
  const owl = species.id.endsWith('-owl');
  const nocturnal = owl || ['fox', 'feline'].includes(species.body);
  const near = Math.hypot(state.player.x - at.x, state.player.z - at.z);
  const radius = resident ? 1.5 : 4.5;
  const atHome = (activity: Activity, x = 0, z = 0, speed = 1.4, lift = 0): Intent =>
    ({ x: home.x + x, z: home.z + z, activity, speed, lift });

  if (species.id === 'woolly-mammoth' && isIceAge(state) && !resident) {
    const gathering = (hour >= 7 && hour < 10) || (hour >= 16 && hour < 19);
    if (wet) return { x: ICE_HOLLOW.x + (home.x + 2) * 0.65, z: ICE_HOLLOW.z + home.z * 0.6, activity: 'resting', speed: 1.85, lift: 0 };
    if (gathering) {
      const dx = ICE_SHORE.x + (home.x + 2) * 0.65 - ICE_WATER.x, dz = ICE_SHORE.z + home.z * 0.55 - ICE_WATER.z;
      const bank = Math.max(1, (ICE_WATER.radius + 0.15) / Math.hypot(dx, dz));
      return { x: ICE_WATER.x + dx * bank, z: ICE_WATER.z + dz * bank, activity: 'drinking', speed: 1.85, lift: 0 };
    }
    return atHome(daylight ? 'grazing' : 'resting', 0, 0, 1.65);
  }
  if (species.id === 'woolly-rhino' && isIceAge(state) && !resident)
    return wet || !daylight ? atHome('resting', 6, 2, 1.4)
      : atHome('grazing', Math.sin(Math.floor(hour / 2)) * 5, -Math.cos(Math.floor(hour / 2)) * 6, 1.6);
  if (aquatic) return atHome('swimming', Math.cos(hour * 0.86 + phase) * radius, Math.sin(hour * 0.86 + phase) * radius, 2.2, 0.95);
  if (shy && !resident && hearts < 4 && !state.sneaking && near < 3) {
    const dx = home.x - state.player.x, dz = home.z - state.player.z;
    const distance = Math.hypot(dx, dz);
    return atHome('hiding', distance > 0 ? dx / distance * 4 : 4, distance > 0 ? dz / distance * 4 : 0, 3.2);
  }
  if (wet || (nocturnal ? daylight : !daylight))
    return atHome(bird ? 'perching' : 'resting', -radius * 0.6, radius * 0.35, 1.5, bird ? 1.15 : 0);
  const angle = Math.floor(hour / (shy ? 1.2 : 2.2)) * 1.9 + phase;
  const activity = bird ? 'perching' : ['deer', 'rabbit', 'longneck', 'horned', 'turtle'].includes(species.body) ? 'grazing' : 'exploring';
  return atHome(activity, Math.cos(angle) * radius, Math.sin(angle) * radius,
    bird ? 3.2 : species.body === 'turtle' ? 0.65 : 1.8, bird ? 0.75 + (Math.sin(angle) + 1) * 0.45 : 0);
}
