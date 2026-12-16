# Sprint 17 · Arcade fixes and balance

Base e24e650. The homepage, links and save formats are unchanged. This release fixes six issues from the arcade audit and adds game-specific improvements.

## Regression checks

- Hellfire ignores P key repeats and closes only the pause dialog with a fresh P. Checked inventory isolation, first fight, evade, contracts, drops, crafting and respec. Scripted level 13 fixtures with sword, bow and staff cleared Mirror Glacier and Kingsfall on base difficulty.
- Abyssal tells divers how many pearls remain after early relic collection. Tested 0, 3 and 4 pearls. Dash shows its three-second cost. The AIR hint uses an estimated path to the next objective and bell, with a time buffer and nearby reachable refills. Currents and player detours can change the estimate.
- Dust & Lead retains standard or relaxed timing on replay after either outcome. It labels relaxed mode and reports expected and actual cards on mistakes.
- Sky Siege skips destroyed actors before movement and firing. Pulse preserves longer protection. The core and first flagship have stronger cues. Repeating each refit cleared all sectors with the same scripted pilot. Final sector times were 37 seconds for wing pods, 42 for accelerator and 66 for hull.
- Bladebound preserves longer immunity on dash and Moonfall. Sword school has a safe early, on-time and late parry drill. Tested all outcomes and entry to endless play.
- Alien Run lets players claim missed modules from the chart. Verified shield after reload. Hollow House labels map return explicitly and both ending branches were checked.
- Asteroid Hop launch was visible at 320×568 and 667×375. Legacy tests now target the game card independently of the rotating spotlight.

## Matched balance probes

| Game | Original | Candidate |
|---|---|---|
| Dungeon Dice | Mixed strategy cleared 60/60 normal and 60/60 Dread | 60/60 normal and 29/60 Dread. Only Dread gains escalating floor damage and a telegraphed guardian purge after every second turn. |
| Cyber Ward | Pulse alone without EMP cleared Rift with 20 lives | Burst now doubles damage. Pulse alone kept 20 lives on Relay and 14 on Foundry but lost on Rift wave 10. Mixed also lost there without EMP. With EMP, Pulse retained 6 lives on Rift and mixed retained 9. |
| Neon Drift | Steering alone won every race | Steering alone placed 1/2/2. Using drift and boost placed 1/1/1. Harbour remains the introductory circuit. |

## Reproduction

Run `node tests/arcade-regression.cjs glitchden-game-two` and `node tests/arcade-tuning.cjs glitchden-game-two` with Chrome and playwright-core. Optionally append a site root URL ending in a slash. The first script asserts targeted regressions in isolated desktop and touch profiles. The second logs comparative simulations. Mixed dice runs use seeds 1–20 for each path and mode. Alternate strategies use 1–5. Results measure these policies only.

Local validation includes separate launch and campaign suites. Browser actions, state fixtures and fixed-step assisted runs are distinct from human gameplay. No physical mobile hardware, speaker or cross-browser certification. Production evidence is recorded on the release PR.
