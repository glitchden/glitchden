"use strict";
const help =
  "Drag anywhere or use WASD / arrows. Auto-fire is always on. Hold Shift for a tight volley and precise steering. Space clears hostile fire. Catch green repairs and gold pulse cells.";
let p,
  level,
  wave,
  next,
  targets,
  bolts,
  drops,
  chain,
  chainTime,
  drag,
  phase,
  clock;
const zones = ["Crosswinds", "Thunderhead", "Eye of night"],
  chiefs = ["Kestrel", "Iron Manta", "Storm Crown"];
function home() {
  p = null;
  screen(
    "Wild & Untamed · best " + record.best,
    "Sky <em>Siege</em>",
    "Break three blockades above the storm. Outfly the escorts, bring down their flagships and refit between sectors.",
    [
      ["start", "Take flight", start],
      [
        "how",
        "Flight manual",
        () =>
          screen("Controls", "Pilot <em>brief</em>", help, [
            ["back", "Back", home],
          ]),
      ],
    ],
  );
}
function start() {
  p = {
    x: 240,
    y: 589,
    hp: 5,
    max: 5,
    cd: 0,
    shield: 2,
    pulse: 2,
    guns: 0,
    rate: 0,
  };
  level = 0;
  fresh();
  sector();
}
function sector() {
  targets = [];
  bolts = [];
  drops = [];
  next = 1.5;
  wave = clock = chain = chainTime = 0;
  phase = "raid";
  drag = null;
  p.x = 240;
  p.y = 590;
  p.shield = 2;
  resume();
  say(zones[level] + "\nDrag to fly · guard cyan core", 1.5);
}
function upgrade() {
  if (level === 2) {
    finish(
      true,
      "Clear <em>skies</em>",
      "Storm Crown has fallen. All three corridors are open.",
    );
    return;
  }
  screen(
    "Hangar · " + score + " pts",
    "Refit",
    chiefs[level] + " down. Take one upgrade into " + zones[level + 1] + ".",
    [
      [
        "wing",
        "Wing pods · extra spread",
        () => {
          p.guns++;
          advance();
        },
      ],
      [
        "engine",
        "Accelerator · faster fire",
        () => {
          p.rate++;
          advance();
        },
      ],
      [
        "armor",
        "Hull · +2 max, repair and longer shield",
        () => {
          p.max += 2;
          p.hp = p.max;
          advance();
        },
      ],
    ],
  );
}
function advance() {
  level++;
  p.hp = Math.min(p.max, p.hp + 1);
  p.pulse++;
  sector();
}
function act(id) {
  if (id === "pulse" && p.pulse) {
    p.pulse--;
    p.shield = Math.max(p.shield, 1.6);
    bolts = bolts.filter((b) => !b.bad);
    for (let a of targets) a.hp -= a.boss ? 12 : 3;
    tone(730, 0.4, 70);
    sparks(p.x, p.y, "#7fffff", 40);
    say("Pulse", 0.5);
  }
}
function point(e) {
  let r = canvas.getBoundingClientRect();
  drag = {
    id: e.pointerId,
    x: (((e.clientX - r.left) * canvas.width) / r.width - ox) / scale,
    y: (((e.clientY - r.top) * canvas.height) / r.height - oy) / scale - 42,
  };
}
canvas.onpointerdown = (e) => {
  if (playing) {
    canvas.setPointerCapture(e.pointerId);
    point(e);
  }
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) point(e);
};
canvas.onlostpointercapture = () => (drag = null);
function spawn() {
  if (wave === 4 + level) {
    phase = "boss";
    let hp = 94 + level * 50;
    targets.push({
      x: 240,
      y: -65,
      boss: true,
      hp,
      max: hp,
      time: 0,
      cd: 2,
      volley: 0,
    });
    say(
      level === 0
        ? "Flagship · Kestrel\nDodge the fan or pulse"
        : chiefs[level],
      1.6,
    );
    return;
  }
  let count = 4 + (wave % 3);
  for (let i = 0; i < count; i++) {
    let x = ((i + 1) * 480) / (count + 1),
      kind = (i + wave + level) % 3;
    targets.push({
      x,
      base: x,
      y: -30 - 40 * Math.abs(i - count / 2),
      kind,
      time: 0,
      cd: 1.3 + i * 0.23,
      hp: [3, 5, 2][kind],
    });
  }
  wave++;
  next = 4.6 - level * 0.28;
}
function hurt() {
  if (p.shield > 0) return;
  p.hp--;
  chain = 0;
  p.shield = 1.45 + (p.max - 5) * 0.35;
  tone(150, 0.25, 40, "triangle");
  sparks(p.x, p.y, "#f85");
}
function step(dt) {
  clock += dt;
  p.shield -= dt;
  p.cd -= dt;
  if ((chainTime -= dt) < 0) chain = 0;
  let focus = held.has("focus"),
    dx = +held.has("right") - held.has("left"),
    dy = +held.has("down") - held.has("up");
  if (drag && !canvas.hasPointerCapture(drag.id)) drag = null;
  if (drag) {
    dx = drag.x - p.x;
    dy = drag.y - p.y;
  }
  let speed = Math.min(
    ((focus ? 167 : 336) * dt) / Math.max(1, Math.hypot(dx, dy)),
    drag ? 1 : 10,
  );
  p.x = clamp(p.x + dx * speed, 20, 460);
  p.y = clamp(p.y + dy * speed, 80, 658);
  if (p.cd <= 0) {
    p.cd = 0.135 / (1 + 0.8 * p.rate);
    for (let i = -1 - p.guns; i <= 1 + p.guns; i++) {
      if (!i) continue;
      bolts.push({
        x: p.x + i * 7,
        y: p.y - 15,
        u: i * (focus ? 3 : 34),
        v: -650,
      });
    }
  }
  if (phase === "raid" && (next -= dt) <= 0) spawn();
  for (let a of targets) {
    if (a.hp <= 0) continue;
    a.time += dt;
    if (a.boss) {
      a.x =
        240 +
        (level === 1 ? 112 : 143) *
          Math.sin(a.time * (level === 1 ? 1.61 : 1.28));
      a.y = Math.min(
        135 + (level === 2 ? 69 : 17) * Math.cos(a.time * 2),
        a.y + dt * 122,
      );
    } else {
      a.y += dt * ([112, 90, 151][a.kind] + 11 * level);
      a.x = a.base + Math.sin(a.time * (a.kind + 1) * 1.75) * 48;
    }
    if ((a.cd -= dt) <= 0 && a.y > 20 && a.y < 626) {
      let n = a.boss
        ? a.volley++ % 2
          ? 2 + level
          : 4 + level
        : a.kind === 1
          ? 1
          : 0;
      let dir = Math.atan2(p.y - a.y, p.x - a.x);
      if (a.boss && a.volley % 2) dir = Math.PI / 2 + 0.24 * Math.sin(a.time);
      for (let i = -n; i <= n; i++) {
        let rad = dir + i * (a.boss ? 0.245 : 0.31),
          v = 152 + level * 25 + (a.boss && a.hp < a.max / 2 ? 35 : 0);
        bolts.push({
          x: a.x,
          y: a.y + 8,
          u: Math.cos(rad) * v,
          v: Math.sin(rad) * v,
          bad: true,
        });
      }
      if (a.boss && level === 1 && a.volley % 2 === 0) {
        for (let s of [-1, 1])
          for (let j = -1; j <= 1; j++)
            bolts.push({
              x: a.x + s * 58,
              y: a.y,
              u: j * 54,
              v: 274,
              bad: true,
            });
      }
      if (a.boss && level === 2 && a.volley % 3 === 0) {
        for (let j = 0; j < 18; j++) {
          let r = (j * tau) / 18 + a.time;
          bolts.push({
            x: a.x,
            y: a.y,
            u: 145 * Math.cos(r),
            v: 145 * Math.sin(r),
            bad: true,
          });
        }
      }
      a.cd = a.boss ? 1.12 - 0.13 * level : 2.2;
    }
    if (Math.hypot(a.x - p.x, a.y - p.y) < (a.boss ? 58 : 26)) hurt();
  }
  for (let b of bolts) {
    b.x += b.u * dt;
    b.y += b.v * dt;
    if (b.bad) {
      if (Math.hypot(b.x - p.x, b.y - p.y) < 12) {
        hurt();
        b.dead = true;
      }
    } else
      for (let a of targets)
        if (
          a.hp > 0 &&
          Math.hypot((a.x - b.x) * 0.8, a.y - b.y) < (a.boss ? 43 : 18)
        ) {
          a.hp--;
          a.hit = 0.055;
          b.dead = true;
          break;
        }
  }
  bolts = bolts.filter(
    (b) => !b.dead && b.y > -10 && b.y < 770 && b.x > -10 && b.x < 490,
  );
  for (let a of targets) {
    a.hit -= dt;
    if (a.hp <= 0) {
      chain = Math.min(6, chain + 1);
      chainTime = 2.7;
      score += a.boss ? 1500 : 100 * chain;
      sparks(a.x, a.y, "#ffbc59");
      tone(110, 0.14, 36, "triangle");
      if (a.boss) phase = "won";
      else if (a.kind === 1) drops.push({ x: a.x, y: a.y, repair: wave % 2 });
    }
  }
  targets = targets.filter((a) => a.hp > 0 && a.y < 790);
  for (let d of drops) {
    d.y += dt * 142;
    if (Math.hypot(d.x - p.x, d.y - p.y) < 34) {
      d.y = 900;
      if (d.repair) p.hp = Math.min(p.max, p.hp + 1);
      else p.pulse++;
      score += 60;
      tone(450, 0.12, 880);
    }
  }
  drops = drops.filter((d) => d.y < 780);
  hud(
    "Hull " + p.hp + "/" + p.max,
    score + " ×" + Math.max(1, chain),
    "Zone " + (level + 1) + "/3",
  );
  $("pulse").textContent = "Pulse · " + p.pulse;
  if (p.hp <= 0)
    finish(
      false,
      "Mayday",
      "Lost over " +
        zones[level] +
        ". Watch the bright dot at the center of your fighter. That is your vulnerable core.",
    );
  else if (phase === "won") upgrade();
}
function jet(x, y, r, foe, k = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, foe ? -r : r);
  let c = foe ? ["#ff5446", "#ffac38", "#f25ba8"][k] : "#52efff";
  if (atlas.naturalWidth) {
    let i = foe ? k + 1 : 0,
      w = atlas.width / 2,
      h = atlas.height / 2;
    for (let sign of [-1, 1]) {
      let ex = sign * (foe ? 9 : 5),
        ey = foe ? 17 : 24;
      poly(
        c,
        ex - 2,
        ey,
        ex + 2,
        ey,
        ex,
        ey + 12 + (reduced.matches ? 0 : 4 * Math.sin(t * 43)),
      );
    }
    ctx.drawImage(
      atlas,
      (i % 2) * w,
      Math.floor(i / 2) * h,
      w,
      h,
      -34,
      -34,
      68,
      68,
    );
    ctx.restore();
    return;
  }
  for (let s of [-1, 1]) {
    ctx.save();
    ctx.scale(s, 1);
    poly("#071327", 0, -30, 9, -4, 31, 14, 30, 21, 10, 15, 14, 26, 0, 22);
    poly(c, 5, -8, 28, 14, 27, 17, 4, 10);
    poly("#bacbd7", 4, -9, 20, 11, 8, 7);
    rect(6, 4, 5, 19, "#415472");
    rect(6, 20, 5, 4, c);
    poly(c, 6, 25, 11, 25, 8, 32 + 4 * Math.sin(t * 41));
    ctx.restore();
  }
  poly("#e3f6ff", 0, -30, 6, 5, 3, 19, -3, 19, -6, 5);
  oval(0, -5, 4, 10, "#08223d");
  oval(0, -8, 2, 5, c);
  ctx.restore();
}
function paint() {
  rect(0, 0, 480, 760, ["#04122e55", "#41133462", "#10082d88"][level || 0]);
  if (!reduced.matches)
    for (let i = 0; i < 65; i++)
      rect(
        (i * 137) % 480,
        (i * 77 + t * (90 + i * 4)) % 760,
        1,
        6 + (i % 17),
        "#dcf5ff66",
      );
  if (!p) {
    jet(240, 215, 2.9, false);
    return;
  }
  for (let a of targets) {
    if (a.boss) {
      for (let s of [-1, 1]) {
        jet(
          a.x + s * (39 + level * 11),
          a.y + level * 7,
          1 + level * 0.18,
          true,
          level,
        );
        if (level === 2) jet(a.x + s * 36, a.y - 36, 0.88, true, 1);
      }
      rect(55, 51, 370, 6, "#020817");
      rect(55, 51, (370 * Math.max(0, a.hp)) / a.max, 6, "#ff7364");
    }
    jet(a.x, a.y, a.boss ? 2.1 : 0.78, true, a.boss ? level : a.kind);
    if (a.hit > 0) oval(a.x, a.y, 13, 11, "#fff9");
  }
  for (let d of drops)
    label(d.repair ? "✚" : "◆", d.x, d.y, 26, d.repair ? "#81ffaf" : "#ffda68");
  jet(p.x, p.y, 1, false);
  if (p.shield > 0) oval(p.x, p.y, 33, 33, "#88ffff55");
  oval(p.x, p.y, 7, 7, "#041326");
  oval(p.x, p.y, 5, 5, "#67ffff");
  oval(p.x, p.y, 3, 3, "white");
  for (let b of bolts)
    if (b.bad) {
      oval(b.x, b.y, 8, 8, "#c41832");
      oval(b.x, b.y, 5, 5, "#fff49c");
    } else {
      rect(b.x - 2, b.y, 4, 15, "#5efbff");
      rect(b.x - 1, b.y, 2, 11, "white");
    }
}
boot(
  {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    KeyA: "left",
    KeyD: "right",
    KeyW: "up",
    KeyS: "down",
    ShiftLeft: "focus",
    Space: "pulse",
  },
  [
    ["focus", "Hold focus"],
    ["pulse", "Pulse"],
  ],
);
