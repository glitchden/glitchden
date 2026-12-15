# Sprint 15 · Dungeon Dice and Abyssal

Both games retain their original arcade URLs. The starter versions had no saved campaigns. The new games use separate local progress records. The homepage, shared assets and nine other games are unchanged.

## Dungeon Dice
Three floors, nine rooms, branching encounters, three starting relics, merchants and bosses. Spend dice on strikes, wards and curses. Pairs and sevens reward planning around enemy intent. Resume a descent with its rolls intact or unlock Dread on victory. Encounter art lives in glitchden-game-two/games/dungeon-dice/{hound,mimic,seer,warden,weaver,dragon}.webp.

## Abyssal
Bring four pearls and a relic back to the bell. The reef teaches navigation, the wreck requires sonar locks and the furnace requires holding position. Refills repair the suit. Only returned cargo pays for permanent gear. Site panoramas live in glitchden-game-two/games/abyssal/{reef,wreck,vent}.webp.

## Local Chrome verification
Run `node tests/depths.cjs glitchden-game-two` with playwright-core and Chrome installed. An optional third argument is a deployed root URL ending in a slash. Tests use isolated browser storage.

- Desktop 1366×768 and emulated touch 390×844 with reduced motion on mobile. Entered through arcade cards, exercised dice actions and reload, diver controls, sonar, dash and pause.
- Assisted browser tests used seeded rolls and scripted decisions. All three starts cleared nine rooms in 35, 36 and 37 turns with five path choices and three shops each. Checked Dread, combos and defeat.
- Fixed-step assisted swimming completed three consecutive dives with no upgrades, returning 5, 4 and 5 pearls with 28, 12 and 5 seconds of air remaining. Checked refill, failure, retry and early return. Reload retained all sites and 14 pearls. Buying the tank left 10 pearls and 73 seconds capacity after reload.
- Separate desktop smoke pass launched all 11 arcade cards. No physical device, human balance playthrough or speaker verification. See the release PR for production evidence.

