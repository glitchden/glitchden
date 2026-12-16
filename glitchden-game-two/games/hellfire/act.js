'use strict';
const $ = (id) => document.getElementById(id),
  panel = $('panel'),
  field = $('field');
const names = ['Emberwatch', 'Thorn Cemetery', 'The Cinder Rift', 'Mirror Glacier', 'Kingsfall Ruins'];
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
  ['Grave lantern', 6, 10, 2, 24],
  ['Ember sabatons', 4, 11, 6, 25],
  ['Mirror cleaver', 0, 96, 0, 0, 'Mace', 0.65, 100],
  ['King’s barb', 0, 70, 0, 0, 'Bow', 0.36, 335],
  ['Gloam edge', 0, 62, 0, 0, 'Sword', 0.34, 87],
  ['Pilgrim treads', 4, 2, 5, 28],
  ['Lantern eye', 7, 10, 1, 14],
];
const key = 'glitchden.hellfire.roads',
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
  const raw = localStorage.getItem(key) ?? localStorage.getItem('glitchden.hellfire.act1');
  if (raw) s = JSON.parse(raw);
} catch {
  canSave = false;
}
s.gold ??= 80;
s.nodes ??= [];
s.opened ??= [];
s.sold ??= [];
s.volume ??= 0.35;
s.muted ??= false;
s.packPaid ??= [];
s.ash ??= 0;
s.rule ??= 0;
s.rank ??= 0;
s.cache ??= 0;
s.marks ??= {};
s.run ??= null;
s.pending ??= null;
function save() {
  try {
    if (!canSave) throw Error();
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    $('save').textContent = 'Storage unavailable · Session only';
  }
}
const level = () => 1 + Math.min(115, Math.floor(s.kills / 2));
function stats(gear = s.gear) {
  const w = drops[gear[0]] || ['Unarmed', 0, 3, 0, 0, 'Fist', 0.45, 55];
  const totals = {},
    rows = [];
  function add(key, label, base, item, bonus = 0) {
    totals[key] = base + item + bonus;
    rows.push([label, base, item, bonus, totals[key]]);
  }
  const sum = (k) => gear.reduce((n, id) => n + (drops[id]?.[k] || 0), 0);
  const weaponBonus = ['Sword', 'Mace'].includes(w[5])
    ? 5 * s.ranks[0]
    : w[5] === 'Bow'
      ? 4 * s.ranks[1]
      : 0;
  add('max', 'Life', 104 + level() * 6, sum(4), has(5) ? 28 : 0);
  add('damage', 'Hit', 2 * level(), sum(2) + 8 * inscriptions(gear, 1), weaponBonus + (has(0) ? 5 : 0));
  add('armor', 'Armor', 0, sum(3) + 3 * inscriptions(gear, 2), has(6) ? 4 : 0);
  add('range', 'Reach', 55, w[7] - 55, has(2) ? 18 : 0);
  add('rate', 'Hits/s', 1 / 0.45, 1 / w[6] - 1 / 0.45, has(1) ? 1 / (w[6] * 0.92) - 1 / w[6] : 0);
  add('speed', 'Speed', 151, gear[4] != null ? 21 : 0, has(10) ? 26 : 0);
  return { ...totals, rows, weapon: w[5], delay: 1 / totals.rate };
}
function sheet() {
  const a = stats(),
    fmt = (n) => Number(n.toFixed(3));
  open(
    title('Character') +
      '<p>Level ' +
      level() +
      ' · ' +
      a.weapon +
      ' · ' +
      (talents[s.skill]?.[0] || 'No oath') +
      '</p><table><thead><tr><th>Stat</th><th>Base + Lv</th><th>Gear</th><th>Talents</th><th>Total</th></tr></thead><tbody>' +
      a.rows
        .map(
          ([name, ...values]) =>
            '<tr><th>' +
            name +
            '</th>' +
            values
              .map((v, i) => '<td>' + (i > 0 && i < 3 && v > 0 ? '+' : '') + fmt(v) + '</td>')
              .join('') +
            '</tr>',
        )
        .join('') +
      '</tbody></table>' +
      (tempered() ? '<p>Bloodstep · +35 on first hit after evade</p>' : '') +
      (s.gear[7] === 35 ? '<p>Lantern eye · +32 skill power</p>' : '') +
      '<p>Hits/s assumes continuous attacks in reach. Weapon ranks apply even with another oath equipped. Only the equipped oath grants path bonuses.</p><b>Active paths & conditions</b><ul>' +
      (effects
        .map(([name, , desc], n) =>
          has(n)
            ? '<li>' +
              name +
              ' · ' +
              (desc || keystones[s.skill]) +
              ' · ' +
              affinity(s.skill, n) +
              '</li>'
            : '',
        )
        .join('') || '<li>No path bonuses</li>') +
      '</ul><button onclick="gear()">Gear</button>',
  );
}
$('stats').onclick = sheet;
function doll(filter) {
  return (
    '<div class="doll">' +
    slots
      .map((name, j) => {
        const id = s.gear[j];
        return (
          '<button class="slot ' +
          (filter === j ? 'selected' : '') +
          '" style="grid-area:' +
          ['2/1', '1/2', '2/2', '2/3', '4/2', '3/2', '3/1', '3/3'][j] +
          '" onclick="gear(' +
          j +
          ')">' +
          (id == null
            ? icon(['sword', 'helm', 'chest', 'gloves', 'boots', 'pants', 'ring', 'ring'][j], '#938998')
            : itemIcon(id)) +
          '<small>' +
          name +
          '</small><br>' +
          (drops[id]?.[0] || 'Empty') +
          '</button>'
        );
      })
      .join('') +
    '</div><div class="row"><button onclick="gear()">All items</button><b>' +
    (slots[filter] || 'Inventory') +
    '</b><button onclick="sheet()">Stats</button></div>'
  );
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
function gear(filter = -1) {
  const a = stats();
  open(
    title('Equipped gear') +
      (tempered() ? '<b>Bloodstep active · Evade primes +35 hit</b>' : '') +
      '<p>' +
      a.weapon +
      ' · ' +
      a.damage +
      ' damage · ' +
      a.armor +
      ' armor · ' +
      a.max +
      ' life<br>Armor reduces each hit. Boots also increase speed.</p>' +
      doll(filter) +
      (!s.items.some((id) => filter === -1 || drops[id][1] === filter)
        ? '<p>No matching items yet.</p>'
        : '') +
      '<div class="items">' +
      [...s.items]
        .filter((id) => filter === -1 || drops[id][1] === filter)
        .reverse()
        .sort((a, b) => drops[a][1] - drops[b][1])
        .map((id) => {
          const [name, slot, dmg, arm, hp, type] = drops[id],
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
            ')">' +
            itemIcon(id) +
            '<small>' +
            slots[slot] +
            ' · ' +
            (used ? 'WORN' : 'EQUIP') +
            (s.marks[id] ? ' · ' + sigils[s.marks[id]] : '') +
            '</small><br>' +
            name +
            '<span>' +
            (slot
              ? [delta(dmg, 'hit'), delta(arm, 'armor'), delta(hp, 'HP')].join('')
              : type +
                ' · ' +
                b.damage +
                ' hit / ' +
                Number(b.delay.toFixed(3)) +
                's · ' +
                b.range +
                ' reach') +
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
  panel.scrollTop = 0;
}
function equip(id) {
  if (!s.items.includes(id)) return;
  const before = stats().max;
  s.gear[drops[id][1]] = id;
  hero.hp += stats().max - before;
  hero.hp = Math.max(1, hero.hp);
  save();
  gear(drops[id][1]);
}

function pause() {
  open(
    '<div data-pause>' + title('Paused') + '</div>' +
      '<p>Tap a foe to pursue it or hold Attack for the closest target. Tap open ground to move. Shift or Evade dashes toward movement or facing. You are safe for 0.33s every 2.4s. Leave amber strikes and red eruptions before the rings fill. Loot goes straight into Gear.</p><p>WASD move · Space attack · E skill · Q potion · T talents · I gear</p>',
  );
}
function enter(zone, run = null) {
  if (zone > s.cleared) return;
  panel.close();
  s.packPaid = [];
  s.run = run;
  s.zone = zone;
  s.wave = run?.hunt ? 3 : 0;
  save();
  reset();
}
function reset() {
  hero = { x: 0, y: 0, hp: stats().max, swing: 0, face: 1 };
  pet = target = goal = null;
  attack = false;
  keys = {};
  cool = skillTime = 0;
  dash = ward = recovery = stopping = hurt = 0;
  potions = has(12) ? 4 : 3;
  foes = [];
  fx = [];
  until = 0;
  active = s.items.length > 0 && (s.zone !== 0 || !s.cleared);
  stage = s.zone;
  ground = null;
  if (active && !stage) spawn();
  if (stage) Object.assign(hero, world(s.wave ? gate() - 395 : 0, center(s.wave ? gate() - 395 : 0)));
  changeScore();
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
  if (hero.primed) {
    n += 35;
    hero.primed = false;
    effect(e, e, '#79ffed', 'ring', 90);
  }
  if (!reduced.matches) stopping = 0.032;
  n += (has(3) && e.hp < e.max / 2 ? 22 : 0) + (has(4) && e.boss ? 30 : 0);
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
    power =
      (has(15) ? 22 : 0) +
      (has(18) && hero.hp <= stats().max / 2 ? 35 : 0) +
      (s.gear[7] === 35 ? 32 : 0) +
      24 +
      rank * 16 +
      level() * 4;
  if (!first) return;
  sound([170, 660, 880, 300, 122][i], [55, 250, 420, 1050, 49][i], 0.23);
  if (i === 0) {
    if (dist(first, hero) > (has(19) ? 310 : 155) + mastery())
      return announce('Move closer for Iron arc');
    effect(hero, hero, '#ffb64d', 'ring', (has(19) ? 310 : 155) + mastery());
    for (const e of list)
      if (dist(e, hero) < (has(19) ? 310 : 155) + mastery()) hit(e, power + stats().damage, '#ffd46e');
  } else if (i === 1) {
    for (const e of list.slice(0, 5)) {
      effect(hero, e, '#99ff99', 'ray');
      hit(e, (power + mastery()) * (has(19) ? 2 : 1), '#bcff85');
    }
    if (has(19)) {
      for (let j = 0; j < 24; j++) {
        const angle = (j * Math.PI) / 12;
        effect(
          hero,
          { x: hero.x + 420 * Math.cos(angle), y: hero.y + 420 * Math.sin(angle) },
          '#caff89',
          'arrow',
        );
      }
      for (const e of list) if (dist(hero, e) <= 420) hit(e, power + mastery(), '#eeff93');
    }
  } else if (i === 2) {
    effect(first, first, '#71dfff', 'ring', 185 + mastery());
    for (const e of list)
      if (dist(first, e) < 185 + mastery()) {
        e.freeze = has(19) ? 4 : 2;
        hit(e, power, '#7cdfff');
      }
  } else if (i === 3) {
    let src = hero;
    for (const e of list.slice(0, has(19) ? list.length : 3)) {
      effect(src, e, '#ffff9a', 'ray');
      hit(e, power, '#ffed7c');
      src = e;
    }
    hero.hp = Math.min(stats().max, hero.hp + 20 + rank * 8 + mastery());
  } else pet = { x: hero.x, y: hero.y, life: has(19) ? 20 : 12, cool: 0, damage: power };
  skillTime = (i === 4 ? 13 : 4) * (has(16) ? 0.8 : 1);
  if (has(17)) hero.hp = Math.min(stats().max, hero.hp + 14);
  announce(talents[i][0]);
}
function heal() {
  if (potions && hero.hp < stats().max) {
    hero.hp = Math.min(stats().max, hero.hp + Math.round(stats().max * (has(7) ? 0.8 : 0.55)));
    potions--;
    effect(hero, hero, '#7bff99', 'ring', 75);
  }
}
function move(a, b, speed, dt) {
  const d = dist(a, b) || 1,
    r = Math.min(1, (speed * dt) / d);
  if (stage) {
    const dest = { x: a.x + (b.x - a.x) * r, y: a.y + (b.y - a.y) * r };
    const x = Math.max(-30, Math.min(finish() + 60, gate() + 95, u(dest))),
      mid = center(x),
      w = widthAt(x);
    Object.assign(a, world(x, Math.max(mid - w, Math.min(mid + w, v(dest)))));
    return;
  }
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
  target = nearest(hero)[0] || null;
}
function rewards(e) {
  if (s.packPaid.includes(e.order)) return;
  s.packPaid.push(e.order);
  const old = level();
  s.kills++;
  s.gold += 10 + stage * 4 + (has(11) ? 6 : 0);
  const id = e.boss
    ? [0, 14, 28, 25, 27][stage]
    : Math.min(27, 1 + [0, 6, 15, 17, 19][stage] + s.wave * (2 + stage) + e.order);
  const loot = !e.boss && !s.items.includes(id) && !s.sold.includes(id);
  if (!loot && !e.boss) {
    if (s.rule === 1) s.ash++;
    if (s.rule === 2) s.gold += 6;
  }
  if (loot) s.items.push(id);
  if (has(8)) hero.hp = Math.min(stats().max, hero.hp + 9);
  if (has(13)) skillTime -= 1;

  if (level() > old) {
    s.points++;
    hero.hp = stats().max;
  }
  announce(
    (loot ? '+ ' + drops[id][0] : ['Enemy slain', 'Salvaged · +1 ash', 'Exchanged · +6 gold'][s.rule]) +
      (level() > old ? ' · Level up! +1 point' : ''),
  );
  // Keys prevent paying twice if Gear or another control saves mid-pack.
  if (!e.boss) save();
}
function complete() {
  active = false;
  s.cleared = Math.max(s.cleared, stage + 1);
  s.zone = s.wave = 0;
  const receipt = runReward();
  save();
  const end = stage === 4;
  open(
    '<small>ACT I / ' +
      names[stage].toUpperCase() +
      '</small><h2>' +
      (end ? 'The oath is kept' : stage ? bosses[stage] + ' falls' : 'Emberwatch stands') +
      '</h2><p class="receipt">' +
      receipt +
      '</p><p>' +
      (s.run
        ? 'Road secured · ' + (s.run.index + 1) + ' of ' + s.run.path.length + ' next'
        : end
          ? 'The Hollow King has fallen. All four roads are open for replay.'
          : 'Waystone opened · ' + names[stage + 1]) +
      '</p><p>Level ' +
      level() +
      ' · ' +
      s.points +
      ' talent points available · ' +
      s.items.length +
      ' items</p>' +
      (s.run
        ? '<button class="hot" onclick="panel.close()">Continue → ' + names[s.zone] + '</button>'
        : '<button class="hot" onclick="enter(0)">Return to Emberwatch</button>'),
  );
  panel.oncancel = () => {
    panel.oncancel = null;
    reset();
  };
}
function update(dt) {
  if (panel.open) return;
  if (stopping > 0) {
    stopping -= dt;
    return;
  }
  time += dt;
  ward -= dt;
  recovery -= dt;
  hurt -= dt;
  if (dash > 0) {
    move(hero, hero.aim, 1080, Math.min(dt, dash));
    dash -= dt;
  }
  cool -= dt;
  skillTime -= dt;
  hero.swing -= dt;
  fx = fx.filter((f) => (f.life -= dt) > 0);
  const a = stats(),
    dx = Number(!!keys.d) - Number(!!keys.a),
    dy = Number(!!keys.s) - Number(!!keys.w);
  const prey = target?.hp > 0 ? target : attack ? nearest(hero)[0] : null;
  let dest = goal;
  if (prey && dash <= 0) {
    if (dist(hero, prey) > a.range) dest = prey;
    else if (cool <= 0) {
      cool = a.delay;
      hero.swing = 0.22;
      hero.face = prey.x - prey.y > hero.x - hero.y ? 1 : -1;
      effect(hero, prey, a.weapon === 'Staff' ? '#c495ff' : '#ffe59f', a.range > 100 ? 'ray' : 'slash');
      sound(a.weapon === 'Mace' ? 110 : a.range > 100 ? 760 : 340, a.range > 100 ? 245 : 55, 0.12);
      hit(prey, a.damage, '#fff1cb');
    }
  }
  if ((dx || dy) && dash <= 0) {
    dest = { x: hero.x + 100 * (dx + dy), y: hero.y + 100 * (dy - dx) };
    goal = target = null;
  }
  hero.walk = dest && dist(hero, dest) > 1;
  if (hero.walk) {
    hero.face = dest.x - dest.y > hero.x - hero.y ? 1 : -1;
    move(hero, dest, a.speed, dt);
  }
  if (stage && active) {
    chest();
    if (!foes.length && u(hero) >= gate() - 175) roadSpawn();
  }
  if (pet) {
    const victim = nearest(pet)[0];
    pet.cool -= dt;
    pet.life -= dt;
    if (victim && dist(pet, victim) > 52) move(pet, victim, 255 + mastery() * 3, dt);
    else if (victim && pet.cool <= 0) {
      hit(victim, pet.damage, '#9afcaa');
      pet.cool = has(19) ? 0.425 : 0.85;
    }
    if (pet.life <= 0) pet = null;
  }
  for (const e of foes) {
    if (e.hp <= 0) continue;
    e.flash -= dt;
    e.freeze -= dt;
    if (e.freeze > 0) continue;
    if (e.warn) {
      if ((e.warn.t -= dt) <= 0) resolveTell(e, a);
      continue;
    }
    if ((e.boss || e.herald) && (e.ritual -= dt) <= 0) {
      danger(e, true);
      e.ritual = e.hp < e.max / 2 ? 2.1 : 3.4;
      continue;
    }
    e.delay -= dt;
    if (dist(e, hero) > (e.boss ? 80 : 42)) move(e, hero, (45 + stage * 14) * (1 + tier() * 0.18), dt);
    else if (e.delay <= 0) {
      danger(e, false);
      e.delay = 1.05;
    }
  }
  if (hero.hp <= 0) {
    reset();
    open(
      title('Revived') + '<p>Try the wave again. Equip armor and spend your points before fighting.</p>',
    );
    return;
  }
  if (!active || !foes.length) return;
  for (const e of foes) if (e.hp <= 0) rewards(e);
  foes = foes.filter((e) => e.hp > 0);
  if (!foes.length) {
    s.packPaid = [];
    if (surge()) {
      s.pending = { cache: s.run.cache, amount: s.run.tier + 2 };
    }
    s.wave++;
    if (s.wave === (stage ? 4 : 3)) complete();
    else {
      save();
      if (s.pending) claim();
      if (!stage) spawn();
      else {
        if (has(14)) hero.hp = Math.min(hero.hp + 35, stats().max);
        announce('Road clear · Continue east');
      }
    }
  }
}
function hud() {
  $('town').hidden = stage !== 0 || !s.cleared;
  $('coins').textContent = s.gold + ' gold';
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
    (!s.items.length ? 'Take the sword' : objective()) +
    '</p>' +
    a.weapon +
    ' · ' +
    a.damage +
    ' damage · ' +
    a.armor +
    ' armor<p>' +
    (time < until
      ? banner
      : 'Loot is stored in Gear. Every two kills grant a talent point up to Lv 116.') +
    '</p>';
  if ($('journal').innerHTML !== log) $('journal').innerHTML = log;
  $('hp').max = a.max;
  $('hp').value = hero.hp;
  $('xp').max = 2;
  $('xp').value = level() === 116 ? 2 : s.kills % 2;
  label('tree', 'Talents ' + s.points);
  label('strike', !s.items.length ? 'Take sword' : 'Attack');
  label(
    'cast',
    s.skill < 0 ? 'Skill' : talents[s.skill][0] + (skillTime > 0 ? ' ' + Math.ceil(skillTime) : ''),
  );
  $('bell').hidden = stage !== 0 || !s.cleared;
  $('return').hidden = !stage;
  $('evade').disabled = !active || recovery > 0;
  label('evade', recovery > 0 ? recovery.toFixed(1) + 's' : 'Evade');
  label(
    'route',
    s.pending
      ? 'Claim cache'
      : s.run
        ? tiers[tier()] +
          ' · ' +
          (s.run.hunt ? 'Hunt' : s.run.index + 1 + '/' + s.run.path.length) +
          (surge() ? ' · SURGE' : '')
        : '',
  );
  $('route').hidden = !s.pending && !s.run;
  label('heal', 'Heal ×' + potions);
}
$('bell').onclick = board;
$('return').onclick = leaveRoad;
$('route').onclick = () => {
  if (s.pending) claim();
  else if (s.run)
    open(
      title(tiers[tier()]) +
        '<p>' +
        s.run.path.map((z) => names[z]).join(' → ') +
        '</p><p>' +
        (s.run.hunt
          ? 'Hunt · ' + drops[prizes[stage]][0]
          : caches[s.run.cache][0] + ' · ' + drops[caches[s.run.cache][1]][0]) +
        '</p>',
    );
};
$('evade').onpointerdown = (e) => {
  e.preventDefault();
  evade();
};
$('evade').onclick = (e) => {
  if (!e.detail) evade();
};
$('tree').onclick = () => tree();
$('gear').onclick = () => gear();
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
  if (!stage && s.cleared && Math.abs(y + 56) < 75 && Math.abs(Math.abs(x) - 168) < 82)
    return x < 0 ? market() : oracle();
  const p = world(x + camera() + (stage ? 500 : 0), y);
  if (stage) {
    const c = chests().find((c) => Math.hypot(c.x - camera() - 500 - x, c.y - y) < 60);
    if (c) Object.assign(p, world(c.x, c.y));
  }

  if (!s.items.length) {
    strike();
    return;
  }
  target = foes.find(
    (f) => Math.hypot(u(f) - camera() - (stage ? 500 : 0) - x, (f.x + f.y) * 0.34 - y - 22) < 42,
  );
  goal = target ? null : p;
};
window.onkeydown = (e) => {
  const k = e.key.toLowerCase();
  if (panel.open) {
    if (!e.repeat && k === 'p' && panel.querySelector('[data-pause]')) panel.close();
    return;
  }
  if (k === ' ') e.preventDefault();
  if (e.repeat) return;
  keys[k] = true;
  ({ shift: evade, ' ': strike, e: cast, q: heal, i: gear, t: () => tree(), p: pause })[k]?.();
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
  if (stage !== s.zone) reset();
};
reset();
if (!s.items.length)
  open(
    '<div class="intro"><small>ACT I · EMBERWATCH</small><h2>Ashen Oath</h2><p>The village bell rang once beneath the earth. Now the dead are at the gates. The last guard left you a sword.</p><p>Hold Attack to pursue. Tap Evade or press Shift before a danger ring fills.</p><button class="hot" id="start" onclick="panel.close()">Enter the village</button></div>',
  );
