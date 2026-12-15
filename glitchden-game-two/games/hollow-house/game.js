"use strict";
const floors = [
  {
    name: "The vestibule",
    color: "#c89762",
    task: "Collect the three brass keys. Return to the blue door.",
    story:
      "Your sister left a note on the front step. “When the clock strikes thirteen, the house forgets a name.” Somewhere upstairs, a bell rings.",
    layout: [
      "#####################",
      "#K...#....D....#...K#",
      "#.##.#.##...##.#.##.#",
      "#....C....#....C....#",
      "###.####..#..####.###",
      "#....#....G....#....#",
      "#.##...##...##...##.#",
      "#..N.#...#.#...#....#",
      "#.######.#.#.######.#",
      "#....C...#.#...C....#",
      "#.##.#.......#.#.##.#",
      "#K...#....P....#....#",
      "#####################",
    ],
  },
  {
    name: "The bell gallery",
    color: "#91b8bd",
    task: "Ring the bells in order. Two, three, one. Return to the blue door.",
    story:
      "A lullaby scratched into the piano lid. “Twice for the living, thrice for the dead, once for the child asleep in her bed.” Walk under the matching bells.",
    layout: [
      "#####################",
      "#..3....#...#....N..#",
      "#.#####.#.D.#.#####.#",
      "#.#.....#...#.....#.#",
      "#.#.###..C.C..###.#.#",
      "#...#...##.##...#...#",
      "###...#...G...#...###",
      "#...#.###...###.#...#",
      "#.C.#.....#.....#.C.#",
      "#.#.#####.#.#####.#.#",
      "#.#.....#...#.....#.#",
      "#.2.###...P...###.1.#",
      "#####################",
    ],
  },
  {
    name: "The ash chapel",
    color: "#c38aab",
    task: "Kindle all three braziers. Each flame draws the Wraith. Escape north.",
    story:
      "There is no sky above the chapel. A small voice behind the altar whispers, “Light the fires and remember me.” Find every torn page for a different ending.",
    layout: [
      "#####################",
      "#F....#...D...#....F#",
      "#.###...#####...###.#",
      "#...#.C...G...C.#...#",
      "###.#.###...###.#.###",
      "#...#...#.#.#...#...#",
      "#.#####...F...#####.#",
      "#.....#.#####.#.....#",
      "#.###...#...#...###.#",
      "#...#.C...#...C.#...#",
      "#.#.#####.#.#####.#.#",
      "#N#.......P.......#.#",
      "#####################",
    ],
  },
];
const book = read("manor.1", { open: 0, notes: [], won: false }),
  cells = 40,
  cols = 21,
  rows = 13;
let level = 0,
  f,
  hero,
  ghost,
  items,
  exit,
  start,
  lives,
  oil,
  flare,
  stun,
  noise,
  panic,
  grace,
  focus,
  scene,
  seen,
  target,
  route,
  locked,
  visits,
  elapsed,
  full,
  guide,
  ritual;
const order = "231",
  points = [
    "I heard her humming behind the wallpaper.",
    "The bells are her voice. Her name starts with E.",
    "Elin. Say it when the last fire catches.",
  ];
const index = (x, y) => Math.round(y) * cols + Math.round(x),
  xy = (k) => ({ x: k % cols, y: Math.floor(k / cols) }),
  gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const walk = (x, y) =>
  !!f.layout[Math.round(y)]?.[Math.round(x)] &&
  f.layout[Math.round(y)][Math.round(x)] !== "#";
function path(a, b) {
  const from = index(a.x, a.y),
    end = index(b.x, b.y),
    q = [from],
    prev = { [from]: -1 };
  for (let i = 0; i < q.length; i++) {
    const k = q[i];
    if (k === end) {
      let result = [];
      for (let j = k; j !== from; j = prev[j]) result.unshift(xy(j));
      return result;
    }
    for (const d of [-1, 1, -cols, cols]) {
      const id = k + d,
        u = xy(id);
      if (prev[id] === undefined && walk(u.x, u.y)) {
        q.push(id);
        prev[id] = k;
      }
    }
  }
  return [];
}
function setup(i) {
  level = i;
  f = floors[i];
  items = [];
  seen = new Set();
  lives = 3;
  oil = 100;
  flare = stun = noise = panic = elapsed = ritual = 0;
  grace = 3;
  visits = 0;
  locked = false;
  full = false;
  route = [];
  guide = null;
  f.layout.forEach((row, y) =>
    [...row].forEach((kind, x) => {
      const u = { x, y, kind };
      if (kind === "P") start = u;
      if (kind === "G") ghost = { ...u, aim: null };
      if (kind === "D") exit = u;
      if ("K123FCN".includes(kind)) items.push(u);
    }),
  );
  hero = { ...start };
  focus = { ...ghost };
  target = items.find((a) => "K123F".includes(a.kind));
  backdrop();
}
function instructions() {
  return (
    f.task +
    " Walk or tap the floor. Hold Run to sprint. Flare stuns a nearby Wraith. Candles refill your lantern. Tap Map to plan."
  );
}
function home() {
  setup(book.open);
  full = true;
  draw();
  card(
    "A story in three floors",
    "Hollow<br><em>House</em>",
    "Your sister has vanished inside a manor that feeds on memories. Follow her pages. Keep your lantern close.",
    [
      [
        "start",
        book.open ? "Continue" : "Enter the house",
        () => begin(book.open),
      ],
      ["maps", "Chapters", chapters],
    ],
  );
}
function chapters() {
  card(
    "The manor",
    "Chapters",
    "Pages recovered　" + book.notes.filter(Boolean).length + " / 3",
    floors
      .slice(0, book.open + 1)
      .map((v, i) => [
        "floor" + i,
        v.name + (book.notes[i] ? " ✓" : ""),
        () => begin(i),
      ])
      .concat([["home", "Back", home]]),
  );
}
function begin(i) {
  setup(i);
  draw();
  card(
    "Floor 0" + (i + 1) + "　 /　 " + f.name,
    i === 0
      ? "Lost <em>keys</em>"
      : i === 1
        ? "The <em>lullaby</em>"
        : "Cold <em>fire</em>",
    f.story + " " + f.task,
    [
      [
        "enter",
        "Explore",
        () => {
          play();
          toast("Walk or tap • Flare repels the Wraith", 3);
        },
      ],
      [
        "help",
        "How to play",
        () =>
          card(
            f.name,
            "Lantern <em>rules</em>",
            instructions() +
              " Sprinting makes noise. Hide near candles. The map pauses time.",
            [["back", "Back", () => begin(i)]],
          ),
      ],
    ],
  );
}
function clear() {
  tone(360, 0.6, 970);
  if (level < 2) {
    book.open = Math.max(book.open, level + 1);
    save("manor.1", book);
    card(
      "Floor cleared",
      "Door <em>unsealed</em>",
      "The Wraith slips through the ceiling. A staircase unfolds in the dark.",
      [
        ["next", "Climb the stairs", () => begin(level + 1)],
        ["maps", "Chapters", chapters],
      ],
    );
  } else {
    const good = book.notes.filter(Boolean).length === 3;
    book.won = true;
    save("manor.1", book);
    card(
      good ? "Ending II · Remembered" : "Ending I · Forgotten",
      good ? "Two <em>shadows</em>" : "One <em>shadow</em>",
      good
        ? "You call out Elin’s name. The Wraith takes your hand. Two pairs of muddy shoes cross the threshold into morning."
        : "At dawn, the door opens. You walk out alone, clutching a photograph of someone you no longer recognise. Find a page on every floor to save her.",
      [
        ["maps", "Chapters", chapters],
        ["home", "Title", home],
      ],
    );
  }
}
function march(w, next, s) {
  if (!next) return false;
  const r = gap(w, next);
  if (r <= s) {
    w.x = next.x;
    w.y = next.y;
    return true;
  }
  w.x += ((next.x - w.x) * s) / r;
  w.y += ((next.y - w.y) * s) / r;
  return false;
}
function canSee(a, b) {
  const n = Math.ceil(gap(a, b) * 5);
  for (let i = 1; i < n; i++)
    if (!walk(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n))
      return false;
  return true;
}
function tileEvent() {
  const u = items.find((a) => gap(a, hero) < 0.39);
  if (gap(hero, exit) < 0.4) {
    if (visits === 3) {
      clear();
      return;
    }
    toast("Sealed • " + (3 - visits) + " remaining", 0.7);
  }
  if (!u) {
    locked = false;
    return;
  }
  if (u.kind === "C") {
    oil = 100;
    return;
  }
  if (locked === u || u.done) return;
  locked = u;
  if (u.kind === "N") {
    u.done = true;
    book.notes[level] = true;
    save("manor.1", book);
    tone(580, 0.25, 880);
    card(
      "Torn page　 /　 " + book.notes.filter(Boolean).length + " of 3",
      "A <em>memory</em>",
      points[level],
      [["read", "Keep the page", play]],
    );
    return;
  }
  if (level === 1 && u.kind !== order[visits]) {
    for (const a of items) if ("123".includes(a.kind)) a.done = false;
    visits = 0;
    noise = 4;
    tone(155, 0.45, 62);
    toast("Wrong bell • Two, three, one");
    return;
  }
  u.done = true;
  visits++;
  tone(345 + visits * 100, 0.4, 670 + visits * 90);
  oil = Math.min(100, oil + 18);
  if (level === 2) {
    noise = 5;
    ritual = 2;
  }
  toast(
    visits === 3
      ? "Door unsealed • Head north"
      : level === 1
        ? "Next bell · " + order[visits]
        : level === 2
          ? "The Wraith heard you!"
          : "Brass key recovered",
    1.7,
  );
}
function step(dt) {
  if (full) return;
  elapsed += dt;
  flare -= dt;
  noise -= dt;
  grace -= dt;
  stun -= dt;
  ritual -= dt;
  const dx = Number(!!held.right) - Number(!!held.left),
    dy = Number(!!held.down) - Number(!!held.up);
  const fast = held.dash && oil > 2 && (dx || dy || route.length);
  if (fast) {
    noise = 2;
    oil -= dt * 11;
  } else oil = Math.min(100, oil + dt * 3.2);
  const d = (fast ? 5.1 : 3.25) * dt;
  if (dx || dy) {
    route = [];
    const norm = Math.hypot(dx, dy);
    if (
      walk(hero.x + dx * (0.26 + d), hero.y - 0.24) &&
      walk(hero.x + dx * (0.26 + d), hero.y + 0.24)
    )
      hero.x += (dx * d) / norm;
    if (
      walk(hero.x - 0.24, hero.y + dy * (0.26 + d)) &&
      walk(hero.x + 0.24, hero.y + dy * (0.26 + d))
    )
      hero.y += (dy * d) / norm;
  } else if (march(hero, route[0], d)) route.shift();
  if (press.shoot) {
    if (oil >= 32) {
      oil -= 32;
      flare = 0.65;
      tone(580, 0.37, 95);
      if (gap(ghost, hero) < 5.5) {
        stun = 3.1;
        noise = 0;
        toast("Wraith stunned", 1.1);
      }
    } else toast("Need 32 light • Find a candle", 1.1);
  }
  tileEvent();
  if (menu.innerHTML) return;
  const safe = items.some((a) => a.kind === "C" && gap(hero, a) < 0.6);
  const distance = gap(ghost, hero);
  const hunt =
    !safe &&
    grace <= 0 &&
    (noise > 0 || distance < 2.5 || (distance < 7 && canSee(ghost, hero)));
  if (hunt) {
    if (panic <= 0) tone(109, 0.6, 42, "triangle", 0.09);
    target = { x: Math.round(hero.x), y: Math.round(hero.y) };
    panic = 2.2;
  } else panic = Math.max(0, panic - dt);
  if (stun <= 0) {
    if (!ghost.aim) {
      if (gap(ghost, target) < 0.1) {
        const goals = items.filter((a) => "K123F".includes(a.kind));
        ghost.count = ((ghost.count ?? 0) + 1) % goals.length;
        target = goals[ghost.count];
        if (gap(ghost, target) < 0.1) target = start;
      }
      ghost.aim = path(ghost, target)[0];
    }
    if (
      march(
        ghost,
        ghost.aim,
        (panic > 0 ? 2.65 + level * 0.25 : 1.37 + level * 0.22) * dt,
      )
    )
      ghost.aim = null;
    if (!safe && grace <= 0 && gap(ghost, hero) < 0.58) {
      lives--;
      tone(144, 0.5, 29, "triangle");
      grace = 4;
      hero = { ...start };
      ghost = { ...focus };
      route = [];
      oil = 100;
      noise = panic = 0;
      toast("Back at the entrance • Items kept");
      if (!lives)
        card(
          "The lantern goes out",
          "Taken <em>by night</em>",
          "The manor resets this floor. Your pages and unlocked chapters are safe.",
          [
            ["retry", "Retry floor", () => begin(level)],
            ["maps", "Chapters", chapters],
          ],
        );
    }
  }
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 4; i++)
      if (i * i + j * j <= 15) seen.add(index(hero.x + i, hero.y + j));
}

$("pause").insertAdjacentHTML("beforebegin", '<button id="atlas">Map</button>');
function toggle() {
  if (menu.innerHTML) return;
  full = !full;
  resetInput();
  toast(
    full ? "Paused • Tap a destination or press M" : f.task,
    full ? 10000 : 2,
  );
  draw();
}
$("atlas").onclick = toggle;
addEventListener("keydown", (e) => {
  if (e.code === "KeyM" && !e.repeat) toggle();
});
canvas.onpointerdown = (e) => {
  if (!guide || menu.innerHTML) return;
  const r = canvas.getBoundingClientRect(),
    a = {
      x: Math.round((((e.clientX - r.left) * W) / r.width - guide.x) / guide.s),
      y: Math.round((((e.clientY - r.top) * H) / r.height - guide.y) / guide.s),
    };
  if (!walk(a.x, a.y)) return;
  route = [{ x: Math.round(hero.x), y: Math.round(hero.y) }, ...path(hero, a)];
  full = false;
  toast("");
};

function backdrop() {
  scene = document.createElement("canvas");
  scene.width = cols * 40;
  scene.height = rows * 40;
  const c = scene.getContext("2d"),
    rnd = seeded(524 + level);
  function fill(x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  fill(0, 0, 840, 520, "#090912");
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const a = x * 40,
        b = y * 40;
      if (!walk(x, y)) continue;
      fill(a, b, 40, 40, "#191421");
      for (let k = 0; k < 5; k++) {
        fill(a, b + k * 8, 39, 7, ["#4c3640", "#2d3541", "#433046"][level]);
        fill(a, b + k * 8, 39, 1, "#c4977726");
        fill(a + rnd() * 20, b + k * 8 + 3, 18, 1, "#1a192328");
        fill(a + 2, b + k * 8 + 2, 1, 1, "#ffdd9855");
      }
      if (x === 10 || y === 6) {
        fill(a, b, 40, 40, ["#753643", "#25455a", "#602d4d"][level]);
        for (let j of [3, 36]) {
          if (x === 10) fill(a + j, b, 1, 40, f.color + "99");
          else fill(a, b + j, 40, 1, f.color + "99");
        }
        c.save();
        c.translate(a + 20, b + 20);
        c.rotate(0.785);
        c.strokeStyle = f.color + "66";
        c.strokeRect(-7, -7, 14, 14);
        c.restore();
      }
      if (!walk(x - 1, y)) fill(a, b, 7, 40, "#100e19a6");
      if (!walk(x, y - 1)) fill(a, b, 40, 9, "#1008179c");
    }
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (walk(x, y)) continue;
      const a = x * 40,
        b = y * 40;
      fill(a, b, 40, 40, "#10121f");
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 2; k++) {
          fill(
            a + 20 * k,
            b + j * 10,
            19,
            9,
            rnd() > 0.4 ? "#202334" : "#1a1d2b",
          );
          fill(a + 20 * k, b + j * 10, 18, 1, "#363649");
        }
      if (!walk(x, y + 1)) continue;
      fill(a, b + 9, 40, 32, "#110f1c");
      fill(a, b + 9, 40, 3, "#555163");
      fill(a, b + 14, 40, 23, "#252335");
      const decor = (x + y + level) % 4;
      if (decor === 0) {
        fill(a + 7, b + 12, 26, 25, "#885b43");
        fill(a + 9, b + 14, 22, 21, "#151423");
        fill(a + 17, b + 17, 8, 10, "#968078");
        fill(a + 13, b + 27, 16, 8, "#544152");
        fill(a + 18, b + 21, 2, 2, "#fff3cf");
        fill(a + 22, b + 21, 2, 2, "#fff3cf");
      } else if (decor === 1) {
        for (let k = 0; k < 7; k++) {
          const h = 10 + Math.floor(rnd() * 10);
          fill(
            a + 3 + k * 5,
            b + 34 - h,
            4,
            h,
            ["#693948", "#907555", "#3a6263"][k % 3],
          );
          fill(a + 3 + k * 5, b + 30, 4, 1, "#b89159");
        }
        fill(a, b + 34, 40, 3, "#6c4140");
      } else if (decor === 2) {
        fill(a + 10, b + 12, 20, 24, "#111222");
        fill(a + 12, b + 13, 16, 21, "#48618a");
        fill(a + 19, b + 13, 2, 21, "#141627");
        fill(a + 12, b + 22, 16, 2, "#141627");
        c.fillStyle = "#91c6ff19";
        c.beginPath();
        c.moveTo(a + 12, b + 34);
        c.lineTo(a + 28, b + 34);
        c.lineTo(a + 56, b + 78);
        c.lineTo(a + 23, b + 78);
        c.fill();
      } else {
        fill(a + 7, b + 13, 26, 24, "#19192b");
        fill(a + 9, b + 16, 22, 17, "#332b3b");
      }
    }
}
function draw() {
  if (!scene) return;
  rect(0, 0, W, H, "#090a12");
  const s = full
      ? Math.min((W - 12) / cols, (H - 82) / rows)
      : Math.min(W / 10.6, (H - 70) / 12.5, 49),
    margin = full ? 0 : Math.max(0, (cols * s - W) / 2);
  const x =
      (W - (cols - 1) * s) / 2 + clamp((10 - hero.x) * s, -margin, margin),
    y = (H - (rows - 1) * s) / 2;
  guide = { x, y, s };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 40, s / 40);
  ctx.drawImage(scene, -20, -20);
  const hx = hero.x * 40,
    hy = hero.y * 40,
    gx = ghost.x * 40,
    gy = ghost.y * 40;
  const clock = reduced.matches ? 0 : elapsed;
  if (!full) {
    const dark = ctx.createRadialGradient(
      hx,
      hy,
      16,
      hx,
      hy,
      flare > 0 ? 300 : 118 + oil * 0.45,
    );
    dark.addColorStop(0, "#11081905");
    dark.addColorStop(0.65, "#0709182c");
    dark.addColorStop(1, "#06091b9b");
    rect(-20, -20, 840, 520, dark);
    for (let j = 0; j < 34; j++)
      oval(
        ((j * 61 + clock * 11) % 900) - 45,
        (j * 73) % 495,
        68,
        6,
        "#b0caff09",
      );
  } else
    for (let j = 0; j < 13; j++)
      for (let i = 0; i < 21; i++)
        if (!seen.has(index(i, j)))
          rect(i * 40 - 20, j * 40 - 20, 40, 40, "#07072142");
  for (const q of route) oval(q.x * 40, q.y * 40, 3, 3, "#ffe9b5aa");
  const ex = exit.x * 40,
    ey = exit.y * 40;
  glow(ex, ey, 55, "#45dffa90");
  rect(ex - 16, ey - 21, 32, 38, "#5992b2");
  rect(ex - 13, ey - 18, 26, 35, visits === 3 ? "#abffef" : "#132842");
  textAt(visits === 3 ? "↑" : 3 - visits, ex, ey + 6, "#b9f4ff", 18);
  for (const a of items) {
    const u = a.x * 40,
      v = a.y * 40 + Math.sin(clock * 3 + a.x) * 1.5;
    if (a.kind === "C" || a.kind === "F") {
      const lit = a.kind === "C" || a.done;
      if (lit)
        glow(
          u,
          v,
          68 + Math.sin(clock * 5) * 5,
          a.done ? "#ff705bc4" : "#ffb452a8",
        );
      if (a.kind === "C") {
        rect(u - 7, v + 8, 14, 4, "#956142");
        rect(u - 3, v - 5, 6, 14, "#ffdf98");
      } else {
        poly("#c7906a", u - 14, v, u + 14, v, u + 7, v + 11, u - 7, v + 11);
        rect(u - 10, v + 11, 20, 4, "#532e41");
      }
      if (lit) {
        oval(u, v - 9, 5, 8, "#ff9936");
        oval(u, v - 8, 3, 5, "#fff6ac");
      } else textAt("✦", u, v - 5, "#ffb68c", 20);
      continue;
    }
    if (a.done) continue;
    glow(u, v, 32, "#ffc15988");
    if (a.kind === "K") {
      oval(u - 6, v - 5, 9, 9, "#ffe38a");
      oval(u - 6, v - 5, 5, 5, "#4a2e2a");
      line("#ffda6b", 5, u, v, u + 12, v + 12);
      line("#ffda6b", 4, u + 6, v + 6, u + 3, v + 10);
    } else if (a.kind === "N") {
      rect(u - 8, v - 11, 16, 22, "#fff2cf");
      for (let j = -6; j < 8; j += 5) rect(u - 6, v + j, 11, 2, "#8c694a");
    } else {
      poly(
        "#ffd988",
        u - 13,
        v + 11,
        u - 9,
        v - 10,
        u,
        v - 16,
        u + 9,
        v - 10,
        u + 13,
        v + 11,
      );
      oval(u, v + 13, 4, 3, "#ffd063");
      textAt(a.kind, u, v + 6, "#45232b", 18);
    }
  }
  if (ritual > 0 && !reduced.matches) rect(-20, -20, 840, 520, "#cd2c4212");
  if (gap(ghost, hero) < 6.7 || full || panic > 0) {
    const c = stun > 0 ? "#8bfff0" : panic > 0 ? "#ff4a70" : "#c1adff";
    glow(gx, gy, 54, c + "77");
    ctx.save();
    ctx.translate(gx, gy + Math.sin(clock * 4) * 3);
    for (let j = -4; j <= 4; j++)
      poly(
        c + "ac",
        j * 3,
        -7,
        j * 3 + Math.sin(j + clock * 4) * 6,
        18 + Math.sin(clock * 3 + j) * 6,
        j * 3 + 5,
        -2,
      );
    oval(0, -9, 14, 15, c);
    oval(0, -7, 10, 12, "#141026");
    for (let j of [-1, 1]) oval(j * 4, -9, 2, 3, "#fff");
    ctx.restore();
  }
  ctx.save();
  ctx.translate(hx, hy);
  oval(0, 12, 15, 6, "#10091e99");
  if (grace > 0) oval(0, 0, 19, 19, "#cffaff45");
  poly("#c75448", -14, 12, -7, -9, 7, -9, 14, 12);
  rect(-7, -4, 14, 14, "#692f37");
  oval(0, -10, 12, 13, "#b94c44");
  oval(0, -8, 9, 9, "#271d31");
  rect(-5, -10, 2, 3, "white");
  rect(3, -10, 2, 3, "white");
  glow(13, 3, 44, "#ffd986a6");
  rect(9, -3, 9, 14, "#ca9155");
  rect(11, -1, 5, 10, "#fff0ab");
  if (flare > 0) {
    ctx.strokeStyle = "#ffeca8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 210 * (1 - flare / 0.65), 0, tau);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  $("title").textContent = f.name + " · " + visits + "/3";
  $("stats").textContent =
    "♥ " + lives + "　Light " + Math.floor(oil) + (panic > 0 ? "　HUNT" : "");
  if (ttl <= 0)
    $("tip").textContent = full
      ? "Map paused • Tap a destination or press M"
      : visits === 3
        ? "Escape through the blue door"
        : level === 0
          ? "Find the brass keys"
          : level === 1
            ? "Bells • 2 → 3 → 1"
            : "Light the braziers";
}
run();
