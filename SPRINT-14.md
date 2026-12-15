# Sprint 14 · Arcade spotlight

Base b8da6a1f2ae90f90897d645fa4113107c3068b55. Release details are recorded on the pull request after live checks.

The homepage features 11 new centered illustrations in assets/spotlight, each with desktop and phone WebP versions. The astronaut loads first. With motion enabled, the next image preloads after 6.5 seconds and the slide advances at 10 seconds once decoded. Previous and next wrap around and restart the timer. The counter tracks the displayed slide. The title, caption and Play link update together. Existing games and saves are unchanged.

Autoplay stops while the hero is offscreen, the tab is hidden, search is open, or a spotlight action has focus. Reduced motion and data saving start paused. Arrow keys work with focus in the carousel. Without JavaScript the initial art and links remain available.

## Browser checks

Run `node tests/spotlight.cjs glitchden-game-two` with Chrome and playwright-core installed. Add a root URL with trailing slash to check a deployed site. Set CAPTURE=1 for screenshots.

- The first transition at 2371 × 1264 took 10.02 seconds locally. Pausing held the second slide for another 10.3 seconds.
- Reviewed all 11 slides at 1366 × 768 and emulated 390 × 844, plus the opening artwork at 2400 × 1296. Desktop and touch checks matched the titles, images and play destinations, cycled forward and backward, tested keyboard and rapid input, and launched Neon Drift from the spotlight. Reduced motion requested one initial artwork per viewport.
- Checked a simulated image failure and JavaScript-disabled navigation. The previous regression suite passed, including the five world shortcuts. All 11 desktop catalog launches passed.
- No physical phone testing. Network and decode delays can extend the interval when the next file is unavailable.
