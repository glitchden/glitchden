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
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    page.setDefaultTimeout(6500);
    const click = (s) =>
      mobile ? page.locator(s).tap() : page.locator(s).click();
    const open = async (id) => {
      await page.goto(base);
      await click('.game-card[href="games/' + id + '/"]');
      await page.waitForURL("**/games/" + id + "/");
      await click("#start");
    };
    const client = await page.context().newCDPSession(page);
    const hold = async (action, key, cond) => {
      if (mobile) {
        const r = await page
          .locator('[data-action="' + action + '"]')
          .boundingBox();
        await client.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }],
        });
      } else await page.keyboard.down(key);
      await page.waitForFunction(cond);
      if (mobile)
        await client.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      else await page.keyboard.up(key);
    };
    await page.goto(base);
    for (const w of mobile ? [390, 360] : [2400, 1366, 1024]) {
      await page.setViewportSize({
        width: w,
        height: w === 2400 ? 1296 : w === 1366 ? 768 : 844,
      });
      const ok = await page.evaluate(
        () =>
          [".hero h1", ".actions", ".copy p"].every((s) => {
            let r = document.querySelector(s).getBoundingClientRect();
            return Math.abs(r.x + r.width / 2 - innerWidth / 2) < 1;
          }) && document.documentElement.scrollWidth <= innerWidth,
      );
      assert(ok, "hero " + w);
    }
    await page.setViewportSize(
      mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    );
    await open("game-two");
    await hold("right", "ArrowRight", () => p.x > 185);
    await hold("jump", "Space", () => p.jumps === 1);
    await hold("jump", "Space", () => p.jumps === 2);
    await hold("shoot", "KeyJ", () => rays.some((r) => !r.bad));
    await click("#pause");
    assert(await page.isVisible("#resume"));
    await click("#resume");
    await page.evaluate(() => {
      checkpoint = land.find((b) => b.flag);
      p.y = 581;
      step(1 / 120);
      if (p.x !== checkpoint.x + 55 || p.hearts !== 3) throw Error("fall");
      p.hearts = 1;
      harm(true);
      $("retry").click();
      if (p.hearts !== 4 || p.x !== checkpoint.x + 55)
        throw Error("checkpoint");
      p.x = portal;
      p.y = 428;
      step(1 / 120);
      if (menu.innerHTML) throw Error("boss gate");
      boss.hp = 0;
      p.gems = 2;
      step(1 / 120);
      if (menu.innerHTML) throw Error("gem gate");
    });
    await open("hollow-house");
    await click("#enter");
    await hold("left", "ArrowLeft", () => hero.x < 9.6);
    await click("#atlas");
    await page.waitForFunction(() => full);
    const pos = await page.evaluate(() => ({
      x: ((guide.x + guide.s * 10) / W) * canvas.clientWidth,
      y: ((guide.y + guide.s * 11) / H) * canvas.clientHeight,
    }));
    if (mobile) await page.locator("canvas").tap({ position: pos });
    else await page.locator("canvas").click({ position: pos });
    await page.waitForFunction(() => !full && hero.x > 9.9);
    await hold("shoot", "Space", () => flare > 0);
    await page.evaluate(() => {
      begin(1);
      $("enter").click();
      hero = { ...items.find((q) => q.kind === "1") };
      tileEvent();
      if (visits || !noise) throw Error("bell order");
      hero = { ...exit };
      tileEvent();
      if (menu.innerHTML) throw Error("door");
      for (let j = 0; j < 3; j++) {
        hero = { ...ghost };
        grace = stun = 0;
        step(0.008);
      }
      if (!$("retry")) throw Error("loss");
      $("retry").click();
      if (lives !== 3) throw Error("retry");
    });
    await page.goto(base);
    for (const name of ["cosmic", "hell", "neon", "wild", "legends"]) {
      const tile = '.world-tile[data-world="' + name + '"]';
      const dest = await page.locator(tile).getAttribute("href");
      await click(tile);
      await page.waitForSelector(dest + " .is-highlighted");
      assert(page.url().endsWith(dest));
    }
    assert.deepEqual(errors, []);
    console.log(
      mobile ? "touch" : "keyboard",
      "entry, layout, controls, checkpoints, gates, bell, retry OK",
    );
    await page.close();
  }
  for (const id of ["game-two", "hollow-house"]) {
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.log(e.message));
    await page.goto(base + "games/" + id + "/");
    if (id === "game-two")
      console.log(
        "worlds",
        await page.evaluate(() => {
          const results = [];
          for (let i = 0; i < 5; i++) {
            begin(i);
            held.right = held.shoot = true;
            let max = 0,
              falls = 0,
              prev = 0,
              wait = 0;
            for (let k = 0; k < 10000 && !menu.innerHTML; k++) {
              const b = p.ground;
              held.right = !(boss.hp > 0 && p.x > portal - 480);
              if (b && b.high && p.x > b.x + b.w - 18) press.jump = true;
              else if (b && !b.high && b.x !== arena && p.x > b.x + b.w - 22) {
                const next = land.find((v) => !v.high && v.x > b.x);
                press.jump = true;
                if (next.y < b.y - 80 || next.x - b.x - b.w > 155) wait = 22;
              }
              if (wait && --wait === 0) press.jump = true;
              step(1 / 120);
              press.jump = false;
              if (p.x < prev - 50) falls++;
              prev = p.x;
              max = Math.max(max, p.x);
            }
            results.push([
              level,
              Math.floor(max),
              portal,
              p.gems,
              boss.hp,
              falls,
              menu.innerText.substring(0, 28),
            ]);
            if (
              p.gems < 6 ||
              boss.hp > 0 ||
              !menu.innerHTML ||
              !progress.best[i]
            )
              throw Error("clear " + i);
            if ($("fast")) $("fast").click();
          }
          return results;
        }),
      );
    else
      console.log(
        "floors",
        await page.evaluate(() => {
          const results = [];
          begin(2);
          $("enter").click();
          visits = 3;
          hero = { ...exit };
          tileEvent();
          if (!menu.innerText.includes("FORGOTTEN"))
            throw Error("ending without pages");
          for (let i = 0; i < 3; i++) {
            begin(i);
            $("enter").click();
            const objectives = items.filter((a) => "K123F".includes(a.kind));
            const note = items.find((a) => a.kind === "N");
            const targets =
              i === 1
                ? [
                    objectives.find((a) => a.kind === "2"),
                    objectives.find((a) => a.kind === "3"),
                    note,
                    objectives.find((a) => a.kind === "1"),
                    exit,
                  ]
                : [note, ...objectives.reverse(), exit];
            const distances = [];
            for (const q of targets) {
              route = path(hero, q);
              distances.push(route.length);
              for (let k = 0; k < 4000 && route.length; k++) {
                if (gap(ghost, hero) < 2.4 && stun <= 0 && oil >= 32)
                  press.shoot = true;
                step(1 / 120);
                press.shoot = false;
                if ($("read")) $("read").click();
                if (menu.innerHTML) break;
              }
            }
            if (visits !== 3 || lives <= 0 || !menu.innerHTML || !book.notes[i])
              throw Error("floor " + i);
            results.push([
              i,
              lives,
              visits,
              distances,
              menu.innerText.slice(0, 40),
            ]);
          }
          return results;
        }),
      );
    await page.reload();
    assert(
      await page.evaluate(() =>
        alien
          ? progress.best.length === 5
          : book.won && book.notes.every(Boolean),
      ),
    );
    await page.close();
  }
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
