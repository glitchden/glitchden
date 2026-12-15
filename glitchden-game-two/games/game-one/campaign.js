'use strict';
// Each letter is a ten-jump passage. Numbers around zero are relative elevations.
// S, M, C and R denote static, translating, crumbling and orbiting rocks.
const patterns = {
  A: ['0000011000', 'SSSSSSSSSS'],
  B: ['1122233210', 'SSSSSMSSSS'],
  C: ['0010112223', 'SSCSCSSCSS'],
  D: ['1100--0011', 'SSMSSSMSSS'],
  E: ['1234567778', 'SSMSSRSSSS'],
  F: ['-=-0112232', 'SSSRSSSCSS'],
  G: ['0123345432', 'SSRSSSMRSS'],
  H: ['00121100--', 'SCSSCCSSCS'],
  I: ['1221234544', 'SMSSMRSSMS'],
  J: ['0110-===-0', 'SRSSSRSSRS'],
  K: ['1232345656', 'SCSMSSRCCS'],
  L: ['0010-0-010', 'SMCRSSCMSR'],
  M: ['1123234432', 'SRCSMRSCSS'],
  N: ['0-0-001010', 'SCCSMMRCCS'],
  O: ['1234543210', 'SRMRSCMRCS'],
  P: ['1123434567', 'SMCCRSRMSS'],
};
const systems = ['Forgotten Belt', 'Crystal Nebula', 'Iron Graveyard', 'Dark Frontier'];
const routes = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [3, 4],
  [4, 5],
];
// Number, name, assignment, risk rating, passage sequence, deadline in seconds.
const missions = [
  ['Lost Expedition', 'rescue', 1, 'AABADABABADA'],
  ['Crumble Run', 'salvage', 2, 'ABCHABCHDCBH'],
  ['Tiny Orbit', 'survey', 3, 'AADBFDBJDFBA'],
  ['Split Decision', 'survey', 2, 'BDEAFGEADJDB'],
  ['The Silent Station', 'escape', 3, 'ABDCHFGBDAHCA', 205],
  ['Scrap Titan', 'boss', 3, 'ABCDBHCFDGA'],
  ['Operation Stardust', 'salvage', 2, 'BFAECAFJGCEF'],
  ['Prism Garden', 'survey', 3, 'BJGFEJGEOJFE'],
  ['Meteor Sprint', 'escape', 4, 'HCIFGCHKOJDMH', 195],
  ['Frozen Signals', 'rescue', 3, 'EIABHJGABEKJD'],
  ['Rift Ascent', 'survey', 4, 'BEKGIFEKPIGEK'],
  ['Prism Warden', 'boss', 4, 'DGIGFCEJMKD'],
  ['Iron Graveyard', 'salvage', 3, 'DMIJHOFLDBOGH'],
  ['Helix Relay', 'rescue', 3, 'JEMGIEBOEIMJE'],
  ['Redline', 'escape', 5, 'HCMLNOLKNHLCO', 180],
  ['Falling Foundry', 'salvage', 4, 'IKNJMHGFENFLHM'],
  ['Kiln of Stars', 'escape', 4, 'GPFHLKMJOEPICG', 207],
  ['The Void Engine', 'boss', 5, 'ILMKCHOJEP'],
  ['Event Horizon', 'survey', 4, 'JLMFEOPIGNOAJM'],
  ['Empty Suits', 'rescue', 4, 'HBKMGPNLEOJHIF'],
  ['Last Light', 'escape', 5, 'KNLPIMCLOPMNHK', 188],
  ['Gravity Well', 'survey', 5, 'INLPOLKJPKMPNLO'],
  ['Black Box', 'salvage', 5, 'HKNMELOPIHNKLMO'],
  ['Leviathan', 'boss', 5, 'PGNLOKMNIPL'],
].map(([name, type, risk, path, limit], id) => ({
  id,
  name,
  type,
  risk,
  path,
  limit,
  system: Math.floor(id / 6),
  reward: 100 + 50 * risk,
  quota: type === 'boss' ? 4 + Math.floor(id / 6) : Math.floor(path.length / 2),
}));
const assignments = {
  rescue: ['Rescue', 'Stand by the amber pods to free the crew. Each rescue grants a temporary shield.'],
  salvage: ['Salvage', 'Land on two small crates per sector. Bank both at the big gold chest.'],
  survey: ['Exploration', 'Ride the moving relay rocks until the scan completes.'],
  escape: ['Timed escape', 'Touch each relay and reach the shuttle before time runs out.'],
  boss: [
    'Boss encounter',
    'Cross the approach, then land on the numbered cyan pads in order. Leave the red columns before impact.',
  ],
};
const upgrades = [
  ['jump', 'Lunar legs', 'Higher jump arc', 140, 4],
  ['double', 'Double jump', 'Jump once more in midair', 260, 1],
  ['shield', 'Shield battery', '+3 seconds per shield', 180, 4],
  ['treasure', 'Treasure lens', '+20% crystal score', 220, 5],
  ['lives', 'Rescue drone', 'Recover one fall per rank', 320, 5],
  ['jet', 'Jetpack boost', 'More fuel and thrust', 200, 5],
];
const suits = [
  'Original',
  'Solar Flare',
  'Nebula',
  'Deep Sea',
  'Void Runner',
  'Comet Chaser',
  'Arctic Explorer',
  'Magma Core',
  'Royal Stardust',
  'Hologram X',
];
const suitMissions = [-1, 5, 11, 17, 23, 2, 3, 6, 8, 12];
const legacyIds = [0, 1, 2, 3, 5, 6, 7, 8, 11, 12, 13, 17];
const legacyLinks = [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
  [3, 5],
  [4, 5],
  [4, 6],
  [5, 7],
  [5, 8],
  [6, 7],
  [7, 9],
  [8, 9],
  [9, 10],
  [9, 11],
  [10, 11],
];
const num = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
const list = (x) => (Array.isArray(x) ? x.filter((n) => num(n) === n) : []);
function migrate(old = {}) {
  const legacy = old.version !== 3;
  const convert = (i) => (legacy ? legacyIds[i] : i);
  const completed = [
    ...new Set(
      list(old.completed)
        .map(convert)
        .filter((i) => missions[i]),
    ),
  ];
  const grants = legacy
    ? legacyIds.filter(
        (id, i) =>
          i < num(old.unlocked) ||
          legacyLinks.some(
            ([a, b]) =>
              (a === i && completed.includes(legacyIds[b])) ||
              (b === i && completed.includes(legacyIds[a])),
          ),
      )
    : list(old.grants);
  const best = {};
  for (const [i, value] of Object.entries(old.best || {})) {
    const id = convert(+i);
    if (missions[id]) best[id] = num(value);
  }
  const up = Object.fromEntries(upgrades.map(([key]) => [key, num(old.up?.[key])]));
  const suit = suits[num(old.suit)] ? num(old.suit) : 0;
  const owned = [
    ...new Set([
      0,
      suit,
      ...list(old.suits),
      ...suitMissions.flatMap((id, i) => (completed.includes(id) ? [i] : [])),
    ]),
  ];
  return {
    ...old,
    version: 3,
    completed,
    grants,
    best,
    up,
    suit,
    suits: owned,
    score: num(old.score),
    crystals: num(old.crystals),
    dust: num(old.dust),
    stars: list(old.stars),
  };
}
function available(save, id) {
  if (!missions[id]) return false;
  if (id === 0 || save.grants.includes(id) || save.completed.includes(id)) return true;
  const base = id - (id % 6);
  if (id === base) return save.completed.includes(id - 1);
  return routes.some(([from, to]) => base + to === id && save.completed.includes(base + from));
}
function buy(save, key) {
  const [, , , base, max] = upgrades.find((row) => row[0] === key);
  const rank = save.up[key],
    price = Math.ceil(base * 1.65 ** rank);
  if (rank >= max || price > save.dust) return false;
  save.dust -= price;
  save.up[key]++;
  return true;
}
function settle(save, run) {
  const m = run.m,
    first = !save.completed.includes(m.id);
  const star = run.bonus;
  const earned = star && !save.stars.includes(m.id);
  const dust = Math.floor((m.reward + run.gems * 2) * (first ? 1 : 0.2)) + (earned ? 60 : 0);
  const score = Math.floor((run.score + 1000) * (first ? 1 : 0.2));
  save.dust += dust;
  save.score += score;
  save.crystals += first ? run.gems : 0;
  save.best[m.id] = Math.max(save.best[m.id] || 0, run.score + 1000);
  if (first) save.completed.push(m.id);
  if (earned) save.stars.push(m.id);
  const suit = suitMissions.indexOf(m.id);
  if (suit > 0 && !save.suits.includes(suit)) save.suits.push(suit);
  return { dust, score, first, star, earned, suit: first ? suit : -1 };
}
function course(m) {
  const pads = [];
  function add(x, y, width, kind = 'S', item = '') {
    pads.push({ x, y, width, kind, item, index: pads.length, origin: x, base: y, taken: false, age: 0 });
  }
  add(150, 360, 174);
  let x = 150,
    y = 360;
  for (const [part, letter] of [...m.path].entries()) {
    const [steps, types] = patterns[letter];
    const bottom = y;
    for (let j = 0; j < 10; j++) {
      const elevation = steps[j] === '-' ? -1 : steps[j] === '=' ? -2 : +steps[j];
      const nextY = bottom - elevation * 42;
      const index = pads.length;
      const station = m.type !== 'boss' && part % 2 === 1 && j === 5;
      const type = station ? (m.type === 'survey' ? 'M' : 'S') : types[j];
      // A safe runway, even on Tiny Orbit. Moving pairs have a shorter stride.
      const precise = m.id === 2 && index > 4;
      const mobile = 'MR'.includes(type) || 'MR'.includes(pads.at(-1).kind);
      const spacing = mobile ? 164 : nextY < y ? 180 : precise ? 204 : 184 + m.risk * 4;
      x += index <= 3 ? 186 : spacing;
      y = nextY;
      const gift = j === 7 && part % 3 === 1 ? 'shield' : j === 2 && part % 3 === 2 ? 'boost' : '';
      const item = station
        ? m.type
        : m.type === 'salvage' && part < m.quota * 2 && j === 3
          ? 'scrap'
          : gift || (j % 2 === 0 ? 'gem' : '');
      const width = station ? 158 : index <= 3 ? 126 : precise ? 84 : 139 - 9 * m.risk + (j % 3) * 5;
      add(x, y, width, type, item);
    }
  }
  if (m.type === 'boss') {
    for (let i = 0; i < 5; i++) add(x + 170 * (i + 1), y, 142, 'S', 'relay');
  }
  add(pads.at(-1).x + 180, y, 194, 'S', 'exit');
  return pads;
}

function challengeText(m, number) {
  if (m.type === 'boss') return 'No retries';
  if (m.type === 'escape') return 'Finish in ' + (m.limit - 25) + 's';
  if (m.type === 'rescue') return 'No jetpack';
  return 'Gather ' + number + ' crystals';
}
