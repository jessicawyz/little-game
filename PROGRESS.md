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
