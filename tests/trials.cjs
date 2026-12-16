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
    const input = async (id, key) =>
      mobile ? click("#" + id) : page.keyboard.press(key);
    const pauseTest = async () => {
      await click("#pause");
      await click("#resume");
    };
    const saved = async () => {
      await page.reload();
      assert(await page.evaluate(() => record.best > 0 && record.clears > 0));
    };
    await open("dust-and-lead");
    await click("#ready");
    await input("draw", "Space");
    assert(await page.evaluate(() => hp === 2));
    await page.waitForFunction(() => phase === "go");
    await input("draw", "Space");
    assert(await page.evaluate(() => wins === 1));
    console.log(
      "duels",
      await page.evaluate(() => {
        start();
        $("ready").click();
        for (let j = 0; j < 3; j++) {
          step(5);
          step(2);
          step(1.1);
        }
        if (!$("retry")) throw Error("duel defeat");
        $("retry").click();
        if (hp !== 3) throw Error("retry");
        let n = 0;
        while (n++ < 30 && !$("retry")) {
          if ($("ready")) $("ready").click();
          if ($("rest")) $("cash").click();
          if (phase === "wait") {
            while (phase === "wait") step(0.02);
            step(0.22);
            if (!rival) act("draw");
            else
              for (let i of pattern) {
                step(0.12);
                act(["left", "mid", "right"][i]);
              }
          }
          if (phase === "result") step(1.1);
        }
        return [rival, hp, score, record.clears];
      }),
    );
    await saved();
    await open("bladebound");
    await input("strike", "j");
    assert(await page.evaluate(() => hero.cut > 0));
    await pauseTest();
    console.log(
      "blade",
      await page.evaluate(() => {
        for (let i = 0; i < 4000 && playing; i++) step(0.01);
        if (!$("retry")) throw Error("dojo defeat");
        $("retry").click();
        if (hero.hp !== 6) throw Error("retry");
        let ev = [],
          parries = 0,
          moons = 0,
          dashes = 0;
        start();
        for (let i = 0; i < 18000; i++) {
          if (!playing) {
            ev.push([wave, hero.hp, score]);
            if ($("endless")) {
              $("endless").click();
              if (wave !== 7) throw Error("endless");
              break;
            }
            if (!$("edge")) break;
            $("edge").click();
          }
          let f = foes.find((f) => f.wind > 0 && f.wind < 0.21);
          if (f && f.red && hero.cd <= 0) {
            act("dash");
            dashes++;
          } else if (f && hero.rest <= 0 && hero.cut <= 0) {
            act("parry");
            parries++;
          } else if (hero.focus === 3 && foes.length) {
            act("moon");
            moons++;
          } else if (
            foes.some((f) => Math.abs(f.x - hero.x) < hero.reach) &&
            !foes.some((f) => f.wind > 0)
          )
            act("strike");
          step(0.01);
        }
        if (hero.hp <= 0 || wave !== 7 || !moons || !dashes)
          throw Error("wave");
        return [ev, parries, moons, dashes];
      }),
    );
    await saved();
    await open("sky-siege");
    if (mobile) {
      const box = await page.locator("canvas").boundingBox(),
        cdp = await page.context().newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: box.x + 70, y: box.y + 280 }],
      });
      await page.waitForTimeout(320);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } else {
      await page.keyboard.down("ArrowLeft");
      await page.waitForTimeout(310);
      await page.keyboard.up("ArrowLeft");
    }
    await input("pulse", "Space");
    assert(await page.evaluate(() => p.x < 220 && p.pulse === 1));
    await pauseTest();
    console.log(
      "sky",
      await page.evaluate(() => {
        p.hp = 1;
        p.shield = 0;
        bolts.push({ x: p.x, y: p.y, bad: true, u: 0, v: 0 });
        step(0.01);
        if (!$("retry")) throw Error("flight defeat");
        $("retry").click();
        if (p.hp !== 5) throw Error("retry");
        let ev = [];
        for (let i = 0; i < 40000; i++) {
          if (!playing) {
            ev.push([level, phase, p.hp, score, Math.round(clock)]);
            if (!$("wing")) break;
            $("wing").click();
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
        if (ev.length !== 3 || level !== 2 || phase !== "won")
          throw Error(JSON.stringify(ev));
        return ev;
      }),
    );
    await saved();
    assert.deepEqual(errors, []);
    await page.close();
  }
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
