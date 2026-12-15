'use strict';
const shapes = {
  sword: 'M5 19L19 5L21 3L20 9L8 20M4 13L11 20M3 21L7 17',
  bow: 'M4 4Q23 1 20 20L4 4M3 21L19 5M14 5H19V10',
  staff: 'M4 21L15 10M15 10L10 6L17 2L22 7Z',
  helm: 'M3 17V11A9 9 0 0 1 21 11V17L15 21V14L19 12H5L9 14V21Z',
  chest: 'M7 3Q12 10 17 3L22 8L18 12V21H6V12L2 8Z M12 9V18',
  gloves: 'M7 21L2 12L4 10L8 13V4H11V11V2H14V11V4H17V12V7H20V16L16 21Z',
  pants: 'M5 3H19L21 21H14L12 10L10 21H3ZM5 7H19',
  boots: 'M6 3H16L14 12L21 17V21H5V15H7ZM6 7H16',
  ring: 'M9 8A7 7 0 1 0 15 8M6 5L12 10L18 5L15 2H9Z',
  mace: 'M4 21L14 11M10 7L17 2L22 7L17 14Z',
  dagger: 'M12 2L16 12L12 16L8 12ZM5 16H19M12 16V22',
  storm: 'M14 2L4 14H11L9 22L21 9H14Z',
  nova: 'M12 2V22M3 7L21 17M3 17L21 7M8 4L12 8L16 4M8 20L12 16L16 20',
  bone: 'M7 21V17A9 8 0 1 1 17 17V21ZM8 11H10M14 11H16M12 18V21',
  life: 'M12 21L3 11Q0 0 12 6Q24 0 21 11Z',
  speed: 'M3 5L10 12L3 19M12 5L19 12L12 19',
  ward: 'M12 2L21 6Q21 17 12 22Q3 17 3 6ZM12 7V16',
  eye: 'M2 12Q12 -2 22 12Q12 26 2 12ZM10 12A2 2 0 1 0 14 12A2 2 0 1 0 10 12',
};
const colors = ['#ff9668', '#adf49a', '#91daff', '#ffe385', '#d0a0ff'];
function icon(name, color = '#ffca76') {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="' +
    color +
    '" stroke-width="1.8" stroke-linejoin="round"><path d="' +
    shapes[name] +
    '"/></svg>'
  );
}
function itemIcon(id) {
  const d = drops[id];
  return icon(
    d[1] ? ['', 'helm', 'chest', 'gloves', 'boots', 'pants', 'ring', 'ring'][d[1]] : d[5].toLowerCase(),
    colors[id % 5],
  );
}
const schools = ['↑ Steel', '← Hunter', '↓ Frost', '→ Storm', '→ Graves'];
const seals = ['sword', 'bow', 'nova', 'storm', 'bone'];
// Each road requires the root, then the preceding node. Bonuses work with that oath equipped.
const effects = [
  ['Edge', 'sword', '+5 basic damage'],
  ['Rhythm', 'speed', '8% faster attack recovery'],
  ['Reach', 'bow', '+18 weapon reach'],
  ['Execution', 'dagger', '+22 damage against wounded foes below half health'],
  ['Kingslayer', 'mace', '+30 damage against bosses'],
  ['Vigor', 'life', '+28 maximum life'],
  ['Aegis', 'ward', '+4 armor'],
  ['Remedy', 'gloves', 'Potions heal 25% more maximum life'],
  ['Siphon', 'bone', 'Recover 9 life per kill'],
  ['Fortress', 'helm', 'Halve damage from boss eruptions'],
  ['Stride', 'boots', '+26 movement speed'],
  ['Prospector', 'ring', '+6 gold per kill'],
  ['Foresight', 'eye', '+1 potion at journey start'],
  ['Reaper', 'dagger', 'Kills shorten skill recovery by 1 second'],
  ['Second wind', 'life', 'Restore 35 life after each pack'],
  ['Focus', 'staff', '+22 skill power'],
  ['Haste', 'speed', '20% shorter skill cooldown'],
  ['Grace', 'life', 'Heal 14 on cast'],
  ['Surge', 'storm', '+35 skill power at half life or below'],
  ['Ascension', 'nova', ''],
];
const keystones = [
  'Double the cleave radius',
  'Starquiver · Double Volley damage and fire 24 arrows in a circle, hitting every foe within 420 reach',
  'Freeze lasts four seconds',
  'Storm strikes the whole pack',
  'Knight lasts 20 seconds and attacks twice as often',
];
const roads = ['Force', 'Guard', 'Path', 'Rite'];
const has = (n, i = s.skill) => s.nodes.includes(i * 20 + n);
// Each tier also changes the equipped signature ability.
function mastery() {
  return s.nodes.reduce((sum, id) => sum + (Math.floor(id / 20) === s.skill ? (id % 5) + 1 : 0), 0);
}
function affinity(i, j) {
  const n = (j % 5) + 1;
  return [
    '+' + n + ' cleave range',
    '+' + n + ' Volley damage',
    '+' + n + ' frost radius',
    '+' + n + ' Storm healing',
    '+' + n * 3 + ' knight speed',
  ][i];
}
function tree(i = Math.max(0, s.skill), n = -1) {
  const root = n < 0,
    learned = root ? s.ranks[i] : Number(has(n, i)),
    max = root ? 3 : 1;
  const ready = root || !!(s.ranks[i] && (n % 5 === 0 || has(n - 1, i)));
  const prev = panel.open && $('sky'),
    zoom = prev ? +$('sky').dataset.zoom : 1;
  const cx = prev ? (prev.scrollLeft + prev.clientWidth / 2) / zoom : 750,
    cy = prev ? (prev.scrollTop + prev.clientHeight / 2) / zoom : 750;
  let wires = '',
    buttons = '',
    targets = [];
  const edge = (a, b, on, color) =>
    (wires +=
      '<line x1="' +
      a[0] +
      '" y1="' +
      a[1] +
      '" x2="' +
      b[0] +
      '" y2="' +
      b[1] +
      '" stroke="' +
      (on ? color : '#726154') +
      '" stroke-width="' +
      (on ? 4 : 2) +
      '"/>');
  const origin = [750, 750],
    junction = [823, 750];
  edge(origin, junction, s.ranks[3] || s.ranks[4], colors[3]);
  schools.forEach((school, j) => {
    const angle = ([-90, 180, 90, -27, 27][j] * Math.PI) / 180;
    const at = (r, d) => [
      750 + Math.cos(angle) * r - Math.sin(angle) * d,
      750 + Math.sin(angle) * r + Math.cos(angle) * d,
    ];
    const base = at(149, 0),
      color = colors[j];
    targets.push(base);
    function place(k, p, parent) {
      const first = k < 0,
        last = k % 5 === 4,
        got = first ? s.ranks[j] : has(k, j);
      const available = first || (s.ranks[j] && (k % 5 === 0 || has(k - 1, j)));
      const desc = first
        ? school + ' · ' + talents[j][1] + ' · ' + talents[j][0] + ' ' + got + '/3 · ' + talents[j][2]
        : school +
          ' · ' +
          effects[k][0] +
          ' · ' +
          (effects[k][2] || keystones[j]) +
          ' · ' +
          affinity(j, k);
      edge(parent, p, got, color);
      buttons +=
        '<button id="star' +
        j +
        '_' +
        k +
        '" class="star ' +
        (first ? 'skill ' : last ? 'cap ' : '') +
        (got ? 'known ' : available ? 'ready ' : 'locked ') +
        (i === j && n === k ? 'chosen' : '') +
        '" style="left:' +
        p[0] +
        'px;top:' +
        p[1] +
        'px;--ink:' +
        color +
        '" title="' +
        desc +
        '" aria-label="' +
        desc +
        (got ? ' learned' : available ? ' available' : ' locked') +
        '" onclick="tree(' +
        j +
        ',' +
        k +
        ')">' +
        icon(first ? seals[j] : effects[k][1], color) +
        (first ? '<span>' + talents[j][0] + '</span>' : '') +
        '</button>';
    }
    place(-1, base, j >= 3 ? junction : origin);
    for (let lane = 0; lane < 4; lane++) {
      let parent = base;
      for (let t = 0; t < 5; t++) {
        const p = at(286 + t * 91, (lane - 1.5) * (69 + t * 27));
        place(lane * 5 + t, p, parent);
        parent = p;
      }
    }
  });
  open(
    title('Oath tree · ' + s.points + ' pt') +
      '<div class="schools">' +
      schools
        .map(
          (school, j) =>
            '<button style="color:' + colors[j] + '" data-school="' + j + '">' + school + '</button>',
        )
        .join('') +
      '</div>' +
      '<div id="sky" tabindex="0" aria-label="Drag the sky or use arrow keys"><div id="bounds"><div id="stars"><svg width="1500" height="1500">' +
      wires +
      '</svg><b id="heart">Oath</b>' +
      buttons +
      '</div></div></div>' +
      '<div class="controls"><button id="minus" aria-label="Zoom out">−</button><button id="home">Center</button><button id="plus" aria-label="Zoom in">+</button><small>✦ Skill · ◆ Capstone</small></div>' +
      '<div id="detail" aria-live="polite"><b>' +
      schools[i] +
      ' · ' +
      talents[i][1] +
      ' · ' +
      (root ? talents[i][0] + ' ' + learned + '/3' : roads[Math.floor(n / 5)] + ' / ' + effects[n][0]) +
      '</b> · ' +
      (root ? talents[i][2] : (effects[n][2] || keystones[i]) + ' · ' + affinity(i, n)) +
      (!ready ? ' Requires ' + (!s.ranks[i] ? talents[i][0] : effects[n - 1][0]) : '') +
      '<div class="row"><button id="learn" class="hot" ' +
      (!ready || !s.points || learned >= max ? 'disabled' : '') +
      '>' +
      (learned >= max ? 'Learned' : 'Spend 1 · Equip') +
      '</button><button id="select" ' +
      (!s.ranks[i] ? 'disabled' : '') +
      '>' +
      (s.skill === i ? 'Equipped' : 'Equip oath') +
      '</button></div></div>',
  );
  const sky = $('sky');
  function view(z, x, y) {
    sky.dataset.zoom = z;
    $('bounds').style.width = $('bounds').style.height = 1500 * z + 'px';
    $('stars').style.transform = 'scale(' + z + ')';
    sky.scrollTo(x * z - sky.clientWidth / 2, y * z - sky.clientHeight / 2);
  }
  view(zoom, cx, cy);
  if (prev) $('star' + i + '_' + n).focus({ preventScroll: true });
  for (const b of panel.querySelectorAll('[data-school]'))
    b.onclick = () => {
      const j = +b.dataset.school;
      view(1, ...targets[j]);
      tree(j);
    };
  $('home').onclick = () => view(1, 750, 750);
  for (const [id, step] of [
    ['minus', -0.2],
    ['plus', 0.2],
  ])
    $(id).onclick = () => {
      const z = +sky.dataset.zoom;
      view(
        Math.max(0.35, Math.min(1.8, z + step)),
        (sky.scrollLeft + sky.clientWidth / 2) / z,
        (sky.scrollTop + sky.clientHeight / 2) / z,
      );
    };
  sky.onpointerdown = (e) => {
    if (e.pointerType !== 'mouse' || e.target.closest('button')) return;
    sky.setPointerCapture(e.pointerId);
    sky.onpointermove = (m) => sky.scrollBy(-m.movementX, -m.movementY);
  };
  sky.onlostpointercapture = () => (sky.onpointermove = null);
  const apply = () => {
    s.skill = i;
    hero.hp = Math.min(hero.hp, stats().max);
    save();
    tree(i, n);
  };
  $('learn').onclick = () => {
    s.points--;
    if (root) s.ranks[i]++;
    else s.nodes.push(i * 20 + n);
    apply();
  };
  $('select').onclick = apply;
}
function refund() {
  return s.nodes.length + s.ranks.reduce((a, b) => a + b, 0);
}
function oracle() {
  open(
    title('Iona · Oathkeeper') +
      '<p>Return all ' +
      refund() +
      ' spent points for free? This removes every rank, passive and active skill and dismisses your knight. Your gear and gold stay with you.</p><button id="refund" ' +
      (!refund() ? 'disabled' : '') +
      '>Confirm full refund</button>',
  );
  $('refund').onclick = () => {
    s.points += refund();
    s.nodes = [];
    s.ranks.fill(0);
    s.skill = -1;
    pet = null;
    skillTime = 0;
    hero.hp = Math.min(hero.hp, stats().max);
    save();
    tree(0);
  };
}
function market() {
  const stock = [2, 5, 8, 11, 14, 16, 18, 20, 22, 24, 26, 28, 29, 30, 31, 32, ...s.sold];
  const entry = (id, buy) => {
    const price = buy ? 20 + id * 3 : 8 + id;
    const d = drops[id],
      locked = buy ? s.gold < price : s.gear.includes(id);
    return (
      '<button ' +
      (locked ? 'disabled' : '') +
      ' onclick="trade(' +
      id +
      ',' +
      buy +
      ')">' +
      itemIcon(id) +
      d[0] +
      '<span>' +
      slots[d[1]] +
      ' · ' +
      (d[5] || '') +
      ' +' +
      d[2] +
      ' hit / ' +
      d[3] +
      ' armor / ' +
      d[4] +
      ' life</span><b>' +
      (!buy && locked ? 'Equipped' : (buy ? 'Buy ' : 'Sell ') + price + ' gold') +
      '</b></button>'
    );
  };
  open(
    title('Mara · ' + s.gold + ' gold') +
      '<h3>Buy</h3><div class="items">' +
      [...new Set(stock)]
        .filter((i) => !s.items.includes(i))
        .map((i) => entry(i, true))
        .join('') +
      '</div><h3>Sell</h3><div class="items">' +
      s.items.map((i) => entry(i, false)).join('') +
      '</div>',
  );
}
function trade(id, buy) {
  if (stage || !s.cleared || !drops[id] || s.items.includes(id) === buy || s.gear.includes(id)) return;
  if (buy) {
    const price = 20 + id * 3;
    if (s.gold < price) return;
    s.gold -= price;
    s.items.push(id);
    s.sold = s.sold.filter((i) => i !== id);
  } else {
    s.gold += 8 + id;
    s.items = s.items.filter((i) => i !== id);
    s.sold.push(id);
  }
  save();
  market();
}
