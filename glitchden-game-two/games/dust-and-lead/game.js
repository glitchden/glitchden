"use strict";
const gang = ["Copper Jack", "Velvet Rose", "Flint Crow", "The Undertaker"],
  tells = [
    "Wait for DRAW. Ignore any other word.",
    "Watch her tell. Match the lit card after DRAW.",
    "Two cards, in order. Repeats count.",
    "Remember three cards. They fade at the draw.",
  ],
  cards = ["Left", "Middle", "Right"],
  help =
    "Wait for DRAW. Space or Draw for Jack. Against the others, repeat the cards from left to right with A / S / D or the matching buttons. False starts cost a heart.";
let rival = -1,
  hp,
  wins,
  phase,
  until,
  pattern,
  idx,
  slow,
  streak,
  elapsed,
  limit,
  stamp,
  fast,
  tilt;
function home() {
  rival = -1;
  screen(
    "Wild & Untamed · Best $" + record.best,
    "Dust <em>&amp;<br>Lead</em>",
    "Four outlaws own the road to Mercy Creek. Win two exchanges against each. Three hearts to make it through town.",
    [
      ["start", "Ride into town", start],
      ["easy", "Relaxed timing", () => start(true)],
      [
        "how",
        "Rules",
        () =>
          screen("Mercy Creek", "The <em>draw</em>", help, [
            ["back", "Back", home],
          ]),
      ],
    ],
  );
}
function start(relax = false) {
  slow = relax === true;
  hp = 3;
  wins = streak = rival = 0;
  fast = Infinity;
  fresh();
  brief();
}
function brief() {
  phase = "intro";
  tilt = 0;
  pattern = [];
  screen(
    (slow ? "Relaxed" : "Standard") +
      " · Wanted · " +
      (rival + 1) +
      " / 4 · $" +
      (rival + 1) * 250,
    gang[rival],
    tells[rival] +
      " " +
      (rival
        ? "Use A / S / D or tap Left, Middle, Right."
        : "Tap Draw or press Space.") +
      " Two wins take the bounty.",
    [["ready", "Face off", round]],
  );
}
function round() {
  resume();
  phase = "wait";
  idx = 0;
  tilt = 0;
  pattern = Array.from({ length: rival }, () => Math.floor(Math.random() * 3));
  until = 1.7 + Math.random() * 1.75 + rival * 0.31;
  stamp = until * (0.32 + Math.random() * 0.38);
  elapsed = 0;
  for (let b of keys.children) b.hidden = (b.id === "draw") !== !rival;
  say(rival ? "Remember the cards" : "Wait for DRAW", 10);
  refresh();
}
function refresh() {
  hud(
    "♥ " + hp + (slow ? " · Relaxed" : " / 3"),
    gang[rival] + " · " + wins + "/2",
    "$" + score,
  );
}
function act(id) {
  if (!["draw", "left", "mid", "right"].includes(id) || phase === "result")
    return;
  if (phase === "wait") {
    settle(false, "Too soon");
    return;
  }
  if (phase !== "go") return;
  let expected = rival ? ["left", "mid", "right"][pattern[idx]] : "draw";
  if (id !== expected) {
    const names = { left: "Left", mid: "Middle", right: "Right", draw: "Draw" };
    settle(false, "Needed " + names[expected] + " · Got " + names[id]);
    return;
  }
  idx++;
  sparks(480, H * 0.55, "#ffd786", 26);
  tone(220, 0.09, 41, "triangle");
  if (idx >= pattern.length) settle(true, Math.round(elapsed * 1000) + " ms");
  else say("DRAW · " + (idx + 1) + " / " + rival, 10, true);
}
function settle(won, reason) {
  phase = "result";
  until = reason.startsWith("Needed") ? 1.8 : 1;
  tilt = won ? 1 : -1;
  if (won) {
    wins++;
    streak++;
    fast = Math.min(fast, elapsed);
    score += Math.round(
      (80 + 35 * streak + 120 * (1 - elapsed / limit)) * (slow ? 0.6 : 1),
    );
    if (wins === 2) score += 250 * (1 + rival);
  } else {
    hp--;
    streak = 0;
    tone(126, 0.35, 42);
  }
  say((won ? "Clean draw · " : "Lost heart · ") + reason, until, won);
  refresh();
}
function step(dt) {
  until -= dt;
  if (phase === "wait") {
    if (until < stamp && stamp > 0) {
      stamp = -1;
      say(["Dust…", "Flinch!", "Hold…", "Bluff!"][rival], 10);
      tone(130);
    }
    if (until <= 0) {
      phase = "go";
      elapsed = 0;
      limit = (slow ? 1.75 : 1) * [0.85, 1.02, 1.34, 1.57][rival];
      say("DRAW!", 10, true);
      tone(780, 0.21, 1100);
    }
  } else if (phase === "go") {
    elapsed += dt;
    if (elapsed >= limit) settle(false, "Too slow");
  } else if (phase === "result" && until <= 0) {
    if (hp <= 0)
      finish(
        false,
        "Boot <em>Hill</em>",
        gang[rival] + " held the street. " + tells[rival],
        () => start(slow),
      );
    else if (wins < 2) round();
    else if (rival === 3)
      finish(
        true,
        "Town <em>free</em>",
        "Four bounties collected. Your fastest clean draw took " +
          Math.round(1000 * fast) +
          " ms.",
        () => start(slow),
      );
    else
      screen(
        "Bounty paid · $" + score,
        "At the <em>saloon</em>",
        "Choose a fresh start or pocket an extra $300 before your next duel.",
        [
          ["rest", "Recover one heart", () => next(true)],
          ["cash", "Take $300", () => next(false)],
        ],
      );
  }
}
function next(heal) {
  if (heal) hp = Math.min(3, hp + 1);
  else score += 300;
  rival++;
  wins = 0;
  brief();
}
function paint() {
  if (rival > 0)
    rect(0, 0, W, H, ["", "#74343525", "#99320440", "#3e155660"][rival]);
  let x = playing ? 480 : H > 950 ? 480 : 690,
    y = playing ? 0.78 * H : H > 950 ? 0.5 * H : 0.9 * H,
    h = playing ? Math.min(560, 0.37 * H) : Math.min(570, 0.71 * H);
  if (!playing && H > 950) h = 0.4 * H;
  if (tilt === 1 && playing) x += Math.sin(until * 5) * 22;
  figure(
    rival < 0 ? 3 : rival,
    0,
    x,
    y,
    h + (reduced.matches ? 0 : Math.sin(t * 3) * 2),
  );
  if (!playing) return;
  if (!reduced.matches)
    for (let i = 0; i < 40; i++)
      oval(
        (t * 135 + 123 * i) % W,
        H * (0.7 + (i % 17) / 80),
        (i % 6) + 1,
        2,
        "#ffebbe88",
      );
  if (phase === "go") {
    rect(160, H * 0.265, 640, 8, "#280c18");
    rect(160, H * 0.265, 640 * (1 - elapsed / limit), 8, "#80ffda");
  }
  if (phase === "result" && tilt < 0) rect(0, 0, W, H, "#ad140734");
  if (rival && phase !== "result")
    pattern.forEach((v, i) => {
      let cx = 480 + (i - (rival - 1) * 0.5) * (H > 950 ? 229 : 177),
        cy = H * 0.326;
      let bw = H > 950 ? 213 : 160;
      rect(cx - bw / 2, cy - 31, bw, 62, i < idx ? "#126346" : "#2c1110");
      label(
        i < idx ? "✓" : rival === 3 && phase === "go" ? "?" : cards[v],
        cx,
        cy + 10,
        30,
        "#ffe098",
      );
    });
}
boot(
  {
    Space: "draw",
    KeyA: "left",
    KeyS: "mid",
    KeyD: "right",
    ArrowLeft: "left",
    ArrowDown: "mid",
    ArrowRight: "right",
  },
  [
    ["draw", "Draw"],
    ["left", "Left · A"],
    ["mid", "Middle · S"],
    ["right", "Right · D"],
  ],
);
