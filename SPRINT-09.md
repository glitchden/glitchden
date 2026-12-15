# Sprint 09 — Hong Kong Lookout

From 90029c1. Neon District homepage only. The selected lower-left parked car and rising skyline composition is adapted from the 16:9 sketch to the existing 3:1 desktop panorama and a 2.7:1 phone crop. The original indigo street coupe is part of the static overlook artwork. Only the two directions of bridge traffic move. The canvas clips around the hood and follows the painted bridge slope. Tire rotation is proportional to distance traveled.

Files under glitchden-game-two include assets/arcade/neon.webp (2172×724), assets/arcade/neon-small.webp (1056×352), script.js and cinema.css. No card, lobby, game or other world art changes.

## Candidate checks

Isolated Chrome through the homepage, 1440×900 desktop and 390×844 emulated touch. Visually reviewed local Sprint09-1440.png and Sprint09-390.png showing 0 and 1.6 seconds. Pixel differences were confined to the bridge area, beginning at x 638 and spanning rows 322–341 on desktop, x 180 and rows 97–103 on mobile. No foreground wheel movement. Probed all 12 traffic wheel transforms over consecutive frames at both sizes. Contact followed the sloped lanes within one art unit and wheel angles tracked displacement.

Both profiles reached five native anchors with the expected highlights and all 11 game URLs with visible canvases. Both scrolled to the bottom and back without reversals or persistent locking. One desktop wheel sample showed no immediate movement. Reduced motion at 391×844 produced identical paired frames. No physical phone or full game playthrough. The original reference attachment was unavailable here, so the supplied description guided the new artwork. See the PR for live verification.
