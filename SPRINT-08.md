# Sprint 08 — Homepage art revision

Base 5790d8e. Changes inside glitchden-game-two are confined to script.js and four homepage WebPs under assets/arcade. No game, arcade lobby, navigation or Dark Legends animation changes.

- Cosmic Frontier keeps the launch and adds three ships using two detailed hulls from escorts.webp at different scales, with blue exhaust and warm rim lighting.
- Infernal Realms removes the sentries and reduces seven bats to two distant silhouettes. The dragon, lava and fire remain.
- Neon District uses new 2172×724 and 1056×352 plates in neon.webp and neon-small.webp. Pavement occupies roughly the bottom tenth. Three levels carry traffic of different sizes and speeds. The middle level runs in the opposite direction. Wheels rotate with travel distance.
- Wild & Untamed removes the butterflies and replaces flat birds with two articulated macaws from macaws.webp. The original assets/cinema/toucan.webp is drawn as three masked regions around shoulder pivots. Waterfalls remain. Foliage now samples intrinsic image coordinates to avoid a mismatched strip.

## Browser evidence before merge

Chrome through the arcade homepage. Inspected fixed-time comparisons of live Sprint 07 and local Sprint 08 at 1440×900 and 390×844 touch emulation. Local files Sprint08-1440.png and Sprint08-390.png put the original on the left. Sprint08-wings.png shows the toucan and macaws at 0.16, 0.48 and 0.80 seconds. Inspected hull lighting, wing poses, the clear ledge, and deck alignment. The Dark Legends PNG hashes matched at both widths at 0.80 seconds and the painter and mist code remain unchanged.

The canvas probe checked 14 wheel transforms on consecutive frames in each profile. Tire contact y stayed at 305, 367 and 476 in 1500×500 art coordinates. Far, middle and near car widths are 49, 106 and 236 with speeds 71, 147 and 341 units/s. Mobile foreground sample from 1.584 to 1.600 s moved from x 848.42 to 854.12 with rotation 0.898 to 1.180 radians.

Desktop keyboard and touch taps reached all five native section targets and highlighted the right cards. All 11 cards reached their games and displayed canvases on both profiles. No browser or HTTP errors reported. Wheel and touch scrolling reached both ends and returned to zero without reversal or persistent locking. One desktop wheel sample had no immediate movement. All six scenes moved. At 391×844 reduced motion the lobby transform and panorama frame pairs stayed fixed. All cabinets fit on 1440×900, 1280×720, 1024×600 and 768×1024.

Limitations include emulated touch, no physical phone, short motion samples and launch checks only for games. See the PR for production revision and live checks.
