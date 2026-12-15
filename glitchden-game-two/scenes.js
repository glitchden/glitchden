const actors = {
  cosmic: ['capital', 'escorts'],
  hell: ['wyrm', 'fire'],
  neon: ['racer'],
  wild: ['../cinema/toucan', 'macaws'],
  legends: ['stride'],
};
const active = new Set();
const clamp = (n) => Math.max(0, Math.min(n, 1));
const wave = Math.sin;
let request = 0,
  previous = 0;

function schedule() {
  if (!request && active.size && !document.hidden) request = requestAnimationFrame(render);
}
window.refreshScenes = schedule;
document.addEventListener('visibilitychange', () => {
  previous = 0;
  schedule();
});

// Static landscapes use responsive images. Only transparent effects are redrawn.
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const scene = target.scene;
    if (!isIntersecting) {
      active.delete(scene);
      continue;
    }
    scene.layers ??= actors[scene.kind].map((name) => {
      const img = new Image();
      img.onload = schedule;
      img.src = 'assets/arcade/' + name + '.webp';
      return img;
    });
    active.add(scene);
  }
  schedule();
});
const resize = new ResizeObserver((entries) => {
  for (const { target, contentRect } of entries) {
    const width = Math.min(
      innerWidth < 700 ? 1080 : 1920,
      Math.round(contentRect.width * devicePixelRatio),
    );
    target.width = width;
    target.height = Math.round(width / 3);
  }
  schedule();
});
export function mount(box, bg) {
  const canvas = document.createElement('canvas');
  box.append(canvas);
  const kind = canvas.closest('section').dataset.world;

  bg.addEventListener('load', schedule);
  canvas.scene = { kind, bg, canvas, ctx: canvas.getContext('2d'), elapsed: 0 };
  observer.observe(canvas);
  resize.observe(canvas);
}
function render(now) {
  request = 0;
  // A high-refresh monitor should not multiply the cost of the effect layers.
  if (motion && previous && now - previous < (innerWidth < 700 ? 31 : 15.5)) return schedule();
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  for (const scene of active) {
    const { ctx, canvas, layers, bg, kind } = scene;
    if (!bg.naturalWidth || !layers.every((i) => i.naturalWidth)) continue;
    if (motion) scene.elapsed += dt;
    const clock = motion ? scene.elapsed : 0;
    const rect = canvas.getBoundingClientRect();
    const progress = motion ? clamp((innerHeight - rect.top) / (innerHeight + rect.height)) : 0.5;
    ctx.setTransform(canvas.width / 1500, 0, 0, canvas.height / 500, 0, 0);
    ctx.clearRect(0, 0, 1500, 500);
    ctx.save();
    painters[kind](ctx, clock, progress, bg, ...layers);
    ctx.restore();
  }
  if (motion) schedule();
}
function glow(c, x, y, w, h, color) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  c.fillStyle = gradient;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function launch(c, t, p, bg, ship, escorts) {
  convoy(c, t, escorts);
  const phase = (t + 1.6 + 3 * p) % 10;
  const lift = clamp(phase / 3);
  const boost = clamp((phase - 5) / 1.6);
  const x = 130 + 48 * phase + boost ** 3 * 1150;
  const y = 260 - 95 * lift ** 2 * (3 - 2 * lift) - 46 * boost;
  c.globalAlpha = clamp(phase * 2);
  glow(c, 330, 337, 250, 19, '#040718dd');
  for (const offset of [0, 35]) {
    const length = 90 + 14 * wave(t * 30) + 650 * boost;
    glow(c, x - length * 0.4, y + offset, length * 0.7, 17, '#209dff');
    glow(c, x - length * 0.23, y + offset, length * 0.48, 6, '#ddffff');
  }
  c.drawImage(ship, x, y - 80, 455, 183);
  c.globalAlpha = boost * (1 - clamp((phase - 6.6) * 2));
  glow(c, 1180, 132, 1200, 35, '#91eaff');
}

// Partition the painted silhouette at the shoulder and base of the neck.
// Transform around these joints while the feet stay fixed on the basalt ledge.
const wing = new Path2D('M0 0H626V295L445 312L363 276L258 305L196 267L0 224Z');
const neck = new Path2D('M0 224L196 267L206 326L143 394H0Z');
const body = new Path2D('M0 390H137L194 323L185 251L258 290L363 261L445 300L626 283V465H0Z');
function perched(c, t, p, bg, dragon, fire) {
  caldera(c, t);
  const breath = wave(t * 2.3);
  const phase = (t + 1.7 + p) % 7;
  const flare = clamp((phase - 2) * 3) * clamp((4.7 - phase) * 2);
  const angle = 0.055 * breath - 0.16 * flare;
  glow(c, 1080, 358, 200, 15, '#0b0302');
  c.save();
  c.translate(856, 39);
  c.scale(0.69, 0.69);
  function joint(path, x, y, rotation, sx, sy) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(sx, sy);
    c.translate(-x, -y);
    c.clip(path);
    c.drawImage(dragon, 0, 0);
    c.restore();
  }
  joint(wing, 298, 279, 0.027 * wave(t * 1.65), 1, 1 + 0.04 * breath);
  joint(body, 265, 451, 0, 1, 1 + 0.015 * breath);
  joint(neck, 196, 300, angle, 1.03, 1.03);
  c.translate(196, 300);
  c.rotate(angle);
  c.translate(-161, 35);
  if (flare) {
    const length = (475 + 30 * wave(t * 31)) * flare;
    const height = length * (0.46 + 0.06 * wave(t * 25));
    glow(c, -75, 0, 225, 120, '#ff6400ca');
    c.drawImage(fire, -length, -height * 0.54, length, height);
  }
  c.restore();
  for (let i = 0; i < 48; i++) {
    const q = (i * 0.369 + t * 0.37) % 1;
    c.fillStyle = 'rgba(255,170,54,' + (1 - q) + ')';
    c.fillRect(218 + q * 140 * wave(i) + 18 * wave(t + i), 116 - q * 127, 2, 4);
  }
}
// Coordinates measured on the side view normalized to 630 x 189.
// The parked coupe is part of the plate. Trace its hood in source coordinates
// so cars pass behind it as they enter and leave the harbor crossing.
const bridgeMask = new Path2D('M852 452 Q912 464 942 498 L954 525 H2172 V430 H852Z');
const traffic = [
  // Width, speed, phase, direction, hue. Draw the farther lane first.
  [42, 77, 110, 1, -62],
  [42, 77, 390, 1, 22],
  [42, 77, 710, 1, 0],
  [53, 94, 120, -1, 0],
  [53, 94, 482, -1, -86],
  [53, 94, 675, -1, 95],
];
function race(c, t, p, bg, car) {
  c.save();
  c.scale(1500 / 2172, 500 / 724);
  c.clip(bridgeMask);
  c.scale(2172 / 1500, 724 / 500);
  for (const [w, speed, start, direction, hue] of traffic) {
    const k = w / 630;
    const distance = t * speed + start;
    const x = distance % 990;
    const left = direction === 1 ? 585 + x : 1550 - x;
    // Deck rises slightly toward the left. Follow its slope at both axles.
    const slope = 5 / 1228;
    const road = (direction === 1 ? 347 : 352) + (left - 650) * slope;
    c.save();
    c.translate(left, road);
    c.rotate(Math.atan(slope));
    c.scale(direction * k, k);
    glow(c, 315, -3, 364, 22, '#05010c');
    if (hue) c.filter = 'hue-rotate(' + hue + 'deg)';
    c.drawImage(car, 0, -183, 630, 189);
    c.filter = 'none';
    glow(c, 586, -63, 132, 38, '#bcfaff');
    glow(c, 51, -99, 104, 32, '#ff2456');
    c.fillStyle = '#eeffff';
    c.fillRect(553, -75, 42, 11);
    c.fillStyle = '#ff4779';
    c.fillRect(38, -111, 41, 12);
    for (const hub of [132, 494]) {
      glow(c, hub, 0, 75, 7, '#030310');
      c.save();
      c.translate(hub, -54);
      c.rotate(distance / (54 * k));
      c.beginPath();
      c.arc(0, 0, 43, 0, 2 * Math.PI);
      c.clip();
      c.drawImage(car, -hub, -129, 630, 189);
      c.strokeStyle = hue ? '#83fbff' : '#ff81ea';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, 0, 40, 0, 4.8);
      c.stroke();
      for (let i = 0; i < 5; i++) {
        c.rotate((2 * Math.PI) / 5);
        c.fillStyle = i ? '#c6cded99' : '#fff';
        c.fillRect(10, -2, 25, 4);
      }
      c.restore();
    }
    c.restore();
  }
  c.restore();
}
function jungle(c, t, p, bg, bird, macaws) {
  // A narrow feathered swath of near foliage sways independently of the cliffs.
  for (let i = 0; i < 20; i++) {
    const y = 300 + i * 10;
    const dx = 5 * wave(t * 1.7 + i * 0.07) * wave((i * Math.PI) / 20);
    c.drawImage(
      bg,
      0,
      (bg.naturalHeight * y) / 500,
      (bg.naturalWidth * 218) / 1500,
      bg.naturalHeight * 0.021,
      dx,
      y,
      218,
      10.5,
    );
  }
  for (const [x, y, w, h] of [
    [747, 191, 72, 75],
    [881, 190, 13, 76],
    [970, 188, 146, 145],
    [1228, 188, 50, 76],
    [1086, 111, 160, 44],
  ]) {
    for (let i = 0; i < 36; i++) {
      const q = (i * 0.713 + t * (0.8 + (i % 4) * 0.12)) % 1;
      c.fillStyle = 'rgba(235,252,255,' + 0.34 * wave(q * Math.PI) + ')';
      c.fillRect(x + w * ((i * 0.613) % 1) - q * 15, y + h * q * q, 2, 8 + q * 20);
    }
    glow(c, x + w * 0.5 + 12 * wave(t), y + h, w * 1.1, 37 + 9 * wave(t * 2), '#edffff8c');
  }
  wildlife(c, t, macaws);
  const x = ((t / 13 + 0.19 + 0.18 * p) % 1) * 1700 - 200;
  toucan(c, t, bird, x);
}
function ronin(c, t, p, bg, walk) {
  veil(c, t, -1);
  const travel = (t * 124 + 440) % 1860;
  const frame = Math.floor(travel / 19.5) % 8;
  const x = travel - 180;
  const size = 186;
  const cell = walk.width / 4;
  glow(c, x + 96, 426, 103, 9, '#090513ec');
  c.drawImage(walk, (frame % 4) * cell, Math.floor(frame / 4) * cell, cell, cell, x, 246, size, size);
  veil(c, t, 1);
  glow(c, 850 + 330 * wave(t * 0.37), 350, 600, 68, '#dbdaff55');
  c.fillStyle = '#ffadcada';
  for (let i = 0; i < 106; i++) {
    const y = (i * 83 + t * (24 + (i % 6) * 5)) % 490;
    c.beginPath();
    c.fillStyle = ['#ffadcada', '#ffd5dddf', '#bd324dcc'][i % 3];
    c.ellipse(
      (i * 327 + y * 0.8 + 42 * wave(t + i) + 1500) % 1500,
      y,
      3 + (i % 7),
      1.5 + (i % 3),
      t + i,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
}
const painters = { cosmic: launch, hell: perched, neon: race, wild: jungle, legends: ronin };
// The escort atlas contains two separately lit vessels, with the engines at left.
function convoy(c, t, atlas) {
  for (const [row, offset, altitude, width, speed] of [
    [1, 580, 64, 121, 29],
    [0, 1015, 142, 228, 47],
    [0, 1430, 238, 96, 21],
  ]) {
    const x = ((offset + t * speed) % (1500 + width)) - width;
    const y = altitude + 12 * wave(t * 0.48 + offset);
    c.save();
    c.translate(x, y);
    c.rotate(0.045 * wave(t * 0.32 + row));
    c.globalAlpha = width > 130 ? 0.98 : 0.78;
    const k = width / 768;
    c.scale(k, k);
    for (const jet of row ? [116, 198] : [123, 162]) {
      glow(c, row ? 24 : 5, jet, 85 + 8 * wave(t * 10), 14, '#73cdffc4');
    }
    c.drawImage(atlas, 0, 256 * row, 768, 256, 0, 0, 768, 256);
    c.restore();
  }
}
const river = new Path2D(
  'M731 328 Q767 343 702 347 Q759 357 581 382 Q473 391 555 409 Q613 425 453 452 Q356 470 495 500',
);
function caldera(c, t) {
  c.save();
  c.lineCap = 'round';
  const heat = c.createLinearGradient(0, 330, 0, 500);
  heat.addColorStop(0, '#ffa43944');
  heat.addColorStop(1, '#ff5306b0');
  c.strokeStyle = heat;
  c.lineWidth = 13;
  c.stroke(river);
  c.setLineDash([24, 20, 8, 32]);
  c.lineDashOffset = -t * 52;
  c.strokeStyle = '#fff399ac';
  c.lineWidth = 4;
  c.stroke(river);
  c.setLineDash([]);
  for (const [x, y, dx, h] of [
    [1371, 181, -4, 66],
    [1249, 246, -38, 76],
    [55, 305, 12, 77],
  ]) {
    for (let j = 0; j < 11; j++) {
      const q = (j * 0.371 + t * 1.28) % 1;
      c.fillStyle = '#ffce5199';
      c.fillRect(x + (j % 4) * 3 + dx * q, y + h * q * q, 2, 4 + q * 12);
    }
    glow(c, x + dx, y + h, 48, 22 + wave(t * 5) * 4, '#ff6816ab');
  }
  c.restore();
  for (let i = 0; i < 2; i++) {
    const x = 800 + 245 * wave(t * 0.33 + i * 1.7),
      y = 167 + 64 * wave(t * 0.82 + i * 3.2);
    c.save();
    c.translate(x, y);
    c.scale(0.26 + i * 0.055, 0.26 + i * 0.055);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.rotate(0.7 * wave(t * 6 + i));
      c.fillStyle = '#210e15';
      c.fill(new Path2D('M-2 0Q12 -23 43 -17Q26 -9 30 4Q18 -1 15 9L0 6Z'));
      c.restore();
    }
    c.fillRect(-4, -5, 8, 19);
    c.restore();
  }
}
// Masks partition the original 623 × 508 toucan at its shoulder seams.
// Paint only those three regions, so no stationary wings remain underneath.
const plumage = {
  back: new Path2D('M273 357L376 284L623 300V508H270Z'),
  torso: new Path2D('M0 338L210 321Q240 250 309 233L340 155H623V300L380 294L281 366L270 508H0Z'),
  front: new Path2D('M0 0H305L307 233Q311 266 275 289Q244 312 212 319L0 318Z'),
};
function toucan(c, t, bird, x) {
  const beat = t * 9.82;
  const stroke = wave(beat);
  c.save();
  c.translate(x + 70, 141 + 32 * wave(t * 1.4) + 4 * stroke);
  c.rotate(0.1 * Math.cos(t * 1.4));
  c.scale(0.255, 0.255);
  c.translate(-306, -296);
  function part(mask, x, y, angle, depth) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(1, depth);
    c.translate(-x, -y);
    c.clip(mask);
    c.drawImage(bird, 0, 0);
    c.restore();
  }
  part(plumage.back, 325, 324, -0.42 * stroke - 0.23, 0.9 - 0.1 * stroke);
  part(plumage.torso, 0, 0, 0, 1);
  part(plumage.front, 266, 276, 0.95 * stroke - 0.79, 0.84 + 0.14 * stroke);
  c.restore();
}

// Perspective projection of the spread wings. Each shoulder stays attached
// as the feathers rise above and sweep below the flight axis.
function wildlife(c, t, atlas) {
  for (const [row, start, altitude, width, speed] of [
    [0, 802, 136, 158, 104],
    [1, 632, 208, 124, 91],
  ]) {
    const x = ((start + t * speed) % 1840) - 170;
    const beat = t * (row ? 8.6 : 7.8) + row * 2;
    const y = altitude + 29 * wave(t * 0.89 + row) + 4 * wave(beat - 0.5);
    c.save();
    c.translate(x, y);
    c.rotate(0.14 * Math.cos(t * 0.89 + row));
    c.scale(width / 420, width / 420);
    function spread(far) {
      c.save();
      const phase = beat + (far ? 0.08 : 0);
      const lift = wave(phase);
      c.translate(far ? 8 : 0, far ? -4 : 0);
      c.transform(far ? 0.38 : 0.84, 0.14 * lift, far ? -0.63 : 0.19, 0.93 * lift + 0.08, 0, 0);
      c.drawImage(atlas, 440, row * 256, 328, 256, -268, -204, 328, 256);
      c.restore();
    }
    spread(true);
    c.drawImage(atlas, 0, row * 256, 440, 256, -320, -133, 440, 256);
    spread(false);
    c.restore();
  }
}
function veil(c, t, depth) {
  for (let i = 0; i < 10; i++) {
    const x = ((i * 212 + depth * t * 42 + 1800) % 2100) - 300;
    glow(
      c,
      x,
      301 + depth * 56 + 32 * wave(t * 0.42 + i * 22),
      290,
      42 + 19 * wave(i + 0.54 * t),
      depth > 0 ? '#d5cdff45' : '#c1dbff38',
    );
  }
}
