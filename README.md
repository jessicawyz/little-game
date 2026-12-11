# Wildtime

A free, fully procedural 3D wildlife adventure. Begin as a curious little wisp in
Mammoth Valley, follow an Ice Age herd, and befriend 97 species across six areas
and three eras. Grow a sanctuary of Kindred companions at your own pace. No
account, paid AI service, or external models, textures, fonts or audio downloads.

## Play

Play [Wildtime online](https://jessicawyz.github.io/little-game/).
No installation is needed: open the link in a desktop browser with WebGL 2
support.

To run a local copy instead:

```sh
npm start
```

Open the address printed by Vite. On a fresh checkout, run `npm ci` first.
The server binds to all interfaces so remote development ports can be forwarded.

WASD / arrows move, Shift sneaks, and dragging orbits the camera. Click an animal
in the scene or in Nearby Wonders to see its portrait and approach it. Click
another animal to switch cards without closing the first. Move manually to
stop approaching. F gathers from nearby ripe patches, and E inspects the
nearest landmark or greets an animal. 1 opens the Wildex, 2 the Request Journal,
3 the Atlas, 4 / T the Time Stone, 5 decorates the Grove, P opens photo mode,
and Escape closes a panel.

Follow mammoth footprints to Meltwater Pool, spot a woolly rhinoceros on the
steppe, or take a side trail to Frost Hollow or Tundra Overlook. Inspected
landmarks appear in the Atlas. Animals move and change routines with the light
and weather even while a card is open.
Use **Record behavior** at close range to add a Wildex note without feeding or
playing. The Ice Age opening only applies to new trails; existing saves retain
their location and progress.

Treats, games and daily requests build friendship. **Play together** opens a
challenge based on that animal's habits: follow a mammoth trail, copy a
woodpecker's drumming, find a seadragon among the fronds, or match the flicker
of a lantern unicorn's horn. Firefly Chase and Echo Song are still available
on every card. All games share one friendship reward per animal per dawn.
Ripe forage is visible in the world: look for apple branches, clover leaves,
mushroom caps, kelp blades, flowers, berry clusters, seed heads, and crystals.

At seven hearts, larger companions let you ride; at ten, they are Kindred and
can settle in the Grove.
Two settled companions and a mossy nest make room for a family. Eggs and new
little ones arrive after two dawns, then grow for three. Settings includes rest
until dawn, sound, volume, quality, gentler motion, and trail export/import.

Explore three areas and become Kindred with one soul to encounter rare wildlife.
Legendaries require fifteen dawns, five Kindred, five areas and all three eras.
Five Kindred also unlock the Grand Gathering. No countdowns, combat, or drowning.

The Atlas labels Rootwild's fossil chapters, from Triassic shores and
Jurassic seas to Ice Age Eurasia and North America. The Wildex identifies the
real animals behind the stylized models. The chapters curate wildlife from
different sites and dates; fossil colors and some behaviors are imagined, and
game treats aren't a guide to real diets. For reconstructions, see the Natural
History Museum's [Dino Directory](https://www.nhm.ac.uk/discover/dino-directory.html)
and the San Diego Natural History Museum's [Fossil Field Guide](https://www.sdnhm.org/science/paleontology/resources/fossil-field-guide/).
Starbloom's future wildlife is intentionally mythical.

Trails autosave in browser storage every thirty active seconds and on travel.
Use **Save** for an immediate checkpoint; export a trail for a portable backup.
Photo mode captures the actual 3D view and lets you download the image.

## Automated verification

```sh
npx playwright install chromium
npm run check
```

Linux browser checks require Xvfb, xauth, Chromium libraries and WebGL 2.
`npm run check` runs all tests, including a real three-minute soak and a
fifteen-second headed Chromium performance sample. Results, performance renderer
details and screenshots are written under `test-results/`.
`node scripts/contact-sheets.mjs` groups screenshots for visual review.

Developer hooks exist only in development when explicitly opening `?test=1`.
Ordinary play does not expose them; `npm run build` eliminates their module
entirely. Production output is in `dist/`.

## Public hosting

`.github/workflows/deploy-pages.yml` builds and deploys the static game on each
push to `main`, or when manually dispatched. In repository **Settings → Pages**,
the source must be **GitHub Actions**. The build uses Node 22, installs the
lockfile, runs systems/content tests, checks TypeScript, builds with
`npm run build:pages`, and verifies that developer hooks are absent. Only `dist/`
is uploaded; no development server is exposed.

After deployment, the workflow opens the actual public URL in Chromium. It
checks that the bundled assets load without errors, the 3D world renders, and
movement, foraging, panels, travel and save/reload work. The workflow retains
screenshots under its `public-site-verification` artifact.

Do not use the default **Deploy from a branch** / Jekyll workflow for this
repository: it publishes unbuilt source instead of Vite's `dist/` output, leaving
references such as `/src/main.ts` that cannot load on Pages. Select **GitHub
Actions** as the Pages source, then run **Deploy Wildtime to GitHub Pages**.

The Pages build uses `/little-game/` for all assets. Local development and
ordinary builds still use `/`. `npm run check` also tests the Pages production
build in headed Chromium: assets, entry, movement, forage, panels, save/reload,
travel, and test-hook exclusion.

Saves belong to the browser and site address. A localhost or preview save will
not automatically appear on the public site; use Settings → Export trail and
Import trail to move it. Deployments do not sync saves between devices.
