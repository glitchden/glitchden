# Sprint 04 — Hellfire: Ashen Oath

[Play Act I](https://delicate-pond-8134.pixoraversal.workers.dev/games/hellfire/) · Base 6cfcaae

Only the Hellfire page and its two local scripts changed in the arcade. The game uses Canvas 2D, original drawn characters and scenery, and the existing Hellfire cover.

## First act

Take Oathkeeper, defend Emberwatch from three zombie waves, then use Travel to hunt wraiths in Thorn Cemetery and fiends in the Cinder Rift. The Ash Regent marks the ground before striking. Return to the village to heal and change gear. These are compact arenas linked by waystones.

Every two kills earn one point up to level 16. Invest up to three ranks per skill. The active skill can be switched freely. North improves swords and maces and unlocks Iron arc. West improves bows and unlocks Volley. South grants a freezing Nova. East splits into shaman lightning with healing and a summoned bone knight. Gear compares damage, attack rate, reach, armor and life as applicable. There are five weapon types and eight equipment slots including two rings.

The old game had no localStorage save. The new key is `glitchden.hellfire.act1`. Items, level progress, ranks, selected skill, zone unlocks and wave number persist locally. Reload restarts the wave at full health. Traveling resets the destination encounter. Drops are fixed and unique. No cloud sync.

## Chrome checks before release

Opened the game from its real arcade card in fresh isolated desktop (1366 × 820) and touch-emulated (390 × 844) contexts. No existing player profile was used.

- Cleared the intro, took the sword, used Space to pursue the first enemy on desktop and tapped the field on mobile. Cleared the village, returned to the hub and traveled through both unlocks.
- Spent earned points and cast all five abilities through the talent panel and skill button. Observed cleave, volley and chain damage, freeze and summoned companion. Reached the boss warning and defeated the Ash Regent.
- Collected 29 items, filled all eight slots, checked five distinct weapon types and verified that equipping the final plate raised armor and maximum health. Reload retained the initial talent and armor, and later the act clear.
- Used scripted simulation steps for combat, movement, potions and wave progression, plus direct equip calls for batch gear checks. The checks do not establish human difficulty, every build combination or physical phone performance.

The release PR records the final merge, Cloudflare version and public URL checks separately.
