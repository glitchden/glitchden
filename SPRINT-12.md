# Sprint 12 · Night Shift

Base 1c2575d40a41893f93bf77b5e31d909932dd53e6. The release record belongs on the pull request after production verification.

## Silent arcade

No soundtrack, media player or Web Audio creation was found on the homepage itself. Media playback is now disallowed on the index page. Ashen Oath's persistent score suspends on visibility loss and page exit and can resume on subsequent game input. Its stored settings are unchanged. The two new games share opt-in sound effects only.

## Neon Drift

Third-person arcade racer with a projected chase view, three circuits, two laps, six CPU opponents, manual or automatic throttle, corner drift, boost strips, guardrail and opponent contact, and best times per circuit. Use A/D or left/right, S or down for brake, W or up for manual gas, Space for drift and Shift for boost. Touch controls below the track.

## Cyber Ward

Three sectors, ten waves per campaign and escalating endless mode. Five towers, two tier-three choices each, first/strong/last targeting, 75% resale, EMP, field upgrades, healing units, armour and Titan escort drops. Wave checkpoints include economy, upgrades and targeting. Defeat ends that sector run. Select a lit socket and buy a tower, then select the tower again for upgrades. Arrow keys select sockets. Use 1–5 to buy, E to stun, F for speed and P to pause.

## Local verification

Run `node tests/night-shift.cjs glitchden-game-two` with playwright-core and Chrome installed. An optional second argument is the deployed base URL ending in a slash. Tests use isolated profiles.

- Chrome at 1366×820 and 390×844 with touch emulation. Both games launched through the homepage. Checked pointer and keyboard steering, pause/resume, actual socket selection, buying, upgrading, aiming, sending a wave, EMP, speed and reload. Wave one restored 201 credits, 20 life, level two and Strong aim.
- Automated game-loop assistance completed all circuits, exercised drift and boost and reloaded best times. Assisted tower strategy cleared waves 1–10 with 20, 20 and 16 lives respectively and started wave 11. Fixture checks exercised ten specialisations, damage, sale math and a breach/retry. These are regression checks, not human balance trials.
- No audio context or audio/video element on the homepage after discovery or after returning. A synthetic pagehide suspended the running game audio context and the next input resumed it. No speaker recording or independent reproduction of the reported sound source.
- Separate desktop smoke pass followed all eleven launch cards. No physical device testing. No changes to other game mechanics.
