# Sprint 07 — Arcade motion

Based on d5ede035. Homepage script.js and style.css only. No game files, launch links, saves or routing changed.

## Scenes

- Lobby marquee bulbs chase above the titles. Staggered screen movement, glass sweeps, joysticks, buttons and a moving perspective grid use the existing cabinet footprint. An intersection observer pauses the lobby outside the viewport. The Motion control, visibility and reduced motion apply to both CSS and canvas.
- Cosmic Frontier adds five escort ships in two silhouettes at different depths.
- Infernal Realms adds breathing horned sentries planted on the ledge, a winged swarm, a current traced over the winding river and falling lava.
- Neon District keeps the existing car art. Its rims rotate independently inside circular masks. Tire radius, travel, contact shadows and reflections are tied to the same two horizontal road lanes. The background and overlay share the same mobile crop.
- Wild & Untamed adds flapping jungle birds, butterflies and accelerating water aligned with the painted falls.
- Dark Legends adds two opposing mist layers and 106 drifting leaves and petals.

## Local Chrome evidence

Playwright through the homepage. Desktop 1440×900 keyboard Enter and 390×844 emulated touch taps both reached all five section hashes and highlighted the correct game. All 11 cards on each profile reached the expected game URL and a visible canvas. No HTTP or script errors reported. All five cabinets ended within the viewport at 1440×900, 1280×720, 1024×600 and 768×1024. Also checked page width at 320×844.

Paired lobby screenshots and computed transforms showed movement. Each panorama had different before/after pixels at both sizes. Approximately 60 scene clock updates/s over 0.9 s samples. At 391×844 with reduced motion the lobby transform stayed fixed and each panorama had identical captures and zero elapsed change. Lobby CSS animations paused away from the lobby. Wheel and touch scrolling reached both ends and returned to zero with no reversed movement or pinned sections. One desktop wheel sample registered no immediate movement. No sustained lock.

The canvas probe recorded all four wheel transforms during actual rendering. Example near rear wheel in 1500×500 artwork units, with contact derived from hub height plus scaled tire radius. Divider y is about 415.

| Width | Scene seconds | Hub x | Angle radians | Contact y |
|---|---:|---:|---:|---:|
| 1440 | 0.363 | 250.05 | −1.340 | 459 |
| 1440 | 0.379 | 256.29 | −1.133 | 459 |
| 390 | 1.563 | 701.25 | 1.049 | 459 |
| 390 | 1.579 | 707.53 | 1.257 | 459 |

Far lane contact stayed at 384. The measured angle changes tracked horizontal displacement divided by radius. Frame pairs retained in the local studio workspace as Sprint07-1440.png and Sprint07-390.png. No physical phone, long-running GPU benchmark or full game playthrough. See the pull request for the post-merge Cloudflare revision and independent live checks.
