'use strict';
const bosses = ['', 'The Sexton', 'Ash Regent', 'Glass Matron', 'The Hollow King'];
const routes = [
  [],
  [0, -95, 50, 96, -48, -70, 80, 0],
  [0, 100, -90, -35, 110, 20, -108, 0],
  [0, -70, -115, 85, 110, -75, -85, 75, 0],
  [0, 110, 28, -100, 92, -92, 82, -60, -105, 0],
];
const u = (p) => (p.x - p.y) * 0.6,
  v = (p) => (p.x + p.y) * 0.34;
const world = (x, y) => ({ x: x / 1.2 + y / 0.68, y: y / 0.68 - x / 1.2 });
const finish = () => 360 * (routes[stage].length - 1);
const gate = () => (s.wave === 3 ? finish() : 450 + (s.wave * (finish() - 800)) / 3);
function center(x) {
  const z = Math.max(0, Math.min(routes[stage].length - 1.001, x / 360)),
    i = Math.floor(z);
  return routes[stage][i] + (routes[stage][i + 1] - routes[stage][i]) * (z - i);
}
function chests() {
  return [0, 1].map((i) => {
    const x = i ? finish() - 510 : 840;
    return { x, y: center(x) + (center(x) > 0 ? -146 : 146), id: stage * 2 + i };
  });
}
function widthAt(x) {
  return chests().some((c) => Math.abs(x - c.x) < 104) ? 174 : 94;
}
function chest() {
  const c = chests().find(
    (c) => !s.opened.includes(c.id) && Math.hypot(u(hero) - c.x, v(hero) - c.y) < 48,
  );
  if (!c) return;
  s.opened.push(c.id);
  const id = 29 + stage - 1;
  const loot = !s.items.includes(id) && !s.sold.includes(id);
  if (loot) s.items.push(id);
  const coins = loot ? 45 : 85;
  s.gold += coins;
  potions++;
  announce('+' + coins + ' gold · Potion' + (loot ? ' · ' + drops[id][0] : ''));
  save();
}
function objective() {
  if (!active) return 'Town · Visit Mara or Iona';
  if (!stage) return 'Defend Emberwatch · Wave ' + (s.wave + 1) + '/3';
  if (foes.length)
    return s.wave === 3
      ? bosses[stage] + ' · Dodge the eruption'
      : surge()
        ? 'Bell surge · Slay the herald and pack · ' + foes.length
        : 'Clear the road · ' + foes.length + ' left';
  return (
    'East → ' +
    bosses[stage] +
    ' · ' +
    Math.round((u(hero) / finish()) * 100) +
    '% · ' +
    chests().filter((c) => s.opened.includes(c.id)).length +
    '/2 chests'
  );
}
function travel() {
  open(
    title('Waystones') +
      '<canvas id="atlas" width="960" height="320" aria-label="From Emberwatch through the forest, rift and ice pass to Kingsfall"></canvas>' +
      '<p>' +
      s.gold +
      ' gold · Leaving forfeits unfinished chains. Cleared roads can be replayed.</p>' +
      names
        .map(
          (n, i) =>
            '<p><button ' +
            (i > s.cleared ? 'disabled' : '') +
            ' onclick="enter(' +
            i +
            ')">' +
            (i + 1) +
            ' · ' +
            n +
            ' · Lv ' +
            [1, 4, 9, 16, 23][i] +
            (i < s.cleared ? ' ✓' : '') +
            '</button></p>',
        )
        .join(''),
  );
  const previous = g;
  try {
    g = $('atlas').getContext('2d');
    panorama(4, 0, 1, true);
    const stops = [
      [94, 232],
      [272, 167],
      [457, 246],
      [634, 182],
      [834, 213],
    ];
    for (let i = 1; i < 5; i++) {
      const [x, y] = stops[i - 1],
        [u, v] = stops[i];
      g.setLineDash([9, 7]);
      line(i <= s.cleared ? '#ffd17a' : '#877987', 5, x, y, x + 90, y - 30, u, v);
      g.setLineDash([]);
    }
    stops.forEach(([x, y], i) => {
      oval(x, y, 25, 25, '#100c17');
      oval(x, y, 22, 22, i <= s.cleared ? '#d69a4a' : '#564e5e');
      text(i + 1, x, y + 8, '#100e16', 26);
    });
  } finally {
    g = previous;
  }
}
function roadSpawn() {
  const boss = s.wave === 3;
  for (let j = 0; j < (boss ? 1 : stage + 2 + (surge() ? 2 : 0)); j++) {
    const x = gate() + (j % 2) * 45;
    const max = boss ? [0, 420, 750, 1240, 1780][stage] : [0, 80, 132, 204, 275][stage];
    foes.push({
      ...world(x, center(x) + ((j * 37) % 124) - 50),
      order: j,
      hp: max,
      max,
      boss,
      delay: 1,
      freeze: 0,
      flash: 0,
      herald: surge() && j === 0,
      ritual: boss ? 0.45 : 0.65,
    });
  }
}
function camera() {
  return stage ? Math.max(-280, Math.min(finish() - 660, u(hero) - 310)) : 0;
}
function paintRoad() {
  const tones = ['', '#435653', '#743324', '#3a547b', '#76513a'];
  rect(0, 0, 1000, 600, ['', '#081519', '#240a0a', '#080e27', '#1e141e'][stage]);
  const offset = camera();
  panorama(stage, offset, Math.min(1, Math.max(0, u(hero) / finish())), false);
  for (let i = Math.floor(offset / 40) - 3; i < offset / 40 + 27; i++) {
    const x = i * 40;
    if (x < -40 || x > finish() + 80) continue;
    const y = 326 + center(x);
    const depth = widthAt(x) + 23;
    poly(
      '#08070cc9',
      x - offset - 23,
      y + depth - 32,
      x - offset + 23,
      y + depth - 32,
      x - offset + 22,
      y + depth + 38 + ((i * 73) % 40),
      x - offset - 22,
      y + depth + 20,
    );
    for (let j = -4; j <= 4; j++) {
      if (Math.abs(j * 40) > widthAt(x) + 12) continue;
      const a = x - offset,
        b = y + j * 40;
      const rise = center(x + 20) - center(x - 20);
      for (let k = 0; k < 2; k++) {
        const l = b - 20 + k * 20 - rise / 2,
          m = l + rise;
        poly(tones[stage], a - 21, l, a + 21, m, a + 21, m + 21, a - 21, l + 21);
        poly(
          'rgba(0,0,0,' + (0.2 + 0.15 * Math.sin(i * 37 + j * 46 + k * 13)) + ')',
          a - 20,
          l,
          a + 20,
          m,
          a + 20,
          m + 19,
          a - 20,
          l + 19,
        );
        line('#ffffff29', 1, a - 20, l, a + 20, m);
        for (let q = 0; q < 6; q++)
          rect(
            a - 18 + ((q * 17 + i * 133 + 1800) % 36),
            b - 15 + k * 20 + Math.sin(i * q + j) * 7,
            2 + q,
            2,
            q % 2 ? '#ffffff14' : '#03031433',
          );
      }
      rect(a + Math.sin(i + j) * 13, b + Math.sin(i * j) * 14, 6, 3, '#0003');
    }
    if (i % 3 === 0 && widthAt(x) < 150)
      for (let d of [-1, 1]) {
        const a = x - offset,
          b = y + d * (widthAt(x) + 40);
        if (stage === 1) {
          rect(a - 7, b - 50, 14, 54, '#627578');
          rect(a - 20, b - 38, 40, 10, '#657376');
        } else if (stage === 4) {
          rect(a - 14, b - 75, 28, 80, '#60434b');
          rect(a - 21, b - 82, 42, 14, '#b98b5b');
          rect(a - 7, b - 62, 6, 57, '#d8916555');
        } else {
          poly(tones[stage], a - 22, b, a + 4, b - 77, a + 19, b - 7);
          poly(stage === 2 ? '#ec572b' : '#64eeff', a + 4, b - 77, a + 5, b - 7, a + 19, b - 7);
        }
        light(a, b - 30, 72, stage === 2 || stage === 4 ? '#ff672f66' : '#75fffa45');
      }
  }
  for (let i = 0; i < 10; i++) {
    const x = i * 390,
      a = x - offset;
    if (a < -50 || a > 1050 || x > finish() || widthAt(x) > 100) continue;
    const b = 326 + center(x) - 110;
    rect(a - 4, b - 49, 8, 51, '#351e1c');
    poly('#995938', a - 30, b - 53, a + 20, b - 53, a + 36, b - 37, a + 20, b - 21, a - 30, b - 21);
    text('➜', a, b - 29, '#ffe6a1', 25);
  }
  for (let i = Math.floor(offset / 87); i < offset / 87 + 13; i++) {
    const x = i * 87;
    pine(
      x - offset,
      640,
      Math.min(166 + 45 * Math.sin(i * 73), Math.max(32, 640 - 326 - center(x) - widthAt(x) - 48)),
      '#070912',
      '#141724',
    );
  }
  for (const c of chests()) {
    const x = c.x - offset,
      y = 326 + c.y;
    const shut = !s.opened.includes(c.id);
    if (shut) light(x, y, 62, '#ffbc36bb');
    rect(x - 25, y - 17, 50, 33, '#542617');
    rect(x - 24, y - 14, 48, 9, shut ? '#ffc456' : '#281816');
    rect(x - 4, y - 6, 8, 10, '#ffdb83');
    if (shut) text('Chest', x, y - 24, '#ffda7a', 19);
  }
  if (!foes.length) text('➤', gate() - offset, 326 + center(gate()), '#fff4bd', 34);
}
function villagers() {
  for (const [x, y, n, col] of [
    [332, 270, 'Mara · Trade', '#ffbe58'],
    [668, 270, 'Iona · Respec', '#c296ff'],
  ]) {
    light(x, y, 65, col + '66');
    poly(col, x - 24, y + 20, x, y - 36, x + 24, y + 20);
    oval(x, y - 33, 13, 15, '#ce9264');
    rect(x - 14, y - 45, 28, 10, col);
    rect(x - 12, y - 34, 23, 4, '#442d33');
    text(n, x, y + 48, col, 22);
  }
}

function pine(x, y, h, dark, lit) {
  rect(x - h * 0.03, y - h * 0.42, h * 0.06, h * 0.42, dark);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.14 + 0.045 * i),
      top = y - h * (1 - 0.2 * i),
      b = top + h * 0.49;
    poly(dark, x, top, x - w, b, x, b - 0.06 * h, x + w, b);
    poly(lit, x, top, x - w, b, x - 0.04 * h, b - 0.08 * h);
  }
}
function keep(x, y, k) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  rect(-138, -87, 276, 94, '#382e3d');
  for (let i = -7; i <= 7; i++) rect(i * 18 - 7, -100, 13, 18, '#4d3e47');
  for (const a of [0, -105, 105, -54, 54]) {
    const h = a === 0 ? 161 : Math.abs(a) > 80 ? 113 : 93;
    rect(a - 22, -h, 44, h, '#241e30');
    rect(a - 22, -h, 15, h, '#674958');
    poly('#1a1729', a - 30, -h, a, -h - 64, a + 30, -h);
    poly('#9b4945', a - 30, -h, a, -h - 64, a - 10, -h);
    for (let b = 15; b < h - 40; b += 24) rect(a - 5, b - h, 7, 14, '#ffc26c');
  }
  oval(0, -33, 26, 30, '#110f1a');
  rect(-26, -34, 52, 42, '#110f1a');
  for (let a = -22; a < 25; a += 9) rect(a, -48, 3, 21, '#c59366');
  for (const a of [-35, 35]) {
    light(a, -26, 39, '#ff9b4988');
    rect(a - 3, -34, 6, 14, '#ffe6a5');
  }
  g.restore();
}
function panorama(zone, offset, p, atlas) {
  const glow = ['', '#96cfb1', '#ff6734', '#8ddaff', '#ffa869'][zone];
  const sky = g.createLinearGradient(0, 0, 0, 326);
  sky.addColorStop(0, '#110f21');
  sky.addColorStop(0.45, glow + 'a8');
  sky.addColorStop(1, '#11111a');
  rect(0, 0, 1000, 340, sky);
  light(245, 99, 120, glow + '88');
  oval(245, 99, 32, 32, '#ffe6af');
  for (let layer = 1; layer <= 2; layer++) {
    const shift = offset * 0.09 * layer;
    for (let i = Math.floor(shift / 140) - 1; i < shift / 140 + 9; i++) {
      const a = i * 140 - shift,
        y = 108 + layer * 32 + 47 * Math.sin(i * 31 + layer * 53);
      poly(layer === 1 ? '#282136ad' : '#191929', a - 174, 300, a, y, a + 223, 300);
      poly(zone === 3 ? '#aeecff88' : glow + '32', a - 88, (y + 300) / 2, a, y, a - 8, y + 39);
    }
  }
  for (let i = 0; i < 35; i++)
    pine(
      i * 35 - ((offset * 0.38) % 35) - 48,
      264,
      95 + 43 * Math.sin(i * 61 + offset * 0.001),
      '#101221',
      glow + '38',
    );
  if (atlas) {
    for (let i = 0; i < 12; i++) pine(i * 24, 310, 78 + 52 * Math.sin(i * 8), '#08141d', '#23534c');
    for (let i = 0; i < 9; i++) {
      const a = 324 + i * 41;
      poly(i < 5 ? '#ae4828' : '#5694ba', a, 320, a + 30, 234 + 42 * Math.sin(i * 5), a + 55, 320);
    }
    poly('#2b1f2c', 642, 320, 716, 182, 952, 182, 960, 320);
    keep(830, 184, 0.79);
  } else {
    const k = 0.33 + 0.68 * p * p;
    const cx = 904 - 244 * p,
      cy = 137 + 70 * p;
    // The foundations extend down behind the playable road.
    poly('#1b1827', cx - 340 * k, 315, cx - 136 * k, cy, cx + 136 * k, cy, cx + 370 * k, 315);
    for (let i = -5; i <= 5; i++) {
      const x = cx + 24 * i * k;
      rect(x - 13 * k, cy, 26 * k, 300 - cy, i % 2 ? '#262032' : '#302638');
      poly('#483244', x - 12 * k, cy, x - 6 * k, cy, x - 11 * k, cy + 48 * k);
    }
    keep(cx, cy, k);
    if (p > 0.6) {
      for (let i = 0; i < 9; i++) {
        const x = finish() - offset - 441 + i * 105;
        if (Math.abs(x - (finish() - offset)) < 125) continue;
        const y = 326 + center(x) - widthAt(x) - 28;
        rect(x - 52, y - 65, 105, 71, '#352c3a');
        for (let j = -2; j <= 2; j++) rect(x + j * 21 - 7, y - 76, 14, 16, '#59414a');
        rect(x - 5, y - 49, 9, 20, glow);
      }
    }
  }
}
