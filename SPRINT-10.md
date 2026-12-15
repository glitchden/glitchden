# Sprint 10 — GlitchDen Flagship

Starting revision 685123e. The lobby now opens directly on Asteroid Hop with a play link, responsive original artwork and five world shortcuts. Find game supports title, genre and world, slash to open, Enter for first match and Escape to close. Cards and shortcuts remain native anchors. Games, saves and the accepted world artwork are unchanged.

## Delivery and budgets

The old mobile entry fetched five individual covers plus two offscreen panoramas and another cover before interaction. Desktop alone spent about 502 kB on those two panoramas. The new first view uses one responsive hero and one preview sheet. script.js handles navigation and discovery. Intersection observers import scenes.js and create canvases only for visible panoramas. Cards request covers at low priority on entry. No-JS markup retains art and launch links. Static art remains if the animation module fails. The motion toggle honors reduced motion and starts off on Save-Data. No new services or cache policy changes. Entry references use v=10. Revert the PR through GitHub for rollback.

Target medians for 1440×900 and 390×844: ≤300 decimal kB, ≤7 requests excluding favicon, initial JS <6 kB uncompressed, CLS <0.05, simulated mobile LCP <1 s, interaction proxy <50 ms and scroll frame p95 <16.7 ms. No world runtime on these initial views. Taller screens that actually show a panorama can load that scene. Target animation updates 60/s desktop and 30/s phone with offscreen pause and zero in reduced mode. Candidate passed. No claim of a 100× speedup.

## Reproduction

Use headless Chrome via Playwright. Three fresh contexts per case, cache disabled via CDP Network.setCacheDisabled. Desktop DPR 1 unthrottled. Phone emulation DPR 2 touch, 4× CPU slowdown, 110 ms latency, 500000 B/s down, 180000 B/s up. Inject buffered largest-contentful-paint and layout-shift observers before navigation. Read 250 ms after network idle, summing navigation and resource transferSize except favicon, and layout shifts without recent input. Trigger first portal click, time to two animation frames, wait 800 ms, then scroll 12 px per frame for 90 frames. Report median and p95 frame intervals. Click the Hellfire card, wait for its start button and read navigation DOMContentLoaded end. This measures document startup only. Jump timing is a lab proxy, not INP or readiness of downloaded artwork. Frame intervals are browser callbacks, not physical display measurements.

Matched local static server comparison, medians of 3, times in ms. Public baseline was also recorded before editing. Compare public results only with the public rerun in the PR.

|Metric|Local desktop old → new|Local mobile old → new|Public old desktop / mobile|
|---|---|---|---|
|LCP|68 → 80|944 → 556|244 / 1084|
|CLS|0.0005 → 0|0 → 0|0.0005 / 0|
|Initial kB|943.6 → 257.5|584.0 → 226.9|918.5 / 558.9|
|Requests|12 → 6|12 → 6|12 / 12|
|Load event|49.4 → 48|1427.1 → 700.4|171.7 / 1436.2|
|Jump proxy|5.4 → 7.9|11.7 → 13.7|5.1 / 12.1|
|Scroll median / p95|4.2 / 4.3 → 5.5 / 6|4.2 / 4.3 → 5.5 / 6|4.2 / 4.3 both|
|Hellfire DOM ready|42.6 → 36.8|553.5 → 621.3|86.5 / 482.6|

The local savings were strongest in initial bytes and mobile load. Local desktop LCP, jump and scroll intervals increased within budget. One candidate local desktop LCP sample reached 500 ms. Mobile game document timing increased locally and should be profiled independently. Follow up with per-game first-input readiness, asset decode and frame traces on physical phones before changing runtimes.

## Browser QA

- All five previews above fold at 1440×900, 1280×720, 1024×600 and 768×1024. Checked widths 320, 390 and 391. Studio screenshots baseline1440.jpg, baseline768.jpg, baseline390.jpg and final101440.jpg, final10768.jpg, final10390.jpg. Local benchmark driver bench10.cjs and raw JSON remain in the studio workspace.
- Desktop keyboard and mobile taps passed five hashes and highlights, back and forward, search by world and genre, empty results, Enter launch, hero link and all 11 card URLs with visible canvases. Local fallback smoke tested native links with JS disabled and with a failed cosmic image.
- Native wheel and simulated touch reached both ends with no reversals or lasting lock. One wheel sample had no immediate movement. Paired frames showed motion, bridge wheel contact and static reduced-motion scenes. No physical phone, sustained power test, screen reader audit or full game playthrough.
- See the linked PR for merge and Worker identifiers, public timings and matched-file verification after rollout.
