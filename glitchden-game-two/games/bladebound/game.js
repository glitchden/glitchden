"use strict";
const help =
  "A/D move. J cuts toward the nearest foe. K parries a gold warning just before impact. Dash through red attacks with Space. Three focus charges unleash Moonfall with L.";
let hero,
  foes = [],
  wave,
  count,
  wait,
  combo,
  chain,
  side,
  attackLock,
  flash,
  down;
let lesson = false;
function home() {
  lesson = false;
  hero = null;
  foes = [];
  screen(
    "Dark Legends · best " + record.best,
    "Blade<em>bound</em>",
    "Guard the moon gate through six waves. Defeat the horned lord and choose whether to pursue an endless vigil.",
    [
      ["start", "Enter dojo", start],
      [
        "how",
        "Sword school",
        () =>
          screen("Sword school", "Timing", help, [
            ["practice", "Parry practice", () => start(true)],
            ["back", "Back", home],
          ]),
      ],
    ],
  );
}
function start(practice = false) {
  lesson = practice === true;
  hero = {
    x: 480,
    face: 1,
    hp: 6,
    max: 6,
    guard: 0,
    inv: 0,
    cut: 0,
    dash: 0,
    cd: 0,
    rest: 0,
    focus: 0,
    power: 1,
    reach: 168,
    riposte: 0,
    quick: 0,
  };
  foes = [];
  wave = combo = chain = flash = down = 0;
  fresh();
  for (const btn of keys.children) {
    btn.hidden = lesson && btn.id !== "parry";
    btn.style.opacity = "";
  }
  if (lesson) {
    foes = [
      {
        x: 610,
        face: -1,
        kind: 1,
        hp: 3,
        max: 3,
        wind: 1.6,
        delay: 1.6,
        cut: 0,
      },
    ];
    resume();
    hud("Practice", "No damage", "K · Parry");
    say("Parry as the gold bar empties", 1.2);
    return;
  }
  prepare();
}
function prepare() {
  wave++;
  count = wave % 3 === 0 ? 1 : 2 + Math.min(5, wave);
  wait = 0.75;
  side = 1;
  attackLock = 0;
  resume();
  say(
    "Wave " +
      wave +
      " · " +
      (wave % 3 === 0
        ? "Oni lord"
        : wave === 1
          ? "J Strike · K Parry"
          : "Moon guard"),
    1.4,
  );
}
function shrine() {
  if (wave === 6) {
    record.clears++;
    record.best = Math.max(record.best, score);
    save(art + ".v1", record);
    screen(
      "Gate defended · " + score + " pts",
      "Dawn",
      "The last bell rings. Retire with your score or hold the courtyard against endless reinforcements.",
      [
        [
          "endless",
          "Endless vigil",
          () => {
            hero.hp = hero.max;
            prepare();
          },
        ],
        ["home", "Return to title", home],
      ],
    );
    return;
  }
  screen(
    "Wave " + wave + " cleared",
    "Moon <em>shrine</em>",
    "Bind one blessing for the rest of this run.",
    [
      [
        "edge",
        "Flame · +1 strike damage",
        () => {
          hero.power++;
          prepare();
        },
      ],
      [
        "life",
        "Stone · +1 life and full heal",
        () => {
          hero.max++;
          hero.hp = hero.max;
          prepare();
        },
      ],
      [
        "wind",
        "Wind · reach and dash speed",
        () => {
          hero.reach += 32;
          hero.quick += 0.14;
          prepare();
        },
      ],
    ],
  );
}
function summon() {
  let kind = wave % 3 === 0 ? 3 : wave > 1 && count % 2 ? 2 : 1,
    hp =
      (kind === 3 ? 10 + wave : kind === 2 ? 5 : 3) + Math.floor(wave / 7) * 2;
  foes.push({
    x: side === 1 ? 1010 : -50,
    kind,
    hp,
    max: hp,
    face: -side,
    wind: 0,
    cd: 0,
    cut: 0,
    stun: 0,
    hurt: 0,
    turn: 0,
  });
  count--;
  side *= -1;
  wait = Math.max(0.9, 2.4 - wave * 0.14);
}
function gain(n = 1) {
  hero.focus = Math.min(3, hero.focus + n);
}
function hit(f, n, push) {
  if (f.hp <= 0) return;
  f.hp -= n;
  f.hurt = 0.13;
  combo++;
  chain = 2;
  score += 10 * Math.min(10, combo);
  if (f.hp <= 0) {
    score += f.kind * 100;
    gain();
    down++;
  }
  f.x = clamp(f.x + Math.sign(f.x - hero.x) * push, 25, 935);
  sparks(f.x, 0.64 * H, "#ffd287");
  tone(230, 0.09, 54, "triangle");
}
function lessonResult(message) {
  screen("Sword school", "Parry", message, [
    ["again", "Practice again", () => start(true)],
    ["fight", "Enter dojo", start],
    ["home", "Title", home],
  ]);
}
function act(id) {
  if (lesson) {
    if (id !== "parry") return;
    const wind = foes[0].wind;
    if (wind <= 0) lessonResult("Too late. Press just before the bar empties.");
    else if (wind > 0.36)
      lessonResult("Too early. Wait until the last quarter of the gold bar.");
    else {
      tone(820, 0.28, 1540);
      lessonResult(
        "Perfect parry. In battle, strike immediately for a riposte.",
      );
    }
    return;
  }
  let a = hero;
  if (a.dash > 0) return;
  let near = foes
    .filter((f) => f.hp > 0)
    .sort((f, g) => Math.abs(f.x - a.x) - Math.abs(g.x - a.x))[0];
  if (id === "dash" && a.cd <= 0) {
    a.face = held.has("left") ? -1 : held.has("right") ? 1 : a.face;
    a.dash = 0.18;
    a.inv = Math.max(a.inv, 0.31);
    a.cd = Math.max(0.4, 1.12 - a.quick);
    a.guard = 0;
    tone(440, 0.15, 98);
  }
  if (id === "moon" && a.focus >= 3) {
    a.focus = 0;
    flash = 0.36;
    a.inv = Math.max(a.inv, 0.6);
    for (let f of foes) {
      hit(f, 6, 90);
      f.wind = 0;
      f.stun = 0.7;
    }
    say("Moonfall", 0.55, true);
    tone(330, 0.6, 1150);
  }
  if (id === "parry" && a.rest <= 0 && a.cut <= 0) {
    a.guard = 0.36;
    a.rest = 0.84;
    if (near) a.face = Math.sign(near.x - a.x) || 1;
    tone(590, 0.08, 720);
  }
  if (id === "strike" && a.cut <= 0 && a.guard <= 0) {
    a.cut = 0.34;
    if (near) a.face = Math.sign(near.x - a.x) || 1;
    let boost = a.riposte > 0;
    a.riposte = 0;
    for (let f of foes)
      if (
        (f.x - a.x) * a.face >= -12 &&
        Math.abs(f.x - a.x) < a.reach + (boost ? 80 : 0)
      )
        hit(f, a.power + (boost ? 4 : 0), f.wind > 0 || f.kind === 3 ? 0 : 14);
    tone(390, 0.14, 65, "triangle");
  }
}
function step(dt) {
  if (lesson) {
    const f = foes[0];
    f.wind -= dt;
    if (f.wind <= 0) {
      f.cut = 0.26 + f.wind;
      if (f.wind < -0.45) lessonResult("Too late. Parry just before impact.");
    }
    return;
  }
  let a = hero;
  for (let k of ["guard", "inv", "cut", "cd", "dash", "rest", "riposte"])
    a[k] -= dt;
  flash -= dt;
  attackLock -= dt;
  if ((chain -= dt) < 0) combo = 0;
  let move = +held.has("right") - held.has("left");
  if (a.dash > 0) a.x += a.face * dt * 1340;
  else if (move && a.cut < 0.18) {
    a.face = move;
    a.x += move * dt * 330;
  }
  a.x = clamp(a.x, 44, 916);
  if (count && (wait -= dt) <= 0 && foes.length < 3) summon();
  for (let f of foes) {
    if (f.hp <= 0) continue;
    for (let k of ["cut", "cd", "stun", "hurt"]) f[k] -= dt;
    if (f.stun > 0) continue;
    let dist = Math.abs(a.x - f.x),
      boss = f.kind === 3,
      r = boss ? 198 : 145;
    if (f.wind > 0) {
      f.wind -= dt;
      if (f.wind <= 0) {
        f.cut = 0.27;
        f.cd = boss ? 0.54 : 1;
        if (dist < r + 30 && (a.x - f.x) * f.face >= -8 && a.inv <= 0) {
          if (a.guard > 0 && !f.red) {
            f.stun = 1.12;
            gain(2);
            a.guard = a.rest = 0;
            a.riposte = 1.1;
            hit(f, 2, 24);
            tone(820, 0.28, 1540);
            say("Parry · strike now", 0.72, true);
          } else {
            a.hp -= f.red ? 2 : 1;
            a.inv = 1;
            combo = 0;
            sparks(a.x, H * 0.65, "#ff614e");
            tone(100, 0.23, 32);
          }
        }
      }
      continue;
    }
    if (f.cut > 0) continue;
    f.face = Math.sign(a.x - f.x) || 1;
    if (dist > r - 21) {
      f.x +=
        f.face *
        dt *
        (f.kind === 1 ? 170 : 117) *
        Math.min(1.75, 1 + wave * 0.05);
    } else if (f.cd <= 0 && attackLock <= 0) {
      f.turn++;
      f.red = boss ? f.turn % 2 === 1 : f.kind === 2 && f.turn % 2 === 0;
      f.wind = f.delay = f.red ? 0.98 : f.kind === 1 ? 0.62 : 0.8;
      attackLock = f.delay + 0.24;
      tone(f.red ? 190 : 490, 0.12, 300);
    }
  }
  foes = foes.filter((f) => f.hp > 0);
  hud(
    "♥ " + Math.max(0, a.hp) + "/" + a.max,
    "Wave " + wave + " · " + score,
    "×" + combo + " ◆" + a.focus + "/3",
  );
  for (let [id, on] of [
    ["moon", a.focus >= 3],
    ["parry", a.guard > 0],
    ["dash", a.dash > 0],
  ])
    $(id).classList.toggle("on", on);
  $("dash").style.opacity = a.cd > 0 ? 0.58 : 1;
  $("parry").style.opacity = a.rest > 0 && a.guard <= 0 ? 0.58 : 1;
  if (a.hp <= 0)
    finish(
      false,
      "Night <em>falls</em>",
      down + " defeated. Parry gold as the bar empties. Dash through red.",
    );
  else if (!count && !foes.length) {
    if (wave % 2 === 0) shrine();
    else prepare();
  }
}
function paint() {
  let floor = 0.774 * H,
    h = Math.min(H * 0.31, H > 950 ? 263 : 212);
  if (!reduced.matches)
    for (let i = 0; i < 42; i++)
      oval(
        (i * 138 + t * 54 + Math.sin(t + i) * 25) % W,
        (i * 330 + t * (31 + i)) % H,
        5,
        2,
        "#ff7c86ae",
      );
  if (!hero) {
    figure(
      0,
      1,
      H > 950 ? 490 : 690,
      H > 950 ? 0.49 * H : 0.87 * H,
      Math.min(H * 0.43, 392),
      -1,
    );
    return;
  }
  function fighter(f, i) {
    let cut = f.cut > 0.125,
      ht = h * (i === 3 ? 1.2 : 1);
    ctx.save();
    if ((!i && f.inv > 0) || f.hurt > 0) ctx.globalAlpha = 0.66;
    figure(i, cut ? 2 : 1, f.x, floor, ht * (cut ? 0.74 : 1), f.face);
    if (cut || f.guard > 0) {
      ctx.translate(f.x, floor - ht * 0.43);
      ctx.scale(f.face, 1);
      ctx.strokeStyle = i ? "#ff7560" : "#adffff";
      ctx.lineWidth = cut ? 7 : 4;
      ctx.beginPath();
      ctx.arc(0, 0, cut ? (i ? 135 : hero.reach) : 91, -1.12, 0.49);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (let f of foes) {
    fighter(f, f.kind);
    let y = floor - h * (f.kind === 3 ? 1.29 : 1.09),
      x = clamp(f.x, 66, 894);
    rect(x - 55, y, 110, 9, "#160b1a");
    rect(x - 55, y, (110 * f.hp) / f.max, 9, "#e73b61");
    if (f.wind > 0) {
      let col = f.red ? "#ff5d60" : "#ffdc69";
      label(f.red ? "DASH" : "PARRY", x, y - 22, 26, col);
      rect(x - 55, y - 14, (110 * f.wind) / f.delay, 8, col);
    } else if (f.stun > 0) label("BREAK", x, y - 12, 22, "#9ff");
  }
  fighter(hero, 0);
  poly(
    "#84ffff",
    hero.x - 10,
    floor + 6,
    hero.x + 10,
    floor + 6,
    hero.x,
    floor + 18,
  );
  if (flash > 0) {
    rect(0, 0, W, H, "#6bdcff44");
    line("#fff", 9, 0, H * 0.74, W, H * 0.44);
  }
}
boot(
  {
    ArrowLeft: "left",
    ArrowRight: "right",
    KeyA: "left",
    KeyD: "right",
    KeyJ: "strike",
    KeyK: "parry",
    KeyL: "moon",
    Space: "dash",
  },
  [
    ["left", "◀"],
    ["right", "▶"],
    ["dash", "Dash"],
    ["strike", "Strike"],
    ["parry", "Parry"],
    ["moon", "Moonfall"],
  ],
);
