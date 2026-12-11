# Wildtime

A gentle, fully procedural 3D wildlife adventure. Become a curious little wisp,
befriend 46 species across six areas and three eras, and grow a sanctuary of
Kindred companions. No external models, textures, fonts or audio downloads.

## Play

The GitHub Pages deployment target is
[Wildtime online](https://jessicawyz.github.io/little-game/).
Once deployment succeeds, no installation is needed: open the link in a desktop
browser with WebGL 2 support.

To run a local copy instead:

```sh
npm start
```

Open the address printed by Vite. On a fresh checkout, run `npm ci` first.
The server binds to all interfaces so remote development ports can be forwarded.

WASD / arrows move, Shift sneaks, and dragging orbits the camera. Click an animal
or a nearby-soul card to approach. F gathers treats, E greets the nearest soul,
1 opens the Wildex, 2 the Request Journal, 3 the Atlas, 4 / T the Time Stone,
5 decorates the Grove, P opens photo mode, and Escape closes a panel.

Treats, games and daily requests build friendship. At seven hearts, larger
companions let you ride; at ten, they are Kindred and can settle in the Grove.
Two settled companions and a mossy nest make room for a family. Eggs and new
little ones arrive after two dawns, then grow for three. Settings includes rest
until dawn, sound, volume, quality, gentler motion, and trail export/import.

Explore three areas and become Kindred with one soul to encounter rare wildlife.
Legendaries require fifteen dawns, five Kindred, five areas and all three eras.
Five Kindred also unlock the Grand Gathering. No countdowns, combat, or drowning.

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
