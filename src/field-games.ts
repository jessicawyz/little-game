import type { Species } from './content';
import type { Habit } from './fauna-catalog';

type Option = [icon: string, label: string, hint: string];
interface Game {
  title: string;
  kind: 'trace' | 'recall' | 'match' | 'align';
  instruction: string;
  options: [Option, Option, Option];
}

const games: Record<Habit, Game> = {
  browse: { title: 'Browse the Patch', kind: 'match', instruction: 'Pick the part of the patch your companion is investigating.',
    options: [['❧', 'High leaves', 'Above its head'], ['♧', 'Tender shoots', 'At the foot of the plant'], ['≋', 'Low stems', 'Just above the soil']] },
  dash: { title: 'Track Sprint', kind: 'trace', instruction: 'Read the signs and choose the next place to look.',
    options: [['≈', 'Stream bank', 'A print in wet sand'], ['△', 'Stone ledge', 'Scuffed grit high up'], ['♧', 'Grass gap', 'Bent stems at ground level']] },
  stalk: { title: 'Silent Steps', kind: 'match', instruction: 'Choose cover by what you can hear. Quiet feet matter more than speed.',
    options: [['≋', 'Soft moss', 'Almost no sound'], ['✦', 'Dry twigs', 'A series of sharp snaps'], ['≈', 'Shallow water', 'Small splashes']] },
  burrow: { title: 'Burrow Signs', kind: 'trace', instruction: 'Identify each entrance by the sign left around it.',
    options: [['◌', 'Fresh tunnel', 'A rim of loose soil'], ['❧', 'Hidden hollow', 'Leaves pushed aside'], ['◇', 'Rock shelter', 'Small stones scraped clean']] },
  bound: { title: 'Hopscotch', kind: 'recall', instruction: 'Watch the order of the landing spots and repeat the hops.',
    options: [['♧', 'Clover', 'Low leaves'], ['◌', 'Bare patch', 'Clear soil'], ['◇', 'Flat pebble', 'A smooth landing']] },
  climb: { title: 'Pick a Perch', kind: 'trace', instruction: 'Read each foothold clue to follow the climbing route.',
    options: [['△', 'Upper ledge', 'A high flat foothold'], ['⋔', 'Fork', 'Where two supports meet'], ['◌', 'Low shelf', 'A low step beside the trail']] },
  peck: { title: 'Tap Back', kind: 'recall', instruction: 'Watch where it taps, then copy the order.',
    options: [['✦', 'Hard tip', 'A sharp tap'], ['◌', 'Hollow center', 'A hollow tap'], ['❧', 'Soft edge', 'A soft tap']] },
  soar: { title: 'Ride the Wind', kind: 'align', instruction: 'Move your wisp signal to the marked wind lane, then send it.',
    options: [['↖', 'Left updraft', 'Lift on the left'], ['↑', 'Center updraft', 'Lift straight ahead'], ['↗', 'Right updraft', 'Lift on the right']] },
  dive: { title: 'Ripple Dive', kind: 'align', instruction: 'Line up your signal with the ripple where it will surface.',
    options: [['≈', 'Near ripple', 'Closest to shore'], ['◌', 'Middle ripple', 'In the center'], ['◇', 'Deep ripple', 'Farthest from shore']] },
  wade: { title: 'Tide Line', kind: 'trace', instruction: 'Follow the tide marks without rushing into deep water.',
    options: [['≋', 'Wet sand', 'Footprints hold their shape'], ['✦', 'Shell bed', 'Pale shards glint'], ['≈', 'Ebb pool', 'A shallow puddle remains']] },
  bask: { title: 'Warm Spot', kind: 'match', instruction: 'Match each patch to the sign of sun or shade.',
    options: [['☀', 'Sun patch', 'Warm from direct light'], ['◐', 'Dappled stone', 'Light in small patches'], ['☾', 'Shaded nook', 'Cool without direct light']] },
  paddle: { title: 'Follow the Current', kind: 'align', instruction: 'Shift your signal to the channel that the swimmer takes.',
    options: [['↶', 'Eddy', 'Water curls back'], ['↓', 'Deep channel', 'The current sinks'], ['→', 'Surface flow', 'Water runs straight along the top']] },
  glide: { title: 'Reef Slalom', kind: 'trace', instruction: 'Trace the swimmer’s route through gaps in the reef.',
    options: [['◇', 'Rock arch', 'A roof over the opening'], ['❧', 'Kelp gap', 'Fronds line both sides'], ['◌', 'Open water', 'Nothing blocks the way']] },
  jet: { title: 'Jet Trail', kind: 'recall', instruction: 'Remember the turns and replay the swimmer’s route.',
    options: [['↶', 'Curl', 'A tight turn'], ['→', 'Jet', 'Straight ahead'], ['↓', 'Drop', 'Down toward the bottom']] },
  pulse: { title: 'Pulse Signals', kind: 'align', instruction: 'Match the bell’s signal by shifting your own light.',
    options: [['·', 'Dim', 'Faint light'], ['◌', 'Glow', 'Steady light'], ['✦', 'Flash', 'Bright light']] },
  flutter: { title: 'Petal Circuit', kind: 'recall', instruction: 'Remember the order of the drifting landing spots.',
    options: [['✿', 'Open flower', 'Round petals'], ['❧', 'Wide leaf', 'A broad green platform'], ['✧', 'Closed bud', 'Petals still folded']] },
  display: { title: 'Mirror Moves', kind: 'recall', instruction: 'Watch its display and mirror the poses in order.',
    options: [['↓', 'Bow', 'Lower toward the ground'], ['↶', 'Turn', 'Swing to the side'], ['↑', 'Rise', 'Lift up tall']] },
  scuttle: { title: 'Sideways Steps', kind: 'trace', instruction: 'Choose the sideways route described by each obstacle.',
    options: [['←', 'Left', 'Open on the left'], ['→', 'Right', 'Open on the right'], ['◌', 'Wait', 'Both sides blocked']] },
};

const signatureGames: Record<string, Game> = {
  'woolly-mammoth': { title: 'Meltwater Trail', kind: 'trace', instruction: 'Follow the herd by reading its signs in the snow.',
    options: [['◌', 'Tracks', 'Deep round prints in the snow'], ['≈', 'Water', 'Ripples where the herd drank'], ['❧', 'Grazing patch', 'Cropped stems under the snow']] },
  'spotted-woodpecker': { title: 'Woodpecker Drumming', kind: 'recall', instruction: 'Copy the drum pattern tapped out on the trunk.',
    options: [['✦', 'Double tap', 'Two quick strikes'], ['◌', 'Single tap', 'One clear strike'], ['≋', 'Roll', 'A fast cluster of strikes']] },
  'giant-pacific-octopus': { title: 'Den Finder', kind: 'match', instruction: 'Read the clues and find where the octopus has tucked its arms.',
    options: [['◇', 'Rock den', 'A dark opening beneath stone'], ['❧', 'Kelp fringe', 'Fronds move over the arms'], ['≈', 'Open sand', 'Sucker marks in bare sand']] },
  'lantern-unicorn': { title: 'Hornlight', kind: 'align', instruction: 'Shift your wisp light until it matches the flicker in the unicorn’s horn.',
    options: [['·', 'Glimmer', 'A point at its tip'], ['◌', 'Ring', 'A halo around the spiral'], ['✦', 'Beam', 'Light spilling past the horn']] },
  'stegosaurus': { title: 'Plate Parade', kind: 'recall', instruction: 'Remember the order in which light moves across the staggered plates.',
    options: [['△', 'Neck plates', 'The short plates near the head'], ['▲', 'Back plates', 'The tallest plates on the back'], ['✧', 'Tail spikes', 'Four spikes beyond the last plate']] },
  'giant-deer': { title: 'Antler Arch', kind: 'trace', instruction: 'Find an opening that lets the giant deer pass without brushing its broad antlers.',
    options: [['△', 'High arch', 'Plenty of room overhead'], ['↶', 'Go around', 'Branches meet above the opening'], ['↔', 'Wide gap', 'Clear room on both sides']] },
  'leafy-seadragon': { title: 'Hide in the Fronds', kind: 'match', instruction: 'Tell a swimming seadragon apart from the plants it resembles.',
    options: [['❧', 'Kelp frond', 'The whole frond sways from one anchor'], ['⋈', 'Seadragon', 'A tiny fin flickers behind the head'], ['≋', 'Seagrass', 'Several narrow blades bend together']] },
  'harbor-porpoise': { title: 'Surface Signal', kind: 'align', instruction: 'Send the wisp signal where the porpoise should break the surface next.',
    options: [['↖', 'Foam line', 'Tiny white bubbles are gathering'], ['↑', 'Clear patch', 'The water briefly smooths out'], ['↗', 'Wake edge', 'A V-shaped ripple grows wider']] },
  'longneck': { title: 'Canopy Reach', kind: 'match', instruction: 'Match what the long neck can reach to its position.',
    options: [['↑', 'High branch', 'Head lifted into the canopy'], ['→', 'Fern bank', 'Neck held out level'], ['↓', 'Low shoots', 'Head lowered beside its feet']] },
  'mirror-panther': { title: 'Reflection Prowl', kind: 'trace', instruction: 'Pick out the panther’s trail among scattered reflections.',
    options: [['◇', 'Moving glint', 'A flash travels across two plates'], ['◌', 'Paw print', 'Four round marks interrupt the dust'], ['↶', 'Bent grass', 'The blades spring back one at a time']] },
};

export const gameFor = (animal: Species) => signatureGames[animal.id] ?? signatureGames[animal.form] ?? games[animal.habit];

export function fieldPattern(animal: Species, day: number) {
  let key = Math.imul(day, 2654435761);
  for (const letter of animal.id) key = Math.imul(key ^ letter.charCodeAt(0), 16777619);
  const pattern = Array.from({ length: 3 }, () => {
    key = Math.imul(key, 1664525) + 1013904223 | 0;
    return (key >>> 16) % 3;
  });
  if (pattern.every(i => i === pattern[0])) pattern[2] = (pattern[0] + 1) % 3;
  return pattern;
}
