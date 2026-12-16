# Sprint 16 · Storm, dust and steel

The three arcade routes retain their themes. The homepage and the other eight games are unchanged. Shared files under glitchden-game-two/games are trials.js, trials.css and fighters16.webp. Existing night.js and night.css supply sound, storage and layout helpers. Scores and clears persist locally, active runs do not.

- sky-siege/ uses storm.webp and fleet.webp. Fly through three sectors with escorts, three flagships, pickups, a defensive pulse and two refits.
- dust-and-lead/ uses high.webp. Two exchanges per rival, four bounties, bluff cues, sequences and memory, heart or cash choices and relaxed timing.
- bladebound/ uses court.webp. Six waves including two oni fights, directional movement, timed parry and riposte, dash, Moonfall, blessings and an optional endless vigil.

## Verification

Run `node tests/trials.cjs glitchden-game-two` with Chrome and playwright-core installed. Append a deployed root URL with trailing slash to test production. Browser profiles are isolated.

Local Chrome tested arcade entry, keyboard and emulated touch at 1366×768 and 390×844 respectively, reduced motion on mobile. Tested early and successful draws, strike, flight steering and pulse through browser input. Checked pause and resume in flight and dojo. All games passed defeat, retry and record reload tests. Assisted fixed-step simulation won eight exchanges, reached wave seven via the endless choice, and cleared the three sectors in roughly 39, 36 and 37 simulated seconds with wing pods. Simulations use game state to choose actions. They do not measure human difficulty. Separate desktop smoke test launched all 11 arcade cards. Captured layouts at both test sizes and 844×390. Physical devices and speaker output unverified.

Production evidence belongs on the release PR.
