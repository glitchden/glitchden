'use strict';
const $ = (id) => document.getElementById(id);
const key = 'asteroidHopOdyssey';
let save,
  storageOK = true;
try {
  const raw = localStorage.getItem(key) ?? localStorage.getItem('asteroidHopSave');
  save = migrate(raw ? JSON.parse(raw) : {});
} catch {
  storageOK = false;
  save = migrate();
}
function persist() {
  if (storageOK) {
    try {
      localStorage.setItem(key, JSON.stringify(save));
    } catch {
      storageOK = false;
    }
  }
  if (!storageOK)
    $('notice').textContent = 'Storage unavailable. Progress is held for this session only.';
}
persist();
let chosen = missions.find((m) => available(save, m.id) && !save.completed.includes(m.id))?.id ?? 0;
let flight,
  mode = 'base',
  intro = 0,
  outro = 0,
  message = '',
  until = 0,
  handle = 0,
  previous = 0,
  accumulator = 0;
let input = {},
  audio,
  nextFrame = 0;
const c = $('game').getContext('2d');
const menu = $('menu');
const pad = (n) => String(n).padStart(2, '0');
function wallet() {
  $('wallet').innerHTML = 'Score ' + save.score + ' · <b>✦ ' + save.dust + '</b> · ◆ ' + save.crystals;
  $('progress').textContent = save.completed.length + '/24 cleared · ' + save.stars.length + ' ★';
  $('sound').textContent = save.muted ? 'Sound off' : 'Sound on';
}
function tone(note, length = 0.12) {
  if (save.muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.value = note;
  osc.type = 'triangle';
  osc.frequency.exponentialRampToValueAtTime(note * 1.4, audio.currentTime + length);
  gain.gain.value = 0.07;
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + length);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + length);
}
function panel(tab) {
  mode = 'base';
  input = {};
  document.body.classList.remove('playing');
  $('stage').hidden = true;
  $('base').hidden = false;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b.id === tab));
  wallet();
}
function select(id) {
  chosen = id;
  panel('map');
  const m = missions[id],
    offset = m.system * 6;
  const positions = [
    [10, 53],
    [30, 24],
    [30, 75],
    [51, 49],
    [71, 49],
    [90, 49],
  ];
  const done = save.completed.includes(id),
    open = available(save, id);
  const parent =
    id % 6 ? routes.filter((edge) => edge[1] === id % 6).map((edge) => edge[0] + offset) : [id - 1];
  const objective = assignments[m.type];
  const bonus = Math.ceil(course(m).filter((p) => p.item === 'gem').length * 0.8);
  const lines = routes
    .map(([a, b]) => {
      const [x, y] = positions[a],
        [u, v] = positions[b];
      return (
        '<line x1="' +
        x +
        '%" y1="' +
        y +
        '%" x2="' +
        u +
        '%" y2="' +
        v +
        '%" stroke="' +
        (save.completed.includes(a) ? '#68f8e6' : '#93a3d0') +
        '" stroke-width="2" stroke-dasharray="7 5"/>'
      );
    })
    .join('');
  const nodes = positions
    .map(([x, y], n) => {
      const i = offset + n;
      const complete = save.completed.includes(i),
        unlocked = available(save, i);
      const state = complete ? 'Cleared' : unlocked ? 'Open' : 'Locked';
      const caption = complete
        ? '✓ Clear'
        : n === 5
          ? 'Boss'
          : n === 1
            ? 'Lower risk'
            : n === 2
              ? 'High risk'
              : state;
      return (
        '<button data-node="' +
        i +
        '" aria-label="' +
        (i + 1) +
        ' ' +
        missions[i].name +
        ' · ' +
        state +
        '" aria-pressed="' +
        (i === id) +
        '" class="node ' +
        (unlocked ? 'open' : 'locked') +
        (complete ? ' clear' : '') +
        (i === id ? ' selected' : '') +
        '" style="top:' +
        y +
        '%;left:' +
        x +
        '%">' +
        pad(i + 1) +
        '<small>' +
        caption +
        '</small></button>'
      );
    })
    .join('');
  menu.innerHTML = `<div class="layout">
 <div class="chart">
  <div class="system"><button id="prevSystem" aria-label="Previous system" ${offset ? '' : 'disabled'}>←</button>
  <strong>${pad(m.system + 1)} / ${systems[m.system]}</strong>
  <button id="nextSystem" aria-label="Next system" ${offset === 18 ? 'disabled' : ''}>→</button></div>
  <div class="space" style="--planet:url(art/sky${m.system}.webp)">
    <svg aria-hidden="true"><ellipse class="orbit" cx="35%" cy="50%" rx="26%" ry="33%"/><ellipse class="orbit" cx="75%" cy="50%" rx="18%" ry="42%"/>${lines}</svg>
    ${nodes}
  </div>
  <div class="legend">Choose either fork to advance. Clear the boss to reach the next system.</div>
 </div>
 <article>
   <small>MISSION ${pad(id + 1)} / ${objective[0].toUpperCase()} ${done ? ' · CLEARED' : ''}</small>
   <h2>${m.name}</h2>
   <p>${objective[1]} ${m.limit ? 'Time limit ' + m.limit + 's.' : ''}</p>
   <div class="stats"><span>Risk ${m.risk}/5</span> <span>✦ ${done ? m.reward / 5 : m.reward} base</span> <span>${m.quota} targets</span></div>
   <p>★ ${save.stars.includes(id) ? 'Bonus complete' : challengeText(m, bonus) + ' for +60 dust.'} ${done ? 'Best ' + (save.best[id] || 0) + ' pts. Replay pays 20%.' : ''}</p>
   ${suitMissions.includes(id) && !done ? '<p>Suit reward · ' + suits[suitMissions.indexOf(id)] + '</p>' : ''}
   ${open ? '' : '<p>Clear ' + parent.map((i) => missions[i].name).join(' or ') + ' to unlock.</p>'}
   <button id="launch" class="launch" ${open ? '' : 'disabled'}>${!open ? 'Locked' : done ? 'Replay mission ↗' : 'Launch mission ↗'}</button>
 </article></div>`;
  menu.querySelectorAll('[data-node]').forEach(
    (btn) =>
      (btn.onclick = () => {
        tone(350);
        select(+btn.dataset.node);
        menu.querySelector('.selected').focus({ preventScroll: true });
        if (innerWidth <= 850) menu.querySelector('article').scrollIntoView({ block: 'nearest' });
      }),
  );
  $('prevSystem').onclick = () => select(offset - 6);
  $('nextSystem').onclick = () => select(offset + 6);
  $('launch').onclick = () => launch(id);
}
function shop() {
  panel('shop');
  menu.innerHTML =
    '<div class="cards">' +
    upgrades
      .map(([k, name, description, cost, max]) => {
        const rank = save.up[k],
          price = Math.ceil(cost * 1.65 ** rank);
        return `<div class="card"><small>RANK ${rank} / ${max}</small><h3>${name}</h3><p>${description}</p>
   <button data-buy="${k}" ${rank >= max || save.dust < price ? 'disabled' : ''}>${rank >= max ? 'Installed' : 'Install · ✦ ' + price}</button></div>`;
      })
      .join('') +
    '</div>';
  menu.querySelectorAll('[data-buy]').forEach(
    (btn) =>
      (btn.onclick = () => {
        if (buy(save, btn.dataset.buy)) {
          persist();
          tone(700);
          shop();
        }
      }),
  );
}
function hangar() {
  panel('hangar');
  menu.innerHTML =
    '<div class="cards suits">' +
    suits
      .map((name, i) => {
        const owned = save.suits.includes(i);
        return `<div class="card"><canvas width="108" height="112" aria-hidden="true"></canvas><h3>${name}</h3>
   <button data-suit="${i}" ${!owned || i === save.suit ? 'disabled' : ''}>${i === save.suit ? 'Equipped' : owned ? 'Equip' : 'Clear ' + pad(suitMissions[i] + 1)}</button></div>`;
      })
      .join('') +
    '</div>';
  loaded.then(() =>
    menu
      .querySelectorAll('canvas')
      .forEach((canvas, i) => astronaut(canvas.getContext('2d'), i, 0, 54, 105, 95)),
  );
  menu.querySelectorAll('[data-suit]').forEach(
    (btn) =>
      (btn.onclick = () => {
        save.suit = +btn.dataset.suit;
        persist();
        tone(530);
        hangar();
      }),
  );
}
function debrief() {
  const m = flight.m,
    reward = settle(save, flight);
  persist();
  panel('');
  const next = missions.find(
    (other) =>
      other.id > m.id &&
      available(save, other.id) &&
      !save.completed.includes(other.id) &&
      (m.id % 6 !== 1 || other.id !== m.id + 1),
  );
  menu.innerHTML = `<article class="result"><small>MISSION ${pad(m.id + 1)} / ${reward.first ? 'FIRST CLEAR' : 'REPLAY'}</small>
 <h2>${m.name} complete</h2>
 <p>${flight.count}/${m.quota} targets · ${Math.floor(flight.clock)}s · ${flight.retries} retries</p>
 <div class="stats">+${reward.score} score · +${reward.dust} dust · ${flight.gems} crystals collected</div>
 <p>${reward.earned ? '★ Challenge won · 60 bonus dust included' : reward.star ? '★ Challenge complete' : 'Bonus missed · ' + challengeText(m, flight.challenge)}</p>
 ${reward.suit > 0 ? '<p>Suit unlocked · ' + suits[reward.suit] + '</p>' : ''}
 <button class="launch" id="continue">${next ? 'Next briefing · ' + next.name : 'Return to map'}</button>
 <button id="replay">Replay · 20% rewards</button></article>`;
  $('continue').onclick = () => select(next?.id ?? m.id);
  $('replay').onclick = () => launch(m.id);
  menu.scrollIntoView({ block: 'nearest' });
}
function signal(event, text) {
  const a = flight.player;
  const notes = {
    jump: 230,
    objective: 720,
    gem: 940,
    hit: 510,
    warning: 95,
    extract: 830,
    retry: 80,
    shield: 640,
    boost: 680,
    arena: 145,
  };
  if (notes[event]) tone(notes[event], event === 'warning' ? 0.4 : 0.12);
  if (event === 'retry') {
    motes.length = 0;
    message = text;
    until = flight.clock + 1.5;
    input = {};
  }
  if (event === 'extract') outro = 0.001;
  if (event === 'objective') {
    message = flight.m.type === 'rescue' ? 'Crew safe · Shield online' : 'Target secured';
    until = flight.clock + 1;
  }
  if (event === 'hit') {
    message = flight.count === flight.m.quota ? 'Core offline · Board the shuttle' : 'Core hit';
    until = flight.clock + 1;
  }
  if (event === 'arena') {
    message = 'Arena checkpoint · Follow the cyan numbers';
    until = flight.clock + 2;
  }
  if (event === 'boost' || event === 'shield') {
    message = event === 'boost' ? 'Double jump active' : 'Shield active';
    until = flight.clock + 1.4;
  }
  sparks(a.x, a.y, event === 'gem' ? '#fff196' : '#75faff', event === 'land' ? 5 : 14);
}
async function launch(id) {
  if (!available(save, id)) return;
  tone(390);
  const btn = $('launch') || $('replay');
  if (btn) btn.disabled = true;
  try {
    await loaded;
  } catch {
    $('notice').textContent = 'Artwork failed to load. Refresh to retry.';
    return;
  }
  if (btn && !btn.isConnected) return;
  cancelAnimationFrame(handle);
  chosen = id;
  flight = new Flight(missions[id], save.up, signal);
  $('base').hidden = true;
  $('stage').hidden = false;
  $('pauseLayer').hidden = true;
  document.body.classList.add('playing');
  $('mission').textContent = pad(id + 1) + ' ' + missions[id].name;
  $('pause').textContent = 'Pause';
  message = '';
  until = 0;
  input = {};
  motes.length = 0;
  previous = accumulator = outro = 0;
  intro = reduced.matches ? 0 : 0.72;
  mode = 'flight';
  window.scrollTo(0, 0);
  handle = requestAnimationFrame(loop);
}
function setText(id, value) {
  if ($(id).textContent !== value) $(id).textContent = value;
}
function loop(time) {
  if (mode !== 'flight') return;
  // Limit canvas redraws on high-refresh displays without tying physics to refresh.
  if (previous && time < nextFrame - 0.6) {
    handle = requestAnimationFrame(loop);
    return;
  }
  if (!previous || time - nextFrame > 18) nextFrame = time;
  nextFrame += 1000 / 60;
  const dt = previous ? Math.min((time - previous) / 1000, 0.1) : 0;
  previous = time;
  if (intro > 0) intro = Math.max(0, intro - dt);
  else if (outro > 0) {
    outro += dt;
    if (outro >= 1 || reduced.matches) return debrief();
  } else {
    accumulator += dt;
    while (accumulator >= STEP && !flight.done) {
      flight.tick(input);
      input.jump = false;
      accumulator -= STEP;
    }
  }
  const { clock, m, player: a } = flight;
  if (a.jet && Math.random() < 0.6) sparks(a.x - 19 * a.face, a.y + 10, '#5cdaff', 1);
  if (until < clock) message = '';
  paint(c, flight, save.suit, dt, intro, outro, message);
  setText('score', '✦ ' + save.dust);
  const seconds = m.limit ? Math.ceil(m.limit - clock) : Math.floor(clock);
  setText('timer', Math.floor(seconds / 60) + ':' + pad(seconds % 60));
  setText('tracker', flight.tip + ' · ' + flight.count + ' / ' + m.quota);
  setText(
    'telemetry',
    'Score ' +
      flight.score +
      '   •   Fuel ' +
      Math.ceil((a.fuel / flight.capacity) * 100) +
      '%   •   ◆ ' +
      flight.gems,
  );
  handle = requestAnimationFrame(loop);
}
function pause() {
  if (mode === 'flight') {
    if (outro) return;
    mode = 'paused';
    input = {};
    cancelAnimationFrame(handle);
    $('pauseLayer').hidden = false;
    $('pause').textContent = 'Resume';
    $('resume').focus({ preventScroll: true });
  } else if (mode === 'paused') {
    mode = 'flight';
    previous = 0;
    $('pauseLayer').hidden = true;
    $('pause').textContent = 'Pause';
    handle = requestAnimationFrame(loop);
  }
}
const bindings = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  KeyX: 'jet',
  ShiftLeft: 'jet',
  ShiftRight: 'jet',
};
function keyEvent(e) {
  if (mode === 'base' || $('guide').open) return;
  const down = e.type === 'keydown';
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (down && !e.repeat) pause();
    return;
  }
  if (mode !== 'flight') return;
  const action = bindings[e.code];
  if (!action) return;
  e.preventDefault();
  if (action !== 'jump') input[action] = down;
  else if (down && !e.repeat) input.jump = true;
}
addEventListener('keydown', keyEvent);
addEventListener('keyup', keyEvent);
addEventListener('blur', () => {
  if (mode === 'flight') pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'flight') pause();
});
document.querySelectorAll('[data-input]').forEach((btn) => {
  const k = btn.dataset.input;
  btn.onpointerdown = (e) => {
    if (mode !== 'flight') return;
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    input[k] = true;
  };
  btn.onlostpointercapture =
    btn.onpointerup =
    btn.onpointercancel =
      () => {
        if (k !== 'jump') input[k] = false;
      };
});
$('sound').onclick = () => {
  save.muted = !save.muted;
  persist();
  wallet();
  tone(480);
};
$('help').onclick = () => {
  if (mode === 'flight') pause();
  $('guide').showModal();
};
$('pause').onclick = $('resume').onclick = pause;
$('again').onclick = () => {
  if (mode === 'paused') launch(chosen);
};
$('return').onclick =
  $('abandon').onclick =
  $('map').onclick =
    () => {
      if (outro && mode === 'flight') return;
      cancelAnimationFrame(handle);
      select(chosen);
    };
$('shop').onclick = shop;
$('hangar').onclick = hangar;
select(chosen);
