# Wildtime — autonomous build record

## Source and scope

The checkout was empty. The user supplied specification sections 10 and 11 in
chat after `spec.md` was found missing. Those sections are the available source
of truth. Earlier sections were not supplied; area names, content, visuals and
tuning are original implementation choices, not claims about missing text.

## Build order

- [x] Establish project and every automated check before gameplay code.
- [x] M1 — procedural 3D foundation, movement, camera, forage, feeding, hearts.
- [x] M2 — wheel, play, friendship milestones, daily requests, Journal, Wildex.
- [x] M3 — areas, eras, Time Stone, ancient wildlife, swimming and underwater.
- [x] M4 — Grove decoration, Kindred, riding, lifecycle, rare wildlife.
- [x] M5 — time, weather, seasons, photo, audio, persistence, Gathering, tuning.
- [x] Full automated suite and direct screenshot review.

## Verification contract

`npm run check` runs strict typechecking, production build, unit tests, content
validation, a 60-day simulation, balance tests, a headed Chromium bot, every
area/era and UI screenshot, pixel checks, a real three-minute wandering soak,
and a real 15-second Medium-quality full-Grove/rain FPS measurement (minimum 30).
It also verifies that production bundles exclude the dev-only test hooks.
Browser console errors fail the run. Reports go to `test-results/`.

The test contract and all check categories were committed before any gameplay
modules (`a134c49`). Tests were initially red until the game was implemented.
Full-suite milestone acceptance is cumulative, with no skipped checks or
reduced thresholds. Additional checks were added as features were reviewed.

## Known Issues

- The remote host has no physical GPU. Headed Chromium uses its GPU process with
  ANGLE/Mesa llvmpipe (OpenGL 4.5 / WebGL 2). The unchanged 30 FPS requirement
  passes on this software graphics backend; physical-GPU hardware was not
  available for a separate measurement.
- Vite reports a non-fatal bundle-size warning: approximately 149 kB gzipped
  including the 3D engine. No external runtime assets are downloaded.

## Iteration log

- Harness checkpoint: established all test categories and explicit hook contract.
- Implemented all five feature groups on one shared, deterministic simulation.
  Milestones remain unaccepted until the complete cumulative suite passes.
- Initial typecheck caught a weather-literal typing issue; corrected the test.
- Initial browser movement failed under slow rendering. Measured Mesa llvmpipe
  at 17 FPS, batched scenery and wildlife, instanced flowers, added distant
  foliage LOD, removed MSAA and an unnecessary dynamic light.
- Full browser playthrough and the complete three-minute soak then reached
  their assertions. The run failed on three favicon 404 console errors; added
  a local wisp SVG favicon rather than suppressing those errors.
- Opened all 31 captured screens in six contact sheets. Fixed overlapping
  left-side HUD cards, foreground trees obscuring the legendary, colorful
  platform-dependent symbols, and the mini-game panel's initial framing.
- First complete acceptance pass: 13 unit/content/simulation/balance tests,
  both browser tests, all 34 screenshots, 180.857 seconds of soak (139 moves),
  and 34.48 FPS over 15.02 seconds with 12 Grove residents and rain.
  Production bundle hook-exclusion check passed.
- All five feature groups pass the cumulative suite. Final visual review
  prompted a real-image photo viewfinder and additional evidence for nesting,
  hatchlings, riding, moonlight, snow, mist, edge-path travel and season cycles.
  Re-run the entire suite before final acceptance; no checks are removed.
- Expanded full-suite pass at implementation commit `03616e9`: 14 systems tests,
  both browser tests, 40 screenshots, a 180.303-second soak with 138 moves,
  and 34.78 FPS (522 actual frames / 15.01 seconds). Busiest scene: 12 animals,
  rain, Medium, 23 draw calls and 34,248 triangles. No console errors.
- Re-opened all final screenshot contact sheets. The photo viewfinder is now
  correct. One last lifecycle staging improvement places eggs, cradles and
  hatchlings inside the decorated nest instead of a generic wildlife slot.
  Final acceptance remains pending the complete re-run for that change.

## Final summary — all five milestones accepted

Final implementation: `862a621f1525c663d48749fcac302d383f4b4109`.
The complete `npm run check` passed against this code. All five milestones are
accepted together against that complete, cumulative suite; no partial milestone
suite was substituted.

### Features built

- M1: lit, procedural low-poly landscapes, sky and atmospheric fog; animated
  wisp, third-person orbit camera, movement, sneaking, forage with persistent
  daily regrowth, six initial wildlife species, food reactions and ten hearts.
- M2: radial interaction shortcuts and detailed action panel, firefly chase
  and echo-song memory games, five bond levels, three daily wishes with
  rewards and midnight refresh, Request Journal and complete Wildex.
- M3: Dewdrop Meadow, Lanternwood, Sunstone Ridge, Opal Tide, the Sunken Garden
  and Home Grove; walkable edge paths and Atlas; Time Stone travel through
  Rootwild, Evergreen and Starbloom; 46 species across 14 tested body plans,
  ancient giants, rare and legendary unlocks, coastal swimming and a reef.
- M4: Kindred move-in, a 12-resident cap, five decoration types and a 25-patch
  placement grid, removal, riding/dismounting, nests, eggs and mammal arrivals
  after two dawns, baby growth after three, and return-to-the-wild controls.
- M5: day/night lighting, four weather states, four seven-day seasons, rest,
  scene photo preview/capture/download, a 24-memory journal, generated audio,
  volume and motion/quality settings, validated save/load, autosave, portable
  trail import/export and the Grand Gathering. Instancing, mesh batching,
  distant foliage LOD, shared resources and disposal keep rendering bounded.

### Final automated evidence

| Check | Result |
|---|---|
| Strict TypeScript and production build | Passed |
| Vitest | 14 tests passed |
| Content | 46 unique species; all body plans construct finite 3D geometry; food/request schema and forbidden-vocabulary checks pass |
| Headless simulation | 60 days; fresh daily requests, births/hatching/growth, finite state, bounded hearts and Grove capacity, save round-trips |
| Balance | Common Kindred: 4 days; legendary Kindred: 20 days |
| Browser bot | Both tests pass; complete M1–M5 journey and ordinary-play hook exclusion |
| Visual checks | 40 screenshots; every area × era, every panel, both games, nesting/hatching, riding, night/weather, full Grove; no missing canvas or blank/uniform frames |
| Direct visual review | Opened all screen contact sheets and the final full-size nesting, hatchling and full-Grove images; corrected issues before acceptance |
| Soak | 180.355 real seconds, 139 seeded-random movement steps across all six areas and three eras; no stuck movement or console errors |
| Memory | First/last ten-sample heap medians: 39.63 / 45.06 MB; bounded and not steadily increasing |
| Performance | 35.60 average FPS; 534 real frames / 15.002 seconds; headed Chromium, Medium, 12 residents and rain |
| Render resources | 23 draw calls; 34,248 triangles; 20 geometries; zero texture downloads |
| Production isolation | Dev-only test module excluded from built bundles |

Artifacts are in `test-results/check.json`, `test-results/performance.json`,
`test-results/screenshots/`, and Playwright's HTML report. Reports are generated
artifacts, intentionally excluded from Git. The source, lockfile, harness,
supplied specification and this evidence record are committed.

No known blocking gameplay or test failures remain. Environment and bundle-size
limitations are recorded above. No manual user testing is required.

Play with **`npm start`**.

## GitHub Pages deployment

- User approved GitHub Pages and public repository visibility. Repository was
  confirmed public before any deployment writes.
- Added a Pages-only Vite build mode using `/little-game/`, leaving local
  development and ordinary production builds at `/`.
- Added a main-push/manual-dispatch workflow: Node 22, locked dependencies,
  systems/content tests, TypeScript, static production build, developer-hook
  exclusion, official Pages artifact upload and OIDC deployment.
- Extended `npm run check` with a headed production browser test at the actual
  Pages prefix. Verifies all asset paths and responses, favicon, no hooks even
  with `?test=1`, game entry, movement, forage, Wildex, exact saved-state restore,
  Atlas travel and a reviewed screenshot.
- Full regression suite passed: 14 systems tests, both original browser tests,
  180.779-second soak with 139 moves, 35.14 FPS, production hook exclusion,
  and the new Pages production test. One initial run competed with the
  previously opened automated preview browser and failed FPS; closed that
  preview and re-ran the unchanged complete suite successfully.
- Deployment blocker: `POST /repos/jessicawyz/little-game/pages` with
  `build_type=workflow` returned HTTP 403, "Resource not accessible by
  integration". Repository administrator status does not grant this
  integration Pages-administration permission. No credentials or permission
  restrictions were bypassed.
- Expected URL after successful setup: `https://jessicawyz.github.io/little-game/`.
  This URL is not yet live.
- Deployment changes were committed and pushed to `origin/main` at `6274978`.
  The published Actions run
  `https://github.com/jessicawyz/little-game/actions/runs/48692319412`
  passed dependency installation, 14 tests, production build, hook exclusion
  and artifact upload. Deployment failed at Configure GitHub Pages because the
  repository has no Pages site (404). This confirms the remaining blocker is
  account-owner Pages setup, not the game or asset build.
- Required owner action: open repository Settings → Pages → Build and deployment
  → Source, select **GitHub Actions**. Then run the **Deploy Wildtime to GitHub
  Pages** workflow from Actions, or request a retry here after enabling Pages.
- Public-site browser verification is blocked until that setup is complete.
  No public deployment or successful public URL verification is claimed.

### Published-site 404 diagnosis and recovery

- Pages was subsequently enabled, but the default dynamic Jekyll run
  `48692513970` deployed the repository root instead of the Vite artifact.
  Downloaded its actual `github-pages` artifact and inspected `index.html`:
  it still referenced `/src/main.ts` and `/wisp.svg`, explaining the missing
  resources and unplayable site. No gameplay or Vite-base defect was found.
- Dispatched the existing **Deploy Wildtime to GitHub Pages** workflow.
  Run `48692976669` passed build, tests, upload and deployment on
  `4596e18210db3e99d4d8acd21cdb1f3a6bf1e253`. Pages now reports a built site
  with `build_type=workflow`.
- This remote host cannot resolve `jessicawyz.github.io`; the browser and HTTP
  client both fail before obtaining an HTTP response. Rather than claim live
  verification from a local preview, added a post-deployment GitHub-runner
  Chromium check against the actual deployment URL.
- That verification reuses the production smoke test, disables its local
  preview server when a deployed URL is supplied, checks bundled asset paths,
  resource/console failures, actual rendered canvas pixels, movement, forage,
  panels, save/reload and travel, then retains a screenshot artifact.
  An empty deployed-URL variable fails explicitly instead of using localhost.
- Local Pages production build, hook exclusion and enhanced smoke test pass.
  Public-runner verification and final full-suite re-run remain pending.
- Full local `npm run check` passed with the enhanced deployment test.
  Public run `48693985617` then loaded the actual compiled game and assets,
  but exposed a fixed-delay test race: the first movement key was released
  after 600 ms before a slow headed runner produced a movement frame.
  Retained the movement assertion and replaced the fixed delay with a bounded
  poll of a real Save-button checkpoint while holding the movement key.
  This still fails if the player does not move; no developer hooks are used.
- Recovery complete: run
  `https://github.com/jessicawyz/little-game/actions/runs/48694357333`
  passed all three jobs (**build**, **deploy**, **verify**) on
  `9b3126b88d87cd5b5f4ba3c10b4c8e9b6caab456`.
- The verification job used
  `WILDTIME_PAGES_URL=https://jessicawyz.github.io/little-game/`, not a local
  preview. Chromium loaded all required resources without console/request
  errors, entered the meadow, moved via the keyboard, gathered treats, opened
  the Wildex, saved/restored the exact trail, and traveled to Opal Tide.
  Production developer hooks remained absent and both screenshot and WebGL
  canvas pixel-variation assertions passed.
- Downloaded and opened the successful `public-site-verification` artifact's
  screenshot: the live Opal Tide scene, wildlife, wisp and HUD render correctly.
- Final local full `npm run check` also passed: 14 systems tests, full bot,
  180.789-second soak with 139 moves, 35.05 FPS, hook exclusion and enhanced
  production smoke test. No gameplay changes were required for this recovery.
- Public play URL, now verified:
  **https://jessicawyz.github.io/little-game/**.
  The earlier setup and live-verification blockers in this log are resolved.
