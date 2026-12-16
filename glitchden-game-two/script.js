'use strict';

// Keep native anchors, history and keyboard navigation. Never intercept scroll input.
let highlightTimer;
function highlightPortal() {
  const tile = [...document.querySelectorAll('.world-tile')].find((a) => a.hash === location.hash);
  clearTimeout(highlightTimer);
  document.querySelector('.is-highlighted')?.classList.remove('is-highlighted');
  if (!tile) return;
  const card = document.querySelector(tile.hash + ' .game-card[href="' + tile.dataset.highlightGame + '"]');
  if (!card) return;
  card.classList.add('is-highlighted');
  highlightTimer = setTimeout(() => card.classList.remove('is-highlighted'), 8000);
}
window.addEventListener('hashchange', highlightPortal);
document.querySelectorAll('.world-tile').forEach((tile) => {
  tile.addEventListener('click', () => {
    if (tile.hash === location.hash) highlightPortal();
  });
});
highlightPortal();

const preference = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector('#motion');
const lobby = document.querySelector('#worlds');
let motion,
  inLobby = false;
function syncLobby() {
  lobby.classList.toggle('playing', motion && inLobby && !document.hidden);
}
function setMotion(enabled) {
  motion = enabled;
  syncLobby();
  toggle.hidden = false;
  toggle.textContent = enabled ? 'Motion on' : 'Motion off';
  toggle.setAttribute('aria-pressed', enabled);
  window.refreshScenes?.();
}
toggle.onclick = () => setMotion(!motion);
preference.addEventListener('change', () => setMotion(!preference.matches));
setMotion(!preference.matches && !navigator.connection?.saveData);
document.addEventListener('visibilitychange', syncLobby);
new IntersectionObserver(
  ([e]) => {
    inLobby = e.intersectionRatio >= 0.001;
    syncLobby();
  },
  { threshold: 0.001 },
).observe(lobby);

// Load only the images that have actually entered the viewport.
let runtime;
const visible = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.intersectionRatio < 0.001) continue;
      const box = e.target;
      visible.unobserve(box);
      const img = box.querySelector('.deferred');
      img.fetchPriority = 'low';
      img.onerror = () => {
        img.hidden = true;
        box.classList.add('missing');
      };
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      if (box.classList.contains('panorama')) {
        runtime ??= new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.onload = () => resolve(window.denScenes);
          s.onerror = reject;
          s.src = './scenes.js?v=18';
          document.head.append(s);
        });
        runtime.then((m) => m.mount(box, img)).catch(() => box.classList.add('static'));
      }
    }
  },
  { threshold: 0.001 },
);
document.querySelectorAll('.panorama,.game-card').forEach((el) => visible.observe(el));

const search = document.querySelector('#search'),
  dialog = document.querySelector('dialog');
const query = document.querySelector('#query'),
  results = document.querySelector('#results');
const library = [...document.querySelectorAll('.game-card')].map((card) => ({
  name: card.querySelector('h3').textContent,
  genre: card.querySelector('small').textContent,
  world: card.closest('section').querySelector('h2').textContent,
  url: card.href,
}));
function filter() {
  const term = query.value.trim().toLowerCase();
  results.replaceChildren();
  for (const { name, genre, world, url } of library) {
    if (![name, genre, world].join(' ').toLowerCase().includes(term)) continue;
    const link = document.createElement('a'),
      label = document.createElement('small');
    link.href = url;
    label.textContent = genre;
    link.append(name, label);
    results.append(link);
  }
  const count = results.childElementCount;
  dialog.querySelector('p').textContent = count
    ? count + (count === 1 ? ' result' : ' results')
    : 'No matches. Try racing or cosmic.';
}
search.hidden = false;
search.onclick = () => {
  query.value = '';
  filter();
  dialog.showModal();
  query.focus();
};
query.oninput = filter;
query.onkeydown = (e) => {
  if (e.key === 'Enter') results.firstElementChild?.click();
};
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !dialog.open && !e.ctrlKey && !e.altKey && !e.metaKey) {
    e.preventDefault();
    search.click();
  }
});

// Use the catalog as the source of truth for titles and play destinations.
function setupSpotlight() {
  const hero = document.querySelector('.hero');
  const reel = hero.querySelector('.reel');
  const rotate = reel.querySelector('#rotate');
  const play = hero.querySelector('.primary');
  const status = hero.querySelector('.slide-status');
  const captions = {
    'game-one': hero.querySelector('.copy p').textContent,
    'game-two': 'Raid crystal caches and leap across five alien worlds.',
    hellfire: 'Defend the village and carve your path through the Ashen Wastes.',
    'dungeon-dice': 'Roll the dice and outwit the monsters that guard the dungeon.',
    'neon-drift': 'Chase six rivals through neon streets and drift to build boost.',
    'cyber-ward': 'Build your defences and hold the core against a machine uprising.',
    abyssal: 'Dive for pearls in the glow of a living ocean trench.',
    'sky-siege': 'Break through enemy squadrons high above the storm.',
    'dust-and-lead': 'Face the outlaw gang in a high noon showdown.',
    bladebound: 'Master the blade in a moonlit arena of endless duels.',
    'hollow-house': 'Follow the clues and escape the Wraith before the manor claims you.',
  };
  const slides = library.map(({ name, url }) => ({
    name,
    url,
    id: new URL(url).pathname.split('/').filter(Boolean).pop(),
  }));
  let current = 0,
    requested = 0,
    revision = 0;
  let visible = false,
    paused = !motion,
    timer,
    preload,
    enabled = motion;
  const nextIndex = (n) => (n + slides.length) % slides.length;
  const running = () =>
    !paused &&
    visible &&
    !document.hidden &&
    !dialog.open &&
    !hero.querySelector('.actions').contains(document.activeElement);
  function picture(i) {
    const prefix = 'assets/spotlight/' + slides[i].id;
    const frame = document.createElement('picture');
    frame.dataset.game = slides[i].id;
    const source = document.createElement('source');
    source.media = '(max-width:650px)';
    source.srcset = prefix + '-small.webp';
    const image = new Image();
    image.className = 'cover';
    image.alt = '';
    image.decoding = 'async';
    frame.append(source, image);
    image.src = prefix + '.webp';
    return frame;
  }
  function schedule() {
    clearTimeout(timer);
    clearTimeout(preload);
    if (!running()) return;
    preload = setTimeout(() => {
      // Just one neighbour. The initial page load only needs the astronaut.
      if (running()) {
        const image = new Image();
        image.fetchPriority = 'low';
        const next = slides[nextIndex(current + 1)].id;
        image.src =
          'assets/spotlight/' + next + (matchMedia('(max-width:650px)').matches ? '-small' : '') + '.webp';
      }
    }, 6500);
    timer = setTimeout(() => advance(1, false), 10000);
  }
  function sync() {
    if (enabled !== motion) {
      enabled = motion;
      paused = !motion;
    }
    const stopped = paused;
    rotate.title = stopped ? 'Play slideshow' : 'Pause slideshow';
    rotate.setAttribute('aria-label', rotate.title);
    rotate.classList.toggle('stopped', stopped);
    rotate.querySelector('path').setAttribute('d', stopped ? 'M3 1L15 8 3 15Z' : 'M5 2v12M11 2v12');
    schedule();
  }
  async function advance(direction, manual) {
    clearTimeout(timer);
    clearTimeout(preload);
    const token = ++revision;
    requested = nextIndex(requested + direction);
    if (requested === current) {
      schedule();
      return;
    }
    // Decode before swapping. A late response must never replace a newer choice.
    for (let n = 0; n < slides.length; n++) {
      if (requested === current) break;
      const frame = picture(requested);
      try {
        await frame.querySelector('img').decode();
      } catch {
        if (token !== revision) return;
        requested = nextIndex(requested + direction);
        continue;
      }
      if (token !== revision) return;
      if (!manual && !running()) {
        requested = current;
        return;
      }
      current = requested;
      const { name, url, id } = slides[current];
      const label = name.split(':')[0];
      const split = label.lastIndexOf(' ');
      const accent = document.createElement('em');
      accent.textContent = label.slice(split + 1);
      hero.querySelector('h1').replaceChildren(label.slice(0, split + 1), accent);
      hero.querySelector('.copy p').textContent = captions[id];
      play.href = url;
      play.setAttribute('aria-label', 'Play ' + name);
      reel.querySelector('b').textContent = String(current + 1).padStart(2, '0');
      const previous = hero.querySelector('picture');
      previous.replaceWith(frame);
      if (motion && !preference.matches) {
        frame.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
      }
      if (manual) status.textContent = name + ', ' + (current + 1) + ' of ' + slides.length;
      schedule();
      return;
    }
    if (manual) status.textContent = 'No other artwork available right now.';
    schedule();
  }
  reel.querySelector('#prev-slide').onclick = () => advance(-1, true);
  reel.querySelector('#next-slide').onclick = () => advance(1, true);
  rotate.onclick = () => {
    paused = !paused;
    sync();
  };
  hero.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    advance(e.key === 'ArrowLeft' ? -1 : 1, true);
  });
  hero.querySelector('.actions').addEventListener('focusin', schedule);
  hero.querySelector('.actions').addEventListener('focusout', () => queueMicrotask(schedule));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(hero);
  new MutationObserver(schedule).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  new MutationObserver(sync).observe(toggle, {
    attributes: true,
    attributeFilter: ['aria-pressed'],
  });
  document.addEventListener('visibilitychange', schedule);
  reel.hidden = false;
  sync();
}
setupSpotlight();

// Directory indexes are unavailable when opening the preview directly from disk.
if (location.protocol === 'file:')
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link && link.href.includes('/games/') && link.href.endsWith('/')) {
      event.preventDefault();
      location.assign(link.href + 'index.html');
    }
  });
