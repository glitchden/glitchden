"use strict";
const $ = (id) => document.getElementById(id),
  canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d", { alpha: false }),
  menu = $("overlay"),
  clamp = (x, l, h) => Math.max(l, Math.min(x, h)),
  tau = Math.PI * 2;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function read(k, f) {
  try {
    return JSON.parse(localStorage.getItem("night." + k)) ?? f;
  } catch {
    return f;
  }
}
function save(k, v) {
  try {
    localStorage.setItem("night." + k, JSON.stringify(v));
  } catch {}
}
let ac,
  enabled = read("fx", false);
function tone(f, d = 0.08, end = f, type = "sine", level = 0.06) {
  if (!enabled || document.hidden || !window.AudioContext) return;
  ac ??= new AudioContext();
  if (ac.state === "suspended") ac.resume();
  const o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime;
  o.type = type;
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  g.gain.value = level;
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(t + d);
}
function soundLabel() {
  $("sound").textContent = enabled ? "Sound on" : "Sound off";
}
soundLabel();
$("sound").onclick = () => {
  enabled = !enabled;
  save("fx", enabled);
  soundLabel();
  tone(440, 0.16, 880);
};
function fit() {
  const r = canvas.getBoundingClientRect(),
    scale = Math.min(1.6, devicePixelRatio, 1680 / r.width);
  canvas.width = Math.round(r.width * scale);
  canvas.height = Math.round(r.height * scale);
}
function panel(html) {
  menu.innerHTML = html;
  for (const el of document.querySelectorAll("#stage,#dock,#drive"))
    el.inert = !!html;
  $("pause").disabled = !!html;
  if (html) menu.querySelector(".prime")?.focus({ preventScroll: true });
  else canvas.focus({ preventScroll: true });
}
function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}
function poly(c, ...xy) {
  ctx.fillStyle = c;
  ctx.beginPath();
  for (let i = 0; i < xy.length; i += 2) ctx.lineTo(xy[i], xy[i + 1]);
  ctx.closePath();
  ctx.fill();
}
function line(c, w, ...xy) {
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.beginPath();
  for (let i = 0; i < xy.length; i += 2) ctx.lineTo(xy[i], xy[i + 1]);
  ctx.stroke();
}
function oval(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, tau);
  ctx.fill();
}
function grad(y, h, ...colors) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  return g;
}
function seeded(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function loop(update, render, active) {
  let prev = 0;
  function frame(t) {
    const dt = Math.min(0.065, (t - prev) / 1000);
    prev = t;
    if (!document.hidden && active()) {
      update(dt);
      render();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    ac?.suspend();
    if (!menu.innerHTML) $("pause").click();
  }
});
