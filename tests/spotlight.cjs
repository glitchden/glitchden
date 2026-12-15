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
  const timerPage = await browser.newPage({
    viewport: { width: 2371, height: 1264 },
    reducedMotion: "no-preference",
  });
  await timerPage.goto(base);
  await timerPage.waitForFunction(
    () => !document.querySelector(".reel").hidden,
  );
  const timerStart = Date.now();
  await timerPage.waitForFunction(
    () => document.querySelector(".position b").textContent === "02",
    null,
    { timeout: 16000 },
  );
  const elapsed = Date.now() - timerStart;
  console.log("first change after", elapsed, "ms");
  assert(elapsed >= 9000 && elapsed < 15000);
  await timerPage.click("#rotate");
  await timerPage.waitForTimeout(10300);
  assert.equal(await timerPage.textContent(".position b"), "02");
  await timerPage.click("#rotate");
  await timerPage.click("#motion");
  assert.equal(
    await timerPage.getAttribute("#rotate", "aria-label"),
    "Play slideshow",
  );
  await timerPage.close();
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
      deviceScaleFactor: mobile ? 0.58 : 0.35,
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "reduce",
    });
    const errors = [],
      art = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
      if (r.url().includes("/spotlight/")) art.push(r.url());
    });
    page.setDefaultTimeout(8500);
    await page.goto(base);
    const click = (s) => (mobile ? page.tap(s) : page.click(s));
    const cards = await page
      .locator(".game-card")
      .evaluateAll((links) =>
        links.map((a) => [a.href, a.querySelector("h3").innerText]),
      );
    assert.equal(cards.length, 11);
    assert.equal(art.length, 1);
    const wait = async (i) =>
      page.waitForFunction(
        (n) => +document.querySelector(".position b").textContent === n,
        i + 1,
      );
    const frames = [];
    for (let i = 0; i < 11; i++) {
      await wait(i);
      await page.locator(".cover").evaluate((img) => img.decode());
      const [url, name] = cards[i];
      assert.equal(
        await page.locator(".hero .primary").evaluate((a) => a.href),
        url,
      );
      assert.equal(
        (await page.locator(".hero h1").innerText()).trim(),
        name.split(":")[0],
      );
      const imageSrc = await page
        .locator(".hero .cover")
        .evaluate((a) => a.currentSrc);
      assert(
        imageSrc.endsWith(
          url.split("/").at(-2) + (mobile ? "-small" : "") + ".webp",
        ),
      );
      assert(
        await page.evaluate(() => {
          const rect = (s) => document.querySelector(s).getBoundingClientRect(),
            im = rect(".cover"),
            hero = rect(".hero"),
            buttons = rect(".reel");
          return (
            Math.abs(im.x + im.width / 2 - innerWidth / 2) < 1 &&
            buttons.bottom <= hero.bottom &&
            buttons.top >= rect(".actions").bottom &&
            document.documentElement.scrollWidth <= innerWidth
          );
        }),
      );
      if (process.env.CAPTURE)
        frames.push(
          "data:image/jpeg;base64," +
            (
              await page
                .locator(".hero")
                .screenshot({ type: "jpeg", quality: 88 })
            ).toString("base64"),
        );
      await click("#next-slide");
    }
    await wait(0);
    await click("#prev-slide");
    await wait(10);
    await page.focus("#next-slide");
    await page.keyboard.press("ArrowRight");
    await wait(0);
    await page.evaluate(() => {
      for (let i = 0; i < 4; i++) document.querySelector("#next-slide").click();
    });
    await wait(4);
    await click(".hero .primary");
    await page.waitForURL(cards[4][0]);
    if (frames.length) {
      const sheet = await browser.newPage({
        viewport: { width: mobile ? 910 : 960, height: mobile ? 850 : 880 },
      });
      await sheet.setContent(
        '<body style="display:grid;margin:0;gap:1px;grid-template-columns:repeat(' +
          (mobile ? 4 : 2) +
          ',1fr);background:#333">' +
          frames
            .map((src) => '<img style="width:100%" src="' + src + '">')
            .join("") +
          "</body>",
      );
      await sheet.screenshot({
        path: "sheet14" + mobile + ".jpg",
        quality: 92,
        fullPage: true,
      });
      await sheet.close();
    }
    assert.deepEqual(errors, []);
    console.log("11 matches", mobile, "requests", art.length);
    await page.close();
  }
  const noJS = await browser.newPage({ javaScriptEnabled: false });
  await noJS.goto(base);
  assert.equal(
    await noJS.locator(".primary").getAttribute("href"),
    "games/game-one/",
  );
  assert(await noJS.locator(".reel").isHidden());
  await noJS.close();
  const failure = await browser.newPage({ reducedMotion: "reduce" });
  await failure.route("**/spotlight/game-two.webp", (route) => route.abort());
  await failure.goto(base);
  await failure.click("#next-slide");
  await failure.waitForFunction(
    () => document.querySelector(".position b").textContent === "03",
  );
  await failure.close();
  console.log("fallback and skip OK");
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
