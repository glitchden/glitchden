'use strict';
const art = {};
const loaded = Promise.all(
  ['pilot', 'kit', 'beasts', 'sky0', 'sky1', 'sky2', 'sky3'].map((name) => {
    const img = (art[name] = new Image());
    img.src = 'art/' + name + '.webp';
    return img.decode();
  }),
);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const palettes = [
  'none',
  'sepia(.8) saturate(3)',
  'hue-rotate(218deg)',
  'hue-rotate(160deg) saturate(2)',
  'invert(.85) hue-rotate(130deg)',
  'sepia(.6)',
  'hue-rotate(25deg) brightness(1.3)',
  'sepia(.8) saturate(5) hue-rotate(-35deg)',
  'hue-rotate(250deg) saturate(3)',
  'hue-rotate(95deg) saturate(2)',
];
function astronaut(c, id, frame, x, y, height, direction = 1) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(direction, 1);
  c.filter = palettes[id];
  const size = height * (frame === 4 ? 1 : 1.14);
  const foot = [0.9, 0.88, 0.9, 0.89, 0.94, 0.85, 0.85, 0.74][frame];
  c.drawImage(
    art.pilot,
    (frame % 4) * 256,
    frame < 4 ? 0 : 256,
    256,
    256,
    -size * 0.5,
    -size * foot,
    size,
    size,
  );
  c.restore();
}
const crop = [
  [14, 75, 392, 264],
  [430, 68, 397, 274],
  [843, 58, 407, 289],
  [12, 469, 380, 323],
  [399, 411, 459, 406],
  [911, 431, 302, 362],
  [23, 925, 369, 262],
  [452, 844, 318, 365],
  [846, 822, 398, 388],
];
function sprite(c, i, x, y, w, h) {
  c.drawImage(art.kit, ...crop[i].map((n) => (n * art.kit.width) / 1254), x, y, w, h);
}
const motes = [];
function sparks(x, y, color, n) {
  if (reduced.matches) return;
  for (let i = 0; i < n; i++)
    motes.push({
      x,
      y,
      color,
      vx: Math.random() * 160 - 80,
      vy: Math.random() * -160,
      lifetime: 0.25 + Math.random() * 0.4,
    });
}
function paint(c, r, suit, dt, intro, outro, message) {
  const a = r.player,
    t = reduced.matches ? 0 : r.clock,
    system = r.m.system;
  const X = Math.round(r.cameraX),
    Y = Math.round(r.cameraY);
  const label = (s, x, y, color = '#fff', size = 18, align = 'left') => {
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px Consolas, monospace';
    c.textAlign = align;
    c.fillText(s, x, y);
  };
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const ring = (x, y, radius, color) => {
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.stroke();
  };
  const cyan = '#73faff',
    gold = '#ffd472';
  c.imageSmoothingEnabled = true;
  c.drawImage(art['sky' + system], 0, 0, 960, 960);
  rect(0, 0, 960, 540, '#03092157');
  if (!reduced.matches) {
    for (let i = 0; i < 83; i++) {
      const x = (((i * 871 - X * 0.08) % 960) + 960) % 960;
      rect(x, (((i * 271 - Y * 0.05) % 540) + 540) % 540, (i % 3) + 1, 2, '#cffaffaa');
    }
    for (let i = 0; i < 3; i++) {
      const x = ((((i * 533 - X * 0.24) % 1210) + 1210) % 1210) - 100;
      c.globalAlpha = 0.42;
      sprite(c, i, x, 120 + i * 130 + Math.sin(t + i) * 14, 80 + i * 30, 65 + i * 21);
      c.globalAlpha = 1;
    }
  }
  c.save();
  c.translate(-X, -Y);
  if (!reduced.matches && r.m.type === 'rescue' && r.count && outro === 0) {
    const cx = a.x - 87 * a.face,
      cy = a.y - 91 + Math.sin(t * 3) * 5;
    sprite(c, 3, cx - 28, cy - 26, 52, 42);
    rect(cx - 20, cy + 14, 40, 4, '#76edff');
  }
  if (r.boss && r.count < r.m.quota) {
    const b = r.boss,
      cx = r.pads[r.arena + 2].x,
      cy = r.last.y - 212 + Math.sin(t * 2) * 12;
    if (system === 2) sprite(c, 4, cx - 89, cy - 78, 178, 156);
    else c.drawImage(art.beasts, [0, 320, 0, 640][system], 0, 320, 320, cx - 82, cy - 82, 164, 164);
    rect(cx - 85, cy + 87, 170, 7, '#271532');
    rect(cx - 85, cy + 87, 170 * (1 - r.count / r.m.quota), 7, '#ff4a7f');
    for (const mark of b.marks) {
      const live = b.phase > b.interval - 0.32;
      rect(mark - 56, Y, 112, 540, live ? '#ff4768de' : '#fa174341');
      for (let y = 0; y < 540; y += 28) rect(mark - 56, Y + y, 112, 4, '#ff4e707a');
      label(live ? 'IMPACT' : 'MOVE', mark, Y + 115, '#fff', 20, 'center');
    }
  }
  for (const p of r.pads) {
    if (p.x < X - 160 || p.x > X + 1120 || p.age > 1.25) continue;
    const x = Math.round(p.x),
      y = Math.round(p.y),
      w = p.width,
      left = x - w / 2;
    const kind = p.kind;
    c.save();
    c.translate(x, y);
    if (kind === 'R') c.rotate(0.14 * Math.sin(t * 2 + p.index));
    if (p.age && !reduced.matches) c.translate(Math.sin(t * 59) * p.age * 3, 1);
    sprite(c, kind === 'C' ? 1 : kind === 'R' ? 2 : 0, -w * 0.54, -w * 0.066, w * 1.08, w * 0.62);
    c.restore();
    const edge = { S: '#b8eaff', M: '#30ceff', C: '#ff9c46', R: '#e8a4ff' }[kind];
    rect(left, y - 2, w, 6, '#071325');
    rect(left, y - 2, w * (1 - p.age / 1.25), 3, edge);
    if (kind !== 'S') label({ C: '!', M: '↔', R: '↻' }[kind], x, y + 26, edge, 20, 'center');
    if (p.item === 'relay') {
      const on = p === r.target;
      rect(left, y - 6, w, 5, on ? cyan : '#877fc4');
      if (on) {
        ring(x, y - 45, 24 + Math.sin(t * 5) * 3, cyan);
        rect(x - 18, y - 63, 36, 36, '#061634');
      }
      label(
        String(p.index - r.arena + 1),
        x,
        y - (on ? 36 : 14),
        on ? cyan : '#fff',
        on ? 27 : 22,
        'center',
      );
    }
    if (p.taken || !p.item) continue;
    const bob = Math.sin(t * 3 + p.index) * 5;
    if (p.item === 'scrap') {
      sprite(c, 6, x - 26, y - 43 + bob, 52, 39);
      label('CARGO', x, y - 58, gold, 15, 'center');
    }
    if (p.item === 'gem') sprite(c, 7, x - 17, y - 65 + bob, 34, 40);
    if (p.item === 'boost' || p.item === 'shield') {
      const color = p.item === 'boost' ? '#ff9ef5' : '#6cffac';
      ring(x, y - 51 + bob, 23, color);
      rect(x - 20, y - 62 + bob, 40, 22, '#090a21');
      label(p.item === 'boost' ? '2×' : '+', x, y - 44 + bob, color, 22, 'center');
    }
    if (stations.includes(p.item)) {
      sprite(c, p.item === 'rescue' ? 5 : p.item === 'salvage' ? 6 : 8, x - 35, y - 75, 70, 75);
      rect(x - 42, y - 101, 84, 19, '#071129');
      label(
        p.item === 'rescue' ? 'RESCUE' : p.item === 'salvage' ? 'SALVAGE' : 'LINK',
        x,
        y - 86,
        gold,
        16,
        'center',
      );
    }
    if (r.target === p && r.charge) {
      rect(x - 42, y - 80, 84, 6, '#233752');
      rect(x - 42, y - 80, 84 * r.charge, 6, cyan);
    }
    if (p.item === 'exit') {
      const lift = outro * outro * 530;
      if (outro) rect(x - 60, y - lift - 22, 120, 30 + outro * 100, '#4ce8ffc9');
      sprite(c, 3, x - 88, y - 141 - lift, 176, 141);
    }
  }
  if (intro > 0) sprite(c, 3, 30, 148 - intro * 330, 188, 153);
  c.imageSmoothingEnabled = false;
  if (outro === 0) {
    const y = a.y - intro * 90;
    if (a.shield > 0) ring(a.x, y - 33, 47, '#70ffbe');
    if (a.jet) {
      rect(a.x - 21 * a.face - 6, y - 19, 12, 38, '#29baff');
      rect(a.x - 21 * a.face - 3, y - 19, 6, 22, '#fff');
    }
    const frame = a.jet
      ? 7
      : !a.on
        ? a.vy < 0
          ? 5
          : 6
        : a.land
          ? 4
          : a.vx
            ? [1, 2, 3, 2][Math.floor(a.stride / 20) % 4]
            : 0;
    astronaut(c, suit, frame, a.x, y, 67, a.face);
  }
  for (let i = motes.length - 1; i >= 0; i--) {
    const m = motes[i];
    m.x += dt * m.vx;
    m.y += dt * m.vy;
    m.vy += 350 * dt;
    rect(m.x, m.y, 4, 4, m.color);
    m.lifetime -= dt;
    if (m.lifetime <= 0) motes.splice(i, 1);
  }
  c.restore();
  rect(0, 0, 960, 67, '#03081bf0');
  label(r.tip + '  ' + r.count + '/' + r.m.quota, 17, 28, cyan, 21);
  const bonus = challengeText(r.m, r.challenge);
  label(
    '★ ' +
      (bonus.startsWith('Gather') ? '◆ ' + r.gems + '/' + r.challenge + ' crystals' : bonus) +
      (r.bonus ? ' ✓' : ''),
    17,
    54,
    gold,
    17,
  );
  label('FUEL', 393, 28, 'white', 17);
  rect(450, 15, 136, 13, '#26395e');
  rect(450, 15, (136 * a.fuel) / r.capacity, 13, cyan);
  label(
    a.shield
      ? 'Shield ' + Math.ceil(a.shield) + 's'
      : a.boost
        ? 'Double ' + Math.ceil(a.boost) + 's'
        : 'Drones ' + r.lives,
    393,
    54,
    '#b6ccef',
    16,
  );
  label('SCORE ' + String(r.score).padStart(6, '0'), 941, 28, 'white', 21, 'right');
  label('Rock ' + (r.last.index + 1) + ' / ' + r.pads.length, 941, 54, '#b6ccef', 16, 'right');
  rect(0, 65, (960 * r.last.index) / r.exit.index, 3, cyan);
  let tip = message;
  if (!tip && r.last.index < 3) tip = 'Move + Jump to the right   •   Hold Jet for lift';
  if (!tip && r.last.index >= 3 && r.last.index % 10 === 0)
    tip = 'Sector ' + (1 + Math.floor(r.last.index / 10)) + ' / ' + r.m.path.length;
  if (r.last.index >= 10 * r.m.path.length) tip = message;
  if (!tip && r.target !== r.exit && r.target.x - X < 950 && !r.arena)
    tip =
      r.target.item === 'scrap'
        ? 'Land on the cargo'
        : r.m.type === 'escape'
          ? 'Touch the relay'
          : 'Stand at the marker until the bar fills';
  if (!tip && r.boss && r.count < r.m.quota) tip = 'Land on the cyan number  •  Leave striped columns';
  if (tip) {
    rect(136, 480, 688, 42, '#060e24ec');
    label(tip, 480, 508, 'white', 20, 'center');
  }
}
