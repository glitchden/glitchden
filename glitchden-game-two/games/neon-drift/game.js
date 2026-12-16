"use strict";
const circuits = [
    ["Harbour", 1800, 1, "#ff628b", "#39e9ff", "Twin bends · Rookie"],
    ["Summit", 2160, 1.26, "#ffac54", "#ff5b73", "Mountain pass · Pro"],
    ["Afterglow", 2400, 1.5, "#cf60ff", "#60ffce", "Switchbacks · Elite"],
  ],
  paint = [
    "#34d9ff",
    "#ff366b",
    "#ffc141",
    "#cb74ff",
    "#72ffa9",
    "#eff3ff",
    "#ff733d",
  ];
let track = 0,
  course,
  L,
  hot,
  ice,
  dist,
  speed,
  x,
  turn,
  boost,
  drift,
  slide,
  boosting,
  timer,
  lapTime,
  lastLap,
  rivals,
  state,
  clock,
  hit,
  place,
  toast,
  notice,
  records = read("race", {}),
  lap,
  sky,
  down = {},
  auto = true;
const time = (t) =>
  Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0");
function curve(z) {
  const a = (tau * z) / L;
  return (
    (Math.sin(3 * a) +
      0.52 * Math.sin((5 + track * 2) * a) +
      0.32 * Math.sin(7 * a)) *
    course[2]
  );
}
function hill(z) {
  return (
    (track === 1 ? 6 : 2.1) * Math.sin((z * tau * 4) / L) +
    1.4 * Math.sin((z * tau * 7) / L)
  );
}
function reset(i) {
  track = i;
  course = circuits[i];
  [, L, , hot, ice] = course;
  dist = speed = x = turn = slide = timer = lapTime = hit = notice = 0;
  boost = 38;
  lap = 1;
  lastLap = 0;
  place = 7;
  down = {};
  boosting = drift = false;
  rivals = Array.from({ length: 6 }, (_, i) => ({
    z: 13 + i * 9,
    x: i % 2 ? 2 : -2,
    v: 0,
    i: i + 1,
  }));
  makeSky();
  clock = 3;
}
function garage(i = track) {
  state = "menu";
  reset(i);
  $("hud").innerHTML = $("call").textContent = "";
  panel(
    '<small>Midnight series　 /　 01 — 03</small><h1>Neon <em>Drift</em></h1><p>Two laps. Six rivals. Hold drift while turning to build boost. Hit the glowing strips for a refill.</p><div class="row">' +
      circuits
        .map(
          ([name], j) =>
            '<button data-course="' +
            j +
            '" class="' +
            (j === i ? "on" : "") +
            '">' +
            name +
            "<small>" +
            (records[j] ? time(records[j]) : "No time") +
            "</small></button>",
        )
        .join("") +
      "</div><p>" +
      course[5] +
      (track ? " · Drift through bends to charge boost" : "") +
      "　·　" +
      ((2 * L) / 1000).toFixed(1) +
      " km" +
      (auto ? "" : " · ↑ / W or Gas to accelerate") +
      '</p><div class="row"><button class="prime" id="go">Race now　→</button><button id="auto">Auto gas ' +
      (auto ? "on" : "off") +
      "</button></div>",
  );
  menu
    .querySelectorAll("[data-course]")
    .forEach((b) => (b.onclick = () => garage(+b.dataset.course)));
  render();
  $("auto").onclick = () => {
    auto = !auto;
    garage();
  };
  $("go").onclick = start;
}
function start() {
  reset(track);
  panel("");
  state = "grid";
  tone(300);
  $("call").textContent = "3";
  $("hud").innerHTML =
    '<div><small>POS</small> <b id="pos"></b> /7<br><span id="rank"></span></div><div><small>' +
    course[0] +
    '</small><br><span id="time"></span></div><div><b id="mph"></b> km/h<br><span id="charge"></span></div>';
  if (!auto) {
    $("gas").hidden = false;
  } else $("gas").hidden = true;
}
function stop(done) {
  const old = records[track];
  if (done && (!old || timer < old)) {
    records[track] = timer;
    save("race", records);
  }
  state = done ? "finish" : "pause";
  down = {};
  $("call").textContent = "";
  tone(done ? 523 : 250, 0.35, done ? 1046 : 150);
  panel(
    "<small>" +
      course[0] +
      " / " +
      (done ? "Finish" : "Race suspended") +
      "</small><h1>" +
      (done ? "Place <em>" + place + "/7</em>" : "Paused") +
      "</h1><p>" +
      time(timer) +
      (done
        ? "　·　" + (old && timer >= old ? "Best " + time(old) : "New record")
        : "") +
      '</p><div class="row"><button class="prime" id="again">' +
      (done ? "Race again" : "Resume") +
      '</button><button id="exit">Circuits</button></div>',
  );
  $("again").onclick = () => {
    if (done) return start();
    state = clock > 0 ? "grid" : "race";
    panel("");
  };
  $("exit").onclick = () => garage();
}
$("pause").onclick = () => stop(false);
$("drive").insertAdjacentHTML(
  "beforeend",
  '<button hidden id="gas" data-key="ArrowUp">Gas</button>',
);
for (const b of document.querySelectorAll("[data-key]")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    down[b.dataset.key] = true;
    b.classList.add("held");
  };
  b.onlostpointercapture = () => {
    down[b.dataset.key] = false;
    b.classList.remove("held");
  };
}
window.onkeydown = (e) => {
  if (e.code === "KeyP" && !e.repeat) {
    if (state === "pause") $("again").click();
    else if (!menu.innerHTML) stop(false);
  }
  if (menu.innerHTML) return;
  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(
      e.code,
    )
  )
    e.preventDefault();
  down[e.code] = true;
};
window.onkeyup = (e) => (down[e.code] = false);
window.onblur = () => {
  down = {};
  if (!menu.innerHTML) stop(false);
};
function say(msg, t = 0.85) {
  notice = t;
  toast = msg;
}
function update(dt) {
  if (state === "grid") {
    const n = Math.ceil(clock);
    clock -= dt;
    if (Math.ceil(clock) !== n) tone(clock <= 0 ? 880 : 350, 0.23);
    $("call").textContent = Math.ceil(clock) || "GO";
    if (clock <= 0) {
      state = "race";
      say("GO!", 0.6);
    }
  }
  if (state !== "race") return;
  timer += dt;
  hit -= dt;
  notice -= dt;
  const steer =
      Number(!!(down.ArrowRight || down.KeyD)) -
      Number(!!(down.ArrowLeft || down.KeyA)),
    brake = down.ArrowDown || down.KeyS,
    gas = auto || down.ArrowUp || down.KeyW;
  turn += (steer - turn) * Math.min(1, dt * 8);
  drift = down.Space && Math.abs(turn) > 0.33 && speed > 20;
  boosting = (down.ShiftLeft || down.ShiftRight) && boost > 0 && !brake;
  if (boosting) boost = Math.max(0, boost - 36 * dt);
  else if (drift)
    boost = Math.min(
      100,
      boost + dt * (9 + 9 * Math.min(1, Math.abs(curve(dist)))),
    );
  speed = clamp(
    speed + dt * (brake ? -37 : boosting ? 30 : gas ? 15 - speed * 0.2 : -9),
    0,
    92,
  );
  if (!boosting && speed > 69) speed = Math.max(69, speed - dt * 18);
  const bend = curve(dist),
    grip = drift ? 1.35 : 1;
  slide += dt * 6 * (turn * grip - slide);
  x +=
    (slide * 12 - (bend * 5.6 * (speed / 66) ** 2) / grip) *
    Math.min(1, speed / 19) *
    dt;
  if (Math.abs(x) > 6.8) {
    x = Math.sign(x) * 6.75;
    speed *= 0.72;
    slide = -Math.sign(x) * 0.48;
    hit = 0.28;
    tone(105, 0.2, 32, "sawtooth");
  }
  const prev = dist;
  dist += speed * dt;
  const pad = Math.floor(dist / 300);
  if (pad > Math.floor(prev / 300) && Math.abs(x - (pad % 2 ? 3 : -3)) < 1.8) {
    boost = Math.min(100, boost + 32);
    say("+32 BOOST");
    tone(510, 0.22, 1030);
  }
  for (const r of rivals) {
    const target =
      51 +
      track * 4 +
      (r.i === 6 ? [0, 6, 7][track] : 0) +
      r.i * 1.36 -
      4 * Math.abs(curve(r.z)) +
      Math.sin(timer * 0.65 + r.i) * 2;
    r.v = Math.min(target, r.v + dt * (10 + r.i * 0.44));
    r.z += r.v * dt;
    r.x += dt * ((r.i % 2 ? 2.8 : -2.8) + Math.sin(r.z / 85 + r.i) * 1.7 - r.x);
    if (Math.abs(r.z - dist) < 3.6 && Math.abs(x - r.x) < 2.05 && hit <= 0) {
      hit = 0.62;
      speed *= 0.78;
      x = clamp(r.x + (x > r.x ? 2.2 : -2.2), -6.8, 6.8);
      tone(110, 0.2, 40, "triangle");
      say("CONTACT", 0.48);
    }
  }
  place = 1 + rivals.filter((r) => r.z > dist).length;
  if (dist >= lap * L) {
    lastLap = timer - lapTime;
    lapTime = timer;
    if (lap === 2) {
      stop(true);
      return;
    }
    lap++;
    say("FINAL LAP · " + time(lastLap), 1.6);
    tone(520, 0.4, 900);
  }
  if (enabled && Math.floor(timer * 9) !== Math.floor((timer - dt) * 9))
    tone(42 + speed * 1.6, 0.23, 45 + speed * 1.6, "triangle", 0.035);
  $("call").textContent =
    notice > 0 ? toast : drift ? "DRIFT" : boosting ? "BOOST" : "";
}
function makeSky() {
  sky = document.createElement("canvas");
  sky.width = 2400;
  sky.height = 500;
  const c = sky.getContext("2d"),
    rnd = seeded(470 + track);
  for (let j = 0; j < 3; j++) {
    for (let u = 0; u < 2400; ) {
      const w = 18 + Math.floor(rnd() * 65),
        h =
          (40 + Math.pow(rnd(), 2) * 320) *
          (1 - j * 0.18) *
          (track === 1 ? 0.42 : 1),
        v = 500 - h;
      c.fillStyle = ["#523868", "#242049", "#10122e"][j];
      c.fillRect(u, v, w, h);
      c.fillRect(u + 6, v - 7, w * 0.68, 8);
      c.fillRect(u + w * 0.5, v - 24, 2, 35);
      c.fillStyle = rnd() < 0.5 ? hot : ice;
      c.fillRect(u + w * 0.5, v - 24, 2, 3);
      if (rnd() < 0.4) c.fillRect(u, v, 2, h);
      for (let a = u + 4; a < u + w - 5; a += 6)
        for (let b = v + 6; b < 495; b += 8) {
          if (rnd() < 0.53) continue;
          c.globalAlpha = 0.14 + rnd() * 0.6;
          c.fillStyle = rnd() < 0.7 ? ice : "#ffbc93";
          c.fillRect(a, b, 3, 4);
        }
      c.globalAlpha = 1;
      u += w + 3;
    }
  }
}

// Rear view drawn in local car coordinates. Shadow, body and wheels share ground level.
function coupe(px, py, size, color, yaw, player) {
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(size / 200, size / 200);
  oval(0, 0, 110, 12, "#030414cc");
  if (player && boosting)
    for (let i of [-1, 1])
      poly(
        "#90ffff",
        54 * i,
        -13,
        72 * i,
        -13,
        68 * i,
        32 + 12 * Math.sin(timer * 60),
      );
  ctx.transform(1, 0, -yaw * 0.13, 1, 0, 0);
  for (let i of [-1, 1]) {
    rect(i * 82 - 14, -42, 28, 43, "#030413");
    rect(i * 82 - 12, -5, 24, 3, "#222339");
  }
  poly(
    grad(-110, 106, "#fff", color, "#272144", "#0b0d20"),
    -99,
    -17,
    -101,
    -56,
    -78,
    -69,
    -53,
    -103,
    -40,
    -108,
    40,
    -108,
    53,
    -103,
    78,
    -69,
    101,
    -56,
    99,
    -17,
    73,
    -10,
    -73,
    -10,
  );
  poly(
    grad(-102, 36, "#17112b", "#372248", "#090c23"),
    -69,
    -68,
    -49,
    -100,
    49,
    -100,
    69,
    -68,
  );
  for (let j = 0; j < 4; j++)
    rect(-49 - j * 3, -95 + j * 6, 98 + j * 6, 1, "#627cad55");
  for (let i of [-1, 1]) {
    ctx.save();
    ctx.scale(i, 1);
    poly(color, 75, -68, 88, -80, 104, -80, 102, -73, 85, -69);
    poly(hot, 82, -60, 99, -56, 98, -25, 94, -31);
    poly("#101325", 0, -62, 96, -60, 93, -38, 51, -34, 0, -39);
    ctx.shadowColor = "#ff1749";
    ctx.shadowBlur = player ? 12 : 4;
    poly("#ff173a", 25, -56, 92, -55, 87, -44, 47, -42, 34, -47);
    line("#ffd9d9", 2.6, 31, -54, 89, -53, 86, -47, 48, -46);
    ctx.shadowBlur = 0;
    poly("#060817", 41, -13, 47, -25, 93, -31, 87, -16);
    oval(65, -15, 11, 6, "#8295aa");
    oval(65, -15, 8, 4, "#0b0e20");
    rect(62, -79, 6, 16, "#08091a");
    ctx.restore();
  }
  rect(-93, -81, 186, 6, "#070920");
  rect(-94, -82, 188, 2, ice);
  rect(-89, -66, 178, 3, color);
  rect(-20, -39, 40, 15, "#ddeaff");
  rect(-16, -36, 32, 9, "#0b1025");
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "bold 8px monospace";
  ctx.fillText("N • D", 0, -29);
  rect(-42, -11, 84, 3, color);
  ctx.restore();
}
function render() {
  const W = canvas.width,
    H = canvas.height,
    m = state === "menu",
    h = H * (W < H ? 0.345 : 0.41),
    f = Math.min(H * 1.02, W * 0.93),
    camX = m ? -3 : x * 0.83;
  const elevation = Math.max(3.25, ((H * 0.775 - h) * 8) / f),
    roadY = h + (f * elevation) / 8,
    base = hill(dist);
  rect(0, 0, W, H, grad(0, h, "#080d2b", "#352061", hot, "#ffbd95"));
  const rnd = seeded(57);
  for (let i = 0; i < 110; i++)
    rect(rnd() * W, rnd() * h * 0.72, 1.6, 1.6, "#fffd");
  const sunX = W * 0.69 - Math.sin((dist / L) * tau * 3) * W * 0.08;
  oval(
    sunX,
    h * 0.53,
    h * 0.27,
    h * 0.27,
    grad(h * 0.26, h * 0.54, "#fff4b3", hot),
  );
  for (let j = 0; j < 9; j++)
    rect(
      sunX - h * 0.28,
      h * (0.54 + j * 0.028),
      h * 0.56,
      1 + j * 0.48,
      "#904068",
    );
  if (track === 1)
    for (let i = -1; i < 9; i++)
      poly(
        "#432a58",
        (W * i) / 7,
        h,
        (W * (i + 1)) / 7,
        h * (0.3 + rnd() * 0.46),
        (W * (i + 2)) / 7,
        h,
      );
  const sw = h * 4.8,
    offset = (dist * 0.1 + Math.sin((dist / L) * tau * 3) * 120) % sw;
  for (let u = -offset; u < W; u += sw) ctx.drawImage(sky, u, 0, sw, h + 2);
  rect(0, h, W, H - h, grad(h, H - h, "#27204b", "#060920"));
  // Project a curved strip from the camera in metres. Draw far segments first.
  let rows = [],
    dx = 0,
    bow = 0;
  ctx.save();
  ctx.translate(0, h * 2);
  ctx.scale(1, -1);
  ctx.globalAlpha = 0.45;
  for (let u = -offset; u < W; u += sw) ctx.drawImage(sky, u, 0, sw, h + 2);
  ctx.restore();
  for (let k = 0; k < 150; k++) {
    const v = rnd() ** 2;
    rect(
      (rnd() * W - dist * v * 0.32 + W * 10) % W,
      h + v * H * 0.36,
      (0.002 + v * 0.035) * W,
      1 + v * 2,
      k % 4 ? "#1217379e" : ice + "55",
    );
  }
  const a = dist - 8;
  rows.push({
    z: Math.floor(a / 3) * 3,
    s: f / 0.35,
    c: W / 2 - (camX * f) / 0.35,
    y: h + (elevation * f) / 0.35,
  });
  for (let z = Math.floor(a / 3) * 3 + 3; z < a + 330; z += 3) {
    const depth = z - a,
      s = f / depth;
    const step = Math.min(depth, 3);
    dx += curve(z) * 0.008 * step;
    bow += dx * step;
    rows.push({
      z,
      s,
      c: W / 2 + (bow - camX) * s,
      y: h + (elevation + base - hill(z)) * s,
    });
  }
  for (let i = rows.length - 2; i >= 0; i--) {
    const { z, c, y, s } = rows[i],
      { c: b, y: v, s: q } = rows[i + 1],
      k = Math.round(z / 3);
    if (y < v || v > H) continue;
    const strip = (u, w, color) =>
      poly(
        color,
        c + s * u,
        y + 1,
        c + s * w,
        y + 1,
        b + q * w,
        v,
        b + q * u,
        v,
      );
    strip(-12, 12, k % 2 ? "#191932" : "#1b1a36");
    strip(-8, 8, k % 2 ? "#262341" : "#24223e");
    for (const j of [-1, 1]) {
      strip(8 * j, 11 * j, j < 0 ? "#43305b" : "#22415a");
      strip(7.6 * j, 8.05 * j, k % 4 < 2 ? hot : "#fff");
      strip(6.4 * j, 7.25 * j, j < 0 ? "#ff319819" : "#25f6ff17");
      if (k % 4 === 0) strip(3.9 * j, 4 * j, "#d4d1fb");
      const u = c + s * 9 * j,
        w = b + q * 9 * j;
      poly("#10112c", u, y + 1, w, v + 1, w, v - q, u, y - s);
      line(j < 0 ? hot : ice, Math.max(1, s * 0.09), u, y - s, w, v - q);
      if (track === 1 && k % 3 === 0) {
        const px = c + 15 * j * s;
        const high = (3 + Math.sin(k) * 2) * s;
        for (let l = 0; l < 3; l++)
          poly(
            ["#0b0f22", "#171733", "#292143"][l],
            px - 3 * s,
            y - high * l * 0.55,
            px,
            y - high * (l * 0.55 + 1.5),
            px + 3 * s,
            y - high * l * 0.55,
          );
      }
      if (track === 2 && k % 13 === 0) {
        const px = c + 16 * j * s;
        rect(px - 4 * s, y - 19 * s, 8 * s, 20 * s, "#101531");
        rect(px - 4 * s, y - 19 * s, 8 * s, 0.23 * s, hot);
        for (let l = 0; l < 15; l++)
          rect(
            px - 3 * s,
            y - (l + 3) * s,
            6 * s,
            0.12 * s,
            l % 3 ? ice + "88" : hot,
          );
      }
      if (k % 10 === 0) {
        rect(u - s * 0.11, y - 6 * s, s * 0.22, 6 * s, "#10132a");
        line(
          j < 0 ? hot : ice,
          s * 0.12,
          u,
          y - 1.5 * s,
          u,
          y - 6 * s,
          u - j * 2 * s,
          y - 6 * s,
        );
      }
      if (k % 12 === 0 && Math.abs(curve(z + 15)) > 0.8) {
        const sign = Math.sign(curve(z + 15));
        rect(u - s, y - 3 * s, s * 2, 1.45 * s, "#140c31");
        line(
          "#ffce61",
          s * 0.25,
          u - 0.45 * s * sign,
          y - 2.8 * s,
          u + 0.45 * s * sign,
          y - 2.3 * s,
          u - 0.45 * s * sign,
          y - 1.8 * s,
        );
      }
    }
    if (k % 3 === 0) {
      for (let j = -3; j < 4; j++) {
        let n = j * 2 + Math.sin(k * j + 1);
        strip(n, n + 0.062, "#99acdd16");
      }
    }
    if (k % 4 < 2) strip(-0.055, 0.055, "#aba2cb");
    if (z % 300 < 9 && z >= 300) {
      const lane = Math.floor(z / 300) % 2 ? 3 : -3;
      strip(lane - 1.7, lane + 1.7, "#1d889e");
      line(
        "#8cffff",
        0.38 * s,
        c + s * (lane - 1.6),
        y,
        b + q * lane,
        v,
        c + s * (lane + 1.6),
        y,
      );
    }
    if (z > 0 && z % L === 0) {
      for (let j = -8; j < 8; j++) strip(j, j + 1, j % 2 ? "white" : "black");
    }
    if (k % 45 === 0 && z > 0) {
      line(
        "#0d1128",
        s * 0.6,
        c - 8.8 * s,
        y,
        c - 8.8 * s,
        y - 7 * s,
        c + 8.8 * s,
        y - 7 * s,
        c + 8.8 * s,
        y,
      );
      line(ice, s * 0.15, c - 8.5 * s, y - 6.65 * s, c + 8.5 * s, y - 6.65 * s);
      rect(c - 4 * s, y - 8 * s, 8 * s, 1.5 * s, "#0b1027");
      ctx.fillStyle = ice;
      ctx.font = "italic bold " + s + "px Arial";
      ctx.textAlign = "center";
      ctx.fillText("NIGHT   //   " + (track + 1), c, y - 6.9 * s);
    }
    for (const r of rivals)
      if (r.z >= z && r.z < z + 3 && r.z > dist - 3) {
        const t = (r.z - z) / 3,
          S = s + (q - s) * t;
        coupe(
          c + (b - c) * t + r.x * S,
          y + (v - y) * t,
          S * 2.35,
          paint[r.i],
          0,
          false,
        );
      }
  }
  const cx = m ? W * 0.68 : W / 2 + (x * 0.17 * f) / 8,
    cy = m ? (W < H ? H * 0.49 : H * 0.81) : Math.min(H * 0.84, roadY),
    width = m ? Math.min(W * 0.49, H * 0.65) : Math.min(W * 0.36, f * 0.34);
  if (!reduced.matches && (drift || boosting) && state === "race") {
    for (let i = 0; i < 24; i++) {
      const t = (timer * 2 + i * 0.13) % 1,
        j = i % 2 ? 1 : -1;
      oval(
        cx + j * width * (0.39 + t * 0.17),
        cy + t * width * 0.23,
        width * t * 0.15,
        width * t * 0.09,
        "#b2e3ff26",
      );
    }
  }
  coupe(cx, cy, width, paint[0], turn * (drift ? 2 : 1), true);
  if (m || state === "finish") return;
  const ahead = curve(dist + 48);
  if (Math.abs(ahead) > 0.45 && state === "race") {
    ctx.fillStyle = "#ffe18c";
    ctx.font = "bold " + Math.min(W * 0.052, H * 0.046) + "px monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      (ahead < 0 ? "‹" : "›").repeat(
        Math.min(3, Math.ceil(Math.abs(ahead) * 1.5)),
      ),
      W / 2,
      H * 0.168,
    );
  }
  $("pos").textContent = place;
  $("rank").textContent = "LAP 0" + lap + " / 02";
  $("time").textContent = time(timer);
  $("mph").textContent = Math.round(speed * 3.6);
  $("charge").textContent = "⚡ " + Math.floor(boost) + "%";
  rect(W * 0.18, H * 0.94, W * 0.64, 4, "#ffffff66");
  for (const r of rivals)
    oval(W * (0.18 + 0.64 * clamp(r.z / (2 * L), 0, 1)), H * 0.94, 4, 4, hot);
  oval(W * (0.18 + (0.64 * dist) / (2 * L)), H * 0.94, 7, 7, ice);
}
fit();
window.addEventListener("resize", () => {
  fit();
  render();
});
garage();
loop(update, render, () => state === "grid" || state === "race");
