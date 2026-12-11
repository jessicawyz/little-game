import type { BodyPlan, EraId, Rarity } from './content';

export type Form = 'hare' | 'canid' | 'cat' | 'hoof' | 'bear' | 'weasel' | 'rodent' | 'elephant' | 'rhino'
  | 'bird' | 'shell' | 'lizard' | 'longneck' | 'runner' | 'armored' | 'horned'
  | 'paddler' | 'fish' | 'ray' | 'eel' | 'mollusk' | 'jelly' | 'crab' | 'insect' | 'frog';

export type Detail = 'cottontail' | 'winter-coat' | 'long-ears' | 'petals' | 'quartz' | 'constellation'
  | 'brush' | 'three-tails' | 'lynx' | 'sabers' | 'mirror' | 'griffin' | 'stripe' | 'spines' | 'marmot'
  | 'squirrel' | 'marten' | 'flat-tail' | 'wolf' | 'palm-antlers' | 'antlers' | 'ibex' | 'chamois' | 'bison'
  | 'unicorn' | 'kite' | 'boar' | 'mammoth' | 'mastodon' | 'sloth' | 'cave-bear'
  | 'finch' | 'owl' | 'heart-mask' | 'eagle' | 'tern' | 'dove' | 'crest' | 'vulture' | 'puffin' | 'probe'
  | 'robin' | 'phoenix' | 'thunder' | 'tortoise' | 'flippers' | 'shell-spikes' | 'flat-shell' | 'star-shell'
  | 'diplodocus' | 'feathers' | 'brow-crests' | 'beak' | 'duckbill' | 'dome' | 'plates' | 'club'
  | 'frill' | 'trunk-tail' | 'porpoise' | 'earless' | 'kelp' | 'wing-fins' | 'lantern' | 'armor'
  | 'ammonite' | 'torpedo' | 'toothy' | 'cuttle' | 'octopus' | 'nebula' | 'four-rings' | 'bells'
  | 'hippocamp' | 'leviathan' | 'glass' | 'basilisk' | 'dragon' | 'salamander' | 'toad' | 'toe-pads' | 'moth' | 'butterfly';

export type Habit = 'browse' | 'dash' | 'stalk' | 'burrow' | 'bound' | 'climb' | 'peck' | 'soar'
  | 'dive' | 'wade' | 'bask' | 'paddle' | 'glide' | 'jet' | 'pulse' | 'flutter' | 'display' | 'scuttle';
type Schedule = 'day' | 'night' | 'twilight' | 'any';
export type Anatomy = [width: number, height: number, length: number];

interface Profile {
  form: Form;
  anatomy: Anatomy;
  detail: Detail;
  habit: Habit;
  schedule: Schedule;
  energy: number;
  identity: string;
  description: string;
}

type ProfileRow = [Form, Anatomy, Detail, Habit, Schedule, number, string, string];
const profile = ([form, anatomy, detail, habit, schedule, energy, identity, description]: ProfileRow): Profile =>
  ({ form, anatomy, detail, habit, schedule, energy, identity, description });

export const FOSSIL_CHAPTERS: Record<string, string> = {
  meadow: 'Late Jurassic', forest: 'Late Cretaceous', mountains: 'Ice Age Eurasia',
  coast: 'Triassic shores', underwater: 'Jurassic seas', grove: 'Ice Age North America',
};

const residents = {
  'moss-rabbit': ['hare', [.43, .55, .68], 'cottontail', 'bound', 'twilight', 1, 'European rabbit · Oryctolagus cuniculus', 'Listen for a foot thump. This rabbit makes short bounds between the grass and its burrow.'],
  'ember-fox': ['canid', [.35, .72, .75], 'brush', 'stalk', 'twilight', 1.13, 'Red fox · Vulpes vulpes', 'A white-tipped brush balances the fox as it makes a listening pause before a pounce.'],
  'fallow-deer': ['hoof', [.38, 1.04, .93], 'palm-antlers', 'browse', 'twilight', .87, 'Fallow deer · Dama dama', 'This spotted buck has broad, flattened antlers and a long, dark-marked tail.'],
  'blue-finch': ['bird', [.39, .48, .58], 'finch', 'peck', 'day', 1.45, 'Blue grosbeak · Passerina caerulea', 'A heavy bill cracks seeds; watch for the warm bars on its folded wings.'],
  'clover-tortoise': ['shell', [.58, .62, .76], 'tortoise', 'bask', 'day', .6, 'Hermann’s tortoise · Testudo hermanni', 'A domed shell shields this land tortoise. It warms itself before walking on stout, clawed feet.'],
  'copper-squirrel': ['rodent', [.33, .45, .59], 'squirrel', 'climb', 'day', 1.38, 'Eurasian red squirrel · Sciurus vulgaris', 'Its long tail helps it balance while it makes quick trips between the canopy and the ground.'],
  'fern-bear': ['bear', [.62, .88, .94], 'cave-bear', 'browse', 'twilight', .72, 'Brown bear · Ursus arctos', 'A shoulder hump and dished muzzle distinguish the brown bear. Watch it turn and sniff before foraging.'],
  'dusk-lynx': ['cat', [.4, .77, .78], 'lynx', 'stalk', 'twilight', 1.05, 'Eurasian lynx · Lynx lynx', 'Ear tufts, wide paws, and a black-tipped bobtail suit a quiet forest stalk.'],
  'moss-frog': ['frog', [.41, .35, .56], 'toe-pads', 'bound', 'twilight', 1.47, 'European tree frog · Hyla arborea', 'Sticky toe pads grip stems. Look for the dark stripe running back from each eye.'],
  'amber-owl': ['bird', [.47, .64, .49], 'owl', 'soar', 'night', .83, 'Eurasian eagle-owl · Bubo bubo', 'Broad wings carry it into dusk. An upright perch shows its ear tufts and orange eyes.'],
  'cloud-ibex': ['hoof', [.42, .83, .78], 'ibex', 'climb', 'day', .91, 'Alpine ibex · Capra ibex', 'Long ridged horns sweep back over its shoulders. It moves sure-footedly along steep ridges.'],
  'snow-hare': ['hare', [.36, .67, .76], 'winter-coat', 'bound', 'twilight', 1.28, 'Mountain hare · Lepus timidus', 'The short dark ear tips still show through its winter-white coat.'],
  'ridge-eagle': ['bird', [.46, .55, .65], 'eagle', 'soar', 'day', .95, 'Golden eagle · Aquila chrysaetos', 'Spread primary feathers and a golden nape help identify this ridge-soaring eagle.'],
  'pebble-otter': ['weasel', [.32, .41, .93], 'flat-tail', 'paddle', 'any', 1.17, 'Sea otter · Enhydra lutris', 'Broad hind feet and a short tail suit a sea otter that often floats on its back.'],
  'opal-seal': ['paddler', [.51, .59, 1.12], 'earless', 'bask', 'any', .78, 'Harbor seal · Phoca vitulina', 'Look for its spotted coat and lack of external ear flaps when it hauls out.'],
  'coral-tern': ['bird', [.31, .44, .67], 'tern', 'dive', 'day', 1.35, 'Common tern · Sterna hirundo', 'A black cap and forked tail stay visible between shallow plunge dives.'],
  'ribbon-ray': ['ray', [.84, .27, .79], 'wing-fins', 'glide', 'any', .82, 'Spotted eagle ray · Aetobatus narinari', 'A pointed snout leads dark, spotted wings and a long whiplike tail.'],
  'jade-turtle': ['shell', [.54, .46, .79], 'flippers', 'paddle', 'any', .74, 'Green sea turtle · Chelonia mydas', 'Long front flippers drive an easy stroke; the low shell slips through the water.'],
  'lantern-fish': ['fish', [.27, .38, .76], 'lantern', 'glide', 'night', 1.05, 'Lanternfish · Myctophidae', 'Tiny photophores line the belly; many lanternfish rise toward the surface after dark.'],
  'grove-dove': ['bird', [.42, .48, .63], 'dove', 'peck', 'day', .9, 'Common wood pigeon · Columba palumbus', 'A pale collar patch flashes as it bobs its head while searching for seeds.'],
  'bloom-hare': ['hare', [.35, .61, .75], 'long-ears', 'dash', 'twilight', 1.42, 'European hare · Lepus europaeus', 'Long black-tipped ears and long hind legs separate the hare from a rabbit.'],
  'fern-longneck': ['longneck', [.45, .74, 1.15], 'diplodocus', 'browse', 'day', .61, 'Diplodocus · Morrison Formation', 'Long neck, tiny head, and whip-like tail trace the profile of this Late Jurassic sauropod.'],
  'dawn-runner': ['runner', [.32, .95, .69], 'feathers', 'dash', 'day', 1.18, 'Ornitholestes · Morrison Formation', 'A small, long-tailed theropod. Its coloration and any feathering are speculative.'],
  'amber-horn': ['horned', [.62, .75, .91], 'frill', 'browse', 'day', .76, 'Triceratops · Late Cretaceous', 'Two brow horns, a shorter nose horn and a solid frill frame its low beak.'],
  'ancient-frog': ['frog', [.54, .41, .57], 'toad', 'bound', 'twilight', 1.03, 'Scotiophryne · Late Cretaceous', 'This little fossil frog is a reconstruction. Its skin colors and behavior are imagined.'],
  'woolly-mammoth': ['elephant', [.65, .97, .99], 'mammoth', 'browse', 'day', .74, 'Woolly mammoth · Mammuthus primigenius', 'An extinct Ice Age giant. Watch the herd follow the same trail to the water at dawn.'],
  'sabre-lynx': ['cat', [.56, .87, .92], 'sabers', 'stalk', 'twilight', .85, 'Scimitar cat · Homotherium', 'This is not a lynx. High shoulders, short hindquarters and flattened saber teeth distinguish it.'],
  'sailback': ['paddler', [.43, .35, .91], 'armor', 'paddle', 'any', .63, 'Placodus · Middle Triassic', 'A stocky coastal reptile with flattened shell-crushing teeth; it did not have a sail.'],
  'dawn-turtle': ['shell', [.58, .54, .95], 'shell-spikes', 'bask', 'day', .56, 'Proganochelys · Late Triassic', 'An early turtle with neck and tail spikes. Its head could not retract into its shell.'],
  'spiral-nautilus': ['mollusk', [.32, .76, .76], 'ammonite', 'jet', 'any', .82, 'Dactylioceras · Early Jurassic', 'A ribbed, coiled shell identifies this ammonite, a relative rather than an ancestor of today’s nautiluses.'],
  'ancient-fin': ['fish', [.39, .55, 1.15], 'torpedo', 'glide', 'any', 1.04, 'Temnodontosaurus · Early Jurassic', 'A reptile, not a fish. This ichthyosaur has a streamlined body and conspicuously large eyes.'],
  'mossback': ['shell', [.72, .69, .88], 'tortoise', 'bask', 'day', .5, 'Hesperotestudo · Pleistocene', 'A heavy-domed North American fossil tortoise on the preserved grove trail.'],
  'dawn-squirrel': ['rodent', [.31, .46, .65], 'marmot', 'burrow', 'day', .98, 'Ground squirrel · Urocitellus', 'This reconstruction represents a ground-squirrel lineage, not a named fossil species.'],
  'petal-deer': ['hoof', [.4, .94, .81], 'petals', 'display', 'day', .91, 'Starbloom imagination', 'Its leafy antlers uncurl into a crown when it steps into the light.'],
  'starlit-hare': ['hare', [.4, .51, .7], 'constellation', 'dash', 'night', 1.49, 'Starbloom imagination', 'Points of light on its ears trace a constellation during each bounding run.'],
  'moon-fox': ['canid', [.36, .79, .81], 'three-tails', 'stalk', 'night', .94, 'Starbloom imagination', 'Three pale tails open like a fan just before it springs.'],
  'bloom-owl': ['bird', [.49, .54, .67], 'petals', 'soar', 'night', 1.1, 'Starbloom imagination', 'Its face is framed by petals that spread when it calls.'],
  'aurora-ibex': ['hoof', [.43, .87, .7], 'quartz', 'climb', 'night', .98, 'Starbloom imagination', 'A crown of prisms catches the light as it scrambles along the ridge.'],
  'crystal-hare': ['hare', [.45, .59, .64], 'quartz', 'bound', 'day', 1.25, 'Starbloom imagination', 'Faceted ears and a quartz ruff scatter sparks as it hops.'],
  'opal-otter': ['weasel', [.39, .39, .98], 'constellation', 'paddle', 'any', 1.25, 'Starbloom imagination', 'Its spotted tail trails little lights as it corkscrews along the shore.'],
  'dream-seal': ['paddler', [.66, .57, .96], 'wing-fins', 'paddle', 'any', .79, 'Starbloom imagination', 'Wide, scalloped fins drift like a cape between strokes.'],
  'lumen-ray': ['ray', [.96, .3, .97], 'constellation', 'glide', 'any', .67, 'Starbloom imagination', 'Its lit fin tips brighten in alternating waves.'],
  'star-turtle': ['shell', [.59, .55, .77], 'star-shell', 'paddle', 'any', .68, 'Starbloom imagination', 'A star-shaped ridge joins five bright plates along its shell.'],
  'celestial-stag': ['hoof', [.48, 1.13, 1.01], 'antlers', 'display', 'night', .74, 'Starbloom imagination', 'Its sweeping antlers carry glowing points that turn with its display.'],
  'aurora-phoenix': ['bird', [.43, .63, .79], 'phoenix', 'soar', 'any', 1.21, 'Starbloom imagination', 'Fan-shaped plumes stream behind it when it rises above the ridge.'],
  'tide-guardian': ['paddler', [.47, .56, .93], 'diplodocus', 'paddle', 'any', .59, 'Plesiosaurus · Early Jurassic', 'Four long flippers and a small head on a long neck identify this marine reptile.'],
  'woolly-rhino': ['rhino', [.65, .76, .98], 'spines', 'browse', 'day', .78, 'Woolly rhinoceros · Coelodonta antiquitatis', 'This extinct grazer likes the open steppe and keeps its own company rather than following the herd.'],
} satisfies Record<string, ProfileRow>;

export type LegacySpeciesId = keyof typeof residents;
export const originalProfile = (id: LegacySpeciesId) => profile(residents[id]);

// The last flags are egg-laying and rideable. Forage rewards are game treats, not natural diets.
type Addition = [id: string, name: string, body: BodyPlan, area: string, era: EraId, color: string, accent: string,
  food: string, size: number, rarity: Rarity, egg: boolean, ride: boolean, field: ProfileRow];
const additions: Addition[] = [
  ['stegosaurus', 'Stegosaurus', 'reptile', 'meadow', 'past', '#768057', '#b58260', 'clover', 1.83, 'common', true, true, ['armored', [.49, .83, 1.16], 'plates', 'browse', 'day', .66, 'Stegosaurus · Morrison Formation', 'Two staggered rows of tall plates sit above a small head and a tail tipped with four spikes.']],
  ['camptosaurus', 'Camptosaurus', 'reptile', 'meadow', 'past', '#837451', '#b7a57a', 'apple', 1.35, 'common', true, false, ['runner', [.43, 1.1, .83], 'beak', 'browse', 'day', .94, 'Camptosaurus · Morrison Formation', 'A blunt beak and weighty tail suit this beaked plant eater; it could move on two legs.']],
  ['allosaurus', 'Allosaurus', 'reptile', 'meadow', 'past', '#7b6d61', '#aa7960', 'seed', 1.95, 'rare', true, false, ['runner', [.55, 1.2, 1.1], 'brow-crests', 'stalk', 'twilight', .71, 'Allosaurus · Morrison Formation', 'Look for the short crests above its eyes, long tail and three-fingered hands.']],
  ['ankylosaurus', 'Ankylosaurus', 'reptile', 'forest', 'past', '#727a65', '#a4a487', 'mushroom', 1.85, 'common', true, true, ['armored', [.8, .57, 1.11], 'club', 'browse', 'day', .52, 'Ankylosaurus · Late Cretaceous', 'A broad, low body carries bony armor. Its heavy tail ends in a rounded club.']],
  ['edmontosaurus', 'Edmontosaurus', 'reptile', 'forest', 'past', '#857960', '#bca885', 'clover', 1.8, 'common', true, true, ['runner', [.48, 1.32, 1.15], 'duckbill', 'browse', 'day', .8, 'Edmontosaurus · Late Cretaceous', 'A broad duck bill and a long, muscular tail mark this large hadrosaur.']],
  ['pachycephalosaurus', 'Pachycephalosaurus', 'reptile', 'forest', 'past', '#847957', '#cbaf85', 'seed', 1.25, 'common', true, false, ['runner', [.36, 1.05, .76], 'dome', 'display', 'day', 1.06, 'Pachycephalosaurus · Late Cretaceous', 'The domed skull is well known; how the animal used it is still debated.']],
  ['cave-bear', 'Cave Bear', 'bear', 'mountains', 'past', '#78614b', '#ac967a', 'apple', 1.8, 'common', false, true, ['bear', [.74, .96, 1.12], 'cave-bear', 'burrow', 'twilight', .61, 'Cave bear · Ursus spelaeus', 'This stocky Ice Age bear had a steep forehead and spent time in caves.']],
  ['steppe-bison', 'Steppe Bison', 'deer', 'mountains', 'past', '#66564a', '#a9977c', 'clover', 1.74, 'common', false, true, ['hoof', [.71, .97, 1.02], 'bison', 'browse', 'day', .7, 'Steppe bison · Bison priscus', 'Wide horns and a heavy shoulder hump silhouette it against the open steppe.']],
  ['giant-deer', 'Giant Deer', 'deer', 'mountains', 'past', '#9b795f', '#d0b48b', 'apple', 1.76, 'common', false, true, ['hoof', [.43, 1.15, .94], 'palm-antlers', 'display', 'twilight', .68, 'Giant deer · Megaloceros giganteus', 'Huge palm-shaped antlers mark this extinct deer, which ranged well beyond Ireland.']],
  ['nothosaurus', 'Nothosaurus', 'reptile', 'coast', 'past', '#6b8277', '#b4b39a', 'kelp', 1.45, 'common', true, false, ['paddler', [.37, .42, 1.14], 'toothy', 'paddle', 'any', .87, 'Nothosaurus · Triassic', 'A long, narrow jaw with teeth and four limbs marks this nearshore reptile.']],
  ['tanystropheus', 'Tanystropheus', 'reptile', 'coast', 'past', '#728167', '#beaf83', 'kelp', 1.48, 'common', true, false, ['lizard', [.32, .66, .79], 'diplodocus', 'wade', 'day', .7, 'Tanystropheus · Middle Triassic', 'Its long, relatively stiff neck makes up much of the animal’s length.']],
  ['henodus', 'Henodus', 'reptile', 'coast', 'past', '#7a7061', '#b0a277', 'kelp', 1.06, 'common', true, false, ['shell', [.67, .35, .74], 'flat-shell', 'wade', 'day', .72, 'Henodus · Late Triassic', 'A wide, flat shell and square head made this placodont look deceptively turtle-like.']],
  ['belemnite', 'Belemnite', 'invertebrate', 'underwater', 'past', '#907c81', '#cda98c', 'nectar', .78, 'common', true, false, ['mollusk', [.32, .36, 1.06], 'cuttle', 'jet', 'any', 1.32, 'Passaloteuthis · Early Jurassic', 'Its internal guard left the familiar bullet-shaped fossil; the arms moved in short jets.']],
  ['leedsichthys', 'Leedsichthys', 'fish', 'underwater', 'past', '#748789', '#bdbeae', 'kelp', 2.12, 'common', true, false, ['fish', [.49, .69, 1.31], 'armor', 'glide', 'any', .56, 'Leedsichthys · Middle Jurassic', 'A giant bony filter feeder. Its full adult length remains uncertain.']],
  ['liopleurodon', 'Liopleurodon', 'reptile', 'underwater', 'past', '#5d7576', '#bcb7a1', 'kelp', 1.94, 'rare', false, false, ['paddler', [.57, .6, 1.02], 'toothy', 'paddle', 'any', .89, 'Liopleurodon · Middle Jurassic', 'Its broad skull, short neck and flippers separate this pliosaur from long-necked relatives.']],
  ['american-mastodon', 'American Mastodon', 'bear', 'grove', 'past', '#79624b', '#d8c29b', 'apple', 1.97, 'common', false, true, ['elephant', [.73, .81, 1.16], 'mastodon', 'browse', 'twilight', .65, 'American mastodon · Mammut americanum', 'Its lower head and long body differ from a mammoth’s high-domed silhouette.']],
  ['jeffersons-ground-sloth', 'Jefferson’s Ground Sloth', 'bear', 'grove', 'past', '#8a7663', '#bdac85', 'clover', 1.47, 'common', false, false, ['bear', [.58, 1.13, .81], 'sloth', 'display', 'day', .53, 'Jefferson’s ground sloth · Megalonyx jeffersonii', 'Heavy hind legs and long curved claws helped reach and pull down branches.']],
  ['dire-wolf', 'Dire Wolf', 'fox', 'grove', 'past', '#80766b', '#b2a397', 'berry', 1.42, 'common', false, false, ['canid', [.54, .89, .88], 'wolf', 'stalk', 'twilight', 1.03, 'Dire wolf · Aenocyon dirus', 'A broad skull and stocky frame set this extinct American canid apart.']],

  ['european-badger', 'European Badger', 'otter', 'meadow', 'present', '#626366', '#dbd6c8', 'mushroom', .97, 'common', false, false, ['weasel', [.44, .5, .9], 'stripe', 'burrow', 'night', .97, 'Meles meles', 'The black mask stripes stay visible as the badger snuffles for food.']],
  ['western-hedgehog', 'Western Hedgehog', 'squirrel', 'meadow', 'present', '#7a684c', '#b89e7f', 'berry', .74, 'common', false, false, ['rodent', [.45, .45, .58], 'spines', 'burrow', 'night', 1.08, 'Erinaceus europaeus', 'A nose pokes out from beneath the spines as it searches the leaf litter.']],
  ['barn-owl', 'Barn Owl', 'bird', 'meadow', 'present', '#ba9a6d', '#ede3cd', 'seed', .93, 'common', true, false, ['bird', [.38, .62, .53], 'heart-mask', 'soar', 'night', .76, 'Tyto alba', 'The heart-shaped face is easiest to see just as this quiet flyer turns.']],
  ['wild-boar', 'Wild Boar', 'horned', 'forest', 'present', '#6e5b4a', '#a39274', 'mushroom', 1.25, 'common', false, false, ['hoof', [.47, .7, .85], 'boar', 'burrow', 'twilight', .91, 'Sus scrofa', 'A long snout roots in the soil below a stiff ridge of bristles.']],
  ['pine-marten', 'Pine Marten', 'otter', 'forest', 'present', '#845d44', '#d4ac66', 'berry', .89, 'common', false, false, ['weasel', [.27, .37, .86], 'marten', 'climb', 'twilight', 1.28, 'Martes martes', 'A cream bib flashes as the marten bounds between roots and branches.']],
  ['spotted-woodpecker', 'Great Spotted Woodpecker', 'bird', 'forest', 'present', '#41454b', '#e2d8cc', 'seed', .72, 'common', true, false, ['bird', [.28, .5, .62], 'crest', 'peck', 'day', 1.62, 'Dendrocopos major', 'Look for pale shoulder patches, a red vent and the stiff tail it braces against bark.']],
  ['chamois', 'Chamois', 'deer', 'mountains', 'present', '#897154', '#ded4ba', 'clover', 1.15, 'common', false, false, ['hoof', [.34, .99, .75], 'chamois', 'climb', 'day', 1.32, 'Rupicapra rupicapra', 'The backward hooks on its short horns and its dark face stripes are distinctive.']],
  ['alpine-marmot', 'Alpine Marmot', 'squirrel', 'mountains', 'present', '#988674', '#c8af88', 'seed', .88, 'common', false, false, ['rodent', [.46, .56, .66], 'marmot', 'burrow', 'day', .73, 'Marmota marmota', 'Watch this stocky ground squirrel sit upright before it dives back for cover.']],
  ['bearded-vulture', 'Bearded Vulture', 'bird', 'mountains', 'present', '#676069', '#cf9a62', 'seed', 1.23, 'common', true, false, ['bird', [.38, .56, .81], 'vulture', 'soar', 'day', .69, 'Gypaetus barbatus', 'Long bent wings, a diamond-shaped tail and a dark beard mark its silhouette.']],
  ['atlantic-puffin', 'Atlantic Puffin', 'bird', 'coast', 'present', '#404451', '#eee7d9', 'seed', .82, 'common', true, false, ['bird', [.43, .56, .49], 'puffin', 'dive', 'day', 1.27, 'Fratercula arctica', 'A tall, colorful breeding bill and short wings stand out against the rocky shore.']],
  ['oystercatcher', 'Eurasian Oystercatcher', 'bird', 'coast', 'present', '#43434a', '#f3ece0', 'seed', .88, 'common', true, false, ['bird', [.28, .47, .73], 'probe', 'wade', 'day', 1.31, 'Haematopus ostralegus', 'It probes along the tide line with a long orange bill and pink legs.']],
  ['harbor-porpoise', 'Harbor Porpoise', 'fish', 'coast', 'present', '#74828a', '#bfc9c8', 'kelp', 1.14, 'common', false, false, ['paddler', [.39, .44, 1.15], 'porpoise', 'dive', 'any', 1.08, 'Phocoena phocoena', 'Look for the blunt face and small triangular fin as this porpoise surfaces.']],
  ['giant-pacific-octopus', 'Giant Pacific Octopus', 'invertebrate', 'underwater', 'present', '#a96a56', '#d39b87', 'kelp', 1.16, 'common', true, false, ['mollusk', [.6, .58, .64], 'octopus', 'jet', 'night', .73, 'Enteroctopus dofleini', 'The eight arms curl independently around a broad mantle and no external shell.']],
  ['leafy-seadragon', 'Leafy Seadragon', 'fish', 'underwater', 'present', '#8f9258', '#ccb166', 'kelp', .86, 'common', true, false, ['eel', [.25, .48, .61], 'kelp', 'glide', 'any', .67, 'Phycodurus eques', 'Leaflike lobes camouflage it; tiny fins, not the lobes, propel it.']],
  ['moon-jelly', 'Moon Jelly', 'invertebrate', 'underwater', 'present', '#a2aabd', '#e4c5d2', 'nectar', .85, 'common', true, false, ['jelly', [.65, .34, .65], 'four-rings', 'pulse', 'any', .82, 'Aurelia', 'Four rings show through the bell, which pulses to move the jelly slowly through the water.']],
  ['painted-lady', 'Painted Lady Butterfly', 'invertebrate', 'grove', 'present', '#a67b54', '#e5a261', 'nectar', .72, 'common', true, false, ['insect', [.15, .29, .43], 'butterfly', 'flutter', 'day', 1.31, 'Vanessa cardui', 'Mottled orange wings open over flowers on warm days.']],
  ['common-toad', 'Common Toad', 'frog', 'grove', 'present', '#8b7863', '#cdb494', 'mushroom', .79, 'common', true, false, ['frog', [.54, .36, .55], 'toad', 'burrow', 'night', .68, 'Bufo bufo', 'Warty skin and a squat body distinguish it from the smoother, longer-legged frogs.']],
  ['european-robin', 'European Robin', 'bird', 'grove', 'present', '#827759', '#d27d54', 'seed', .7, 'common', true, false, ['bird', [.35, .46, .46], 'robin', 'peck', 'day', 1.3, 'Erithacus rubecula', 'An orange face and breast stand out as it hops through the undergrowth.']],

  ['lantern-unicorn', 'Lantern Unicorn', 'deer', 'meadow', 'future', '#a5bec1', '#f3c880', 'nectar', 1.46, 'common', false, true, ['hoof', [.39, 1.07, .93], 'unicorn', 'display', 'night', .95, 'Starbloom imagination', 'Its spiral horn lights up whenever the unicorn dips into a bow.']],
  ['prism-moth', 'Prism Moth', 'invertebrate', 'meadow', 'future', '#a69abc', '#e5cced', 'nectar', 1.03, 'common', true, false, ['insect', [.22, .35, .63], 'moth', 'flutter', 'night', .91, 'Starbloom imagination', 'Long ribbon tails and faceted wings follow the moth in a slow spiral.']],
  ['kite-antelope', 'Kite Antelope', 'deer', 'meadow', 'future', '#c3a17a', '#e5ceda', 'clover', 1.26, 'common', false, true, ['hoof', [.33, 1.13, .78], 'kite', 'dash', 'day', 1.47, 'Starbloom imagination', 'Side sails unfold in a gust as this long-legged antelope bounds.']],
  ['moss-griffin', 'Moss Griffin', 'feline', 'forest', 'future', '#879b73', '#d8c777', 'berry', 1.34, 'common', true, false, ['cat', [.43, .81, .89], 'griffin', 'soar', 'twilight', 1.07, 'Starbloom imagination', 'A bird’s hooked beak and wings sit above a cat’s feet and tail.']],
  ['mirror-panther', 'Mirror Panther', 'feline', 'forest', 'future', '#595a7e', '#c9c2e2', 'mushroom', 1.28, 'common', false, false, ['cat', [.37, .67, .98], 'mirror', 'stalk', 'night', 1.15, 'Starbloom imagination', 'Reflective plates along its flanks break up its outline when it crouches.']],
  ['thunder-roc', 'Thunder Roc', 'bird', 'mountains', 'future', '#77789e', '#ead5a2', 'crystal', 1.78, 'common', true, false, ['bird', [.53, .68, .78], 'thunder', 'soar', 'day', .71, 'Starbloom imagination', 'Jagged primary feathers silhouette this storm rider in flight.']],
  ['shale-basilisk', 'Shale Basilisk', 'reptile', 'mountains', 'future', '#8e9b82', '#c3cbd2', 'crystal', 1.38, 'common', true, false, ['lizard', [.44, .52, .98], 'basilisk', 'climb', 'day', 1.14, 'Starbloom imagination', 'A hinged stone crest fans open as it bobs atop a rock.']],
  ['saltglass-hippocamp', 'Saltglass Hippocamp', 'fish', 'coast', 'future', '#84afb2', '#cbdcda', 'kelp', 1.25, 'common', false, false, ['eel', [.32, .76, .7], 'hippocamp', 'paddle', 'any', .93, 'Starbloom imagination', 'A small horse-like head leads a long curling tail through the shallows.']],
  ['sandglass-crab', 'Sandglass Crab', 'invertebrate', 'coast', 'future', '#b49378', '#efcf9b', 'seed', .86, 'common', true, false, ['crab', [.65, .44, .51], 'glass', 'scuttle', 'day', 1.31, 'Starbloom imagination', 'Sand shimmers inside one oversized, hourglass-shaped claw.']],
  ['nebula-squid', 'Nebula Squid', 'invertebrate', 'underwater', 'future', '#927da9', '#e6a8cd', 'nectar', 1.13, 'common', true, false, ['mollusk', [.38, .4, 1.1], 'nebula', 'jet', 'any', 1.16, 'Starbloom imagination', 'Two long tentacles sweep outward before it makes a quick jet.']],
  ['glass-leviathan', 'Glass Leviathan', 'fish', 'underwater', 'future', '#789db1', '#c7e8f1', 'kelp', 1.81, 'common', true, false, ['eel', [.38, .44, 1.29], 'leviathan', 'glide', 'any', .55, 'Starbloom imagination', 'Glass fins run along the curved spine of this slow reef swimmer.']],
  ['choir-jelly', 'Choir Jelly', 'invertebrate', 'underwater', 'future', '#a6a1cb', '#e3b8eb', 'nectar', .99, 'common', true, false, ['jelly', [.74, .48, .78], 'bells', 'pulse', 'any', .64, 'Starbloom imagination', 'Three smaller bells pulse around a hanging crown.']],
  ['ember-salamander', 'Ember Salamander', 'reptile', 'grove', 'future', '#63567a', '#e9a65f', 'mushroom', .78, 'common', true, false, ['lizard', [.31, .27, .88], 'salamander', 'bask', 'night', .84, 'Starbloom imagination', 'A trail of ember-colored gills glows at the edge of its favorite warm patch.']],
  ['pocket-dragon', 'Pocket Dragon', 'reptile', 'grove', 'future', '#9fa28b', '#ead0a1', 'apple', .96, 'common', true, false, ['lizard', [.36, .44, .76], 'dragon', 'flutter', 'day', 1.26, 'Starbloom imagination', 'Young-leaf wings and a tiny hooked tail make it more nimble than large fliers.']],
];

export const NEW_SPECIES = additions.map(([id, name, body, area, era, color, accent, favorite, size, rarity, egg, rideable, field]) =>
  ({ id, name, body, area, era, color, accent, favorite, size, rarity, egg, rideable, ...profile(field) }));
