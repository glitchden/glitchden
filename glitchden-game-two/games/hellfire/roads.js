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
      ? bosses[stage] + ' · Evade red circles'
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
      '<p>' +
      s.gold +
      ' gold · Leaving restarts the route. Cleared roads can be replayed.</p>' +
      names
        .map(
          (n, i) =>
            '<p><button ' +
            (i > s.cleared ? 'disabled' : '') +
            ' onclick="enter(' +
            i +
            ')">' +
            n +
            ' · Lv ' +
            [1, 4, 9, 16, 23][i] +
            (i < s.cleared ? ' ✓' : '') +
            '</button></p>',
        )
        .join(''),
  );
}
function roadSpawn() {
  const boss = s.wave === 3;
  for (let j = 0; j < (boss ? 1 : stage + 2); j++) {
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
      ritual: 2,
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
