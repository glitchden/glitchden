"use strict";
const sites = [
  [
    "Lumen Reef",
    "reef",
    "Recover the lost lens below the coral shelf. Watch for drifting jellies.",
    "#64fff1",
  ],
  [
    "The Mourning Star",
    "wreck",
    "Ping sonar within 9 m of both brass locks to release the ship’s log. Watch the current.",
    "#9ee5fc",
  ],
  [
    "Black Furnace",
    "vent",
    "Stay within 6 m of each stabiliser until its ring fills. Retrieve the ember core and evade the Leviathan.",
    "#ffa46f",
  ],
];
const gear = [
  ["Air flask", "+18 seconds of air"],
  ["Dive fins", "+12% swim speed"],
  ["Hull plates", "+1 hit point"],
  ["Echo coil", "−1 second sonar recharge"],
];
const data = read("pelagic.1", {
  open: 0,
  rank: [0, 0, 0, 0],
  bank: 0,
  best: [0, 0, 0],
  cleared: [false, false, false],
});
const held = new Set(),
  axis = { x: 0, y: 0 },
  dock = { x: 900, y: 122 },
  width = 1800;
let state,
  level,
  depth,
  p,
  objects,
  fish,
  goal,
  elapsed,
  sonar,
  burst,
  air,
  health,
  bag,
  artifact,
  alertTime,
  notice,
  noticeTime,
  art,
  camX,
  camY,
  W,
  H,
  scale,
  particles,
  flow,
  terrain,
  vis;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  capacity = () => 55 + 18 * data.rank[0],
  maxHealth = () => 4 + data.rank[2];
function picture(name) {
  if (art?.getAttribute("src") === name) return;
  art = new Image();
  art.onload = draw;
  art.src = name;
}
function resize() {
  fit();
  scale = Math.min(canvas.height / 590, canvas.width / 490);
  W = canvas.width / scale;
  H = canvas.height / scale;
  draw();
}
function stopKeys() {
  held.clear();
  axis.x = axis.y = 0;
  $("stick").querySelector("i").style.transform = "";
}
function card(tag, title, copy, choices) {
  stopKeys();
  panel(
    "<small>" +
      tag +
      "</small><h1>" +
      title +
      "</h1><p>" +
      copy +
      '</p><div class="row">' +
      choices
        .map(
          ([id, label, fn, hint, disabled], i) =>
            '<button id="' +
            id +
            '" ' +
            (i ? "" : 'class="prime"') +
            (disabled ? " disabled" : "") +
            ">" +
            label +
            (hint ? "<span>" + hint + "</span>" : "") +
            "</button>",
        )
        .join("") +
      "</div>",
  );
  for (const [id, , fn] of choices) $(id).onclick = fn;
  resize();
}
function home() {
  state = "port";
  picture("../../assets/spotlight/abyssal.webp");
  card(
    "Trench survey　 /　 " +
      data.cleared.filter(Boolean).length +
      " of 3 recovered",
    "Abyssal",
    "Three signals are still transmitting from the deep. Dive for luminous pearls, recover each lost relic and reach the bell before your air runs out.",
    [
      ["start", "Dive sites", chart],
      ["shop", "Workshop · " + data.bank, shop],
      ["guide", "Field guide", () => guide(home)],
    ],
  );
}
function guide(back) {
  card(
    "Dive manual",
    "Field <em>guide</em>",
    "Follow the amber compass to four pearls, the relic and then your bell. Swim over pickups. Blue bubble stations refill air once and repair one hit. Sonar stuns nearby predators and reveals distant resources. Dash through danger for 3 air. The relic wakes a hunter. Only cargo returned to the bell is banked.",
    [["back", "Back", back]],
  );
}
function chart() {
  state = "port";
  picture("../../assets/spotlight/abyssal.webp");
  card(
    "Pearls in reserve　 /　 " + data.bank,
    "Dive <em>sites</em>",
    "Each expedition needs four pearls and its relic. Extra pearls buy permanent gear. Revisit any charted site.",
    sites
      .map(([name], i) => [
        "site" + i,
        name,
        () => brief(i),
        i > data.open
          ? "Uncharted"
          : data.best[i]
            ? "Best haul · " + data.best[i] + " pearls"
            : "Depth · " + (240 + i * 50) + " m",
        i > data.open,
      ])
      .concat([["home", "Back", home]]),
  );
}
function brief(i) {
  state = "port";
  picture(sites[i][1] + ".webp");
  card(
    "Expedition 0" + (i + 1) + "　 /　 " + capacity() + "s air",
    sites[i][0],
    sites[i][2] +
      " Return to the diving bell with the relic and four pearls. Use sonar to find air.",
    [
      ["dive", "Descend", () => begin(i)],
      ["back", "Other sites", chart],
    ],
  );
}
function shop() {
  state = "port";
  card(
    "Reserve　/　" + data.bank + " pearls",
    "Work<em>shop</em>",
    "Upgrades apply to every dive. Each piece takes two upgrades.",
    gear
      .map(([name, hint], i) => {
        const n = data.rank[i],
          cost = 4 + n * 2;
        return [
          "gear" + i,
          name + " " + n + "/2",
          () => {
            if (data.rank[i] !== n || n >= 2 || data.bank < cost) return;
            data.bank -= cost;
            data.rank[i]++;
            save("pelagic.1", data);
            tone(480, 0.3, 880);
            shop();
          },
          n >= 2 ? "Fully upgraded" : hint + " · " + cost + " pearls",
          n >= 2 || data.bank < cost,
        ];
      })
      .concat([["home", "Back", home]]),
  );
}
function note(s, time = 2.2) {
  notice = s;
  noticeTime = time;
}
function begin(i) {
  level = i;
  depth = 2400 + i * 500;
  state = "dive";
  elapsed = sonar = burst = bag = alertTime = vis = 0;
  goal = null;
  artifact = false;
  air = capacity();
  health = maxHealth();
  flow = 0;
  p = {
    ...dock,
    y: dock.y + 93,
    vx: 0,
    vy: 0,
    face: 1,
    hurt: 0,
    phase: 0,
    boost: 0,
  };
  objects = [];
  fish = [];
  particles = [];
  terrain = [];
  const rand = seeded(i * 592 + 57);
  for (let j = 0; j < 10; j++) {
    const y = 350 + (j * (depth - 650)) / 10,
      x = 900 + Math.sin(j * 1.96 + i * 0.6) * 510;
    objects.push({ kind: "pearl", x, y });
    if (j === 2 || j === 5 || j === 8)
      objects.push({ kind: "air", x: 900 + (j % 2 ? 180 : -180), y: y + 80 });
    if (j > 0)
      fish.push({
        kind: j % 3 === 1 ? "jelly" : j % 3 === 2 ? "eel" : "ray",
        x: 900,
        y,
        base: y,
        phase: j * 1.78,
        stun: 0,
        cd: 1.5,
        vx: 0,
        vy: 0,
      });
    if (i === 2 && j % 2)
      objects.push({
        kind: "vent",
        x: 830 + Math.sin(j) * 320,
        y: y + 110,
        phase: j,
      });
  }
  if (i)
    for (let j = 0; j < 2; j++)
      objects.push({
        kind: "seal",
        x: j ? 1430 : 365,
        y: depth * (j ? 0.79 : 0.55),
        charge: 0,
      });
  objects.push({ kind: "relic", x: 900, y: depth - 138 });
  for (let j = 0; j < 90; j++)
    terrain.push({
      x: rand() * width,
      y: rand() * depth,
      h: rand() * 50 + 10,
      size: rand(),
    });
  stopKeys();
  picture(sites[i][1] + ".webp");
  panel("");
  resize();
  note("Follow the gold marker • Collect 4 pearls");
  tone(440, 0.45, 90);
}
function pause() {
  state = "paused";
  card(
    sites[level][0] + "　 /　 " + Math.ceil(air) + "s air",
    "Dive <em>paused</em>",
    "Your cargo is safe while paused. Abandoning this dive forfeits the unbanked haul.",
    [
      [
        "resume",
        "Resume",
        () => {
          state = "dive";
          panel("");
          resize();
        },
      ],
      ["guide", "Field guide", () => guide(pause)],
      ["abandon", "Abandon dive", home],
    ],
  );
}
$("pause").onclick = pause;
function finish(success) {
  if (state !== "dive") return;
  state = "report";
  if (success) {
    data.bank += bag;
    data.best[level] = Math.max(data.best[level], bag);
    data.cleared[level] = true;
    data.open = Math.max(data.open, Math.min(2, level + 1));
    save("pelagic.1", data);
    tone(360, 0.6, 860);
    card(
      "Recovered　/　" + sites[level][0],
      level === 2 ? "Into the <em>light</em>" : "Safe <em>return</em>",
      (level === 2
        ? "All three signals fall silent. The survey ship turns for home. "
        : "A new descent is charted. ") +
        bag +
        " pearls banked in " +
        Math.ceil(elapsed) +
        " seconds. " +
        data.bank +
        " available.",
      [
        ["shop", "Workshop", shop],
        ["next", "Dive sites", chart],
        ["home", "Title", home],
      ],
    );
  } else {
    tone(170, 0.6, 38);
    card(
      sites[level][0] + "　 /　 " + Math.round(p.y / 10) + " m",
      air <= 0 ? "Out of <em>air</em>" : "Suit <em>breached</em>",
      "The rescue line brought you up without your haul. Your stored pearls and gear are safe. Follow the blue bubble markers to refill and repair.",
      [
        ["retry", "Retry dive", () => begin(level)],
        ["next", "Dive sites", chart],
      ],
    );
  }
}
function ping() {
  if (state !== "dive" || sonar > 0) return;
  sonar = 6 - data.rank[3];
  vis = 2.5;
  for (const f of fish)
    if (dist(f, p) < 345) f.stun = f.kind === "hunter" ? 1.65 : 3;
  tone(940, 0.65, 260);
  note("Sonar • Nearby predators stunned", 1.3);
  if (level === 1)
    for (const q of objects)
      if (q.kind === "seal" && !q.taken && dist(q, p) < 90) collect(q);
}
function dash() {
  if (state !== "dive" || burst > 0 || air <= 3) return;
  const [dx, dy] = direction(),
    len = Math.hypot(dx, dy);
  p.dx = len ? dx / len : p.face;
  p.dy = len ? dy / len : 0;
  p.boost = 0.28;
  burst = 2.7;
  air -= 3;
  tone(155, 0.23, 550, "triangle");
}
function direction() {
  const k = (a, b) => Number(held.has(a) || held.has(b));
  return [
    axis.x + k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft"),
    axis.y + k("KeyS", "ArrowDown") - k("KeyW", "ArrowUp"),
  ];
}
function hit() {
  if (p.hurt > 0 || p.boost > 0) return;
  health--;
  p.hurt = 2;
  note("Suit hit • Dash or use sonar", 1.45);
  tone(180, 0.21, 36, "triangle");
}
function returnHint() {
  return bag < 4
    ? "Find " + (4 - bag) + (bag === 3 ? " more pearl" : " more pearls")
    : "Return to the diving bell";
}
function collect(o) {
  o.taken = true;
  if (o.kind === "pearl") {
    bag++;
    tone(650, 0.2, 1200);
    note(bag + " pearls aboard", 1);
  }
  if (o.kind === "air") {
    air = capacity();
    health = Math.min(maxHealth(), health + 1);
    tone(280, 0.42, 850);
    note("Air refilled • Suit repaired");
  }
  if (o.kind === "seal") {
    tone(391, 0.35, 901);
    note(
      remaining()
        ? "One more " + (level === 1 ? "lock" : "stabiliser")
        : bag < 4
          ? returnHint()
          : "Relic unlocked • Follow the marker",
    );
  }
  if (o.kind === "relic") {
    artifact = true;
    alertTime = 2.5;
    note("Hunter awake • " + returnHint(), 3);
    tone(110, 0.95, 35, "triangle");
    fish.push({ kind: "hunter", x: 420, y: depth - 60, stun: 0, phase: 0 });
  }
}
function remaining() {
  return objects.filter((q) => q.kind === "seal" && !q.taken).length;
}
function target() {
  const choices = objects.filter(
    (o) =>
      !o.taken &&
      o.kind === (bag < 4 ? "pearl" : remaining() ? "seal" : "relic"),
  );
  return choices.sort((a, b) => dist(p, a) - dist(p, b))[0] || dock;
}
function step(dt) {
  elapsed += dt;
  air -= dt;
  sonar -= dt;
  burst -= dt;
  p.boost -= dt;
  p.hurt -= dt;
  vis = (vis || 0) - dt;
  alertTime -= dt;
  noticeTime -= dt;
  if (air <= 0) {
    finish(false);
    return;
  }
  const [dx, dy] = direction(),
    len = Math.max(1, Math.hypot(dx, dy)),
    speed = 170 + data.rank[1] * 20;
  if (dx) p.face = Math.sign(dx);
  const swimming = dx || dy;
  p.phase += dt * (swimming ? 9 : 3);
  flow =
    level === 1 && Math.abs(p.y - depth * 0.53) < 230
      ? 55 * Math.sin(elapsed * 0.8) + 36
      : 0;
  p.vx += ((dx / len) * speed + flow - p.vx) * dt * 9;
  p.vy += ((dy / len) * speed - p.vy) * dt * 9;
  p.x = clamp(p.x + dt * (p.boost > 0 ? p.dx * 560 : p.vx), 75, width - 75);
  p.y = clamp(p.y + dt * (p.boost > 0 ? p.dy * 560 : p.vy), 70, depth - 62);
  if (
    !reduced.matches &&
    Math.floor(elapsed * 7) !== Math.floor((elapsed - dt) * 7)
  )
    particles.push({ x: p.x + 10 * p.face, y: p.y - 12, t: 1.35 });
  particles = particles.filter((b) => {
    b.y -= 45 * dt;
    b.x += Math.sin(b.t * 11) * dt * 8;
    return (b.t -= dt) > 0;
  });
  for (const o of objects) {
    if (o.kind === "vent") {
      if (
        (elapsed + o.phase) % 4.6 > 3.5 &&
        Math.abs(o.x - p.x) < 47 &&
        p.y < o.y + 10 &&
        p.y > o.y - 205
      )
        hit();
    } else if (o.kind === "seal" && !o.taken) {
      if (level === 2) {
        o.charge = clamp(
          o.charge + dt * (dist(o, p) < 60 ? 0.65 : -0.28),
          0,
          1,
        );
        if (o.charge >= 1) collect(o);
      }
    } else if (!o.taken && dist(o, p) < 44) {
      if (o.kind === "relic" && remaining()) {
        note("Relic locked • Follow the marker", 0.7);
        continue;
      }
      collect(o);
    }
  }
  for (const f of fish) {
    f.stun -= dt;
    if (f.stun > 0) continue;
    const r = dist(f, p),
      a = elapsed + f.phase;
    if (f.kind === "hunter") {
      if (alertTime > 0) continue;
      const charge = elapsed % 5.4;
      f.warning = charge > 3.5 && charge < 4.45;
      const pace =
        (r > 315 ? 255 : charge > 4.45 ? 280 : charge > 3.5 ? 65 : 138) +
        level * 6;
      f.x += ((p.x - f.x) * dt * pace) / Math.max(1, r);
      f.y += ((p.y - f.y) * dt * pace) / Math.max(1, r);
      f.face = Math.sign(p.x - f.x);
    } else if (f.kind === "eel") {
      f.cd -= dt;
      if (f.cd <= 0 && r < 330) {
        f.cd = 3.5;
        f.vx = ((p.x - f.x) / Math.max(1, r)) * 285;
        f.vy = ((p.y - f.y) / Math.max(1, r)) * 285;
      }
      if (f.cd > 2.75) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
      } else {
        f.x += dt * (900 + Math.sin(a * 0.63) * 540 - f.x) * 0.62;
        f.y += dt * (f.base - f.y) * 0.9;
      }
      f.face = Math.sign(f.cd > 2.75 ? f.vx : p.x - f.x);
    } else {
      f.x = 900 + Math.sin(a * 0.51) * (f.kind === "ray" ? 687 : 455);
      f.y = f.base + Math.sin(a * 1.8) * 50;
      f.face = Math.sign(Math.cos(a * 0.51));
    }
    if (dist(f, p) < (f.kind === "hunter" ? 67 : 38)) hit();
  }
  if (health <= 0) {
    finish(false);
    return;
  }
  if (artifact && bag >= 4 && dist(p, dock) < 68) {
    finish(true);
    return;
  }
  goal = target();
}
function update(dt) {
  for (let left = dt; left > 0 && state === "dive"; left -= 1 / 100)
    step(Math.min(left, 0.01));
}
$("ping").onclick = ping;
$("burst").onclick = dash;
const stick = $("stick");
function aim(e) {
  const r = stick.getBoundingClientRect(),
    x = e.clientX - r.x - r.width / 2,
    y = e.clientY - r.y - r.height / 2,
    n = Math.max(30, Math.hypot(x, y));
  axis.x = x / n;
  axis.y = y / n;
  stick.firstElementChild.style.transform =
    "translate(" + axis.x * 30 + "px," + axis.y * 30 + "px)";
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId);
  aim(e);
};
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) aim(e);
};
stick.onlostpointercapture = () => {
  axis.x = axis.y = 0;
  stick.firstElementChild.style.transform = "";
};
window.addEventListener("keydown", (e) => {
  if (!e.repeat && ["Escape", "KeyP"].includes(e.code)) {
    if (state === "dive") pause();
    else $("resume")?.click();
    return;
  }
  if (state !== "dive") return;
  if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
  held.add(e.code);
  if (e.repeat) return;
  if (e.code === "Space") ping();
  if (e.code.startsWith("Shift")) dash();
});
window.addEventListener("keyup", (e) => held.delete(e.code));
window.addEventListener("blur", () => {
  if (state === "dive") pause();
});

function glow(x, y, r, c) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c);
  g.addColorStop(1, "transparent");
  rect(x - r, y - r, 2 * r, 2 * r, g);
}
function ring(x, y, r, c, w = 1) {
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.stroke();
}
function label(str, x, y, color = "#fff") {
  ctx.font = "bold 14px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "#01101f";
  ctx.fillText(str, x + 1, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function diver(t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.hurt > 0) ring(0, 0, 32, "#ff755a", 2);
  if (p.boost > 0) glow(0, 0, 63, "#89eaffaa");
  ctx.scale(p.face, 1);
  ctx.rotate(clamp(p.vy / 340, -0.5, 0.5) * 0.8);
  const beam = ctx.createLinearGradient(10, 0, 190, 0);
  beam.addColorStop(0, "#fffbc989");
  beam.addColorStop(1, "#faffcc00");
  poly(beam, 15, -10, 204, -66, 204, 54, 15, -4);
  for (let j of [-1, 1]) {
    const kick = j * Math.sin(t) * 10;
    line("#051827", 8, -10, 4, -23, 7 + j * 3, -37, 8 + kick);
    poly(
      "#ffb547",
      -35,
      5 + kick,
      -52,
      1 + kick,
      -48,
      10 + kick,
      -36,
      11 + kick,
    );
    line("#77bfd4", 2, -16, 2, -28, 6 + j * 2);
  }
  oval(-6, 0, 19, 11, "#072032");
  rect(-22, -13, 24, 7, "#e68b38");
  rect(-20, -13, 19, 2, "#ffdf90");
  line("#0c2738", 7, -5, 1, 3, 13, 20, 9);
  line("#efa43b", 3, 8, 12, 20, 9);
  oval(7, -6, 14, 15, "#b6662a");
  ring(7, -6, 14, "#ffce7c", 2);
  oval(11, -7, 10, 11, "#072332");
  oval(13, -8, 7, 8, "#32cfd7");
  oval(14, -10, 5, 3, "#dfffff");
  rect(15, -16, 5, 4, "#fffdce");
  ctx.restore();
}
function creature(f, t) {
  ctx.save();
  ctx.translate(f.x, f.y);
  const a = t * 4 + f.phase;
  if (f.stun > 0) {
    ring(0, 0, 44, "#91feff", 2);
    ctx.globalAlpha = 0.55;
  }
  if (f.kind === "jelly") {
    glow(0, 0, 74, "#ff36ac60");
    for (let j = -3; j <= 3; j++) {
      ctx.beginPath();
      ctx.moveTo(j * 6, 0);
      ctx.bezierCurveTo(
        j * 7 + Math.sin(a) * 12,
        14,
        j * 9 - 11,
        28,
        j * 6 + Math.sin(a + j) * 12,
        43 + 8 * Math.sin(a * 0.6 + j),
      );
      ctx.strokeStyle = j % 2 ? "#ff8cdc" : "#ff57ab";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    oval(
      0,
      -6,
      25 + 3 * Math.sin(a),
      17,
      grad(-22, 31, "#fff1fd", "#fe57c9", "#7b2786"),
    );
    oval(0, 4, 24, 6, "#923289");
    oval(0, 4, 13, 4, "#ffb5ef");
    for (let k = -2; k <= 2; k++)
      oval(k * 8, -10 + Math.abs(k) * 2, 2, 2, "#ffe2f8");
  } else {
    ctx.scale(f.face || 1, 1);
    if (f.kind === "ray") {
      const flap = Math.sin(a) * 14;
      poly("#446aaa", 19, 0, -24, -39 - flap, -13, 0, -24, 39 + flap);
      line("#6edcf5", 2, -24, -39 - flap, 19, 0, -24, 39 + flap);
      oval(0, 0, 21, 10, "#142744");
      line("#467db7", 3, -14, 0, -54, Math.sin(a) * 8);
    } else {
      const large = f.kind === "hunter";
      if (large) {
        ctx.scale(1.8, 1.8);
        if (f.warning) glow(0, 0, 64, "#ff423cdd");
        poly("#35687c", -8, -10, -22, -24, -35, -7);
        poly("#184358", -7, 7, -18, 19, -28, 9);
      }
      if (!large && f.cd < 0.55 && dist(f, p) < 330)
        glow(0, 0, 55, "#ff3b2777");
      for (let j = 12; j > 0; j--) {
        const v = Math.sin(a + j * 0.52) * j * 0.85;
        oval(-j * 4, v, 7, 12 - j * 0.73, "#092036");
        oval(-j * 4, v - 7 + j * 0.43, 2, 1.5, "#ff717a");
      }
      oval(4, 0, 23, 16, "#0a1a2b");
      poly("#c6345b", 9, 2, 30, -7, 26, 11, 14, 10);
      for (let k = 0; k < 4; k++)
        poly(
          "#ffecc5",
          12 + k * 4,
          1 - k * 2,
          15 + k * 4,
          k * 0.6 + 4,
          16 + k * 4,
          -1 - k * 2,
        );
      if (large) {
        line("#7db7cc", 1, 1, -14, 8, -32, 22, -36, 28, -26);
        glow(28, -26, 22, "#fefeb5");
        oval(28, -26, 4, 4, "#ffffbb");
      }
    }
    oval(10, -5, 4, 4, "#ff4663");
    oval(11, -6, 1.5, 1.5, "#fff");
  }
  ctx.restore();
}
function pickup(o, t) {
  const a = t + o.x;
  ctx.save();
  ctx.translate(o.x, o.y);
  if (o.kind === "vent") {
    const phase = (elapsed + o.phase) % 4.6;
    poly("#07101e", -35, 45, -20, 0, 19, 0, 35, 45);
    oval(0, 0, 20, 6, "#ff7942");
    if (phase > 2.5) {
      rect(-39, -205, 78, 205, phase > 3.5 ? "#ff6c3c88" : "#ff673526");
      if (phase <= 3.5) label("VENT", 0, -110, "#ffbb63");
      else
        for (let j = 0; j < 15; j++)
          oval(Math.sin(j) * 24, -(t * 165 + j * 25) % 202, 7, 13, "#ff9e578c");
    }
  } else if (o.kind === "air") {
    glow(0, 0, 65, "#00eeff80");
    ring(0, 0, 22, "#90edff", 2);
    label("O₂", 0, 5, "#c9ffff");
    for (let j = 0; j < 8; j++)
      ring(
        Math.sin(a + j) * 15,
        -(t * 25 + j * 9) % 76,
        2 + (j % 3),
        "#b4ffff",
      );
  } else if (o.kind === "seal") {
    const r = level === 1 ? 90 : 60;
    glow(0, 0, r, "#ffc34780");
    ring(0, 0, r, "#ffd479aa", 2);
    rect(-13, -10, 26, 24, "#c68846");
    rect(-9, -6, 18, 16, "#291c1d");
    oval(0, 0, 5, 5, "#ffdd93");
    if (level === 2) {
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 2, tau * o.charge - Math.PI / 2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#83ffe2";
      ctx.stroke();
    }
    label(level === 1 ? "PING SONAR" : "HOLD HERE", 0, -22, "#ffe2aa");
  } else if (o.kind === "relic") {
    glow(0, 0, 72, "#ed79ff99");
    poly("#c164f2", 0, -25, 18, 0, 0, 25, -18, 0);
    poly("#ffe7ff", 0, -25, 0, 0, -18, 0);
    ring(0, 0, 31, "#f7a5ff");
    label("RELIC", 0, -39);
  } else {
    const y = Math.sin(a * 1.8) * 4;
    glow(0, y, 47, "#ffd97099");
    oval(0, y, 11, 11, grad(y - 12, 24, "#ffffed", "#ffe195", "#ac632d"));
    oval(-3, y - 4, 4, 3, "white");
    ring(0, y, 17, "#ffe9a488");
  }
  ctx.restore();
}
function marker(q, color, str, always = false) {
  const dx = q.x - p.x,
    dy = q.y - p.y,
    r = Math.hypot(dx, dy),
    angle = Math.atan2(dy, dx);
  if (r < 80) return;
  if (!always && r < Math.min(W, H) * 0.33) return;
  const d = Math.min(W * 0.32, H * 0.22, r - 27),
    x = p.x + d * Math.cos(angle),
    y = p.y + d * Math.sin(angle);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  poly(color, 13, 0, -6, -8, -2, 0, -6, 8);
  ctx.restore();
  label(str + " " + Math.round(r / 10) + "m", x, y + 23, color);
}
function draw() {
  if (!W) return;
  const active = state === "dive" || state === "paused" || state === "report";
  const time = reduced.matches || !active ? 0 : elapsed;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  rect(0, 0, W, H, "#021525");
  if (art?.naturalWidth) {
    const zoom = Math.max(W / art.width, H / art.height) * (active ? 1.26 : 1);
    ctx.drawImage(
      art,
      (W - art.width * zoom) * (active ? p.x / width : 0.5),
      (H - art.height * zoom) * (active ? p.y / depth : 0.5),
      art.width * zoom,
      art.height * zoom,
    );
  }
  if (!active) return;
  rect(0, 0, W, H, "#01152e64");
  const light = ctx.createRadialGradient(
    W / 2,
    H / 2,
    65,
    W / 2,
    H / 2,
    Math.min(W, H) * 0.8,
  );
  light.addColorStop(0, "transparent");
  light.addColorStop(1, "rgba(0,5,23," + (0.24 + (0.6 * p.y) / depth) + ")");
  rect(0, 0, W, H, light);
  camX = p.x - W / 2;
  camY = p.y - H / 2;
  ctx.save();
  ctx.translate(-camX, -camY);
  if (camY < 80) {
    rect(
      -W,
      -H,
      width + W * 2,
      H + 70,
      grad(-H, H + 70, "#020a17", "#042534aa", "#42cceb20", "#73eefa00"),
    );
    for (let j = 0; j < 36; j++) {
      const u = (j * 159 + Math.sin(time * 0.4 + j) * 9) % width,
        y = -5 - ((j * 87) % (H * 0.35));
      line(
        "#81e6eb29",
        1 + (j % 3),
        u,
        y,
        u + 32 + (j % 78),
        y + Math.sin(j + time) * 3,
      );
    }
    for (let j = 0; j < 8; j++) {
      const u = j * 244,
        v = Math.sin(time * 0.6 + j) * 50;
      poly(
        grad(-120, 460, "#8bfdeb21", "#a0fdff00"),
        u,
        -130,
        u + 80,
        -130,
        u + v - 141,
        350,
        u + v - 365,
        350,
      );
    }
  }
  rect(
    -W,
    depth - 85,
    width + W * 2,
    H + 85,
    grad(depth - 85, 120, "#03121c00", "#03121c"),
  );
  for (let j = 0; j < 38; j++) {
    const u = j * 50,
      h = 42 + Math.sin(j * 57) * 29;
    poly(
      "#041929",
      u - 61,
      depth + 5,
      u - 35,
      depth - h * 0.6,
      u,
      depth - h,
      u + 69,
      depth + 5,
    );
    line(
      sites[level][3] + "7d",
      2,
      u - 35,
      depth - h * 0.6,
      u,
      depth - h,
      u + 16,
      depth - h * 0.8,
    );
  }
  rect(-W, 0, W, depth, "#031320");
  rect(width, 0, W, depth, "#031320");
  for (let i = Math.floor(camY / 58) - 1; i <= (camY + H) / 58 + 1; i++) {
    for (const side of [0, width]) {
      const edge = side ? -1 : 1;
      poly(
        "#041323",
        side,
        i * 58 - 60,
        side + edge * (43 + Math.sin(i) * 19),
        i * 58,
        side,
        (i + 1) * 58,
      );
      oval(side + edge * 24, i * 58, 4, 2, sites[level][3]);
    }
  }
  for (const u of terrain) {
    if (Math.abs(u.x - p.x) > W || Math.abs(u.y - p.y) > H) continue;
    for (let j = 0; j < 8; j++)
      oval(
        u.x + j * 15,
        u.y + Math.sin(j + tide(time)) * 5,
        1.3,
        1.3,
        "#abf9ff76",
      );
    if (u.size > 0.78)
      for (let j = 0; j < 4; j++)
        poly(
          "#7fd5dd35",
          u.x + j * 24,
          u.y,
          u.x + 13 + j * 24,
          u.y - 5,
          u.x + 14 + j * 24,
          u.y + 4,
        );
  }
  if (level === 1 && flow)
    for (let j = 0; j < 32; j++)
      rect(
        (j * 53 + time * flow + width * 40) % width,
        depth * 0.53 - 215 + j * 13,
        36,
        1,
        "#7edff96b",
      );
  if (p.y < 800) {
    glow(900, 122, 155, "#6dfce58c");
    for (const j of [-1, 1]) {
      line("#153544", 5, 900 + j * 22, -H, 900 + j * 22, 99);
      line("#c0ab7c", 1, 901 + j * 22, -H, 901 + j * 22, 99);
    }
    rect(867, 71, 66, 15, "#805933");
    rect(866, 73, 68, 3, "#ffcc70");
    oval(900, 122, 46, 47, grad(76, 72, "#ffdf8a", "#ad6734", "#392c2a"));
    rect(854, 121, 92, 41, grad(121, 41, "#815032", "#332825"));
    rect(849, 156, 102, 9, "#bc8956");
    for (const j of [-1, 1]) {
      rect(898 + j * 36, 105, 5, 57, "#e6ae65");
      rect(894 + j * 46, 116, 12, 22, "#523d36");
      rect(896 + j * 46, 118, 8, 16, "#c9fff7");
      glow(900 + j * 46, 126, 28, "#9efffbb3");
    }
    oval(900, 120, 31, 31, "#13293a");
    ring(900, 120, 26, "#cf9a59", 5);
    oval(900, 120, 21, 21, grad(99, 42, "#224556", "#5fe8dd", "#194e68"));
    for (let j = 0; j < 12; j++)
      oval(
        900 + Math.cos((j * tau) / 12) * 26,
        120 + Math.sin((j * tau) / 12) * 26,
        1.5,
        1.5,
        "#312324",
      );
    for (const j of [-1, 1])
      line("#102c36", 2, 900 + j * 8, 101, 900 + j * 8, 139);
    line("#102c36", 2, 880, 120, 920, 120);
    label("DIVING BELL", 900, 192);
  }
  for (const o of objects)
    if (!o.taken && dist(p, o) < Math.max(W, H)) pickup(o, time);
  for (const f of fish) if (dist(f, p) < Math.max(W, H)) creature(f, time);
  for (const b of particles) ring(b.x, b.y, 2 + b.t, "#c6ffff80");
  diver(p.phase);
  if (vis > 0 && !reduced.matches)
    ring(p.x, p.y, Math.min(500, (2.5 - vis) * 320), "#86fff887", 2);
  if (goal)
    marker(
      goal,
      "#ffda73",
      goal === dock
        ? "BELL"
        : goal.kind === "pearl"
          ? "PEARL"
          : goal.kind === "seal"
            ? level === 1
              ? "LOCK"
              : "HOLD"
            : "RELIC",
      true,
    );
  // Estimate travel to the next objective and back to the bell with a turn buffer.
  const pace = 170 + 20 * data.rank[1];
  const reserve = goal ? (dist(p, goal) + dist(goal, dock)) / pace + 5 : 0;
  const refill = objects
    .filter(
      (o) => o.kind === "air" && !o.taken && dist(p, o) < pace * (air - 1),
    )
    .sort((a, b) => dist(p, a) - dist(p, b))[0];
  const divert =
    refill &&
    air < reserve &&
    !(goal === dock && dist(p, dock) < pace * (air - 3));
  if (divert) marker(refill, "#79f5ff", "AIR", true);
  else if (refill && (vis > 0 || air < 24)) marker(refill, "#79f5ff", "AIR");
  ctx.restore();
  if (air < 20 || p.hurt > 1.5) {
    const shade = ctx.createRadialGradient(
      W / 2,
      H / 2,
      H * 0.22,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.58,
    );
    shade.addColorStop(0, "transparent");
    shade.addColorStop(1, "#ed254672");
    rect(0, 0, W, H, shade);
  }
  if (vis > 0) {
    const size = Math.min(74, W * 0.125),
      x = W - size - 22,
      y = H * 0.33;
    oval(x, y, size, size, "#011928e8");
    ring(x, y, size, "#69faed9c");
    ring(x, y, size * 0.5, "#69faed44");
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, size, 0, tau);
    ctx.clip();
    for (const obj of [...objects, ...fish, dock]) {
      if (obj.taken || obj.kind === "vent") continue;
      const c =
        obj === dock
          ? "white"
          : obj.kind === "air"
            ? "#58efff"
            : obj.kind === "pearl"
              ? "#ffda73"
              : obj.kind === "relic"
                ? "#ed79ff"
                : "#ff5959";
      oval(
        x + ((obj.x - p.x) * size) / 1080,
        y + ((obj.y - p.y) * size) / 1080,
        3,
        3,
        c,
      );
    }
    ctx.restore();
    ring(x, y, 5, "white", 2);
    label("SONAR", x, y + size + 17);
  }
  const m =
    "O₂ " +
    Math.ceil(Math.max(0, air)) +
    "s　 " +
    Math.round(p.y / 10) +
    ' m<i><b style="width:' +
    Math.max(0, Math.round((air / capacity()) * 100)) +
    "%;background:" +
    (air < 24 ? "#ff7359" : "#69f3dc") +
    '"></b></i>' +
    "♥ ".repeat(health);
  if ($("meter").dataset.value !== m) {
    $("meter").innerHTML = m;
    $("meter").dataset.value = m;
  }
  const cargo =
    "<strong>◈ " +
    bag +
    " / 4　" +
    (artifact ? "Relic ✓" : "Relic 0/1") +
    "</strong><br>" +
    (remaining()
      ? (level === 1 ? "Locks " : "Stabilisers ") + (2 - remaining()) + "/2"
      : sites[level][0]);
  if ($("cargo").dataset.value !== cargo) {
    $("cargo").innerHTML = cargo;
    $("cargo").dataset.value = cargo;
  }
  const message =
    noticeTime > 0
      ? notice
      : divert
        ? "Low reserve • Follow AIR"
        : air < 10 && !artifact
          ? "Low air • " + (refill ? "Seek blue bubbles" : "Check your route")
          : artifact
            ? returnHint()
            : flow
              ? "Crosscurrent • Dash to break free"
              : "";
  if ($("note").textContent !== message) $("note").textContent = message;
  for (const [id, name, cd] of [
    ["ping", "Sonar", sonar],
    ["burst", "Dash −3s", burst],
  ]) {
    const el = $(id);
    el.disabled = cd > 0 || (id === "burst" && air <= 3);
    const label = cd > 0 ? Math.ceil(cd) + "s" : name;
    if (el.textContent !== label) el.textContent = label;
  }
}
function tide(t) {
  return t * 0.45;
}
window.addEventListener("resize", resize);
home();
loop(update, draw, () => state === "dive");
