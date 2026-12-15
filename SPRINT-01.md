# Sprint 01 — Cinematic Worlds

Implementation [2d2a41f](https://github.com/glitchden/glitchden/commit/2d2a41f8197cb4568206d0850ae15f46533cd2d8) based on d6b04f0. Local verification passed. [PR 1](https://github.com/glitchden/glitchden/pull/1) merged to main as [de88699](https://github.com/glitchden/glitchden/commit/de88699a63a82df5aa8a143843ee2eaf666ce37f). The merged tree matches the tested branch tree 68f5d47. Production remains unverified. GitHub returned no [checks](https://github.com/glitchden/glitchden/commit/de88699a63a82df5aa8a143843ee2eaf666ce37f/checks), statuses or deployment URL for this merge at the time of review. Confirm the matching build in [Cloudflare](https://dash.cloudflare.com/e2e0999c0b8cf0194abcfb88bb9b1739/workers/services/view/delicate-pond-8134/production) and repeat the browser checks on its public URL before marking live. The previous main Cloudflare check failed (build 2ca2b4a6-4e6e-40ba-81eb-a1264bf8f475). Cause unknown.

## World milestones

All paths below are relative to `glitchden-game-two/assets/cinema/`. Each row passed local desktop, mobile and reduced-motion portal checks. Production checks remain pending for each world.

|World|Background|Transparent layers|Implemented sequence|
|---|---|---|---|
|Cosmic Frontier|cosmic.webp|ship.webp|Launch and boost across a ringed planet and asteroid field|
|Infernal Realms|hell.webp|dragon.webp|Fire-breathing flyover and rising volcanic embers|
|Neon District|neon.webp|pink.webp, cyan.webp|Overtake in rain with wet-road reflections|
|Wild & Untamed|wild.webp|toucan.webp|Bird flight, foliage sway and waterfall spray|
|Dark Legends|legends.webp|samurai.webp|Samurai approach through mist and blossoms|

The renderer in script.js loads nearby layers, caps resolution and frame rate, and freezes scene time and scroll progress under reduced motion. The 623 × 414 backgrounds scale to cover the viewport, so large monitors may show softness. The actors use sprite motion, without articulated limbs or wings.

## Browser evidence

Local HTTP preview from glitchden-game-two/index.html in Chrome via Playwright. Desktop 1440 × 900 and touch emulation 390 × 844. At both sizes all five HQ clicks stayed on the page, selected the matching hash and highlighted the expected card. All scene images decoded. Repeated portal assertions at 391 × 844 with reduced motion. No page errors or local resource failures observed. External fonts were intentionally blocked. No physical device or full game playthrough testing.

|Card route|Desktop launch|Mobile launch|
|---|---|---|
|games/game-one/|Pass|Pass|
|games/game-two/|Pass|Pass|
|games/hellfire/|Pass|Pass|
|games/dungeon-dice/|Pass|Pass|
|games/neon-drift/|Pass|Pass|
|games/cyber-ward/|Pass|Pass|
|games/abyssal/|Pass|Pass|
|games/sky-siege/|Pass|Pass|
|games/dust-and-lead/|Pass|Pass|
|games/bladebound/|Pass|Pass|
|games/hollow-house/|Pass|Pass|

Each launch used the card, checked the resulting URL and recorded the game page title. 
