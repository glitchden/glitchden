# Sprint 03 — Asteroid Hop · Galactic Odyssey

[Play](https://delicate-pond-8134.pixoraversal.workers.dev/games/game-one/) · [Issue 5 and post-merge release record](https://github.com/glitchden/glitchden/issues/5) · [Implementation bd32349](https://github.com/glitchden/glitchden/commit/bd323492e830b40fa8636319ec2fa9b189a8dd28)

Base 927ea5d. Site changes are confined to `glitchden-game-two/games/game-one/`. The arcade, other ten games and deployment settings are unchanged. The issue carries the final build and live verification so that logging the deployment does not trigger a new one.

## What changed

- 24 missions in four systems. Each system offers a lower-risk and higher-paying path that rejoin before the boss. Inspect any node for its briefing, requirements and rewards. Completions, first-time challenges and best scores persist. Replays pay 20% of run rewards, with the option to earn a missed one-time challenge.
- Rescue pods grant shields. Salvage routes require paired crates before banking. Surveys require riding moving relays. Timed escapes link gates. Four bosses use different relay orders, danger patterns and timing. Failure in the arena restores the encounter and pre-arena score. Unprotected falls on the approach reset the mission.
- Hand-authored sequences of reusable ten-jump sections in `campaign.js`. The fixed-step simulation in `flight.js` uses one surface coordinate for drawing, spawning and relative swept contact. Tiny Orbit starts grounded on a wide rock with three stable landings. Moving platforms carry the player. Jump input is buffered and brief late jumps are allowed.
- `art/odyssey.webp`, `pilot.webp`, `kit.webp`, `beasts.webp` and `sky0.webp` through `sky3.webp` provide the banner, eight astronaut poses, terrain, pickups, spacecraft, bosses and planetary backgrounds. The ten suit unlocks use palette variations. Motion reduction removes decorative movement and shortens transitions. Gameplay motion and warning indicators remain visible.
- Six permanent upgrades cover jumping, double jump, shield duration, crystal score, rescue drones and jetpack capacity/thrust. Temporary boosts and shields, live objectives, fuel, score, controls guide, pause, audio and mute are in the game.
- The original `asteroidHopSave` is left untouched. The first load maps legacy mission indices, unlocked routes, best scores, balances, upgrades and suits into `asteroidHopOdyssey` on the same origin. Storage failure displays a session-only warning. Saves do not sync across devices.

## Verification before merge

Chrome automation entered from the actual homepage via the Asteroid Hop card. Tests used isolated browser contexts and synthetic saves. No owner save was edited.

|Check|Result|
|---|---|
|Original Tiny Orbit|Legacy fixture reached the opening platform. The specific reported failure did not reproduce in that run. The old illustration and collision plane used different heights.|
|Deterministic route test|24/24 missions, 3,128 distinct pads including starts and exits, 24 bonus goals, zero retries. Base abilities, no jetpack. Input driver used the normal physics step.|
|Simulated pace|120–157 seconds per mission rounded, 3,199 seconds for all clears including both forks. Human pace and a tenfold increase in retention are unverified.|
|Collision checks|Standing spawn, underside rejection, edge departure, late and buffered jump, timed reset, recovery and upgrade effects passed.|
|Desktop 1440 × 900 and emulated touch 390 × 844|Keyboard and two simultaneous touch points landed the first jump on clean Mission 1 and migrated Mission 3. Checked landscape 844 × 390, pause/resume, save reload, purchase, suit and mute. Assisted migrated Mission 3 completed on both.|
|Chrome 1280 × 720, reduced motion|Tested locked nodes, both forks, reconnection, first jump on Mission 3 after clean progression, objective gating, fall reset, jet, first boss telegraph and encounter reset, replay payout, shop and hangar. All 24 clears, suits and upgrades persisted.|
|Performance|One-second opening samples counted 61 and 60 drawing-loop updates on desktop and touch emulation. The simulation steps at 120 Hz. No sustained GPU or physical phone benchmark.|
 
The progression suite accelerates physics with scripted inputs between browser interactions. It is not a human playthrough. Boss retry was explicitly exercised on the first boss. All four were cleared by the driver. Mute persistence was checked without listening to the sound mix. Art uses animated sprite frames, not individually rigged suits.

## Reproduce

Run `node tests/asteroid-hop/route-test.cjs` from the repository root with Node 22. For the two browser tests, make Playwright Core available to Node (tested with 1.52.0) and install Chrome. Serve `glitchden-game-two/` as the HTTP root. Run `node tests/asteroid-hop/smoke.cjs` and `node tests/asteroid-hop/progression.cjs` with the base URL including its trailing slash as their first argument. Screenshots are written to the current working directory.
