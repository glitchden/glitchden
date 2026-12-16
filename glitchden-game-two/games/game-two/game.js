"use strict";
const zones = [
  [
    "Spore Valley",
    "#0d1644",
    "#4989c7",
    "#76ffc2",
    "#196670",
    "01211012210121210",
    "Mire Queen",
  ],
  [
    "Sunken Reef",
    "#081839",
    "#246390",
    "#58ebff",
    "#23518e",
    "01232101233210123210",
    "Tide Engine",
  ],
  [
    "Cinder Shelf",
    "#301339",
    "#d7575b",
    "#ffbf67",
    "#913955",
    "021232101232321023210",
    "Furnace Eye",
  ],
  [
    "Glass Orbit",
    "#161244",
    "#8952ae",
    "#f89cfa",
    "#503e95",
    "01234321023321012343210",
    "Mirror Wing",
  ],
  [
    "Hive Zero",
    "#0d1032",
    "#454189",
    "#bfff58",
    "#414881",
    "0234321021234321012343210",
    "Hive Mind",
  ],
];
const progress = read("gemraid.1", { open: 0, best: [], perks: [] });
let level = 0,
  z,
  p,
  land,
  loot,
  mobs,
  rays,
  bits,
  cam,
  portal,
  boss,
  checkpoint,
  elapsed,
  kills,
  shield,
  arena,
  sky;
function instructions() {
  return "Move with A/D or arrows. Tap jump twice for height. Hold J or Fire to shoot. Collect 6 gems, then defeat the guardian at the gate.";
}
function home() {
  setup(progress.open);
  cam = 0;
  draw();
  card(
    "Gem Raid　 /　 Five lost signals",
    "Alien <em>Run</em>",
    "The hive stole your colony’s power crystals. Cross five worlds, raid the caches and bring the light home.",
    [
      [
        "start",
        progress.best[4]
          ? "Replay finale"
          : progress.open
            ? "Continue"
            : "Start adventure",
        () => begin(progress.open),
      ],
      ["maps", "World select", map],
    ],
  );
}
function claimModule(i) {
  const claim = (k) => {
    progress.perks[i] = k;
    save("gemraid.1", progress);
    map();
  };
  card(
    zones[i][0],
    "Suit <em>module</em>",
    "This upgrade applies to every later world.",
    [
      ["fast", "Rapid fire", () => claim("fast")],
      ["shell", "Shield", () => claim("shell")],
      ["maps", "Back", map],
    ],
  );
}
function map() {
  card(
    "Recovered signals",
    "Star <em>chart</em>",
    "Replay any unlocked world. Your best scores and suit upgrades stay with you.",
    zones
      .slice(0, progress.open + 1)
      .map((r, i) => [
        "world" + i,
        r[0] + "<span>" + (progress.best[i] || "Uncleared") + "</span>",
        () => begin(i),
      ])
      .concat(
        zones
          .slice(0, progress.open)
          .flatMap((zone, i) =>
            progress.perks[i]
              ? []
              : [
                  [
                    "claim" + i,
                    "Claim module · " + zone[0],
                    () => claimModule(i),
                  ],
                ],
          ),
        [["home", "Back", home]],
      ),
  );
}
function begin(i) {
  setup(i);
  play();
  toast(
    i === 0 ? "Move right • Jump twice • Hold Fire" : z[0] + "  /  " + z[6],
  );
  draw();
}
function setup(i) {
  level = i;
  z = zones[i];
  land = [];
  loot = [];
  mobs = [];
  rays = [];
  bits = [];
  elapsed = kills = cam = 0;
  let x = 0;
  const pattern = z[5];
  for (let j = 0; j < pattern.length; j++) {
    const w =
      j === 0
        ? 440
        : j === pattern.length - 1
          ? 790
          : j % 6 === 0
            ? 360
            : 212 + ((i * 17 + j * 33) % 4) * 23;
    const y = 428 - Number(pattern[j]) * 51;
    const tile = {
      x,
      y,
      w,
      j,
      flag: j % 6 === 0 && j > 0 && j < pattern.length - 1,
      move: i > 0 && j % 5 === 3 && j < pattern.length - 1 && !(j % 6 === 0),
    };
    land.push(tile);
    if (j < pattern.length - 1) {
      loot.push({ x: x + w * 0.54, y: y - 48 });
      if (j % 4 === 1) {
        land.push({ x: x + w * 0.3, y: y - 142, w: 112, high: true });
        loot.push({ x: x + w * 0.3 + 56, y: y - 179, rare: true });
      }
      if (j > 0 && !tile.flag && j % 3 !== 1)
        mobs.push({
          x: x + w * 0.55,
          y: y - 18,
          tile,
          hp: 2 + (i > 2),
          dir: 1,
          air: j % 4 === 2,
          cd: 1 + (j % 3),
        });
    } else {
      arena = x;
      portal = x + w - 85;
      boss = {
        x: portal - 163,
        y: 351,
        hp: 14 + i * 6,
        max: 14 + i * 6,
        big: true,
        cd: 1.65,
      };
      mobs.push(boss);
    }
    x += w + 76 + ((j * 47 + i * 33) % 62) + i * 5;
  }
  checkpoint = land[0];
  p = { gems: 0, rare: 0, hearts: 4, face: 1 };
  respawn();
  paintSky();
}
function perk(id) {
  return progress.perks.slice(0, level).filter((k) => k === id).length;
}
function respawn() {
  Object.assign(p, {
    x: checkpoint.x + 55,
    y: checkpoint.y,
    vx: 0,
    vy: 0,
    ground: checkpoint,
    jumps: 0,
    hurt: 1.1,
    cd: 0,
    buffer: 0,
    grace: 0.1,
  });
  cam = Math.max(0, p.x - W * 0.32);
  rays = [];
  shield = perk("shell");
}
function score() {
  return (
    p.gems * 100 +
    p.rare * 350 +
    kills * 180 +
    Math.max(0, 3000 - Math.floor(elapsed) * 20)
  );
}
function finish() {
  const total = score();
  progress.best[level] = Math.max(total, progress.best[level] || 0);
  progress.open = Math.max(progress.open, Math.min(4, level + 1));
  save("gemraid.1", progress);
  tone(330, 0.65, 1320);
  if (level === 4)
    return card(
      "Colony restored　 /　 " + total + " pts",
      "Light <em>returns</em>",
      "The last gate opens. The sky over home flickers back to life. You recovered " +
        p.gems +
        " gems on the final crossing.",
      [
        ["maps", "Star chart", map],
        ["retry", "Replay", () => begin(level)],
      ],
    );
  const choose = (k) => {
    progress.perks[level] = k;
    save("gemraid.1", progress);
    begin(level + 1);
  };
  card(
    z[0] + " clear · " + total + " pts",
    "Tune <em>your suit</em>",
    "Choose a module for the next worlds. Replaying a world replaces its module.",
    [
      ["fast", "Rapid fire<span>Shorter cooldown</span>", () => choose("fast")],
      [
        "shell",
        "Shield<span>Absorb one extra hit</span>",
        () => choose("shell"),
      ],
      ["maps", "Star chart", map],
    ],
  );
}
function burst(x, y, c) {
  for (let i = 0; i < (reduced.matches ? 3 : 12); i++)
    bits.push({
      x,
      y,
      vx: Math.random() * 200 - 100,
      vy: Math.random() * -180,
      c,
      life: 0.45,
    });
}
function harm(fall) {
  if (!fall && p.hurt > 0) return;
  tone(175, 0.24, 38, "triangle");
  burst(p.x, p.y - 18, "#ff6969");
  if (!fall && shield) shield--;
  else p.hearts--;
  if (p.hearts <= 0) {
    card(
      "Signal lost",
      "Suit <em>offline</em>",
      "Your beacon is still active. Recover here with full health and keep the gems you collected.",
      [
        [
          "retry",
          "Use checkpoint",
          () => {
            p.hearts = 4;
            respawn();
            play();
          },
        ],
        ["reset", "Restart world", () => begin(level)],
      ],
    );
  } else if (fall) respawn();
  else p.hurt = 1.5;
}
function step(dt) {
  elapsed += dt;
  p.hurt -= dt;
  p.cd -= dt;
  const dir = Number(!!held.right) - Number(!!held.left);
  if (dir) p.face = dir;
  p.vx += (dir * 305 - p.vx) * Math.min(1, dt * (dir ? 22 : 31));
  p.x = clamp(p.x + p.vx * dt, 16, portal + 42);
  if (press.jump) p.buffer = 0.13;
  if (p.ground) {
    p.grace = 0.095;
    p.jumps = 0;
  } else p.grace -= dt;
  if (p.buffer > 0 && (p.grace > 0 || p.jumps < 2)) {
    p.jumps = p.grace > 0 ? 1 : 2;
    p.grace = 0;
    p.vy = -564;
    p.ground = null;
    p.buffer = 0;
    tone(275, 0.15, 565);
    burst(p.x, p.y, z[3]);
  }
  p.buffer -= dt;
  if (p.ground?.move)
    p.y = p.ground.y + Math.sin(elapsed * 2 + p.ground.j) * 26;
  const old = p.y;
  p.vy += dt * 1440;
  p.y += p.vy * dt;
  p.ground = null;
  for (const b of land) {
    const y = b.y + (b.move ? Math.sin(elapsed * 2 + b.j) * 26 : 0);
    if (
      p.x > b.x - 10 &&
      p.x < b.x + b.w + 10 &&
      p.vy >= 0 &&
      old <= y + 1 &&
      p.y >= y - 0.6
    ) {
      p.y = y;
      p.ground = b;
      p.vy = 0;
      if (b.flag && checkpoint.x < b.x) {
        checkpoint = b;
        p.hearts = 4;
        shield = perk("shell");
        tone(480, 0.4, 980);
        toast("Checkpoint • Suit restored", 1.4);
      }
    }
  }
  if (p.y > 555) {
    harm(true);
    return;
  }
  if ((held.shoot || press.shoot) && p.cd <= 0) {
    p.cd = 0.185 - perk("fast") * 0.024;
    const target = mobs
      .filter(
        (m) =>
          m.hp > 0 &&
          (m.x - p.x) * p.face > 0 &&
          Math.abs(m.x - p.x) < 450 &&
          Math.abs(m.y - p.y + 24) < 128,
      )
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    const slope = target
      ? clamp(
          (target.y - p.y + 25) / Math.max(30, Math.abs(target.x - p.x)),
          -0.75,
          0.75,
        )
      : 0;
    rays.push({
      x: p.x + p.face * 20,
      y: p.y - 24,
      vx: p.face * 670,
      vy: slope * 670,
      life: 0.7,
    });
    tone(620, 0.08, 180, "triangle");
  }
  for (const a of loot)
    if (!a.taken && Math.abs(p.x - a.x) < 28 && Math.abs(p.y - 25 - a.y) < 40) {
      a.taken = true;
      p.gems++;
      if (a.rare) {
        p.rare++;
        p.hearts = Math.min(4, p.hearts + 1);
      }
      tone(a.rare ? 840 : 660, 0.15, 1240);
      burst(a.x, a.y, z[3]);
      if (p.gems === 6) toast("Gate powered • Defeat " + z[6], 2);
    }
  for (const m of mobs) {
    if (m.hp <= 0 || Math.abs(m.x - p.x) > 650) continue;
    m.flash = (m.flash || 0) - dt;
    if (m.big) {
      m.y =
        337 +
        Math.sin(elapsed * (level === 3 ? 3 : 2)) * [38, 51, 32, 71, 50][level];
      m.x =
        portal - 173 + Math.cos(elapsed * 1.7) * [56, 80, 38, 95, 73][level];
    } else {
      const b = m.tile;
      m.x += dt * m.dir * (61 + level * 7);
      if (m.x > b.x + b.w - 14 || m.x < b.x + 14) m.dir *= -1;
      m.y =
        b.y -
        (m.air ? 80 + Math.sin(elapsed * 3) * 38 : 18) +
        (b.move ? Math.sin(elapsed * 2 + b.j) * 26 : 0);
    }
    if (
      (m.big || m.air) &&
      Math.abs(m.x - p.x) < 435 &&
      m.x > cam - 15 &&
      m.x < cam + W + 25 &&
      (m.cd -= dt) <= 0
    ) {
      m.cd = m.big ? (m.hp < m.max * 0.5 ? 1.18 : 1.65) : 2.45;
      const angle = Math.atan2(p.y - 20 - m.y, p.x - m.x);
      const pattern = m.big
        ? [
            [0],
            [-0.16, 0.16],
            [-0.32, 0, 0.32],
            [-0.22, 0, 0.22],
            [-0.42, -0.2, 0, 0.2, 0.42],
          ][level]
        : [0];
      if (m.big && level === 2)
        rays.push({ x: m.x, y: 410, vx: -205, vy: 0, bad: true, life: 2.6 });
      for (const j of pattern)
        rays.push({
          x: m.x,
          y: m.y,
          vx: Math.cos(angle + j) * 185,
          vy: Math.sin(angle + j) * 185,
          bad: true,
          life: 3,
        });
    }
    if (Math.hypot(m.x - p.x, m.y - p.y + 21) < (m.big ? 49 : 30)) {
      harm(false);
      if (menu.innerHTML) return;
    }
  }
  for (const r of rays) {
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.life -= dt;
    if (r.bad) {
      if (Math.hypot(p.x - r.x, p.y - 22 - r.y) < 20) {
        r.life = 0;
        harm(false);
        if (menu.innerHTML) return;
      }
    } else
      for (const m of mobs)
        if (m.hp > 0 && Math.hypot(m.x - r.x, m.y - r.y) < (m.big ? 43 : 23)) {
          m.hp--;
          m.flash = 0.09;
          r.life = 0;
          burst(r.x, r.y, "#ff9c65");
          if (!m.hp) {
            kills++;
            tone(280, 0.18, 65);
            if (m.big) toast("Guardian down • Reach the portal");
          }
          break;
        }
  }
  rays = rays.filter((r) => r.life > 0);
  bits = bits.filter((b) => {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 440 * dt;
    return (b.life -= dt) > 0;
  });
  if (p.x > portal - 30) {
    if (boss.hp <= 0 && p.gems >= 6) {
      finish();
      return;
    }
    toast(
      boss.hp > 0
        ? "Defeat " + z[6]
        : "Return for " + (6 - p.gems) + " more gems",
      0.45,
    );
  }
  cam = clamp(p.x - W * 0.32, 0, portal + 85 - W);
}

function paintSky() {
  sky = document.createElement("canvas");
  sky.width = 1440;
  sky.height = 540;
  const c = sky.getContext("2d"),
    rand = seeded(45 + level),
    g = c.createLinearGradient(0, 0, 0, 540);
  g.addColorStop(0, z[1]);
  g.addColorStop(0.73, z[2]);
  g.addColorStop(1, z[3]);
  c.fillStyle = g;
  c.fillRect(0, 0, 1440, 540);
  for (let i = 0; i < 610; i++) {
    c.globalAlpha = rand();
    c.fillStyle = "#fff";
    c.fillRect(rand() * 1440, rand() * 340, 2, 2);
  }
  c.globalAlpha = 1;
  for (let k = 0; k < 3; k++) {
    const X = 345 + 475 * k,
      Y = 135 + rand() * 60,
      R = k === 1 ? 107 : 54;
    c.save();
    c.translate(X, Y);
    c.rotate(-0.28);
    c.strokeStyle = z[3] + "aa";
    c.lineWidth = 9;
    c.beginPath();
    c.ellipse(0, 0, R * 1.62, R * 0.28, 0, Math.PI, tau);
    c.stroke();
    const globe = c.createRadialGradient(-R * 0.55, -R * 0.55, 3, 0, 0, R);
    globe.addColorStop(0, "#ffecd0");
    globe.addColorStop(0.35, z[3]);
    globe.addColorStop(1, z[1]);
    c.fillStyle = globe;
    c.beginPath();
    c.arc(0, 0, R, 0, tau);
    c.fill();
    c.save();
    c.clip();
    for (let i = 0; i < 28; i++) {
      c.fillStyle = i % 2 ? "#fffbda18" : "#1523591c";
      c.fillRect(-R, rand() * R * 2 - R, R * 2, rand() * 9);
    }
    c.restore();
    c.beginPath();
    c.ellipse(0, 0, R * 1.62, R * 0.28, 0, 0, Math.PI);
    c.stroke();
    c.restore();
  }
  for (let k = 0; k < 3; k++) {
    for (let x = -30; x < 1480; x += 25 + rand() * 45) {
      const h = 60 + rand() * (220 - k * 44),
        w = 30 + rand() * 110;
      c.fillStyle = [z[4] + "88", z[1] + "aa", "#0c1833"][k];
      c.beginPath();
      c.moveTo(x - w, 540);
      c.lineTo(x, 510 - h);
      c.lineTo(x + w * 0.36, 490 - h);
      c.lineTo(x + w, 540);
      c.fill();
      c.fillStyle = z[3] + "32";
      c.beginPath();
      c.moveTo(x, 510 - h);
      c.lineTo(x + w * 0.36, 490 - h);
      c.lineTo(x + w * 0.62, 540);
      c.fill();
      if (level > 2) {
        c.fillStyle = z[1];
        c.fillRect(x, 480 - h, 34, h + 65);
        c.fillStyle = z[3];
        c.fillRect(x, 480 - h, 34, 4);
        c.fillRect(x + 8, 494 - h, 4, 18);
      }
    }
  }
}
function diamond(x, y, c, r) {
  poly(c, x, y - r, x + r * 0.76, y, x, y + r, x - r * 0.76, y);
  poly("#fff9", x, y - r, x, y, x - r * 0.76, y);
  poly("#09164580", x + r * 0.76, y, x, y + r, x, y);
}
function rock(b) {
  const x = b.x,
    y = b.y + (b.move ? Math.sin(elapsed * 2 + b.j) * 26 : 0),
    w = b.w,
    rnd = seeded(11 + x),
    h = b.high || b.move ? 22 : 540 - y;
  rect(x, y, w, h, "#101431");
  rect(x + 3, y + 4, w - 6, 12, z[4]);
  if (h > 22)
    for (let j = 0; j < Math.ceil(w / 16); j++) {
      const u = x + j * 16,
        d = rnd() * 42 + 17;
      poly(
        j % 2 ? "#202349" : "#1c2445",
        u,
        y + 11,
        u + 15,
        y + 11,
        u + 13,
        y + d,
        u + 6,
        y + d + 7,
        u,
        y + d,
      );
      rect(u + 2, y + 13, 4, rnd() * 16, z[4]);
      if (j % 4 === 0) rect(u, y + 64, 3, rnd() * 52, z[3] + "55");
    }
  rect(x, y, w, 5, z[3]);
  rect(x, y + 6, w, 3, "#ddfffd88");
  if (b.move) {
    for (let i = 8; i < w - 7; i += 25)
      poly("#60fbff", x + i, y + 22, x + i + 5, y + 31, x + i + 10, y + 22);
  }
  if (b.flag) {
    line("#dbe8ff", 3, x + 55, y, x + 55, y - 75);
    poly(
      checkpoint.x >= x ? z[3] : "#ff9378",
      x + 55,
      y - 75,
      x + 94,
      y - 63,
      x + 55,
      y - 52,
    );
    textAt("SAVE", x + 55, y - 84, "#fff", 12);
  }
  if (!b.high && !b.flag && !b.move) {
    const u = x + w - 35;
    for (let k = 0; k < 4; k++) {
      const a = u + rnd() * 30 - 15,
        v = y - 9 - rnd() * 33;
      if (level === 0 || level === 1) {
        line(z[4], 4, a, y, a, v);
        oval(a, v, 11, 6, z[3]);
        oval(a - 4, v - 2, 4, 2, "white");
      } else diamond(a, v + 10, z[3], 11 + rnd() * 9);
    }
  }
}
function runner(x, y) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(p.face, 1);
  if (p.hurt > 0 && !reduced.matches && Math.floor(t * 12) % 2)
    ctx.globalAlpha = 0.6;
  const stride = p.ground ? Math.sin(elapsed * 18) * Math.abs(p.vx / 305) : 1;
  if (shield) {
    oval(0, -23, 25, 31, "#92eaff24");
    ctx.strokeStyle = z[3];
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (const s of [-1, 1]) {
    const h = s * stride * 6;
    rect(-5 + s * 6 + h, -14, 9, 12, "#38285d");
    rect(-5 + s * 6 + h, -7, 12, 6, "#ff835f");
  }
  poly(
    "#ff604a",
    -8,
    -27,
    -31,
    -28 + stride * 4,
    -24,
    -22,
    -36,
    -18 + stride * 4,
    -8,
    -20,
  );
  rect(-12, -29, 24, 17, "#f3f4ed");
  rect(-12, -20, 24, 5, "#76b1cc");
  rect(-16, -35, 30, 9, "#448072");
  rect(-16, -46, 32, 17, "#baff61");
  rect(-11, -51, 21, 7, "#baff61");
  for (const i of [-1, 1]) {
    rect(i * 10 - 1, -55, 3, 11, "#bcff79");
    rect(i * 11 - 3, -57, 6, 5, "#f6ff9a");
  }
  rect(-7, -44, 24, 13, "#102947");
  rect(-4, -41, 4, 7, "#69ffed");
  rect(9, -41, 4, 7, "#69ffed");
  rect(-5, -44, 17, 2, "#fff");
  rect(3, -29, 24, 11, "#153454");
  rect(9, -29, 15, 5, "#bde8ed");
  rect(23, -29, 5, 10, "#ffac4a");
  if (p.cd > 0.115) diamond(32, -24, "#fff684", 8);
  ctx.restore();
}
function draw() {
  if (!sky) return;
  ctx.save();
  ctx.scale(1, H / 540);
  const offset = (cam * 0.12) % 1440;
  ctx.drawImage(sky, -offset, 0);
  ctx.drawImage(sky, 1440 - offset, 0);
  // Mid-distance landmarks move at a different speed from the far ridges.
  for (let j = 0; j < 9; j++) {
    const x = ((j * 190 + 1710 - ((cam * 0.37) % 1710)) % 1710) - 100,
      y = 290 + Math.sin(j * 17) * 71;
    if (level === 0) {
      rect(x - 6, y, 13, 540 - y, "#103448");
      oval(x, y, 38, 14, "#21586b");
      oval(x, y + 5, 31, 6, "#16354b");
      for (let k = -2; k < 3; k++) oval(x + k * 10, y + 5, 2, 2, "#76ffc2");
    } else if (level === 1) {
      for (let k = 0; k < 4; k++)
        line(
          "#0b3053",
          8,
          x,
          520,
          x + k * 8 - 12,
          y + 43,
          x + k * 17 - 26,
          y + Math.sin(2 * k + j) * 18,
        );
      for (let k = 0; k < 7; k++) {
        const v =
          440 - ((k * 48 + j * 37 + (reduced.matches ? 0 : t * 22)) % 300);
        oval(x + Math.sin(k + j + v / 39) * 32, v, 4, 4, "#6effff38");
      }
    } else if (level === 2) {
      poly("#4b2446", x - 110, 540, x - 18, y, x + 18, y, x + 130, 540);
      oval(x, y, 20, 4, "#ff9657");
      line("#e45b54", 5, x, y, x + 21, y + 72, x + 11, y + 98, x + 44, y + 159);
      glow(x, y, 68, "#ff914869");
    } else if (level === 3) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.2 * Math.sin(j));
      diamond(0, 34, "#9a69bb88", 105);
      line("#f5b0ff88", 2, 0, -71, 0, 34, 78, 34);
      ctx.restore();
    } else {
      rect(x - 29, y, 58, 540 - y, "#101329");
      rect(x - 23, y + 4, 46, 10, "#899e4488");
      for (let k = 0; k < 5; k++)
        rect(x - 17, y + 32 + k * 17, 34, 5, k % 2 ? "#9eda4b88" : "#393865");
      line(
        "#0c1025",
        6,
        x,
        y,
        x + 37,
        y - 38,
        x + 136,
        y - 38,
        x + 190,
        y + 20,
      );
    }
  }
  for (let j = 0; j < 42; j++)
    rect(
      (j * 163 + W - ((cam * 0.2) % W)) % W,
      170 + ((j * 33) % 320) + (reduced.matches ? 0 : Math.sin(t + j) * 6),
      3,
      3,
      z[3] + "77",
    );
  ctx.translate(-cam, 0);
  for (const b of land) if (b.x + b.w >= cam && b.x <= cam + W) rock(b);
  for (const a of loot)
    if (!a.taken && a.x > cam - 15 && a.x < cam + W + 15) {
      const c = a.rare ? "#ffba54" : "#79fffb";
      glow(a.x, a.y, 28, c + "80");
      diamond(
        a.x,
        a.y + (reduced.matches ? 0 : Math.sin(t * 4 + a.x) * 3),
        c,
        a.rare ? 16 : 12,
      );
    }
  if (cam + W > portal - 120) {
    const open = boss.hp <= 0 && p.gems >= 6;
    glow(portal, 368, 96, open ? z[3] : "#ff608e");
    oval(portal, 369, 38, 59, open ? z[3] : "#bb436c");
    oval(portal, 369, 29, 51, "#071231");
    textAt(open ? "ENTER" : "LOCKED", portal, 290);
  }
  for (const m of mobs) {
    if (m.hp <= 0 || m.x < cam - 70 || m.x > cam + W + 70) continue;
    ctx.save();
    ctx.translate(m.x, m.y);
    if (m.big) ctx.scale(2.25, 2.25);
    const c =
      m.flash > 0 ? "white" : m.big ? "#ff597d" : m.air ? "#ffab5d" : "#e376ff";
    if (m.big) {
      for (const side of [-1, 1]) {
        if (level === 0)
          poly(
            "#ffc75e",
            0,
            -10,
            side * 5,
            -23,
            side * 9,
            -16,
            side * 14,
            -22,
            side * 12,
            -8,
          );
        if (level === 1 || level === 4)
          for (let a = 0; a < 3; a++)
            line(
              z[3],
              2,
              side * (6 + a * 4),
              10,
              side * (8 + a * 6),
              19,
              side * (7 + a * 6 + Math.sin(t * 5 + a) * 4),
              26,
            );
        if (level >= 2)
          poly(
            z[3],
            side * 9,
            -6,
            side * (level === 3 ? 34 : 24),
            -27,
            side * 22,
            -6,
            side * 30,
            -3,
            side * 14,
            13,
          );
      }
      if (m.cd < 0.45) {
        ctx.strokeStyle = "#fff4b9";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 20 + 12 * m.cd, 0, tau);
        ctx.stroke();
      }
    }
    if (m.cd < 0.45 && (m.air || m.big)) glow(0, 0, 42, "#ff433a");
    for (const j of [-1, 1]) {
      const a = Math.sin(t * 8) * 4;
      poly(c, j * 9, -7, j * 23, -15 + a, j * 18, 6, j * 7, 12);
      rect(j * 10 - 4, 10, 7, 7, "#25153b");
    }
    rect(-16, -10, 32, 21, "#291938");
    rect(-13, -15, 26, 26, c);
    rect(-15, -7, 30, 13, "#471438");
    oval(0, -1, 9, 8, "#ffe5a8");
    oval(Math.sign(p.x - m.x) * 3, -1, 4, 6, "#280a27");
    ctx.restore();
  }
  if (boss.hp > 0 && Math.abs(boss.x - p.x) < 460) {
    rect(cam + W / 2 - 100, 76, 200, 7, "#1a1029");
    rect(cam + W / 2 - 100, 76, (200 * boss.hp) / boss.max, 7, "#ff527a");
    textAt(z[6], cam + W / 2, 68);
  }
  runner(p.x, p.y);
  for (const r of rays) {
    const c = r.bad ? "#ff3c54" : "#fff281";
    line(c, 6, r.x, r.y, r.x - r.vx * 0.021, r.y - r.vy * 0.021);
    oval(r.x, r.y, r.bad ? 7 : 4, r.bad ? 7 : 4, "white");
  }
  for (const b of bits) rect(b.x, b.y, 4, 4, b.c);
  ctx.restore();
  rect(0, H - 5, W, 5, "#171829");
  rect(0, H - 5, (W * p.x) / portal, 5, z[3]);
  $("title").textContent = level + 1 + " / " + z[0];
  $("stats").textContent =
    "♥ " +
    p.hearts +
    "  ◇ " +
    p.gems +
    (p.gems >= 6 ? " ✓  " : "/6  ") +
    (p.gems * 100 + p.rare * 350 + kills * 180) +
    " pts";
}
run();
