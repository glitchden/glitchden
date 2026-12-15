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
        : { width: 1366, height: 820 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const click = (s) =>
      mobile ? page.locator(s).tap() : page.locator(s).click();
    const open = async (id) => {
      await page.goto(base);
      await click('.game-card[href="games/' + id + '/"]');
      await page.waitForURL("**/games/" + id + "/");
    };
    await page.addInitScript(() => {
      window.nAudio = 0;
      window.AudioContext = class extends AudioContext {
        constructor(...args) {
          super(...args);
          window.nAudio++;
        }
      };
    });
    await page.goto(base);
    await click('.world-tile[data-world="neon"]');
    assert(
      await page.evaluate(
        () => !nAudio && !document.querySelector("audio,video"),
      ),
    );
    await open("hellfire");
    await click("#start");
    await page.waitForFunction(() => audio?.state === "running");
    await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
    await page.waitForFunction(() => audio.state === "suspended");
    await click("#strike");
    await page.waitForFunction(() => audio.state === "running");
    await page.goBack();
    assert(
      await page.evaluate(
        () => !nAudio && !document.querySelector("audio,video"),
      ),
    );
    await open("neon-drift");
    await click("#go");
    await page.waitForFunction(() => speed > 5);
    if (mobile) {
      await click('[data-key="ArrowLeft"]');
      const box = await page.locator('[data-key="ArrowRight"]').boundingBox();
      const client = await page.context().newCDPSession(page);
      await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: box.x + 10, y: box.y + 10 }],
      });
      await page.waitForFunction(() => x > 0.2);
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } else {
      await page.keyboard.down("ArrowRight");
      await page.waitForFunction(() => x > 0.2);
      await page.keyboard.up("ArrowRight");
    }
    await click("#pause");
    let paused = await page.evaluate(() => dist);
    await page.waitForTimeout(100);
    assert.equal(paused, await page.evaluate(() => dist));
    await click("#again");
    console.log("audio and steering OK", mobile);
    console.log(
      "assisted race",
      await page.evaluate(() => {
        let runs = [];
        for (let i = 0; i < 3; i++) {
          garage(i);
          start();
          let drifting = false,
            boosted = false;
          for (let k = 0; k < 9500 && state !== "finish"; k++) {
            const steer = curve(dist + 8) * 0.45 - x * 0.5 - slide * 0.65;
            down.ArrowRight = steer > 0.2;
            down.ArrowLeft = steer < -0.2;
            down.Space = Math.abs(curve(dist)) > 0.6;
            down.ShiftLeft = boost > 30 || (boosting && boost > 1);
            update(1 / 60);
            if (drift) drifting = true;
            if (boosting) boosted = true;
          }
          if (state !== "finish" || !drifting || !boosted || !records[i])
            throw Error("race incomplete " + i);
          runs.push([place, time(timer)]);
        }
        return runs;
      }),
    );
    await page.reload();
    assert(await page.evaluate(() => Object.keys(records).length === 3));
    await open("cyber-ward");
    await click("#deploy");
    const pt = await page.evaluate(() => {
      let p = pads.find((p) => p.x === 2 && p.y === 3);
      const r = canvas.getBoundingClientRect();
      return {
        x: ((ox + p.x * unit) * r.width) / canvas.width,
        y: ((oy + p.y * unit) * r.height) / canvas.height,
      };
    });
    if (mobile) await page.locator("canvas").tap({ position: pt });
    else await page.locator("canvas").click({ position: pt });
    await click('[data-buy="0"]');
    await click('[data-up="0"]');
    await click("#aim");
    await click("#send");
    await page.waitForFunction(() => foes.length > 0);
    await click("#blast");
    assert(await page.evaluate(() => emp > 0));
    await click("#speed");
    await click("#pause");
    await click("#resume");
    const snap = () =>
      page.evaluate(() => [
        credits,
        lives,
        wave,
        towers[0].aim,
        towers[0].level,
      ]);
    await page.evaluate(() => {
      for (let i = 0; i < 3200 && playing; i++) update(1 / 60);
    });
    const before = await snap();
    await page.reload();
    await click("#saved");
    assert.deepEqual(await snap(), before);
    console.log("checkpoint", before);
    console.log(
      "campaign",
      await page.evaluate(() => {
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
              let id = order[towers.length % order.length];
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
              if (credits < specs[id][3]) break;
              choose(pads.indexOf(options[0]));
              buy(id);
            }
            $("send").click();
            for (let j = 0; j < 5000 && playing && mode === "game"; j++) {
              if (
                (foes.length >= 6 ||
                  foes.some((f) => f.kind === "boss" && f.d > 4)) &&
                emp <= 0
              )
                $("blast").click();
              update(1 / 60);
            }
          }
          result.push([i, wave, lives, towers.length, mode]);
          if (lives > 0 && mode === "end") {
            $("restart").click();
            $("send").click();
            if (wave !== 11) throw Error("endless");
          }
        }
        if (result.some((r) => r[1] !== 10 || r[2] <= 0 || r[4] !== "end"))
          throw Error(JSON.stringify(result));
        return result;
      }),
    );
    await page.evaluate(() => {
      for (let i = 0; i < 5; i++)
        for (let b = 0; b < 2; b++) {
          prepare(0);
          mode = "game";
          panel("");
          credits = 700;
          choose(3);
          buy(i);
          document.querySelector('[data-up="0"]').click();
          document.querySelector('[data-up="' + b + '"]').click();
          const t = tower();
          if (t.branch !== b || t.level !== 3) throw Error("upgrade");
          spawn("guard", 2);
          spawn("boss", 2.1);
          for (const f of foes) {
            f.x = t.x + 0.3;
            f.y = t.y;
          }
          fire(t);
          if (!foes.some((f) => f.hp < f.max)) throw Error("damage");
          const balance = credits + Math.floor(t.spent * 0.75);
          $("sell").click();
          if (credits !== balance || towers.length) throw Error("sell");
        }
      prepare(0);
      mode = "game";
      lives = 1;
      playing = true;
      spawn("runner", route.length - 1.61);
      step(0.05);
      if (mode !== "end") throw Error("loss");
      $("restart").click();
      if (mode !== "game" || wave !== 0 || lives !== 20) throw Error("retry");
    });
    console.log("branches, sale, loss/retry OK");
    assert.deepEqual(errors, []);
    await page.close();
  }
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
