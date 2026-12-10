# Wildtime — autonomous build record

## Source and scope

The checkout was empty. The user supplied specification sections 10 and 11 in
chat after `spec.md` was found missing. Those sections are the available source
of truth. Earlier sections were not supplied; area names, content, visuals and
tuning are original implementation choices, not claims about missing text.

## Build order

- [x] Establish project and every automated check before gameplay code.
- [ ] M1 — procedural 3D foundation, movement, camera, forage, feeding, hearts.
- [ ] M2 — wheel, play, friendship milestones, daily requests, Journal, Wildex.
- [ ] M3 — areas, eras, Time Stone, ancient wildlife, swimming and underwater.
- [ ] M4 — Grove decoration, Kindred, riding, lifecycle, rare wildlife.
- [ ] M5 — time, weather, seasons, photo, audio, persistence, Gathering, tuning.
- [ ] Full automated suite and direct screenshot review.

## Verification contract

`npm run check` runs strict typechecking, production build, unit tests, content
validation, a 60-day simulation, balance tests, a headed Chromium bot, every
area/era and UI screenshot, pixel checks, a real three-minute wandering soak,
and a real 15-second Medium-quality full-Grove/rain FPS measurement (minimum 30).
It also verifies that production bundles exclude the dev-only test hooks.
Browser console errors fail the run. Reports go to `test-results/`.

The test contract and all checks were written before any gameplay modules.
No gameplay implementation exists at this checkpoint; the tests are
intentionally red until implemented. Full-suite milestone acceptance is
cumulative, with no skipped checks or reduced thresholds.

## Known Issues

- Physical GPU availability on the remote host is not yet established. Record
  the actual Chromium renderer, not an assumed hardware configuration.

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
