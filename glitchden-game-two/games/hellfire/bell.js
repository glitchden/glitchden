'use strict';
const tiers = ['Vigil', 'Dusk', 'Eclipse'];
const prizes = [0, 14, 28, 25, 27];
const caches = [
  ['Gloam Arsenal', 33],
  ['Pilgrim Reliquary', 34],
  ['Lantern Vault', 35],
];
const chains = [
  [1, 3],
  [2, 4],
  [1, 2, 4],
];
const sigils = ['Bare', 'Ruin', 'Shelter'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let stopping = 0,
  dash = 0,
  ward = 0,
  recovery = 0,
  hurt = 0;
function tier() {
  return s.run?.tier || 0;
}
function surge() {
  return s.run && !s.run.hunt && s.wave === 1;
}
function tempered(gear = s.gear) {
  return gear.filter((id) => id != null && s.marks[id]).length >= 2;
}
function inscriptions(gear, n) {
  return gear.filter((id) => id != null && s.marks[id] === n).length;
}
function board() {
  if (stage || !s.cleared) return;
  if (s.pending) return claim();
  const cost = 4;
  const options = (values, value, handler) =>
    values
      .map(
        (v, i) =>
          '<button class="' +
          (value === i ? 'selected' : '') +
          '" onclick="' +
          handler +
          '(' +
          i +
          ')">' +
          v +
          '</button>',
      )
      .join('');
  const card = (path, i) =>
    '<button class="bounty" onclick="commission(' +
    i +
    ')"><small>' +
    path.length +
    ' ROADS · ' +
    path.length * 4 * (s.rank + 1) +
    ' ASH + ' +
    path.length * 75 +
    ' GOLD</small><br>' +
    path.map((z) => names[z]).join(' → ') +
    '</button>';
  open(
    title('The Cinder Bell') +
      '<button onclick="document.getElementById(\'anvil\').scrollIntoView()">Forge · ' +
      s.ash +
      ' ash ↓</button><p>Ring the bell for a repeatable surge on the second stretch of each road. Break the marked pack to unlock your chosen cache. Clearing the final boss pays the contract bonus.</p>' +
      '<div class="choices">' +
      options(tiers, s.rank, 'rankUp') +
      '</div><p>' +
      [
        'Standard tells and damage.',
        'Faster pursuit and shorter tells. Enemies deal 20% more damage.',
        'Dusk speed, 40% more damage and a second eruption after each boss blast.',
      ][s.rank] +
      '</p>' +
      '<small>CHOOSE A SURGE CACHE</small><div class="choices">' +
      options(
        caches.map(([name, id]) => name + ' · ' + drops[id][0]),
        s.cache,
        'pickCache',
      ) +
      '</div><p>Gloam edge · fast sword. Pilgrim treads · +28 life. Lantern eye · +32 skill power. Each cache grants ' +
      (s.rank + 2) +
      ' ash and the listed item. Owned or sold targets grant 2 extra ash instead.</p>' +
      '<button class="hot" onclick="commission(-1)">Thorn Cemetery · Single surge</button>' +
      '<h3>Emberwatch contracts</h3>' +
      (s.cleared >= 5 ? chains.map(card).join('') : '<p>Defeat the Hollow King to chain roads.</p>') +
      '<h3>Boss waystones</h3><p>Skip to a defeated boss. Each kill gives ' +
      (2 + 2 * s.rank) +
      ' ash and the listed target or 2 extra ash.</p>' +
      bosses
        .map((b, z) =>
          z && z < s.cleared
            ? '<button class="bounty" onclick="hunt(' +
              z +
              ')">' +
              b +
              ' · ' +
              drops[prizes[z]][0] +
              '</button>'
            : '',
        )
        .join('') +
      '<h3 id="anvil">Forge · ' +
      s.ash +
      ' ash</h3><p>Each inscription costs ' +
      cost +
      ' ash and replaces the old mark. Ruin adds 8 hit. Shelter adds 3 armor. Wear two inscribed pieces for Bloodstep — evade recovers in 1.6s and primes your next hit for +35 damage.</p>' +
      s.gear
        .map((id, j) =>
          id == null
            ? ''
            : '<div class="forge">' +
              itemIcon(id) +
              '<span>' +
              drops[id][0] +
              '<br><small>' +
              sigils[s.marks[id] || 0] +
              '</small></span>' +
              [1, 2]
                .map(
                  (k) =>
                    '<button ' +
                    (s.ash < cost || s.marks[id] === k ? 'disabled' : '') +
                    ' onclick="inscribe(' +
                    j +
                    ',' +
                    k +
                    ')">' +
                    sigils[k] +
                    '</button>',
                )
                .join('') +
              '</div>',
        )
        .join('') +
      '<h3>Repeat loot</h3><div class="choices">' +
      options(['Hide duplicates', 'Salvage for ash', 'Exchange for 6 gold'], s.rule, 'lootRule') +
      '</div><p>Applies to ordinary repeat drops only. New items always go to Gear.</p>',
  );
}
function rankUp(i) {
  s.rank = i;
  save();
  board();
}
function pickCache(i) {
  s.cache = i;
  save();
  board();
}
function lootRule(i) {
  s.rule = i;
  save();
  board();
}
function inscribe(j, k) {
  const id = s.gear[j];
  if (stage || id == null || s.ash < 4 || s.marks[id] === k || ![1, 2].includes(k)) return;
  s.ash -= 4;
  s.marks[id] = k;
  save();
  sound(620, 220, 0.28);
  const scroll = panel.scrollTop;
  board();
  panel.scrollTop = scroll;
}
function commission(i) {
  if (stage || !s.cleared || (i !== -1 && s.cleared < 5)) return;
  const path = i === -1 ? [1] : chains[i];
  enter(path[0], { path, index: 0, cache: s.cache, tier: s.rank });
}
function hunt(z) {
  if (stage || !z || z >= s.cleared) return;
  enter(z, { path: [z], index: 0, hunt: true, tier: s.rank });
}
function grant(id, amount) {
  const owned = s.items.includes(id) || s.sold.includes(id);
  if (!owned) s.items.push(id);
  const total = amount + (owned ? 2 : 0);
  s.ash += total;
  return (owned ? 'Echo of ' : '') + drops[id][0] + ' · +' + total + ' ash';
}
function claim() {
  if (!s.pending) return;
  const [name, id] = caches[s.pending.cache];
  const result = grant(id, s.pending.amount);
  s.pending = null;
  save();
  sound(740, 1100, 0.22);
  open(
    title(name) +
      '<div class="casket">' +
      itemIcon(id) +
      '</div><p>' +
      result +
      '</p><button class="hot" onclick="panel.close()">Continue</button>',
  );
}
function runReward() {
  const r = s.run;
  if (!stage) return '';
  let receipt = grant(prizes[stage], 2 + 2 * tier());
  if (r && r.index + 1 < r.path.length) {
    r.index++;
    s.zone = r.path[r.index];
  } else {
    if (r?.path.length > 1) {
      const ash = r.path.length * 4 * (1 + r.tier),
        gold = r.path.length * 75;
      s.ash += ash;
      s.gold += gold;
      receipt += ' · Contract complete! +' + ash + ' ash · +' + gold + ' gold';
    }
    s.run = null;
  }
  return receipt;
}
function leaveRoad() {
  if (!stage) return;
  open(
    title('Return to Emberwatch?') +
      '<p>Keep loot. Abandon the current road and any remaining contract bonus.</p><button class="hot" onclick="enter(0)">Return now</button>',
  );
}
function sound(a, b, len) {
  if (!audio || s.muted || audio.state !== 'running') return;
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  o.type = 'triangle';
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(b, t + len);
  gain.gain.setValueAtTime(0.27, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(gain);
  gain.connect(master);
  o.start();
  o.stop(t + len);
}
function evade() {
  if (!active || panel.open || recovery > 0) return;
  const x = +!!keys.d - +!!keys.a,
    y = +!!keys.s - +!!keys.w;
  hero.aim =
    x || y
      ? { x: hero.x + (x + y) * 200, y: hero.y + (y - x) * 200 }
      : goal && dist(goal, hero) > 15
        ? goal
        : { x: hero.x + hero.face * 200, y: hero.y - hero.face * 200 };
  goal = target = null;
  dash = 0.16;
  ward = 0.33;
  recovery = tempered() ? 1.6 : 2.4;
  hero.primed = tempered();
  stopping = 0;
  sound(580, 90, 0.2);
  effect(hero, hero, '#65fff0', 'ring', 94);
}
function danger(e, big, echo = false) {
  const duration = echo ? 0.85 : big ? 1.22 : (e.boss ? 0.72 : 0.56) - tier() * 0.06;
  const radius = big ? 137 : e.boss ? 112 : 74;
  e.warn = { x: hero.x, y: hero.y, t: duration, duration, radius, big, echo };
  if (big) sound(98, 300, 0.42);
}
function resolveTell(e, a) {
  const w = e.warn;
  if (dist(w, hero) < w.radius) {
    const amount = w.big
      ? Math.ceil(Math.max(20, 60 - a.armor) * (has(9) ? 0.5 : 1))
      : Math.max(3, (e.boss ? 30 : 10 + stage * 5) - a.armor);
    if (ward > 0) announce('Evaded');
    else {
      hero.hp -= Math.ceil(amount * (1 + tier() * 0.2));
      hurt = 0.16;
      sound(145, 37, 0.17);
    }
  }
  effect(w, w, '#ff5627', 'ring', w.radius);
  e.warn = null;
  if (w.big && !w.echo && tier() === 2) danger(e, true, true);
}
