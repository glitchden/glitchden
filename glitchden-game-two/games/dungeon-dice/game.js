"use strict";
const foes = {
  hound: ["Frosthound", 23, [5, 7, 9], "Hunt"],
  mimic: ["Gilded Maw", 26, [4, 9, 5], "Steal"],
  seer: ["Hollow Oracle", 25, [6, 5, 9], "Drain"],
  warden: ["Candle King", 48, [7, 12, 6], "Crush"],
  weaver: ["Silk Matriarch", 62, [8, 7, 13], "Web"],
  dragon: ["Cinder Sovereign", 87, [10, 8, 16], "Inferno"],
};
const relics = {
  iron: ["Iron seal", "Start each turn with 2 ward."],
  dregs: ["Bone cup", "Recover 5 health after each victory."],
  ember: ["Ember ring", "Strikes gain 2 damage per die."],
  eye: ["Hag’s eye", "One extra reroll each turn."],
  crown: ["Black crown", "Gain 12 maximum health and heal 12."],
  ink: ["Void ink", "Curse deals 3 extra damage every tick."],
  glass: ["Glass rose", "Seven combos also deal 5 damage."],
  star: ["North star", "The first die always rolls at least four."],
  echo: ["Echo stone", "A pair also restores 3 health."],
};
const paths = [
  ["Sentinel", "Begin each turn with 2 ward.", "iron"],
  ["Hexbinder", "Your curses tick for 3 extra damage.", "ink"],
  ["Fortune seeker", "Reroll twice per turn.", "eye"],
];
const floors = ["The Ossuary", "Silk Hollows", "The Furnace"];
const dieFaces = [
  [],
  [5],
  [1, 9],
  [1, 5, 9],
  [1, 3, 7, 9],
  [1, 3, 5, 7, 9],
  [1, 3, 4, 6, 7, 9],
];
let s = read("crypt.v1", null),
  record = read("crypt.best", { wins: 0, best: 0 }),
  pick = [],
  art = null,
  fxTime = 0;
const has = (id) => s.relics.includes(id),
  floor = () => Math.floor(s.room / 3),
  boss = () => s.room % 3 === 2;
const persist = () => save("crypt.v1", s);
function picture(id) {
  const file = id ? id + ".webp" : "../../assets/spotlight/dungeon-dice.webp";
  if (art?.getAttribute("src") === file) return;
  art = new Image();
  art.onload = draw;
  art.src = file;
}
function draw() {
  const w = canvas.width,
    h = canvas.height;
  rect(0, 0, w, h, "#100812");
  if (!art?.naturalWidth) return;
  const scale = Math.max(w / art.width, h / art.height);
  ctx.drawImage(
    art,
    (w - art.width * scale) / 2,
    (h - art.height * scale) * 0.42,
    art.width * scale,
    art.height * scale,
  );
  if (!reduced.matches) {
    for (let j = 0; j < 42; j++) {
      const x = (((j * 149.7 + fxTime * 9) % 997) / 997) * w,
        y = h * (1 - ((j * 0.73 + fxTime * 0.09) % 1));
      oval(x, y, 1 + (j % 3), 1 + (j % 3), "#ffcf9088");
    }
  }
}
function card(tag, title, desc, buttons) {
  panel(
    "<small>" +
      tag +
      "</small><h1>" +
      title +
      "</h1><p>" +
      desc +
      '</p><div class="choices">' +
      buttons
        .map(
          ([id, label, fn, sub, disabled], i) =>
            '<button id="' +
            id +
            '" ' +
            (i ? "" : 'class="prime"') +
            (disabled ? " disabled" : "") +
            ">" +
            label +
            (sub ? "<span>" + sub + "</span>" : "") +
            "</button>",
        )
        .join("") +
      "</div>",
  );
  for (const [id, , fn] of buttons) $(id).onclick = fn;
  fit();
  draw();
}
function home() {
  picture(null);
  const choices = [];
  if (s) choices.push(["continue", "Continue · Room " + (s.room + 1), resume]);
  choices.push(
    ["start", "New descent", () => choose(false)],
    ["rules", "How to play", () => rules(home)],
  );
  if (record.wins) choices.push(["hard", "Dread mode", () => choose(true)]);
  card(
    "The Undercrypt　/　" + record.wins + " victories",
    "Dungeon <em>Dice</em>",
    "Nine chambers. Three crowned guardians. Spend each roll on damage, protection or a lingering curse. Escape with the vault’s fortune.",
    choices,
  );
}
function rules(back) {
  card(
    "Field notes",
    "The <em>rules</em>",
    "Select one or two dice. Strike deals their sum. Ward absorbs damage this turn. A pair doubles the sum. A total of seven heals 4. Curse needs two dice and deals half their sum, rounded up, for three turns. Curses stack and tick before the enemy attacks. Reroll selected dice for free once per turn. End turn to roll again.",
    [["back", "Back", back]],
  );
}
function choose(hard) {
  card(
    "Choose a starting relic",
    hard ? "Dread <em>mode</em>" : "Choose <em>your path</em>",
    (hard
      ? "Foes gain 25% health and +4 to +8 damage by floor. Guardians purge curses after every second turn. "
      : "") +
      (s
        ? "Choosing a path replaces the saved descent."
        : "You carry one relic into the crypt. Find more after battles."),
    [
      ...paths.map(([name, desc, id], i) => [
        "path" + i,
        name,
        () => start(i, hard),
        desc,
      ]),
      ["back", "Back", home],
    ],
  );
}
function start(role, hard) {
  s = {
    role,
    hard,
    hp: 44,
    max: 44,
    room: 0,
    gold: 0,
    relics: [paths[role][2]],
    kills: 0,
    turns: 0,
  };
  encounter("hound");
}
function encounter(id) {
  const hp = Math.ceil(
    (foes[id][1] + (boss() ? 0 : floor() * 12)) * (s.hard ? 1.25 : 1),
  );
  Object.assign(s, {
    phase: "fight",
    id,
    enemy: hp,
    total: hp,
    turn: 0,
    curses: [],
    log: "Read the incoming attack. Ward lasts one turn.",
  });
  roll();
}
function face(i) {
  return Math.max(
    i === 0 && has("star") ? 4 : 1,
    1 + Math.floor(Math.random() * 6),
  );
}
function roll() {
  s.dice = Array.from({ length: 4 }, (_, i) => face(i));
  s.ward = has("iron") ? 2 : 0;
  s.rerolls =
    (has("eye") ? 2 : 1) - (s.id === "weaver" && s.turn % 3 === 2 ? 1 : 0);
  pick = [];
  persist();
  battle();
  shake();
}
function shake() {
  tone(195, 0.085, 65, "triangle");
  if (!reduced.matches)
    document
      .querySelectorAll(".die:not(:disabled)")
      .forEach((b, i) =>
        b.animate(
          [
            { transform: "translateY(-10px) rotate(-20deg)" },
            { transform: "translateY(0) rotate(0)" },
          ],
          { duration: 190 + i * 36 },
        ),
      );
}
function intent() {
  const [, , pattern, move] = foes[s.id];
  const phase = s.turn % 3;
  let value =
    pattern[phase] +
    (boss() ? 0 : floor() * 2) +
    (s.hard ? 4 + 2 * floor() : 0);
  const rage = s.id === "dragon" && s.enemy <= s.total / 2;
  if (rage) value += 3;
  let extra = "";
  if (s.id === "mimic") extra = "Hit steals 3 gold";
  if (s.id === "seer") extra = "Hit heals foe 3";
  if (s.id === "warden" && phase === 1) extra = "Breaks 3 ward";
  if (s.id === "weaver" && phase === 1) extra = "Lose a reroll next turn";
  if (rage) extra = "Enraged +3 included";
  const effective = Math.max(0, s.ward - (extra === "Breaks 3 ward" ? 3 : 0));
  const purge = s.hard && boss() && s.turn % 2 === 1;
  if (purge) extra += (extra ? " · " : "") + "Purge after tick";
  return { value, move, extra, purge, damage: Math.max(0, value - effective) };
}
function combo() {
  const v = pick.map((i) => s.dice[i]),
    sum = v.reduce((a, b) => a + b, 0),
    pair = v.length === 2 && v[0] === v[1],
    seven = sum === 7;
  const power = sum * (pair ? 2 : 1);
  return {
    sum,
    pair,
    seven,
    attack: power + (has("ember") ? 2 * v.length : 0),
    guard: power,
    magic: Math.ceil(power / 2) + (has("ink") ? 3 : 0),
  };
}
function battle() {
  picture(s.id);
  if (menu.innerHTML) {
    panel("");
    fit();
    draw();
  }
  const f = foes[s.id],
    a = intent(),
    v = combo(),
    burn = s.curses.reduce((n, c) => n + c.hit, 0);
  $("room").textContent =
    floors[floor()] + "　" + (s.room + 1) + "/9　·　T" + (s.turn + 1);
  $("foe").innerHTML =
    f[0] +
    '<div><i style="width:' +
    (100 * s.enemy) / s.total +
    '%"></i></div><small>' +
    s.enemy +
    " / " +
    s.total +
    " HP" +
    (burn ? "　Curse −" + burn : "") +
    "</small>";
  $("intent").innerHTML =
    "<small>" +
    a.move +
    "　" +
    a.value +
    "</small>" +
    (burn >= s.enemy
      ? "Lethal curse"
      : a.damage
        ? "Incoming −" + a.damage + " HP"
        : "Fully blocked") +
    "<small>" +
    a.extra +
    "</small>";
  $("player").innerHTML =
    "<b>♥ " +
    s.hp +
    "/" +
    s.max +
    "</b><span>Ward " +
    s.ward +
    "</span><span>" +
    s.gold +
    ' gold</span><button id="bag">Relics · ' +
    s.relics.length +
    "</button>";
  $("bag").onclick = bag;
  if (!$("tray").children.length)
    for (let i = 0; i < 4; i++) {
      const b = document.createElement("button");
      b.className = "die";
      b.onclick = () => select(i);
      $("tray").append(b);
    }
  s.dice.forEach((n, i) => {
    const b = $("tray").children[i];
    b.disabled = !n;
    b.setAttribute(
      "aria-label",
      "Die " + (i + 1) + (n ? " rolled " + n : " spent"),
    );
    b.setAttribute("aria-pressed", pick.includes(i));
    b.innerHTML = dieFaces[n]
      .map(
        (k) =>
          '<i style="grid-area:' +
          Math.ceil(k / 3) +
          "/" +
          (((k - 1) % 3) + 1) +
          '"></i>',
      )
      .join("");
  });
  $("hint").textContent = !s.dice.some(Boolean)
    ? "Dice spent • End turn to roll again"
    : !pick.length
      ? "Select 1 or 2 dice • Pairs double • Seven heals 4"
      : v.pair
        ? "Pair ×2" + (has("echo") ? " • Heal 3" : "")
        : v.seven
          ? "Lucky seven • Heal 4" + (has("glass") ? " • Deal 5" : "")
          : pick.length === 2
            ? "Curse ticks before the next 3 attacks."
            : "Add a second die to cast a curse.";
  for (const [id, name] of [
    ["attack", "Strike"],
    ["guard", "Ward"],
    ["magic", "Curse"],
  ]) {
    const ok = pick.length > 0 && (id !== "magic" || pick.length === 2);
    $(id).disabled = !ok;
    $(id).textContent =
      name + (ok ? " " + v[id] + (id === "magic" ? " ×3" : "") : "");
  }
  $("reroll").disabled = !s.rerolls || !pick.length;
  $("reroll").textContent = "Reroll · " + s.rerolls;
  $("log").textContent = s.log;
}
function select(i) {
  if (!s.dice[i]) return;
  if (pick.includes(i)) pick = pick.filter((j) => j !== i);
  else {
    if (pick.length === 2) pick.shift();
    pick.push(i);
  }
  tone(340 + s.dice[i] * 50);
  battle();
}
function flash(msg) {
  const el = $("impact");
  el.textContent = msg;
  el.animate(
    [
      { opacity: 1 },
      { opacity: 0, transform: reduced.matches ? "none" : "translateY(-26px)" },
    ],
    { duration: 690 },
  );
}
function spend(id) {
  if ($(id).disabled || s.phase !== "fight") return;
  if (id === "reroll") {
    for (const i of pick) s.dice[i] = face(i);
    s.rerolls--;
    persist();
    battle();
    shake();
    return;
  }
  const v = combo();
  for (const i of pick) s.dice[i] = 0;
  pick = [];
  if (id === "attack") {
    s.enemy -= v.attack;
    s.log = "Strike dealt " + v.attack + ".";
    flash("−" + v.attack);
    tone(125, 0.22, 44, "triangle");
  }
  if (id === "guard") {
    s.ward += v.guard;
    s.log = "Ward gained " + v.guard + ".";
    flash("+" + v.guard + " ward");
    tone(340, 0.21, 740);
  }
  if (id === "magic") {
    s.curses.push({ hit: v.magic, left: 3 });
    s.log = "Curse added · " + v.magic + " damage for 3 turns.";
    flash("Curse");
    tone(580, 0.34, 120);
  }
  if (v.seven || (v.pair && has("echo"))) {
    s.hp = Math.min(s.max, s.hp + (v.seven ? 4 : 3));
    if (v.seven && has("glass")) s.enemy -= 5;
  }
  if (s.enemy <= 0) return victory();
  persist();
  battle();
}
function endTurn() {
  if (s.phase !== "fight") return;
  const a = intent();
  let burn = 0;
  for (const c of s.curses) {
    burn += c.hit;
    c.left--;
  }
  s.enemy -= burn;
  s.curses = a.purge ? [] : s.curses.filter((c) => c.left);
  s.turns++;
  if (s.enemy <= 0) return victory();
  s.hp = Math.max(0, s.hp - a.damage);
  s.turn++;
  if (a.damage && s.id === "mimic") s.gold = Math.max(0, s.gold - 3);
  if (a.damage && s.id === "seer") s.enemy = Math.min(s.total, s.enemy + 3);
  s.log =
    (burn ? "Curse hit for " + burn + ". " : "") +
    (a.damage
      ? a.move + " dealt " + a.damage + "."
      : "Ward absorbed the attack.");
  if (!s.hp) return finish(false);
  roll();
  flash(a.damage ? "−" + a.damage + " HP" : "Blocked");
}
function pool() {
  return Object.keys(relics)
    .filter((k) => !has(k))
    .map((k) => [Math.random(), k])
    .sort((a, b) => a[0] - b[0])
    .map((v) => v[1]);
}
function obtain(k) {
  s.relics.push(k);
  if (k === "crown") {
    s.max += 12;
    s.hp += 12;
  }
}
function victory() {
  s.kills++;
  s.gold += boss() ? 24 : s.id === "mimic" ? 18 : 12;
  if (has("dregs")) s.hp = Math.min(s.max, s.hp + 5);
  if (s.room === 8) return finish(true);
  tone(392, 0.36, 784);
  s.phase = "reward";
  s.offers = pool().slice(0, 3);
  s.bought = false;
  s.potion = false;
  persist();
  reward();
}
function reward() {
  const title =
    s.room % 3 === 1 ? "The <em>merchant</em>" : "Choose <em>a relic</em>";
  const shop = s.room % 3 === 1;
  let options = [];
  if (!shop || !s.bought)
    options = s.offers.map((k, i) => [
      "item" + i,
      relics[k][0] + (shop ? " · 20 gold" : ""),
      () => {
        if (shop) {
          if (s.gold < 20 || s.bought) return;
          s.gold -= 20;
          s.bought = true;
        }
        obtain(k);
        if (shop) {
          persist();
          reward();
        } else onward();
      },
      relics[k][1],
      shop && s.gold < 20,
    ]);
  if (shop && !s.potion)
    options.push([
      "potion",
      "Potion · 10 gold",
      () => {
        s.gold -= 10;
        s.potion = true;
        s.hp = Math.min(s.max, s.hp + 15);
        persist();
        reward();
      },
      "Recover 15 HP",
      s.gold < 10 || s.hp === s.max,
    ]);
  options.push([
    "next",
    shop ? "Leave shop" : "Rest instead",
    () => {
      if (!shop) s.hp = Math.min(s.max, s.hp + 18);
      onward();
    },
    shop ? "Face the guardian" : "Restore 18 health",
  ]);
  card(
    "Room clear　/　" + s.hp + " HP　/　" + s.gold + " gold",
    title,
    shop
      ? "Buy one relic and a potion, or keep your gold for the next floor."
      : "Choose a permanent benefit for this descent or take time to heal.",
    options,
  );
}
function onward() {
  s.room++;
  if (boss()) return encounter(["warden", "weaver", "dragon"][floor()]);
  s.phase = "route";
  s.routes = ["hound", "seer", "mimic"].filter((id) => id !== s.id).slice(0, 2);
  if (s.room % 3 === 0) s.routes = ["hound", "mimic"];
  persist();
  route();
}
function route() {
  card(
    floors[floor()] + "　/　Room " + (s.room + 1),
    "A fork <em>below</em>",
    "Choose your next encounter. Both passages lead to the floor guardian.",
    s.routes.map((id, i) => [
      "route" + i,
      foes[id][0],
      () => encounter(id),
      id === "mimic"
        ? "18 gold • Steals gold on hit"
        : id === "seer"
          ? "12 gold • Heals on hit"
          : "12 gold • Rising damage",
    ]),
  );
}
function finish(won) {
  const points = s.kills * 100 + s.gold + (won ? s.hp * 3 : 0);
  if (won) record.wins++;
  record.best = Math.max(record.best, points);
  save("crypt.best", record);
  const kills = s.kills;
  s = null;
  persist();
  tone(won ? 330 : 160, 0.6, won ? 1100 : 35);
  card(
    kills + " / 9 cleared　/　" + points + " pts",
    won ? "Vault <em>claimed</em>" : "The crypt <em>takes you</em>",
    (won
      ? "The three crowns are yours. Dread mode is open. "
      : "The next descent brings a new roll. ") +
      "Best score · " +
      record.best,
    [
      ["again", "New descent", () => choose(false)],
      ["title", "Title", home],
    ],
  );
}
function resume() {
  pick = [];
  picture(s.id);
  if (s.phase === "reward") reward();
  else if (s.phase === "route") route();
  else battle();
}
function bag() {
  card(
    paths[s.role][0],
    "Your <em>relics</em>",
    s.relics
      .map((id) => "<b>" + relics[id][0] + "</b> · " + relics[id][1])
      .join("<br>"),
    [["resume", "Return", battle]],
  );
}
function pause() {
  card(
    "Run saved",
    "Paused",
    "Every roll and action is saved on this device.",
    [
      ["resume", "Resume", battle],
      ["rules", "Rules", () => rules(pause)],
      ["title", "Title", home],
    ],
  );
}
for (const id of ["attack", "guard", "magic", "reroll"])
  $(id).onclick = () => spend(id);
$("end").onclick = endTurn;
$("pause").onclick = pause;
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (["Escape", "KeyP"].includes(e.code)) {
    if ($("resume")) $("resume").click();
    else if (!menu.innerHTML) pause();
    return;
  }
  if (menu.innerHTML) return;
  if (/^[1-4]$/.test(e.key)) select(+e.key - 1);
  const id = {
    KeyA: "attack",
    KeyD: "guard",
    KeyC: "magic",
    KeyR: "reroll",
    Enter: "end",
  }[e.code];
  if (
    id &&
    (e.code !== "Enter" ||
      e.target.tagName !== "BUTTON" ||
      e.target.classList.contains("die"))
  ) {
    e.preventDefault();
    $(id).click();
  }
});
addEventListener("resize", () => {
  fit();
  draw();
});
home();
loop(
  (dt) => (fxTime += dt),
  draw,
  () => !reduced.matches && !menu.innerHTML,
);
