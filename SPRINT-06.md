# Sprint 06 — Starquiver

Based on 94cce83. Only games/hellfire under glitchden-game-two and this record change. The [game](https://delicate-pond-8134.pixoraversal.workers.dev/games/hellfire/) keeps its URL.

## What changed

- oaths.js and constellation.css draw five skill roots and 100 path nodes with 20 diamond endpoints. North is steel, west archery, south wizard and east splits into shaman and necromancer. Drag, scroll, zoom or jump by school. Spend one point to learn and equip. Paths apply while their skill is equipped. Existing IDs, prerequisites, rank costs and save key are unchanged.
- act.js and scene.js add Starquiver to Volley’s Rite endpoint. Double damage on up to five primary targets remains. The 24-arrow burst adds a radial hit within 420 units. The burst uses area damage, not separate collision checks per shaft.
- index.html, act.js and constellation.css add eight equipped slots, slot filters, comparisons and a Stats button. Combat and the sheet share the same six calculations. The gear column measures the change from unarmed, weapon ranks apply across oaths and conditional bonuses appear separately.
- roads.js adds an illustrated route and forest, mountain, signpost, battlement and keep layers. The same fortress motif draws nearer on each journey. Navigation geometry and music are unchanged.

## Release candidate checks

Chrome via Playwright, isolated profiles, arcade card entry, 1366×820 desktop and 390×844 emulated touch. No physical device, manual full playthrough, screen reader audit or sustained frame rate benchmark.

- Fresh desktop took the sword and defended Emberwatch with assisted updates. Touch loaded a save generated on Sprint 05 after village defense, trade and allocation. The complete loaded object matched including inventory, equipped gear, gold, sold stock, skill, points, nodes and progress.
- Mouse drag and simulated touch swipe moved the graph. Exercised zoom, reset, school shortcuts, point spending, refund, unlock and reload. Keyboard I/T, Enter and Escape equipped Gravebow and Volley, retaining 270 reach and 24 damage after reload. Empty helm slot equipped Watch cap for 2 armor. Checked all six displayed totals against combat, including 34 hit before refund and 24 afterward and checks after leveling. Desktop bought and sold a staff.
- Assisted journey simulation used movement goals, healing, casts and combat ticks. Both profiles moved on the first road by mouse or tap and cast Nova, cleared four bosses, collected eight chests and reloaded at 64 kills with unique inventory. Reviewed screenshots of gear, graph, map, first road and staged 97% Kingsfall view. Audio analyzer measured nonzero output in every zone.
- Spent through the Volley Rite by UI. An eight-foe fixture took 627 damage on five and 209 on three with 24 arrow effects. Seeded 115 points, checked dependency gating, purchased all 100 passives and 15 skill ranks via UI handlers, cast all five skills and refunded exactly 115. No page exceptions in the progression runs.

## Release

Local checks passed. See the linked pull request for the merge revision, Cloudflare result and independent production checks after merge.
