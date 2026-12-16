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
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    page.setDefaultTimeout(6500);
    const open = async (k) => {
      await page.goto(base);
      await page.locator('.game-card[href="games/' + k + '/"]').click();
      await page.waitForURL("**/games/" + k + "/");
    };
    const check = async (fn) => {
      let ok = await page.evaluate(fn);
      assert(ok, fn.toString());
    };
    await open("hellfire");
    await page.click("#start");
    await page.keyboard.press("Space");
    await page.keyboard.down("p");
    await page.keyboard.down("p");
    await check(() => panel.open);
    await page.keyboard.up("p");
    await page.keyboard.press("p");
    await check(() => !panel.open);
    await page.keyboard.press("i");
    await page.keyboard.press("p");
    await check(() => panel.open);
    await open("game-two");
    await check(() => {
      begin(0);
      finish();
      $("maps").click();
      $("claim0").click();
      $("shell").click();
      return !$("claim0") && progress.perks[0] === "shell";
    });
    await page.reload();
    await check(() => {
      begin(1);
      return shield === 1;
    });
    await open("hollow-house");
    await check(() => {
      begin(0);
      play();
      toggle();
      pause();
      if ($("resume").textContent !== "Return to map") return false;
      $("resume").click();
      if (!full) return false;
      toggle();
      let time = elapsed;
      step(0.01);
      if (elapsed === time) return false;
      begin(2);
      clear();
      if (!menu.textContent.includes("Forgotten")) return false;
      book.notes = [true, true, true];
      clear();
      return menu.textContent.includes("Remembered");
    });
    await open("sky-siege");
    await check(() => {
      start();
      targets.push({
        x: 200,
        y: 200,
        hp: 3,
        cd: 0.001,
        base: 200,
        kind: 0,
        time: 2,
      });
      act("pulse");
      step(0.01);
      return (
        p.shield > 1.98 &&
        !targets.length &&
        !bolts.some((b) => b.bad) &&
        score === 100
      );
    });
    await open("dust-and-lead");
    await check(() => {
      for (const relax of [true, false])
        for (const won of [true, false]) {
          start(relax);
          rival = 3;
          wins = won ? 2 : 0;
          hp = won ? 3 : 0;
          phase = "result";
          until = 0;
          step(0.01);
          $("retry").click();
          if (slow !== relax) return false;
        }
      rival = 1;
      round();
      pattern = [2];
      phase = "go";
      act("left");
      return (
        cue.innerText.includes("Needed Right") &&
        cue.innerText.includes("Got Left")
      );
    });
    await open("bladebound");
    await check(() => {
      for (let [delay, txt] of [
        [0.1, "Too early"],
        [1.4, "Perfect"],
        [1.7, "Too late"],
      ]) {
        start(true);
        step(delay);
        act("parry");
        if (!menu.textContent.includes(txt)) return false;
      }
      start();
      hero.focus = 3;
      act("moon");
      act("dash");
      return hero.inv === 0.6 && !foes.length && !$("strike").hidden;
    });
    await open("abyssal");
    await check(() => {
      begin(0);
      const r = objects.find((o) => o.kind === "relic");
      Object.assign(p, { x: r.x, y: r.y });
      step(0.01);
      if (!artifact) return false;
      for (let n of [0, 3, 4]) {
        bag = n;
        noticeTime = 0;
        step(0.01);
        draw();
        if (
          n < 4
            ? !noteText().includes(4 - n + " more pearl") ||
              goal.kind !== "pearl"
            : !noteText().includes("Return") || goal !== dock
        )
          return false;
      }
      air = 14;
      draw();
      return (
        noteText().includes("Follow AIR") &&
        $("burst").textContent.includes("3s")
      );
      function noteText() {
        return $("note").textContent;
      }
    });
    await open("dungeon-dice");
    await check(() => {
      for (let hard of [true, false]) {
        start(0, hard);
        s.room = 2;
        encounter("warden");
        s.turn = 1;
        s.curses = [{ hit: 3, left: 3 }];
        battle();
        if ($("intent").textContent.includes("Purge") !== hard) return false;
        let hp = s.enemy;
        endTurn();
        if (s.enemy !== hp - 3 || s.curses.length !== (hard ? 0 : 1))
          return false;
      }
      return true;
    });
    await open("game-one");
    for (let [width, height] of [
      [320, 568],
      [667, 375],
    ]) {
      await page.setViewportSize({ width, height });
      await check(() => {
        const r = document.querySelector("#launch").getBoundingClientRect();
        return (
          r.top >= 0 &&
          r.bottom <= innerHeight &&
          r.width > 0 &&
          document.documentElement.scrollWidth <= innerWidth
        );
      });
    }
    assert.deepEqual(errors, []);
    console.log("audit checks passed", mobile);
    await page.close();
  }
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
