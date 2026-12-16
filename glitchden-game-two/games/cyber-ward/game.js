"use strict";
// Paths are orthogonal in grid coordinates. Arc length is also enemy progress.
const sectors = [
  [
    "Relay",
    "#46e6fa",
    [
      [-1, 2],
      [3, 2],
      [3, 5],
      [7, 5],
      [7, 1],
      [10, 1],
      [10, 6],
      [12, 6],
    ],
    "Long corridors · Easy",
  ],
  [
    "Foundry",
    "#ff9853",
    [
      [-1, 5],
      [2, 5],
      [2, 1],
      [6, 1],
      [6, 6],
      [9, 6],
      [9, 3],
      [12, 3],
    ],
    "Armoured patrols · Hard",
  ],
  [
    "Rift",
    "#d483ff",
    [
      [-1, 1],
      [4, 1],
      [4, 4],
      [1, 4],
      [1, 6],
      [8, 6],
      [8, 2],
      [12, 2],
    ],
    "Fast swarms · Expert",
  ],
];
const specs = [
  [
    "Pulse",
    "✦",
    "#6dfcdb",
    65,
    2.35,
    13,
    0.39,
    "Fast single fire",
    "Burst",
    "Twins",
    "Heavy burst · ×2",
    "Two targets",
  ],
  [
    "Mortar",
    "✹",
    "#ff9761",
    105,
    2.6,
    39,
    1.4,
    "Area damage",
    "Quake",
    "Napalm",
    "Wide shockwave",
    "Burning shells",
  ],
  [
    "Frost",
    "❄",
    "#7dcaff",
    80,
    2.25,
    7,
    0.66,
    "Slows targets",
    "Stasis",
    "Blizzard",
    "Deep freeze",
    "Area slow",
  ],
  [
    "Rail",
    "➶",
    "#ff72ac",
    120,
    4,
    95,
    2.05,
    "Ignores armour",
    "Hunter",
    "Lance",
    "Boss damage ×3",
    "Three targets",
  ],
  [
    "Arc",
    "ϟ",
    "#cfa0ff",
    95,
    2.1,
    18,
    0.74,
    "Chains to three",
    "Storm",
    "Flux",
    "Five targets",
    "Strip armour & +25% damage",
  ],
];
const types = {
  drone: ["Drone", 42, 1.02, "#f0618b", 7],
  runner: ["Runner", 28, 1.85, "#ffbc47", 6],
  guard: ["Tank", 155, 0.67, "#a692ff", 13],
  medic: ["Mender", 73, 0.92, "#5effc2", 10],
  boss: ["Titan", 690, 0.58, "#ff5953", 55],
};
const waves = [
  "dddddddd",
  "rrdrrdrrdrr",
  "gddgddgdd",
  "rrrmdrrrmdrrrg",
  "gddmgbddrr",
  "rrrdrrrgrrrmrrrgrrr",
  "ggmggrrrmggrr",
  "mddggmrrrgmggrrrr",
  "rrrgrrmggmrrrgggmrrr",
  "gmggrbrrmggbrr",
];
const key = { d: "drone", r: "runner", g: "guard", m: "medic", b: "boss" };
let sector,
  path,
  route,
  tint,
  pads,
  towers,
  foes,
  fx,
  credits,
  lives,
  wave,
  selected,
  cursor,
  focusGrid,
  queue,
  next,
  tempo,
  mode,
  before,
  elapsed,
  emp,
  playing,
  bonus,
  damage,
  range,
  bounties,
  board,
  unit,
  ox,
  oy,
  log,
  until;
// One checkpoint per sector, taken only between waves.
function checkpoint() {
  if (mode === "game" && !playing && wave > 0)
    save("map" + sector, { wave, credits, lives, towers, damage, range, emp });
}
function resumeMap(i) {
  const data = read("map" + i, null);
  if (!data) return;
  prepare(i);
  ({ wave, credits, lives, towers, damage, range, emp } = data);
  mode = "game";
  panel("");
  dock();
}
const stars = read("ward", {}),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function along(d) {
  const k = clamp(Math.floor(d), 0, route.length - 2),
    a = route[k],
    b = route[k + 1],
    u = d - k;
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}
function prepare(i) {
  sector = i;
  [, tint, path] = sectors[i];
  route = [];
  let [x, y] = path[0];
  route.push({ x, y });
  for (const [a, b] of path.slice(1))
    while (x !== a || y !== b) {
      x += Math.sign(a - x);
      y += Math.sign(b - y);
      route.push({ x, y });
    }
  pads = [];
  for (y = 0; y < 8; y++)
    for (x = 0; x < 12; x++) {
      const near = Math.min(...route.map((p) => dist({ x, y }, p)));
      if (near > 0 && near <= 1.45) pads.push({ x, y });
    }
  towers = [];
  foes = [];
  fx = [];
  selected = null;
  cursor = 0;
  focusGrid = false;
  credits = 230;
  lives = 20;
  wave = 0;
  queue = [];
  tempo = 1;
  elapsed = emp = next = 0;
  playing = false;
  damage = 1;
  range = bounties = 0;
  log = "";
  until = 0;
  resize();
}
function lobby(i = 0) {
  mode = "lobby";
  prepare(i);
  dock();
  const demo = [0, 1, 2, 3, 4];
  demo.forEach((id, j) =>
    towers.push({
      ...pads[Math.floor(((j + 1) * pads.length) / 6)],
      id,
      level: 2,
      angle: j * 2,
    }),
  );
  for (let j = 0; j < 10; j++)
    spawn(j % 3 ? "drone" : "guard", route.length * 0.38 + j * 0.78);
  panel(
    "<small>Grid command　 /　 Sector " +
      (i + 1) +
      '</small><h1>Cyber <em>Ward</em></h1><p>Guard the core for ten waves. Build on lit sockets, combine slows with splash damage and choose a specialisation at level three.</p><div class="row">' +
      sectors
        .map(
          ([n], j) =>
            '<button data-map="' +
            j +
            '" class="' +
            (j === i ? "on" : "") +
            '">' +
            n +
            "<small>" +
            (stars[j] ? "Best wave " + stars[j] : "Uncharted") +
            "</small></button>",
        )
        .join("") +
      "</div><p>" +
      sectors[i][3] +
      '</p><button class="prime" id="deploy">Deploy　→</button>',
  );
  menu
    .querySelectorAll("[data-map]")
    .forEach((b) => (b.onclick = () => lobby(+b.dataset.map)));
  render();
  const saved = read("map" + i, null);
  if (saved) {
    menu.insertAdjacentHTML(
      "beforeend",
      '<button id="saved">Resume · Wave ' + (saved.wave + 1) + "</button>",
    );
    $("saved").onclick = () => resumeMap(i);
  }
  $("deploy").onclick = () => {
    prepare(i);
    mode = "game";
    panel("");
    dock();
    tone(300, 0.25, 800);
  };
}
function spawn(kind, d = 0) {
  const [, hp, speed, color, reward] = types[kind],
    max =
      hp *
      (1 + Math.max(0, wave - 1) * 0.32) *
      (1 + 0.24 * sector) *
      (1 + Math.max(0, wave - 2) * (0.095 + 0.065 * sector)) *
      Math.pow(1.16, Math.max(0, wave - 10));
  foes.push({
    kind,
    ...along(d),
    d,
    hp: max,
    max,
    speed: speed * (1 + 0.07 * sector),
    color,
    reward,
    slow: 0,
    burn: 0,
    shred: 0,
    flash: 0,
    heal: 0,
  });
}
function list(n) {
  const base = waves[(n - 1) % 10];
  const formation =
    sector === 1
      ? base.replaceAll("dd", "g")
      : sector === 2
        ? base.replaceAll("d", "rr")
        : base;
  return (
    formation + (n > 10 ? "gb".repeat(Math.min(10, Math.floor(n / 10))) : "")
  );
}
function preview() {
  const s = list(wave + 1);
  return Object.entries(key)
    .filter(([k]) => s.includes(k))
    .map(([k, v]) => s.split(k).length - 1 + " " + types[v][0])
    .join(" · ");
}
function tower() {
  return selected && towers.find((t) => dist(t, selected) < 0.1);
}
function message(t) {
  log = t;
  until = elapsed + 2;
  dock();
}
function radius(t) {
  return specs[t.id][4] + range + (t.level - 1) * 0.23;
}
function cost(t) {
  return Math.round(specs[t.id][3] * (t.level === 1 ? 0.82 : 1.4));
}
function dock() {
  checkpoint();
  const t = tower(),
    bar = $("bar"),
    info = $("info");
  if (!t) {
    bar.innerHTML = specs
      .map(
        ([n, icon, c, price], i) =>
          '<button title="' +
          specs[i][7] +
          '" data-buy="' +
          i +
          '" ' +
          (credits < price ? "disabled" : "") +
          '><i style="color:' +
          c +
          '">' +
          icon +
          "</i>" +
          n +
          " <b>₡" +
          price +
          "</b></button>",
      )
      .join("");
    bar
      .querySelectorAll("button")
      .forEach((b) => (b.onclick = () => buy(+b.dataset.buy)));
    info.innerHTML =
      (selected
        ? "<strong>Pulse range shown</strong> · Pulse, splash, slow, piercing or chain. "
        : "<strong>Tap a glowing socket</strong> to build. ") +
      (playing
        ? wave % 5 === 0
          ? "Titan releases runners twice. EMP stalls its charge."
          : "Clear all machines. Menders heal nearby allies."
        : "<br>Next · " + preview());
  } else {
    const s = specs[t.id],
      v = cost(t);
    bar.innerHTML =
      (t.level < 3
        ? t.level === 1
          ? '<button data-up="0">Upgrade <b>₡' + v + "</b></button>"
          : [0, 1]
              .map(
                (j) =>
                  '<button data-up="' +
                  j +
                  '">' +
                  s[8 + j] +
                  " <b>₡" +
                  v +
                  "</b></button>",
              )
              .join("")
        : "") +
      '<button id="aim">Aim · ' +
      ["First", "Strong", "Last"][t.aim] +
      '</button><button id="sell">Sell ₡' +
      Math.floor(t.spent * 0.75) +
      '</button><button id="back">Back</button>';
    bar.querySelectorAll("[data-up]").forEach((b) => {
      b.disabled = credits < v;
      b.onclick = () => {
        credits -= v;
        t.spent += v;
        t.level++;
        if (t.level === 3) t.branch = +b.dataset.up;
        tone(420, 0.18, 900);
        dock();
      };
    });
    $("sell").onclick = () => {
      credits += Math.floor(t.spent * 0.75);
      towers.splice(towers.indexOf(t), 1);
      dock();
    };
    $("aim").onclick = () => {
      t.aim = (t.aim + 1) % 3;
      dock();
    };
    $("back").onclick = () => {
      selected = null;
      dock();
    };
    info.innerHTML =
      "<strong>" +
      s[0] +
      " Lv " +
      t.level +
      "</strong> · " +
      Math.round(power(t)) +
      " dmg / " +
      s[6] +
      "s · " +
      radius(t).toFixed(1) +
      " range<br>" +
      (t.level === 3
        ? s[8 + t.branch] + " · " + s[10 + t.branch]
        : t.level === 2
          ? s[10] + " or " + s[11]
          : s[7]);
  }
  if (!playing && t) info.innerHTML += "<br>Next · " + preview();
  if (log && elapsed < until) info.innerHTML = "<span>" + log + "</span>";
  $("speed").textContent = tempo + "×";
  $("send").textContent = playing
    ? "Wave " + wave
    : "Send " + (wave + 1) + " ▶";
  $("send").disabled = playing || !towers.length;
  updateStats();
}
function updateStats() {
  const str =
    "<span>♥ " +
    lives +
    "</span><b>₡ " +
    credits +
    "</b><span>WAVE " +
    wave +
    (wave <= 10 ? " / 10" : " ∞") +
    "</span><span>☠ " +
    (foes.length + queue.length) +
    "</span>";
  if ($("stats").innerHTML !== str) $("stats").innerHTML = str;
  $("blast").disabled = !playing || emp > 0 || !foes.length;
  $("blast").textContent = emp > 0 ? "EMP " + Math.ceil(emp) + "s" : "EMP ⚡";
}
function buy(id) {
  if (mode !== "game" || tower()) return;
  if (!selected) return message("Select a socket first · " + specs[id][7]);
  const price = specs[id][3];
  if (price > credits) return;
  towers.push({
    ...selected,
    id,
    level: 1,
    spent: price,
    angle: 0,
    cd: 0,
    aim: 0,
  });
  credits -= price;
  tone(320, 0.2, 620);
  log = "";
  dock();
}
$("send").onclick = () => {
  if (playing || mode !== "game" || !towers.length) return;
  queue = [...list(++wave)];
  playing = true;
  next = 0;
  selected = null;
  tone(180, 0.35, 490);
  dock();
};
$("speed").onclick = () => {
  tempo = tempo === 1 ? 2 : tempo === 2 ? 3 : 1;
  dock();
};
$("blast").onclick = () => {
  if (emp > 0 || !playing || !foes.length) return;
  emp = 23;
  for (const f of foes) {
    f.stun = 2.1;
    f.hp -= f.max * 0.12;
  }
  tone(720, 0.45, 50, "triangle");
  updateStats();
};
function pause() {
  before = mode;
  mode = "pause";
  panel(
    "<small>Sector " +
      (sector + 1) +
      '</small><h1>Paused</h1><p>Rail cuts through armour. Kill green Menders early. EMP stuns all machines for two seconds and drains 12% of their maximum health.</p><div class="row"><button class="prime" id="resume">Resume</button><button id="leave">Abandon</button></div>',
  );
  $("resume").onclick = () => {
    mode = before;
    panel("");
  };
  $("leave").onclick = () => lobby(sector);
}
$("pause").onclick = pause;
function result(win) {
  if (!win) save("map" + sector, null);
  mode = "end";
  tone(win ? 400 : 200, 0.6, win ? 1000 : 40);
  panel(
    "<small>" +
      sectors[sector][0] +
      "　 /　 " +
      (win ? 10 : wave - 1) +
      " waves cleared</small><h1>" +
      (win ? "Core <em>secure</em>" : "Breach") +
      "</h1><p>Best wave cleared · " +
      (stars[sector] || 0) +
      '</p><div class="row"><button class="prime" id="restart">' +
      (win ? "Endless mode" : "Retry") +
      '</button><button id="maps">Sectors</button></div>',
  );
  $("maps").onclick = () => lobby(sector);
  $("restart").onclick = () => {
    if (!win) prepare(sector);
    mode = "game";
    panel("");
    dock();
  };
}
function reward() {
  mode = "perk";
  panel(
    "<small>Wave " +
      wave +
      '　 /　 Field upgrade</small><h1>Choose <em>one</em></h1><p>Applies to every tower for the rest of this run.</p><div class="row"><button class="prime">+20% damage</button><button>+0.4 range</button><button>+₡120 & 5 life</button></div>',
  );
  menu.querySelectorAll("button").forEach(
    (b, i) =>
      (b.onclick = () => {
        if (i === 0) damage *= 1.2;
        else if (i === 1) range += 0.4;
        else {
          credits += 120;
          lives += 5;
        }
        mode = "game";
        panel("");
        dock();
      }),
  );
}

function power(t) {
  return (
    specs[t.id][5] *
    damage *
    [0, 1, 1.78, 2.38][t.level] *
    (t.id === 0 && t.branch === 0 ? 2 : 1)
  );
}
function fire(t) {
  const s = specs[t.id],
    r = radius(t),
    a = t.branch === 0,
    b = t.branch === 1;
  const options = foes
    .filter((f) => f.hp > 0 && dist(f, t) <= r)
    .sort((u, v) =>
      t.aim === 1 ? v.hp - u.hp : t.aim === 2 ? u.d - v.d : v.d - u.d,
    );
  if (!options.length) return;
  let target = options[0],
    hits = [target];
  t.angle = Math.atan2(target.y - t.y, target.x - t.x);
  t.cd = s[6];
  t.flash = 0.12;
  if (t.id === 1 || (t.id === 2 && b))
    hits = foes.filter((f) => dist(f, target) < (a ? 1.95 : 1.18));
  if (t.id === 0 && b) hits = options.slice(0, 2);
  if (t.id === 3 && b) hits = options.slice(0, 3);
  if (t.id === 4)
    while (hits.length < (a ? 5 : 3)) {
      const end = hits.at(-1),
        other = foes
          .filter((f) => !hits.includes(f) && dist(end, f) < 1.8 && f.hp > 0)
          .sort((u, v) => dist(u, end) - dist(v, end))[0];
      if (!other) break;
      hits.push(other);
    }
  let from = t;
  for (const f of hits) {
    if (t.id === 2) {
      f.slow = 1.6;
      f.factor = a ? 0.21 : 0.53;
    }
    if (t.id === 1 && b) f.burn = 2.5;
    if (t.id === 4 && b) f.shred = 3;
    const armour = f.kind === "guard" && t.id !== 3 && !f.shred ? 0.48 : 1;
    f.hp -=
      power(t) *
      armour *
      (f.shred > 0 ? 1.25 : 1) *
      (t.id === 3 && a && f.kind === "boss" ? 3 : 1);
    f.flash = 0.08;
    if (f === target || (t.id !== 1 && t.id !== 2))
      fx.push({
        x: from.x,
        y: from.y,
        X: f.x,
        Y: f.y,
        c: s[2],
        ttl: 0.16,
        kind: t.id,
      });
    if (t.id === 4) from = f;
  }
  if (t.id === 1)
    fx.push({
      x: target.x,
      y: target.y,
      c: s[2],
      ttl: 0.24,
      size: a ? 1.95 : 1.18,
    });
  if (fx.length < 8)
    tone([520, 115, 710, 210, 390][t.id], 0.11, 55, "triangle", 0.035);
}
function step(dt) {
  elapsed += dt;
  if (log && elapsed >= until) {
    log = "";
    dock();
  }
  if (!playing) return;
  emp = Math.max(0, emp - dt);
  next -= dt;
  if (queue.length && next <= 0) {
    const kind = key[queue.shift()];
    spawn(kind);
    next = kind === "runner" ? 0.41 : 0.83;
  }
  for (const f of foes) {
    if (f.hp <= 0) continue;
    f.flash -= dt;
    f.slow -= dt;
    f.shred = Math.max(0, f.shred - dt);
    if (f.burn > 0) {
      f.hp -= dt * 38 * damage;
      f.burn -= dt;
    }
    if (f.stun > 0) {
      f.stun -= dt;
      continue;
    }
    if (f.kind === "boss") {
      // Two escort drops, each announced by a charging ring. EMP delays the deployment.
      f.drops ??= 0;
      if (f.drops < 2 && f.hp > 0 && f.hp / f.max < 0.78 - 0.36 * f.drops) {
        f.charge = (f.charge ?? 1.6) - dt;
        if (f.charge <= 0) {
          f.drops++;
          f.charge = null;
          for (const d of [-0.55, 0, 0.55])
            spawn("runner", Math.max(0, f.d + d));
          tone(90, 0.3, 310, "triangle");
        }
      }
    }
    if (f.kind === "medic" && (f.heal -= dt) <= 0) {
      for (const u of foes)
        if (u !== f && u.hp > 0 && dist(f, u) < 1.8)
          u.hp = Math.min(u.max, u.hp + 0.06 * u.max);
      f.heal = 1.1;
    }
    f.d += dt * f.speed * (f.slow > 0 ? f.factor : 1);
    Object.assign(f, along(f.d));
  }
  for (const t of towers) {
    t.flash -= dt;
    if ((t.cd -= dt) <= 0) fire(t);
  }
  let refresh = false;
  foes = foes.filter((f) => {
    if (f.hp <= 0) {
      credits += f.reward;
      refresh = true;
      fx.push({ x: f.x, y: f.y, ttl: 0.24, c: f.color, size: 0.63 });
      return false;
    }
    if (f.d >= route.length - 1.6) {
      lives -= f.kind === "boss" ? 8 : f.kind === "guard" ? 3 : 1;
      tone(145, 0.24, 32);
      return false;
    }
    return true;
  });
  if (lives <= 0) {
    lives = 0;
    updateStats();
    result(false);
    return;
  }
  if (!foes.length && !queue.length) {
    playing = false;
    credits += 30 + wave * 3;
    stars[sector] = Math.max(stars[sector] || 0, wave);
    save("ward", stars);
    fx = [];
    tone(440, 0.3, 860);
    selected = null;
    if (wave % 3 !== 0) dock();
    if (wave === 10) result(true);
    else if (wave % 3 === 0) reward();
  } else if (refresh) dock();
}
function update(dt) {
  if (mode !== "game") return;
  for (let left = dt * tempo; left > 0 && mode === "game"; left -= 1 / 60)
    step(Math.min(left, 1 / 60));
  fx = fx.filter((e) => (e.ttl -= dt) > 0);
  updateStats();
}
function choose(i) {
  selected = pads[i];
  cursor = i;
  log = "";
  dock();
  tone(560, 0.07);
}
canvas.onpointerdown = (e) => {
  if (mode !== "game") return;
  const r = canvas.getBoundingClientRect(),
    p = {
      x: (((e.clientX - r.left) * canvas.width) / r.width - ox) / unit,
      y: (((e.clientY - r.top) * canvas.height) / r.height - oy) / unit,
    };
  focusGrid = false;
  let i = pads.findIndex(
    (q) => Math.abs(q.x - p.x) < 0.5 && Math.abs(q.y - p.y) < 0.5,
  );
  if (i === -1) {
    selected = null;
    log = "";
    dock();
  } else choose(i);
};
window.onkeydown = (e) => {
  if (e.repeat && !e.key.startsWith("Arrow")) return;
  if (e.code === "KeyP") {
    if (mode === "pause") $("resume").click();
    else if (mode === "game") pause();
    return;
  }
  if (mode !== "game") return;
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    focusGrid = true;
    const [dx, dy] = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    const a = pads[cursor],
      cost = (p) =>
        dist(a, p) + Math.abs((p.x - a.x) * dy + (p.y - a.y) * dx) * 3;
    const to = pads
      .filter((p) => (p.x - a.x) * dx + (p.y - a.y) * dy > 0)
      .sort((a, b) => cost(a) - cost(b))[0];
    choose(to ? pads.indexOf(to) : cursor);
  }
  if (e.key >= "1" && e.key <= "5") buy(+e.key - 1);
  if (e.key === "Enter" && e.target.tagName !== "BUTTON") $("send").click();
  if (e.code === "KeyE") $("blast").click();
  if (e.code === "KeyF") $("speed").click();
  if (e.key === "Escape") {
    selected = null;
    dock();
  }
};
function resize() {
  fit();
  const W = canvas.width,
    H = canvas.height,
    top = ($("stats").offsetHeight * W) / canvas.clientWidth;
  unit = Math.min(W / 12, (H - top) / 8);
  ox = (W - 11 * unit) / 2;
  oy = top + (H - top - 7 * unit) / 2;
  // Cache the entire static board, including circuit traces and extruded city blocks.
  rect(0, 0, W, H, grad(0, H, "#101831", "#040a16"));
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(unit, unit);
  const rnd = seeded(280 + sector);
  for (let i = -9; i < 21; i++)
    for (let j = -3; j < 11; j++) {
      const p = { x: i, y: j };
      rect(
        i - 0.49,
        j - 0.49,
        0.98,
        0.98,
        rnd() < 0.45 ? "#101d34" : "#13223b",
      );
      if (pads.some((q) => !dist(p, q)) || route.some((q) => !dist(p, q)))
        continue;
      const a = i - 0.41,
        b = j - 0.4,
        h = 0.08 + rnd() * 0.23;
      rect(a, b, 0.84, 0.85, "#020a17");
      rect(a, b - h, 0.84, 0.8, "#253c54");
      rect(a + 0.04, b - h + 0.04, 0.76, 0.72, "#0a172e");
      for (let k = 0; k < 5; k++)
        rect(
          a + 0.12,
          b - h + 0.1 + k * 0.12,
          0.57,
          0.06,
          k === 0 && rnd() < 0.34 ? tint : "#1d3046",
        );
      for (let k = 0; k < 4; k++)
        rect(
          a + 0.08 + k * 0.18,
          b + 0.82 - h,
          0.1,
          0.08,
          rnd() < 0.52 ? "#3c637a" : tint,
        );
    }
  ctx.lineJoin = "round";
  const points = path.flat();
  line("#020818", 1, ...points);
  line(tint + "9c", 0.89, ...points);
  line("#263351", 0.82, ...points);
  line("#1c2843", 0.62, ...points);
  ctx.setLineDash([0.16, 0.2]);
  line(tint + "62", 0.032, ...points);
  ctx.setLineDash([]);
  for (let i = 1; i < route.length - 1; i++) {
    const p = route[i],
      q = route[i + 1];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x));
    if (i % 3 === 1) line(tint, 0.055, -0.09, -0.15, 0.06, 0, -0.09, 0.15);
    else line("#354667", 0.024, -0.45, -0.36, -0.45, 0.36);
    ctx.restore();
  }
  for (const { x, y } of pads) {
    rect(x - 0.432, y - 0.36, 0.864, 0.86, "#050b17");
    rect(x - 0.428, y - 0.43, 0.856, 0.85, "#34516a");
    rect(x - 0.4, y - 0.4, 0.8, 0.78, "#132a40");
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        line(
          tint,
          0.025,
          x + 0.21 * a,
          y + 0.37 * b,
          x + 0.37 * a,
          y + 0.37 * b,
          x + 0.37 * a,
          y + 0.21 * b,
        );
    line("#85aec4", 0.055, x - 0.1, y, x + 0.1, y);
    line("#85aec4", 0.055, x, y - 0.1, x, y + 0.1);
  }
  ctx.restore();
  board = document.createElement("canvas");
  board.width = W;
  board.height = H;
  board.getContext("2d").drawImage(canvas, 0, 0);
}

function render() {
  ctx.drawImage(board, 0, 0);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(unit, unit);
  const time = reduced.matches ? 0 : elapsed;
  for (const [p, c, s] of [
    [route[1], "#ff5669", "IN"],
    [route.at(-2), "#5efdda", "◆"],
  ]) {
    ctx.save();
    ctx.translate(p.x, p.y);
    oval(0, 0, 0.51, 0.51, c + "44");
    oval(0, 0, 0.42, 0.42, "#0d1028");
    ctx.fillStyle = c;
    ctx.textAlign = "center";
    ctx.font = "bold .33px monospace";
    ctx.fillText(s, 0, 0.11);
    ctx.rotate(time);
    for (let k = 0; k < 4; k++) {
      line(c, 0.05, -0.3, -0.31, -0.13, -0.43, 0.1, -0.43);
      ctx.rotate(tau / 4);
    }
    ctx.restore();
  }
  if (selected) {
    const t = tower(),
      { x, y } = selected;
    if (!t) {
      const r = 2.35 + range;
      oval(x, y, r, r, "#6dfcdb13");
      ctx.strokeStyle = "#6dfcdb77";
      ctx.lineWidth = 0.025;
      ctx.stroke();
    }
    if (t) {
      const r = radius(t);
      oval(x, y, r, r, specs[t.id][2] + "18");
      ctx.strokeStyle = specs[t.id][2];
      ctx.lineWidth = 0.025;
      ctx.stroke();
    }
    ctx.strokeStyle = "#fff3a5";
    ctx.lineWidth = 0.05;
    ctx.strokeRect(x - 0.45, y - 0.45, 0.9, 0.9);
  }
  for (const t of towers) {
    const c = specs[t.id][2];
    ctx.save();
    ctx.translate(t.x, t.y);
    oval(0, 0.07, 0.44, 0.39, "#050c19");
    oval(0, 0, 0.41, 0.41, c);
    oval(0, 0, 0.37, 0.37, "#102434");
    for (let k = 0; k < 8; k++) {
      rect(-0.04, -0.38, 0.08, 0.13, "#4b6578");
      ctx.rotate(tau / 8);
    }
    ctx.save();
    ctx.rotate(t.angle);
    const fired = t.flash > 0;
    if (t.level === 3) {
      ctx.save();
      ctx.rotate(time * (t.branch ? 1 : -1));
      for (let j = 0; j < (t.branch ? 4 : 3); j++) {
        rect(-0.08, -0.46, 0.16, 0.06, "#ffe779");
        ctx.rotate(tau / (t.branch ? 4 : 3));
      }
      ctx.restore();
    }
    if (t.id === 2 || t.id === 4) {
      for (let j = 0; j < (t.id === 2 ? 6 : 3); j++) {
        poly(c, 0.06, -0.12, 0.42, 0, 0.06, 0.12);
        ctx.rotate(t.id === 2 ? tau / 6 : tau / 3);
      }
    } else {
      const len = t.id === 3 ? 0.67 : 0.48,
        w = t.id === 1 ? 0.18 : 0.08;
      for (const b of t.id === 0 ? [-0.12, 0.12] : [0]) {
        rect(0, b - w, len, w * 2, "#030814");
        rect(0.12, b - w + 0.035, len - 0.14, w, "#7292ae");
        rect(len - 0.11, b - w, 0.09, w * 2, c);
        if (fired) oval(len, b, 0.12, 0.12, "#fff");
      }
    }
    oval(0, 0, 0.25, 0.25, "#081226");
    oval(0, 0, 0.18, 0.18, c);
    oval(-0.04, -0.04, 0.09, 0.09, "white");
    ctx.restore();
    for (let j = 0; j < t.level; j++)
      rect((j - (t.level - 1) / 2) * 0.14 - 0.05, 0.31, 0.1, 0.075, "#fffbb2");
    ctx.restore();
  }
  for (const f of foes) {
    const scale = f.kind === "boss" ? 1.45 : f.kind === "runner" ? 0.78 : 1,
      c = f.stun > 0 ? "#fff" : f.slow > 0 ? "#7acbff" : f.color;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(scale, scale);
    if (f.charge > 0) {
      oval(0, 0, 0.6, 0.6, "#ff44562a");
      ctx.beginPath();
      ctx.arc(0, 0, 0.54, -tau / 4, tau * (0.75 - f.charge / 1.6));
      ctx.lineWidth = 0.055;
      ctx.strokeStyle = "#ffb551";
      ctx.stroke();
    }
    if (f.kind === "medic" && f.heal > 0.85) {
      oval(0, 0, 1.8, 1.8, "#52ffbc18");
    }
    oval(0, 0.11, 0.34, 0.24, "#020818bc");
    ctx.save();
    ctx.rotate(Math.floor(f.d) % 2 ? 0.09 : -0.09);
    for (const j of [-1, 1]) {
      rect(j * 0.24 - 0.065, -0.16, 0.13, 0.38, "#0c0a20");
      rect(j * 0.24 - 0.05, -0.17, 0.1, 0.25, c);
      if (f.kind === "boss" || f.kind === "guard")
        rect(j * 0.23 - 0.1, -0.23, 0.2, 0.16, "#e1e2ff");
    }
    poly(
      "#030722",
      -0.24,
      -0.17,
      0,
      -0.32,
      0.24,
      -0.17,
      0.2,
      0.19,
      0,
      0.27,
      -0.2,
      0.19,
    );
    poly(
      f.flash > 0 ? "white" : c,
      -0.18,
      -0.15,
      0,
      -0.28,
      0.18,
      -0.15,
      0.18,
      0.11,
      0,
      0.19,
      -0.18,
      0.11,
    );
    rect(-0.17, -0.09, 0.34, 0.12, "#140924");
    rect(-0.1, -0.06, 0.2, 0.055, "white");
    if (f.kind === "medic") {
      rect(-0.03, -0.24, 0.06, 0.36, "white");
      rect(-0.14, -0.1, 0.28, 0.06, "white");
    }
    if (f.burn > 0) oval(0, 0.19, 0.1, 0.1, "#ff982e");
    ctx.restore();
    rect(-0.3, -0.43, 0.6, 0.065, "#080a14");
    rect(-0.3, -0.43, (0.6 * f.hp) / f.max, 0.065, c);
    ctx.restore();
  }
  for (const e of fx) {
    ctx.globalAlpha = clamp(e.ttl * 7, 0, 1);
    if (e.size) {
      const r = e.size * (1 - e.ttl / 0.25);
      oval(e.x, e.y, r, r, e.c + "36");
      ctx.strokeStyle = e.c;
      ctx.lineWidth = 0.04;
      ctx.stroke();
    } else {
      line(e.c, 0.07, e.x, e.y, e.X, e.Y);
      line("white", 0.022, e.x, e.y, e.X, e.Y);
    }
  }
  ctx.restore();
}
window.addEventListener("resize", () => {
  resize();
  render();
});
lobby();
loop(update, render, () => mode === "game");
