"use strict";
const art = document.body.dataset.art,
  sky = art === "storm",
  bg = new Image(),
  atlas = new Image(),
  held = new Set(),
  motes = [],
  bar = $("bar"),
  cue = $("cue"),
  keys = $("keys");
bg.src = art + ".webp";
atlas.src = sky ? "fleet.webp" : "../fighters16.webp";
const record = read(art + ".v1", { best: 0, clears: 0 });
let W,
  H,
  t = 0,
  score = 0,
  info = "",
  life = 0,
  playing = false,
  scale = 1,
  ox = 0,
  oy = 0;
function resize() {
  fit();
  W = sky ? 480 : 960;
  H = sky ? 760 : clamp((W * canvas.height) / canvas.width, 430, 1580);
  scale = Math.min(canvas.width / W, canvas.height / H);
  ox = (canvas.width - W * scale) / 2;
  oy = (canvas.height - H * scale) / 2;
  draw();
}
function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  rect(0, 0, canvas.width, canvas.height, "#080918");
  if (bg.naturalWidth && (oy > 1 || ox > 1)) {
    rect(
      0,
      0,
      canvas.width,
      canvas.height,
      grad(0, canvas.height, "#070a13", "#17243c", "#070a13"),
    );
  }
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  if (bg.naturalWidth) {
    let f = Math.max(W / bg.width, H / bg.height);
    ctx.drawImage(
      bg,
      (W - bg.width * f) / 2,
      (H - bg.height * f) * 0.65,
      bg.width * f,
      bg.height * f,
    );
  }
  paint();
  for (let q of motes) {
    ctx.globalAlpha = Math.min(1, q.l * 4);
    line(q.c, 3, q.x, q.y, q.x + q.u * 0.045, q.y + q.v * 0.045);
  }
  ctx.restore();
}
function figure(i, row, x, y, h, dir = 1) {
  if (!atlas.naturalWidth) return;
  const boxes = [
      [0, 365, 726, 1085, 1448],
      [0, 366, 732, 1088, 1448],
      [0, 375, 727, 1078, 1448],
    ][row],
    sy = [0, 420, 801][row],
    sh = [419, 378, 268][row],
    sx = boxes[i],
    sw = boxes[i + 1] - sx;
  let w = (h * sw) / sh;
  oval(x, y, w * 0.39, h * 0.045, "#07071688");
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.drawImage(
    atlas,
    (sx * atlas.width) / 1448,
    (sy * atlas.height) / 1086,
    (sw * atlas.width) / 1448,
    (sh * atlas.height) / 1086,
    -w * 0.5,
    -h,
    w,
    h,
  );
  ctx.restore();
}
function label(txt, x, y, size, color = "#fff") {
  ctx.textAlign = "center";
  ctx.font = "900 " + size * (H > 960 ? 1.36 : 1) + "px system-ui";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#030711";
  ctx.strokeText(txt, x, y);
  ctx.fillStyle = color;
  ctx.fillText(txt, x, y);
}
function sparks(x, y, c, n = 15) {
  if (reduced.matches) n = 3;
  while (n--)
    motes.push({
      x,
      y,
      c,
      u: Math.random() * 520 - 260,
      v: Math.random() * 480 - 310,
      l: 0.18 + Math.random() * 0.35,
    });
}
function say(s, d = 1, hot = false) {
  info = s;
  life = d;
  cue.textContent = s;
  cue.classList.toggle("go", hot);
}
function hud(a, b, c) {
  let s = "<b>" + a + "</b><span>" + b + "</span><b>" + c + "</b>";
  if (bar.innerHTML !== s) bar.innerHTML = s;
}
function release() {
  held.clear();
  for (let b of keys.children) b.classList.remove("on");
}
function screen(tag, title, text, actions) {
  playing = false;
  release();
  panel(
    "<small>" +
      tag +
      "</small><h1>" +
      title +
      "</h1><p>" +
      text +
      "</p>" +
      actions
        .map(
          ([id, name], i) =>
            '<button class="' +
            (i ? "" : "prime") +
            '" id="' +
            id +
            '">' +
            name +
            "</button>",
        )
        .join(""),
  );
  for (let [id, , fn] of actions) $(id).onclick = fn;
  draw();
}
function resume() {
  panel("");
  playing = true;
  draw();
}
function fresh() {
  score = t = 0;
  motes.length = 0;
  say("");
}
function finish(win, title, desc, retry = start) {
  record.best = Math.max(score, record.best);
  if (win) record.clears++;
  save(art + ".v1", record);
  tone(win ? 420 : 160, 0.45, win ? 860 : 45);
  screen(
    (win ? "Victory" : "Run over") +
      " · " +
      score +
      " pts · best " +
      record.best,
    title,
    desc,
    [
      ["retry", "Play again", retry],
      ["home", "Title", home],
    ],
  );
}
function pause() {
  if (playing)
    screen("Intermission", "Paused", help, [
      ["resume", "Resume", resume],
      ["home", "End run", home],
    ]);
  else if ($("resume")) resume();
}
function boot(bindings, buttons) {
  $("pause").onclick = pause;
  for (let [id, name] of buttons) {
    let b = document.createElement("button");
    b.id = id;
    b.textContent = name;
    keys.append(b);
    b.onpointerdown = (e) => {
      if (!playing) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      held.add(id);
      b.classList.add("on");
      act(id);
    };
    b.oncontextmenu = (e) => e.preventDefault();
    b.onlostpointercapture = () => {
      held.delete(id);
      b.classList.remove("on");
    };
    b.onclick = (e) => {
      if (!e.detail && playing) act(id);
    };
  }
  window.addEventListener("keydown", (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (["Escape", "KeyP"].includes(e.code)) {
      if (!e.repeat) pause();
      return;
    }
    let id = bindings[e.code];
    if (
      !playing ||
      !id ||
      (e.target.tagName === "BUTTON" && e.code === "Space")
    )
      return;
    e.preventDefault();
    if (!e.repeat) {
      held.add(id);
      act(id);
    }
  });
  window.addEventListener("keyup", (e) => held.delete(bindings[e.code]));
  window.addEventListener("blur", () => {
    if (playing) pause();
  });
  window.addEventListener("resize", resize);
  bg.onload = atlas.onload = draw;
  resize();
  home();
  loop(
    (dt) => {
      t += dt;
      if (life > 0 && (life -= dt) <= 0) say("");
      for (let i = motes.length - 1; i >= 0; i--) {
        let q = motes[i];
        q.x += q.u * dt;
        q.y += q.v * dt;
        q.v += 300 * dt;
        if ((q.l -= dt) < 0) motes.splice(i, 1);
      }
      step(dt);
    },
    draw,
    () => playing,
  );
}
