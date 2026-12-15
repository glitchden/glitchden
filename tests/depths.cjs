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
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: mobile ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(7000);
    let errors = [];
    page.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const click = (s) => (mobile ? page.tap(s) : page.click(s));
    const open = async (id) => {
      await page.goto(base);
      await click('.game-card[href="games/' + id + '/"]');
      await page.waitForURL("**/games/" + id + "/");
      await click("#start");
    };
    await open("dungeon-dice");
    await click("#path0");
    if (mobile) {
      await click(".die:nth-child(1)");
      await click("#reroll");
      await click("#guard");
    } else {
      await page.keyboard.press("1");
      await page.keyboard.press("r");
      await page.keyboard.press("d");
    }
    assert(
      await page.evaluate(() => s.ward >= 3 && !s.dice[0] && s.rerolls === 0),
    );
    await click(".die:nth-child(2)");
    await click(".die:nth-child(3)");
    await click("#magic");
    await click("#end");
    const snapshot = await page.evaluate(() => JSON.stringify(s));
    await page.reload();
    await click("#continue");
    assert.equal(snapshot, await page.evaluate(() => JSON.stringify(s)));
    await click("#pause");
    await click("#resume");
    console.log(
      "dice",
      mobile,
      await page.evaluate(() => {
        function check(ok, msg) {
          if (!ok) throw Error(msg);
        }
        const random = Math.random;
        Math.random = seeded(928);
        start(0, false);
        s.hp = 21;
        s.dice = [3, 4, 4, 4];
        select(0);
        select(1);
        spend("guard");
        check(s.ward === 9 && s.hp === 25, "seven");
        select(2);
        select(3);
        spend("attack");
        check(s.enemy === 7, "pair");
        endTurn();
        check(s.hp === 25 && s.ward === 2, "blocked");
        s.hp = 1;
        endTurn();
        check(!s && $("again"), "lost");
        const runs = [];
        for (let role = 0; role < 3; role++) {
          start(role, false);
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
            spend(s.turn === 0 && s.enemy > 30 ? "magic" : "attack");
            if (s?.phase !== "fight") continue;
            const rest = ids.filter((i) => s.dice[i]);
            select(rest[0]);
            select(rest[1]);
            spend(
              intent().damage >= 4 && s.enemy > combo().attack
                ? "guard"
                : "attack",
            );
            if (s?.phase === "fight") endTurn();
          }
          check(
            !s &&
              menu.innerText.includes("9 / 9 CLEARED") &&
              shops === 3 &&
              paths === 5,
            "campaign",
          );
          runs.push([role, turns, paths, shops, menu.innerText.slice(0, 37)]);
        }
        home();
        check(!!$("hard"), "Dread unlock");
        $("hard").click();
        $("path0").click();
        check(s.hard && s.total > 23, "dread HP");
        Math.random = random;
        return runs;
      }),
    );
    await open("abyssal");
    await click("#site0");
    await click("#dive");
    if (mobile) {
      const client = await page.context().newCDPSession(page);
      const b = await page.locator("#stick").boundingBox();
      await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: b.x + 55, y: b.y + 95 }],
      });
      await page.waitForFunction(() => bag >= 1);
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await click("#ping");
      await click("#burst");
    } else {
      await page.keyboard.down("ArrowDown");
      await page.waitForFunction(() => bag >= 1);
      await page.keyboard.up("ArrowDown");
      await page.keyboard.press("Space");
      await page.keyboard.press("Shift");
    }
    assert(await page.evaluate(() => sonar > 0 && burst > 0));
    await click("#pause");
    let a = await page.evaluate(() => air);
    await page.waitForTimeout(130);
    assert.equal(a, await page.evaluate(() => air));
    await click("#resume");
    console.log(
      "sea",
      mobile,
      await page.evaluate(() => {
        function check(ok, msg) {
          if (!ok) throw Error(msg);
        }
        begin(0);
        air = 0.001;
        step(0.01);
        check(state === "report" && !data.bank, "air");
        $("retry").click();
        p = { ...p, ...dock };
        step(0.01);
        check(state === "dive", "early return");
        health = 1;
        hit();
        step(0.01);
        check(state === "report", "breach");
        begin(1);
        air = 13;
        health = 2;
        const station = objects.find((o) => o.kind === "air");
        p.x = station.x;
        p.y = station.y;
        step(0.01);
        check(air === capacity() && health === 3 && station.taken, "refill");
        const dives = [];
        for (let i = 0; i < 3; i++) {
          begin(i);
          let stunned = 0,
            refills = 0;
          for (let n = 0; n < 13000 && state === "dive"; n++) {
            const q = target(),
              len = dist(p, q) || 1;
            axis.x = (q.x - p.x) / len;
            axis.y = (q.y - p.y) / len;
            if (q.kind === "seal" && len < 43) {
              axis.x = axis.y = 0;
              if (i === 1 && sonar <= 0) ping();
            }
            if (
              fish.some((f) => f.stun <= 0 && dist(f, p) < 124) &&
              sonar <= 0
            ) {
              ping();
              stunned++;
            }
            const tank = air;
            step(0.01);
            if (air > tank) refills++;
          }
          check(
            data.cleared[i] &&
              state === "report" &&
              artifact &&
              bag >= 4 &&
              !remaining(),
            "dive completion",
          );
          dives.push([
            i,
            bag,
            health,
            Math.floor(air),
            stunned,
            refills,
            data.bank,
            state,
            artifact,
          ]);
        }
        return dives;
      }),
    );
    await page.reload();
    assert(
      await page.evaluate(
        () =>
          data.bank === 14 && data.open === 2 && data.cleared.every(Boolean),
      ),
    );
    await click("#shop");
    await click("#gear0");
    await page.reload();
    assert(
      await page.evaluate(
        () => data.bank === 10 && capacity() === 73 && data.rank[0] === 1,
      ),
    );
    console.log("workshop reload OK");
    assert.deepEqual(errors, []);
    await page.close();
  }
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
