'use strict';
const $ = (id) => document.getElementById(id),
  panel = $('panel'),
  field = $('field');
const names = ['Emberwatch', 'Thorn Cemetery', 'The Cinder Rift'];
const talents = [
  ['Iron arc', 'Strength', 'Cleave nearby foes. Swords and maces gain +5 damage per rank.'],
  ['Volley', 'Archery', 'Pierce up to five foes at range. Bows gain +4 damage per rank.'],
  ['Nova', 'Wizard', 'Explode frost on the nearest enemy, freezing its pack for 2 seconds.'],
  ['Storm', 'Shaman', 'Chain lightning through three enemies and heal yourself.'],
  ['Raise dead', 'Necromancer', 'Call a bone knight to chase and strike enemies for 12 seconds.'],
];
const slots = ['Weapon', 'Helm', 'Chest', 'Gloves', 'Boots', 'Pants', 'Ring I', 'Ring II'];
const drops = [
  ['Oathkeeper', 0, 16, 0, 0, 'Sword', 0.44, 69],
  ['Watch cap', 1, 0, 2, 8],
  ['Gravebow', 0, 12, 0, 0, 'Bow', 0.42, 270],
  ['Ash mail', 2, 0, 4, 18],
  ['Grasp', 3, 3, 1, 0],
  ['Stonebreaker', 0, 32, 0, 0, 'Mace', 0.72, 77],
  ['Trail boots', 4, 0, 2, 6],
  ['Chain leggings', 5, 0, 3, 10],
  ['Rune staff', 0, 19, 0, 0, 'Staff', 0.58, 240],
  ['Ruby seal', 6, 5, 0, 6],
  ['Bone circle', 7, 2, 1, 12],
  ['Twin fang', 0, 12, 0, 0, 'Dagger', 0.24, 55],
  ['Sun blade', 0, 28, 0, 0, 'Sword', 0.4, 72],
  ['Witchwood', 0, 25, 0, 0, 'Bow', 0.4, 295],
  ['Tomb crown', 1, 3, 4, 18],
  ['Storm rod', 0, 36, 0, 0, 'Staff', 0.55, 260],
  ['Giant bell', 0, 60, 0, 0, 'Mace', 0.72, 85],
  ['Cinder plate', 2, 4, 7, 26],
  ['Riftwalker', 4, 4, 3, 12],
  ['Blood knot', 6, 8, 2, 12],
  ['Dragonhide', 5, 4, 4, 17],
  ['Red claws', 3, 7, 2, 6],
  ['Sable signet', 7, 7, 1, 18],
  ['Nightglass', 0, 20, 0, 0, 'Dagger', 0.22, 63],
  ['Starfall', 0, 34, 0, 0, 'Bow', 0.38, 310],
  ['Firebrand', 0, 46, 0, 0, 'Sword', 0.43, 80],
  ['Oracle', 0, 49, 0, 0, 'Staff', 0.51, 280],
  ['Doom bell', 0, 78, 0, 0, 'Mace', 0.7, 84],
  ['Ashen oath', 2, 12, 10, 45],
];
const key = 'glitchden.hellfire.act1',
  fresh = {
    items: [],
    gear: [],
    ranks: [0, 0, 0, 0, 0],
    skill: -1,
    points: 0,
    kills: 0,
    cleared: 0,
    zone: 0,
    wave: 0,
  };
let s = fresh,
  canSave = true;
try {
  const raw = localStorage.getItem(key);
  if (raw) s = JSON.parse(raw);
} catch {
  canSave = false;
}
function save() {
  try {
    if (!canSave) throw Error();
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    $('save').textContent = 'Storage unavailable · Session only';
  }
}
const level = () => 1 + Math.min(15, Math.floor(s.kills / 2));
function stats(gear = s.gear) {
  const w = drops[gear[0]] || ['Unarmed', 0, 3, 0, 0, 'Fist', 0.45, 55];
  let damage = level() * 2,
    armor = 0,
    max = 104 + level() * 6;
  for (const id of gear) {
    if (id == null) continue;
    const item = drops[id];
    damage += item[2];
    armor += item[3];
    max += item[4];
  }
  if (['Sword', 'Mace'].includes(w[5])) damage += 5 * s.ranks[0];
  if (w[5] === 'Bow') damage += 4 * s.ranks[1];
  return {
    damage,
    armor,
    max,
    weapon: w[5],
    delay: w[6],
    range: w[7],
    speed: 151 + (gear[4] != null ? 21 : 0),
  };
}
let hero,
  foes,
  pet,
  fx,
  goal,
  target,
  attack,
  keys = {},
  cool,
  skillTime,
  potions,
  time = 0,
  banner = '',
  until = 0,
  active = false,
  stage,
  ground;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (a, list = foes) => list.filter((e) => e.hp > 0).sort((u, v) => dist(a, u) - dist(a, v));
const announce = (msg) => {
  banner = msg;
  until = time + 2;
};
function open(html) {
  keys = {};
  attack = false;
  goal = target = null;
  panel.innerHTML = html;
  if (!panel.open) panel.showModal();
}
const title = (name) =>
  '<div class="row"><h2>' + name + '</h2><button onclick="panel.close()">Back</button></div>';
function gear() {
  const a = stats();
  open(
    title('Armory') +
      '<p>' +
      a.weapon +
      ' · ' +
      a.damage +
      ' damage · ' +
      a.armor +
      ' armor · ' +
      a.max +
      ' life<br>Armor reduces each hit. Boots also increase speed.</p><div class="items">' +
      [...s.items]
        .reverse()
        .sort((a, b) => drops[a][1] - drops[b][1])
        .map((id) => {
          const [name, slot, dmg, arm, hp, type, delay, range] = drops[id],
            old = s.gear[slot],
            used = old === id;
          const test = s.gear.slice();
          test[slot] = id;
          const b = stats(test);
          const delta = (n, label) => (n ? (n > 0 ? '+' : '') + n + ' ' + label + ' ' : '');
          return (
            '<button ' +
            (used ? 'class="selected"' : '') +
            ' onclick="equip(' +
            id +
            ')"><small>' +
            slots[slot] +
            ' · ' +
            (used ? 'WORN' : 'EQUIP') +
            '</small><br>' +
            name +
            '<span>' +
            (slot
              ? [delta(dmg, 'hit'), delta(arm, 'armor'), delta(hp, 'HP')].join('')
              : type + ' · ' + b.damage + ' hit / ' + delay + 's · ' + range + ' reach') +
            '</span>' +
            (used
              ? ''
              : '<span>vs ' +
                (drops[old]?.[0] || 'empty') +
                ': ' +
                (slot
                  ? delta(b.damage - a.damage, 'hit') +
                    delta(b.armor - a.armor, 'armor') +
                    delta(b.max - a.max, 'HP')
                  : delta(Math.round(b.damage / b.delay - a.damage / a.delay), 'DPS') +
                    delta(b.range - a.range, 'reach')) +
                '</span>') +
            '</button>'
          );
        })
        .join('') +
      '</div>',
  );
}
function equip(id) {
  if (!s.items.includes(id)) return;
  const before = stats().max;
  s.gear[drops[id][1]] = id;
  hero.hp += stats().max - before;
  hero.hp = Math.max(1, hero.hp);
  save();
  gear();
}
function tree(i = Math.max(0, s.skill)) {
  const node = (j) =>
    '<button class="' +
    (i === j ? 'selected' : '') +
    '" onclick="tree(' +
    j +
    ')">' +
    talents[j][0] +
    ' ' +
    s.ranks[j] +
    '/3</button>';
  open(
    title('Oath tree') +
      '<div class="tree"><div><small>↑ STR / MELEE</small>' +
      node(0) +
      '</div><div><small>← BOW</small>' +
      node(1) +
      '</div><div>' +
      node(2) +
      '<small>↓ WIZARD</small></div><div><small>SHAMAN →</small>' +
      node(3) +
      node(4) +
      '<small>NECRO →</small></div><b>' +
      s.points +
      ' points</b></div><h3>' +
      talents[i][1] +
      ' · ' +
      talents[i][0] +
      '</h3><p>' +
      talents[i][2] +
      ' Higher ranks increase power.</p><div class="row"><button id="learn" class="hot" ' +
      (!s.points || s.ranks[i] >= 3 ? 'disabled' : '') +
      '>Spend 1 · Equip</button><button id="select" ' +
      (!s.ranks[i] ? 'disabled' : '') +
      '>' +
      (s.skill === i ? 'Equipped' : 'Equip skill') +
      '</button></div>',
  );
  $('learn').onclick = () => {
    s.points--;
    s.ranks[i]++;
    s.skill = i;
    save();
    tree(i);
  };
  $('select').onclick = () => {
    s.skill = i;
    save();
    tree(i);
  };
}
function travel() {
  open(
    title('Waystones') +
      '<p>Return to Emberwatch to recover. Leaving a battle restarts that zone. Equipment and talents stay with you.</p>' +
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
            [1, 4, 9][i] +
            (i < s.cleared ? ' ✓' : '') +
            '</button></p>',
        )
        .join(''),
  );
}
function pause() {
  open(
    title('Paused') +
      '<p>Tap a foe to pursue it or hold Attack for the closest target. Tap open ground to move. Evade red rings before they erupt. Loot goes straight into Gear.</p><p>WASD move · Space attack · E skill · Q potion · T talents · I gear</p>',
  );
}
function enter(zone) {
  if (zone > s.cleared) return;
  panel.close();
  s.zone = zone;
  s.wave = 0;
  save();
  reset();
}
function reset() {
  hero = { x: 0, y: 0, hp: stats().max, swing: 0, face: 1 };
  pet = target = goal = null;
  attack = false;
  keys = {};
  cool = skillTime = 0;
  potions = 3;
  foes = [];
  fx = [];
  until = 0;
  active = s.items.length > 0 && (s.zone !== 0 || !s.cleared);
  stage = s.zone;
  ground = null;
  if (active) spawn();
}
function spawn() {
  const boss = stage === 2 && s.wave === 3;
  const n = boss ? 1 : [2, 3, 4][stage];
  for (let i = 0; i < n; i++) {
    const angle = (i / n + s.wave * 0.18) * Math.PI * 2;
    const max = boss ? 750 : [35, 80, 132][stage];
    foes.push({
      order: i,
      x: Math.cos(angle) * 320,
      y: Math.sin(angle) * 320,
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
function effect(a, b, color, kind = 'slash', size = 47) {
  fx.push({ x: a.x, y: a.y, u: b.x, v: b.y, color, kind, size, life: 0.32 });
}
function hit(e, n, color) {
  e.hp -= n;
  e.flash = 0.14;
  effect(e, e, color, String(n));
}
function cast() {
  if (panel.open || skillTime > 0 || !foes.length) return;
  const i = s.skill;
  if (i < 0) return tree();
  const list = nearest(hero),
    first = list[0],
    rank = s.ranks[i],
    power = 24 + rank * 16 + level() * 4;
  if (!first) return;
  if (i === 0) {
    if (dist(first, hero) > 155) return announce('Move closer for Iron arc');
    effect(hero, hero, '#ffb64d', 'ring', 155);
    for (const e of list) if (dist(e, hero) < 155) hit(e, power + stats().damage, '#ffd46e');
  } else if (i === 1) {
    for (const e of list.slice(0, 5)) {
      effect(hero, e, '#99ff99', 'ray');
      hit(e, power, '#bcff85');
    }
  } else if (i === 2) {
    effect(first, first, '#71dfff', 'ring', 185);
    for (const e of list)
      if (dist(first, e) < 185) {
        e.freeze = 2;
        hit(e, power, '#7cdfff');
      }
  } else if (i === 3) {
    let src = hero;
    for (const e of list.slice(0, 3)) {
      effect(src, e, '#ffff9a', 'ray');
      hit(e, power, '#ffed7c');
      src = e;
    }
    hero.hp = Math.min(stats().max, hero.hp + 20 + rank * 8);
  } else pet = { x: hero.x, y: hero.y, life: 12, cool: 0, damage: power };
  skillTime = i === 4 ? 13 : 4;
  announce(talents[i][0]);
}
function heal() {
  if (potions && hero.hp < stats().max) {
    hero.hp = Math.min(stats().max, hero.hp + Math.round(stats().max * 0.55));
    potions--;
    effect(hero, hero, '#7bff99', 'ring', 75);
  }
}
function move(a, b, speed, dt) {
  const d = dist(a, b) || 1,
    r = Math.min(1, (speed * dt) / d);
  a.x = Math.max(-361, Math.min(361, a.x + (b.x - a.x) * r));
  a.y = Math.max(-361, Math.min(361, a.y + (b.y - a.y) * r));
}
function strike() {
  if (!s.items.length) {
    s.items.push(0);
    s.gear[0] = 0;
    save();
    active = true;
    spawn();
    announce('Oathkeeper equipped · Defend the village');
    return;
  }
  attack = true;
  goal = null;
}
function rewards(e) {
  const old = level();
  s.kills++;
  const id = e.boss ? 28 : Math.min(27, 1 + [0, 6, 15][stage] + s.wave * [2, 3, 4][stage] + e.order);
  const loot = !s.items.includes(id);
  if (loot) s.items.push(id);
  if (level() > old) {
    s.points++;
    hero.hp = stats().max;
  }
  announce(
    (loot ? '+ ' + drops[id][0] : 'Enemy slain') + (level() > old ? ' · Level up! +1 point' : ''),
  );
  save();
}
function complete() {
  active = false;
  s.cleared = Math.max(s.cleared, stage + 1);
  s.zone = s.wave = 0;
  save();
  const end = stage === 2;
  open(
    '<small>ACT I / ' +
      names[stage].toUpperCase() +
      '</small><h2>' +
      (end ? 'The oath is kept' : stage ? 'The graves fall silent' : 'Emberwatch stands') +
      '</h2><p>' +
      (end
        ? 'The Ash Regent falls. Your reward, Ashen Oath plate, awaits in Gear.'
        : 'Waystone opened · ' + names[stage + 1]) +
      '</p><p>Level ' +
      level() +
      ' · ' +
      s.points +
      ' talent points available · ' +
      s.items.length +
      ' items</p><button class="hot" onclick="enter(0)">Return to Emberwatch</button>',
  );
  panel.oncancel = () => {
    panel.oncancel = null;
    reset();
  };
}
function update(dt) {
  if (panel.open) return;
  time += dt;
  cool -= dt;
  skillTime -= dt;
  hero.swing -= dt;
  fx = fx.filter((f) => (f.life -= dt) > 0);
  const a = stats(),
    dx = Number(!!keys.d) - Number(!!keys.a),
    dy = Number(!!keys.s) - Number(!!keys.w);
  const prey = target?.hp > 0 ? target : attack ? nearest(hero)[0] : null;
  let dest = goal;
  if (prey) {
    if (dist(hero, prey) > a.range) dest = prey;
    else if (cool <= 0) {
      cool = a.delay;
      hero.swing = 0.22;
      hero.face = prey.x - prey.y > hero.x - hero.y ? 1 : -1;
      effect(hero, prey, a.weapon === 'Staff' ? '#c495ff' : '#ffe59f', a.range > 100 ? 'ray' : 'slash');
      hit(prey, a.damage, '#fff1cb');
    }
  }
  if (dx || dy) {
    dest = { x: hero.x + 100 * (dx + dy), y: hero.y + 100 * (dy - dx) };
    goal = target = null;
  }
  hero.walk = dest && dist(hero, dest) > 1;
  if (hero.walk) {
    hero.face = dest.x - dest.y > hero.x - hero.y ? 1 : -1;
    move(hero, dest, a.speed, dt);
  }
  if (pet) {
    const victim = nearest(pet)[0];
    pet.cool -= dt;
    pet.life -= dt;
    if (victim && dist(pet, victim) > 52) move(pet, victim, 255, dt);
    else if (victim && pet.cool <= 0) {
      hit(victim, pet.damage, '#9afcaa');
      pet.cool = 0.85;
    }
    if (pet.life <= 0) pet = null;
  }
  for (const e of foes) {
    if (e.hp <= 0) continue;
    e.flash -= dt;
    e.freeze -= dt;
    if (e.freeze > 0) continue;
    if (e.boss && (e.ritual -= dt) < 0 && !e.warn) {
      e.warn = { x: hero.x, y: hero.y, t: 1.45 };
      e.ritual = e.hp < 375 ? 3 : 4.5;
    }
    if (e.warn) {
      if ((e.warn.t -= dt) <= 0) {
        if (dist(e.warn, hero) < 137) hero.hp -= Math.max(20, 60 - a.armor);
        effect(e.warn, e.warn, '#ff4627', 'ring', 137);
        e.warn = null;
      }
      continue;
    }
    e.delay -= dt;
    if (dist(e, hero) > (e.boss ? 80 : 42)) move(e, hero, 45 + stage * 14, dt);
    else if (e.delay <= 0) {
      hero.hp -= Math.max(3, (e.boss ? 30 : 10 + stage * 5) - a.armor);
      e.delay = 1.35;
      effect(hero, hero, '#ff5353', 'slash');
    }
  }
  if (hero.hp <= 0) {
    reset();
    open(
      title('Revived') + '<p>Try the wave again. Equip armor and spend your points before fighting.</p>',
    );
    return;
  }
  if (!active) return;
  for (const e of foes) if (e.hp <= 0) rewards(e);
  foes = foes.filter((e) => e.hp > 0);
  if (!foes.length) {
    s.wave++;
    if (s.wave === (stage === 2 ? 4 : 3)) complete();
    else {
      save();
      spawn();
    }
  }
}
function hud() {
  const a = stats();
  function label(id, t) {
    if ($(id).textContent !== t) $(id).textContent = t;
  }
  label('health', 'HP ' + hero.hp + '/' + a.max);
  label('level', 'Lv ' + level() + ' · ' + s.kills + ' kills');
  const log =
    '<b>' +
    names[stage] +
    '</b><p>' +
    (!s.items.length
      ? 'Take the sword to start the defense.'
      : active
        ? s.wave === 3
          ? 'Ash Regent · Leave the red circle!'
          : 'Wave ' + (s.wave + 1) + ' of 3 · ' + foes.length + ' remaining'
        : 'Village safe · Open Travel to choose a zone.') +
    '</p>' +
    a.weapon +
    ' · ' +
    a.damage +
    ' damage · ' +
    a.armor +
    ' armor<p>' +
    (time < until
      ? banner
      : 'Loot is stored in Gear. Every two kills grant a talent point up to Lv 16.') +
    '</p>';
  if ($('journal').innerHTML !== log) $('journal').innerHTML = log;
  $('hp').max = a.max;
  $('hp').value = hero.hp;
  $('xp').max = 2;
  $('xp').value = level() === 16 ? 2 : s.kills % 2;
  label('tree', 'Talents ' + s.points);
  label('strike', !s.items.length ? 'Take sword' : 'Attack');
  label(
    'cast',
    s.skill < 0 ? 'Skill' : talents[s.skill][0] + (skillTime > 0 ? ' ' + Math.ceil(skillTime) : ''),
  );
  label('heal', 'Heal ×' + potions);
}
$('tree').onclick = () => tree();
$('gear').onclick = gear;
$('map').onclick = travel;
$('pause').onclick = pause;
$('cast').onclick = cast;
$('heal').onclick = heal;
$('strike').onpointerdown = (e) => {
  e.preventDefault();
  $('strike').setPointerCapture(e.pointerId);
  strike();
};
$('strike').onlostpointercapture = $('strike').onpointerup = () => (attack = false);
$('strike').onclick = (e) => {
  if (!e.detail) {
    strike();
    target = nearest(hero)[0];
    attack = false;
  }
};
field.onpointerdown = (e) => {
  const r = field.getBoundingClientRect(),
    x = ((e.clientX - r.left) * 1000) / r.width - 500,
    y = ((e.clientY - r.top) * 600) / r.height - 326;
  const p = { x: x / 1.2 + y / 0.68, y: y / 0.68 - x / 1.2 };
  if (!s.items.length) {
    strike();
    return;
  }
  target = foes.find((f) => Math.hypot((f.x - f.y) * 0.6 - x, (f.x + f.y) * 0.34 - y - 22) < 42);
  goal = target ? null : p;
};
window.onkeydown = (e) => {
  const k = e.key.toLowerCase();
  if (panel.open) {
    if (k === 'p' && s.items.length) panel.close();
    return;
  }
  if (k === ' ') e.preventDefault();
  if (e.repeat) return;
  keys[k] = true;
  ({ ' ': strike, e: cast, q: heal, i: gear, t: () => tree(), p: pause })[k]?.();
};
window.onkeyup = (e) => {
  keys[e.key.toLowerCase()] = false;
  if (e.key === ' ') attack = false;
};
window.onblur = () => {
  if (!panel.open && active) pause();
};
panel.onclose = () => {
  panel.oncancel = null;
  if (stage !== s.zone || (!active && stage === 0 && s.cleared)) reset();
};
reset();
if (!s.items.length)
  open(
    '<div class="intro"><small>ACT I · EMBERWATCH</small><h2>Ashen Oath</h2><p>The village bell rang once beneath the earth. Now the dead are at the gates. The last guard left you a sword.</p><button class="hot" id="start" onclick="panel.close()">Enter the village</button></div>',
  );
