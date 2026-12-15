# Sprint 13 · Lost Signals

Based on aa78673b5da2968cda131e178da1f58ace7f6ed7. The pull request records deployment and live smoke results after merge.

## Arcade

Centered the spotlight title, supporting text, and actions. Adjusted the desktop panorama so the lettering clears the visor. Preserved the header, featured shortcuts, native section links and game URLs. Updated the two catalog descriptions.

## Alien Run · Gem Raid

Move with arrows or A/D, jump twice with Space or W, hold J or X to fire. Reach the gate with six gems and defeat the guardian. Optional high caches heal and increase score. The five worlds introduce moving footholds and different attack patterns. Flags restore health and serve as checkpoints within a run. Cleared worlds, best scores and selected modules persist in browser storage.

## Hollow House

Find three keys, solve a bell sequence and light the chapel braziers across three floors. Move with arrows or WASD, or tap a destination. Shift runs, Space spends lantern light to stun a nearby Wraith, and M pauses on the map. Candles refill the lantern. Pages and chapters persist. Recover all pages to change the ending. Both games support touch controls and reuse the arcade's optional effects setting.

## Verification

With Chrome and playwright-core installed, run `node tests/lost-signals.cjs glitchden-game-two`. Append a public root URL with trailing slash to test the release instead. Use fresh browser contexts.

- Local Chrome checked horizontal centering and overflow at 2400, 1366, 1024, 390 and 360 CSS pixels wide. Reviewed screenshots including 2400×1296, 1366×768 and 390×844. All five featured previews fit both desktop screenshots.
- Homepage entry, keyboard and emulated touch movement, jump and double jump, firing, pause, lantern flare and map destination selection passed. All five featured jump/highlight targets passed. Separate desktop smoke followed all eleven arcade launch links.
- Assisted fixed-step input cleared five guardians with 16, 19, 20, 22 and 23 gems, then reloaded best scores. Route assistance collected all notes and solved all three floors with the Wraith active, reaching Remembered. Fixtures exercised the alternate ending, gate conditions, falls, checkpoint, wrong bell order, defeat and retry.
- Automated completion is not a human difficulty assessment. No physical touch devices or speaker output tested.
