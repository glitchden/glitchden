# Sprint 02 — Living Worlds & Arcade Welcome

[Issue 2 and release record](https://github.com/glitchden/glitchden/issues/2) · [Public arcade](https://delicate-pond-8134.pixoraversal.workers.dev/)

Based on c9b6f81. [Implementation 0e5a323](https://github.com/glitchden/glitchden/commit/0e5a32330600fa84d108d113afb047dcb0984ed5) changes only the homepage, its styles, renderer and artwork. Game files are unchanged. The issue carries the post-merge build, Worker version and live verification so updating the release record does not trigger a second deployment.

## Scroll investigation

On the Sprint 01 homepage the first world content stayed at the same viewport position through a 240 px wheel step in both directions. Mobile scroll range grew from 7,688 to 7,730 px during traversal. No hard input lock or reversed scroll event was reproduced in Chrome. The sticky 155vh sections, translated canvas, snapping tile row, scripted smooth scrolling and delayed focus were removed. Native fragment links now select the world. Reserved image space keeps the page height stable.

|Local Chrome input|Down and up|Stalled steps|Reversed events|Pinned samples|
|---|---|---|---|---|
|1440 × 900 wheel|0 → 4758 → 0, 20 steps each way|0|0|0|
|390 × 844 emulated touch|0 → 4106 → 0, 11 swipes each way|0|0|0|

## Arcade and scenes

Five illustrated cabinets fit on the first screen at 1024 × 600, 1280 × 720 and 1440 × 900. The last cabinet ended at y = 523, 621 and 768 respectively. The 390 × 844 touch layout ended at 836. No horizontal document overflow at these sizes or at widths 320, 391 and 768.

Art lives in `glitchden-game-two/assets/arcade/`. Each panorama has a 2172 × 724 WebP and a 1056 × 352 variant named with the suffix `-small.webp`. Desktop shows the full frame. Narrow screens retain about 78% of the width. Covers use the game route slug plus `.webp`.

|World|Landscape and actors|Animation|
|---|---|---|
|Cosmic Frontier|cosmic.webp, capital.webp|Capital ship lift, engine glow, boost and departure|
|Infernal Realms|hell.webp, wyrm.webp, fire.webp|Perched dragon with shoulder and neck pivots, breathing, fire and volcanic sparks|
|Neon District|neon.webp, racer.webp|Two lane depths, moving cars, wet reflections and rain|
|Wild & Untamed|wild.webp, ../cinema/toucan.webp|Five waterfall zones, spray, foreground leaves and toucan flyby|
|Dark Legends|legends.webp, stride.webp|Eight walking poses, road contact shadow, mist and petals|

Static responsive images carry the landscape. An intersection observer limits transparent drawing to visible canvases. The animation clock stops in hidden tabs and responds to the system preference and lobby motion button. Motion is layered 2D artwork. The walk cycle is discrete and the bird glides with fixed wings.

## Preview checks

Chrome via Playwright on the local HTTP homepage, 15 December 2026. All five mouse and touch portal selections set the correct hash and highlighted the matching visible game. Lobby returns worked. For each scene the test counted changes in the renderer's elapsed time over about 900 ms. Desktop samples were 60, 60, 60, 58 and 59 updates/s in world order. Touch emulation returned 60 for all five. Reduced motion at 391 × 844 returned zero for all five. These are short software measurements, not physical device or GPU presentation benchmarks.

Each card opened its expected URL and rendered a canvas. The test clicked Start where supplied and clicked the canvas for the first two games. No page errors or local resource failures were logged. Gameplay beyond initial interaction was not tested.

|Game route|Desktop|Emulated touch|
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

## Production verification

[PR 3](https://github.com/glitchden/glitchden/pull/3) merged as [2fff506](https://github.com/glitchden/glitchden/commit/2fff50607173808461d49522f21984999dc57a8c). Its tree 294a3e1 matched the tested branch. Cloudflare [build 334be236-95b6-4f73-bace-10b011676d88](https://dash.cloudflare.com/e2e0999c0b8cf0194abcfb88bb9b1739/workers/services/view/delicate-pond-8134/production/builds/334be236-95b6-4f73-bace-10b011676d88) succeeded with Worker version `b6bbded9-a552-42f5-bb62-b6270963ba54`.

The public homepage matched the local SHA-256. Repeated the wheel and swipe traversals against the public URL with identical scroll results. All five portal/highlight checks and all eleven game launches passed at both viewport sizes. Offscreen scene clocks stopped on lobby return. The same short sampling on production gave 57–60 updates/s desktop, 59–61 on emulated touch and zero under reduced motion. The browser requested a missing favicon (HTTP 404). The follow-up adds the lobby icon at `glitchden-game-two/favicon.ico`. See issue 2 for the final rollout.
