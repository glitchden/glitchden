'use strict';

// Keep native anchors, history and keyboard navigation. Never intercept scroll input.
let highlightTimer;
function highlightPortal() {
  const tile = [...document.querySelectorAll('.world-tile')].find((a) => a.hash === location.hash);
  clearTimeout(highlightTimer);
  document.querySelector('.is-highlighted')?.classList.remove('is-highlighted');
  if (!tile) return;
  const card = document.querySelector(
    tile.hash + ' .game-card[href="' + tile.dataset.highlightGame + '"]',
  );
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
        runtime ??= import('./scenes.js?v=10');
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
