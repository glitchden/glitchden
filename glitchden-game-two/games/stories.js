"use strict";
const alien = document.body.classList.contains("raid"),
  held = {},
  press = {},
  keys = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: alien ? "jump" : "up",
    ArrowDown: "down",
    KeyA: "left",
    KeyD: "right",
    KeyW: alien ? "jump" : "up",
    KeyS: "down",
    Space: alien ? "jump" : "shoot",
    KeyX: "shoot",
    KeyJ: "shoot",
    ShiftLeft: "dash",
    ShiftRight: "dash",
  };
let W = 960,
  H = 540,
  t = 0,
  ttl = 0;
function resize() {
  const r = canvas.getBoundingClientRect();
  W = Math.round(clamp((540 * r.width) / r.height, 430, 1200));
  H = Math.round((W * r.height) / r.width);
  canvas.width = W * 2;
  canvas.height = H * 2;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.imageSmoothingEnabled = false;
  draw();
}
function resetInput() {
  for (const k in held) held[k] = false;
  for (const k in press) press[k] = false;
  document.querySelectorAll(".held").forEach((b) => b.classList.remove("held"));
}
function input(id, on) {
  if (on && !held[id]) press[id] = true;
  held[id] = on;
}
for (const b of document.querySelectorAll("[data-action]")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    b.classList.add("held");
    input(b.dataset.action, true);
  };
  b.onlostpointercapture = () => {
    b.classList.remove("held");
    input(b.dataset.action, false);
  };
}
addEventListener("keydown", (e) => {
  if (["KeyP", "Escape"].includes(e.code) && !e.repeat) {
    if ($("resume")) $("resume").click();
    else if (!menu.innerHTML) pause();
    return;
  }
  if (menu.innerHTML || !keys[e.code]) return;
  if (e.target.tagName === "BUTTON" && e.code === "Space") return;
  e.preventDefault();
  if (!e.repeat) input(keys[e.code], true);
});
addEventListener("keyup", (e) => {
  if (keys[e.code]) input(keys[e.code], false);
});
addEventListener("blur", () => {
  resetInput();
  if (!menu.innerHTML) pause();
});
function toast(msg, seconds = 2.6) {
  $("tip").textContent = msg;
  ttl = seconds;
}
function card(label, title, copy, buttons) {
  resetInput();
  toast("");
  if ($("atlas")) $("atlas").disabled = true;
  $("hud").style.visibility = "hidden";
  panel(
    "<small>" +
      label +
      "</small><h1>" +
      title +
      "</h1><p>" +
      copy +
      '</p><div class="buttons">' +
      buttons
        .map(
          ([id, name], i) =>
            '<button id="' +
            id +
            '" class="' +
            (i ? "" : "prime") +
            '">' +
            name +
            "</button>",
        )
        .join("") +
      "</div>",
  );
  for (const [id, , fn] of buttons) $(id).onclick = fn;
}
function play() {
  if ($("atlas")) $("atlas").disabled = false;
  resetInput();
  panel("");
  $("hud").style.visibility = "visible";
  tone(330, 0.18, 600);
}
function pause() {
  card(
    "Paused",
    alien ? "Signal <em>held</em>" : "Time <em>stands still</em>",
    instructions(),
    [
      ["resume", !alien && full ? "Return to map" : "Resume", play],
      ["retry", "Restart area", () => begin(level)],
      ["home", "Title", home],
    ],
  );
}
$("pause").onclick = pause;
function glow(x, y, r, c) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c);
  g.addColorStop(1, "transparent");
  rect(x - r, y - r, r * 2, r * 2, g);
}
function textAt(s, x, y, c = "#fff", size = 14) {
  ctx.fillStyle = c;
  ctx.textAlign = "center";
  ctx.font = "bold " + size + "px monospace";
  ctx.fillText(s, x, y);
}
function run() {
  home();
  resize();
  addEventListener("resize", resize);
  loop(
    (dt) => {
      if (ttl > 0 && (ttl -= dt) <= 0) toast("");
      for (let left = dt; left > 0 && !menu.innerHTML; left -= 1 / 120) {
        const d = Math.min(1 / 120, left);
        t += d;
        step(d);
        for (const k in press) press[k] = false;
      }
    },
    draw,
    () => !menu.innerHTML,
  );
}

for (const id of ["sound", "atlas"]) {
  $(id)?.addEventListener("click", () => {
    if (!menu.innerHTML) canvas.focus({ preventScroll: true });
  });
}
