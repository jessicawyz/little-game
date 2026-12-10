## 10. Milestones (built back-to-back, fully automated — NO manual testing)

- M1 — 3D foundation: Grassland terrain, sky, lighting, wisp player, third-person camera, foraging, 5 procedural 3D animals with idle animations, feeding, heart meter.
- M2 — Relationships: interaction wheel, play mini-games, friendship milestones, daily requests + Request Journal, Wildex.
- M3 — The world: all areas, the Time Stone and eras, prehistoric animals, swimming and underwater.
- M4 — Home Grove: decorate mode, Kindred move-in, riding, baby animals, rare/legendary encounters.
- M5 — Polish: day/night, weather, seasons, photo mode, audio, save/load, Grand Gathering, performance tuning.

A milestone is complete only when `npm run check` passes in full. Then continue straight to the next milestone. Never stop to ask the user to test anything.

## 11. Autonomous Build & Test Loop

The user will NOT do any manual testing. All verification is automated and done by the agent.

### 11.1 The loop (for every task)

Read PROGRESS.md → implement → run `npm run check` → read results and screenshots → fix → re-run until everything passes → commit → update PROGRESS.md → next task.

### 11.2 Test hooks

In dev/test mode only, expose `window.__wildtime` with helpers: teleport(area, era), giveItem(id, qty), setHearts(animalId, n), advanceTime(hours/days), setWeather(type), getState(), and an FPS counter. These hooks must be excluded from normal play.

### 11.3 `npm run check` runs ALL of the following

1. Unit tests (Vitest): friendship maths, food reactions, request generation/completion/refresh, breeding conditions, egg hatching and baby growth, rare-animal unlock rules, save/load.
2. Content validator: every animal/food/request has all required fields and valid values; at least 40 species; every species has a working body plan; blocks human-related words (human, person, people, man, woman, village, house, road, car, etc.).
3. Simulation test (headless, no rendering): fast-forward 60 in-game days with a simulated player; confirm requests refresh daily, babies arrive and grow up, hearts stay within 0–10, no NaN/undefined values, Grove population cap holds.
4. Bot playthrough (Playwright): a scripted bot plays each milestone's features end to end — move, sneak, forage, feed (favourite/liked/disliked), play a mini-game, complete a request, reach Kindred, move an animal into the Grove, decorate, hatch/birth a baby, ride, time-travel, find a legendary, take a photo, save, reload and verify state. Fail on any console error or any failed step.
5. Visual check: screenshot every area × era, the Grove, the Wildex and each UI screen into /test-results/screenshots. Automatically fail if a screenshot is blank, all one colour, or the canvas is missing. The agent must also open and review the screenshots itself and fix anything that looks broken (missing animals, black scenes, overlapping UI, floating objects).
6. Soak test: the bot wanders randomly through all areas for 3 minutes; fail on errors, the player getting stuck, or steadily growing memory.
7. Performance test (headed Chromium with GPU): measure average FPS for 15 seconds in the busiest scene (Grove at population cap, rain). Fail if below 30 FPS on Medium quality; if it fails, optimise (instancing, LOD, fewer shadows) rather than lowering the threshold.
8. Balance check: the simulated player should reach Kindred with a common animal in about 3–5 in-game days and a legendary in about 15–25; adjust tuning values if not.

### 11.4 When stuck

- Never weaken, skip or delete a test to make it pass.
- If the same check fails 3 times, change approach (different technique, simplify the feature).
- If it still fails after 6 attempts, log it in PROGRESS.md under "Known Issues" with details, choose the simplest working fallback, and keep going. Do not stop to ask the user.

### 11.5 Finish

When all 5 milestones pass, write a final summary in PROGRESS.md (features built, test results, known issues) and tell the user the single command to play: `npm start`.
