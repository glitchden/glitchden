const { chromium } = require(process.env.PW_MODULE || "playwright-core"),
  fs = require("fs"),
  path = require("path"),
  assert = require("assert");
const root = path.resolve(process.argv[2]),
  dir = root + "/assets/cinema/";
const server = require("http")
  .createServer((req, res) => {
    let file = root + decodeURI(req.url.split("?")[0]);
    if (file.endsWith("/")) file += "index.html";
    if (!fs.existsSync(file)) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader(
      "Content-Type",
      {
        html: "text/html",
        js: "text/javascript",
        css: "text/css",
        svg: "image/svg+xml",
        webp: "image/webp",
      }[file.split(".").pop()] || "application/octet-stream",
    );
    fs.createReadStream(file).pipe(res);
  })
  .listen(0, "127.0.0.1");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const base =
    process.argv[3] || "http://127.0.0.1:" + server.address().port + "/";
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  page.on("pageerror", (e) => console.log(e.message));
  const run = async (game, fn) => {
    await page.goto(base + "games/" + game + "/");
    console.log(game, JSON.stringify(await page.evaluate(fn)));
  };
  await run("sky-siege", () =>
    ["wing", "engine", "armor"].map((refit) => {
      held.clear();
      start();
      let ev = [];
      for (let i = 0; i < 40000; i++) {
        if (!playing) {
          ev.push([level, phase, p.hp, score, Math.round(clock)]);
          if (!$(refit)) break;
          $(refit).click();
        }
        let f =
          targets.find((a) => a.boss) ||
          targets.filter((a) => a.y < 510).sort((a, b) => b.y - a.y)[0];
        let goal = f ? f.x : 240;
        held.clear();
        if (Math.abs(goal - p.x) > 4) held.add(goal > p.x ? "right" : "left");
        if (
          p.shield <= 0 &&
          bolts.some((b) => b.bad && Math.hypot(b.x - p.x, b.y - p.y) < 26)
        )
          act("pulse");
        step(0.01);
      }
      return [refit, ev];
    }),
  );
  await run("hellfire", () => {
    const fresh = JSON.stringify(s),
      results = [];
    for (let zone of [3, 4])
      for (let w of [0, 2, 8]) {
        Object.assign(s, JSON.parse(fresh), {
          gear: [w, 1, 3, 4, 6, 7, 9, 10],
          items: [w, 1, 3, 4, 6, 7, 9, 10],
          kills: 24,
          cleared: 4,
          ranks: [0, 0, 0, 0, 0],
          skill: w === 0 ? 0 : w === 2 ? 1 : 2,
        });
        s.ranks[s.skill] = 1;
        enter(zone);
        attack = true;
        for (let i = 0; i < 20000 && active && !panel.open; i++) {
          goal = foes.length ? null : world(gate(), center(gate()));
          if (hero.hp < stats().max * 0.55) heal();
          if (skillTime <= 0 && foes.length) cast();
          update(1 / 60);
        }
        results.push([zone, w, s.wave, panel.innerText.slice(0, 54)]);
      }
    return results;
  });
  await run("neon-drift", () =>
    ["idle", "steer", "drift", "boost"].map((m) => {
      let arr = [];
      for (let j = 0; j < 3; j++) {
        garage(j);
        start();
        for (let i = 0; i < 18000 && state !== "finish"; i++) {
          const steer = curve(dist + 8) * 0.45 - x * 0.5 - slide * 0.65;
          down.ArrowRight = m !== "idle" && steer > 0.2;
          down.ArrowLeft = m !== "idle" && steer < -0.2;
          down.Space =
            ["drift", "boost"].includes(m) && Math.abs(curve(dist)) > 0.6;
          down.ShiftLeft =
            m === "boost" && (boost > 30 || (boosting && boost > 1));
          update(1 / 60);
        }
        arr.push([place, time(timer)]);
      }
      return [m, arr];
    }),
  );
  await run("cyber-ward", () =>
    [false, true].map((useEMP) =>
      [0, 5].map((type) => {
        let result = [];
        for (let i = 0; i < 3; i++) {
          prepare(i);
          mode = "game";
          panel("");
          dock();
          const order = [0, 3, 2, 4, 3, 1, 0, 3, 2, 4, 0, 3, 1, 2, 4, 3, 0, 1];
          for (let n = 0; n < 10; n++) {
            if (mode === "perk") menu.querySelector(".prime").click();
            if (mode !== "game") break;
            for (let j = 0; j < 6; j++) {
              let id = type === 5 ? order[towers.length % order.length] : type;
              if (towers.length >= 3) {
                const upgrade = towers.find(
                  (t) =>
                    t.level < 3 &&
                    (t.id === 0 || t.id === 3) &&
                    cost(t) <= credits,
                );
                if (upgrade) {
                  choose(pads.findIndex((p) => !dist(p, upgrade)));
                  document.querySelector('[data-up="0"]').click();
                  continue;
                }
              }
              const options = pads.filter(
                (p) => !towers.some((t) => dist(t, p) < 0.5),
              );
              const score = (p) =>
                route.filter((q) => dist(q, p) < specs[id][4]).length;
              options.sort((a, b) => score(b) - score(a));
              if (!options.length || credits < specs[id][3]) break;
              choose(pads.indexOf(options[0]));
              buy(id);
            }
            $("send").click();
            for (let j = 0; j < 5000 && playing && mode === "game"; j++) {
              if (
                (foes.length >= 6 ||
                  foes.some((f) => f.kind === "boss" && f.d > 4)) &&
                useEMP &&
                emp <= 0
              )
                $("blast").click();
              update(1 / 60);
            }
          }
          result.push([i, wave, lives, towers.length, mode]);
        }
        return [useEMP, type, result];
      }),
    ),
  );
  await run("dungeon-dice", () => {
    let out = [];
    for (let strategy of ["mixed", "attack", "ward", "curse"])
      for (let hard of [false, true])
        for (let role = 0; role < 3; role++) {
          let wins = 0;
          for (let n = 1; n <= (strategy === "mixed" ? 20 : 5); n++) {
            Math.random = seeded(n);
            start(role, hard);
            let turns = 0,
              paths = 0,
              shops = 0;
            while (s && turns++ < 160) {
              if (s.phase === "route") {
                paths++;
                $("route0").click();
                continue;
              }
              if (s.phase === "reward") {
                if ($("potion")) {
                  shops++;
                  if (s.hp < s.max - 5 && !$("potion").disabled)
                    $("potion").click();
                  if ($("item0") && !$("item0").disabled) $("item0").click();
                  $("next").click();
                } else if (s.hp < 22) $("next").click();
                else {
                  const i = s.offers.map((id) =>
                    [
                      "ember",
                      "ink",
                      "iron",
                      "dregs",
                      "crown",
                      "star",
                      "eye",
                      "glass",
                      "echo",
                    ].indexOf(id),
                  );
                  $("item" + i.indexOf(Math.min(...i))).click();
                }
                continue;
              }
              if (s.rerolls && s.dice.includes(1)) {
                select(s.dice.indexOf(1));
                spend("reroll");
                pick = [];
              }
              const ids = [0, 1, 2, 3].sort((a, b) => s.dice[b] - s.dice[a]);
              const a = ids.find((i) =>
                ids.some((j) => j !== i && s.dice[j] === s.dice[i]),
              );
              const first = a ?? ids[0],
                second =
                  ids.find((i) => i !== first && s.dice[i] === s.dice[first]) ??
                  ids[1];
              select(first);
              select(second);
              spend(
                strategy === "curse" ||
                  (strategy === "mixed" && s.turn === 0 && s.enemy > 30)
                  ? "magic"
                  : "attack",
              );
              if (s?.phase !== "fight") continue;
              const rest = ids.filter((i) => s.dice[i]);
              select(rest[0]);
              select(rest[1]);
              spend(
                strategy !== "attack" &&
                  intent().damage >= 4 &&
                  s.enemy > combo().attack
                  ? "guard"
                  : "attack",
              );
              if (s?.phase === "fight") endTurn();
            }
            if (menu.innerText.includes("9 / 9 CLEARED")) wins++;
          }
          out.push([strategy, hard, role, wins]);
        }
    return out;
  });
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
