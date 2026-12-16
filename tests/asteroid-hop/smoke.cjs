const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const base = process.argv[2] || 'http://127.0.0.1:8000/';

  const legacy = {
    unlocked: 3,
    completed: [0, 1],
    score: 4600,
    dust: 1180,
    crystals: 35,
    up: { jump: 1, jet: 1 },
    best: { 0: 1530 },
    suits: [3],
    suit: 3,
  };
  const errors = [];
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.setDefaultTimeout(8000);
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.log('ERROR', e.message);
    });
    page.on('response', (r) => {
      if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(r.url());
    });
    await page.goto(base);
    const click = async (sel) => (mobile ? page.locator(sel).tap() : page.locator(sel).click());
    await click('.game-card[href="games/game-one/"]');
    await page.waitForURL('**/games/game-one/');
    await page.waitForSelector('#launch');
    await page.evaluate(() => loaded.then(() => true));
    const shot = (name) =>
      page.screenshot({ path: 'hop-' + name + (mobile ? '-phone' : '') + '.jpg', quality: 84 });
    await shot('map');
    console.log(
      mobile,
      'screen',
      await page.evaluate(() => [
        innerWidth,
        document.documentElement.scrollWidth,
        document.querySelector('#launch').getBoundingClientRect().bottom,
      ]),
    );
    await click('#launch');
    await page.waitForFunction(() => mode === 'flight' && !intro);
    await shot('game');
    console.log(
      'paint updates',
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            let first,
              frames = 0,
              lastPaint = previous;
            function sample(t) {
              first ??= t;
              if (t - first >= 1000) resolve(Math.round((frames * 1000) / (t - first)));
              else {
                if (previous !== lastPaint) frames++;
                lastPaint = previous;
                requestAnimationFrame(sample);
              }
            }
            requestAnimationFrame(sample);
          }),
      ),
    );
    if (!mobile) {
      await page.keyboard.down('ArrowRight');
      await page.keyboard.press('Space');
      await page.waitForFunction(() => flight.player.x > 312);
      await page.keyboard.up('ArrowRight');
    } else {
      const cdp = await page.context().newCDPSession(page);
      const pt = async (k, id) => {
        const b = await page.locator('[data-input=' + k + ']').boundingBox();
        return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
      };
      const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      const right = await pt('right', 1),
        jump = await pt('jump', 2);
      await send('touchStart', [right]);
      await send('touchStart', [right, jump]);
      await page.waitForFunction(() => flight.player.x > 310);
      await send('touchEnd', []);
    }
    await page.waitForTimeout(400);
    console.log(
      'landing',
      await page.evaluate(() => [
        flight.player.x,
        flight.last.index,
        flight.player.on?.index,
        flight.retries,
      ]),
    );
    assert(await page.evaluate(() => flight.player.on?.index === 1));
    await click('#pause');
    await click('#resume');
    await click('#return');
    if (mobile) {
      await page.setViewportSize({ width: 844, height: 390 });
      await click('#launch');
      await page.waitForTimeout(900);
      await shot('landscape');
      await click('#return');
    }
    await page.evaluate((old) => {
      localStorage.setItem('asteroidHopSave', JSON.stringify(old));
      localStorage.removeItem('asteroidHopOdyssey');
    }, legacy);
    await page.reload();
    await page.waitForSelector('#launch');
    assert(
      await page.evaluate(
        () =>
          chosen === 2 &&
          save.suit === 3 &&
          save.up.jump === 1 &&
          save.dust === 1180 &&
          save.best[0] === 1530,
      ),
    );
    await click('#launch');
    await page.waitForFunction(() => mode === 'flight' && !intro);
    await shot('third');
    assert(await page.evaluate(() => flight.last.index === 0 && flight.player.y === flight.pads[0].y));
    if (!mobile) {
      await page.keyboard.down('ArrowRight');
      await page.keyboard.press('Space');
      await page.waitForFunction(() => flight.player.x > 312);
      await page.keyboard.up('ArrowRight');
    } else {
      const cdp = await page.context().newCDPSession(page);
      const pt = async (k, id) => {
        const b = await page.locator('[data-input=' + k + ']').boundingBox();
        return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
      };
      const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      const right = await pt('right', 1),
        jump = await pt('jump', 2);
      await send('touchStart', [right]);
      await send('touchStart', [right, jump]);
      await page.waitForFunction(() => flight.player.x > 310);
      await send('touchEnd', []);
    }
    await page.waitForTimeout(400);
    console.log(
      'landing',
      await page.evaluate(() => [
        flight.player.x,
        flight.last.index,
        flight.player.on?.index,
        flight.retries,
      ]),
    );
    assert(await page.evaluate(() => flight.player.on?.index === 1));
    await click('#return');
    await click('#shop');
    await click('[data-buy=double]');
    await click('#hangar');
    await click('[data-suit="0"]');
    await click('#sound');
    await page.reload();
    assert(
      await page.evaluate(
        () => save.up.double === 1 && save.dust === 920 && save.suit === 0 && save.muted,
      ),
    );
    assert.deepEqual(
      await page.evaluate(() => JSON.parse(localStorage.getItem('asteroidHopSave'))),
      legacy,
    );
    console.log('migration, shop, suit and mute pass');
    await click('#launch');
    await page.waitForFunction(() => mode === 'flight' && !intro);
    const outcome = await page.evaluate(() => {
      function drive(run) {
        const a = run.player,
          b = run.boss;
        const i = run.last.index;
        let destination = run.target;
        if (b && destination === run.exit && i < run.arena + 4) destination = run.pads[run.arena + 4];
        const direction = Math.sign(destination.index - i);
        const next = run.pads[i + direction];
        let x = next.x;
        let jump = !!direction && !!a.on;
        if (b && run.count < run.m.quota && b.marks.length) {
          const risky = b.marks.includes(next.x);
          if (risky && b.interval - b.phase < 1.22) {
            jump = false;
            x = run.last.x;
            if (b.marks.includes(x)) x += i === run.arena + 4 ? -63 : 63;
          }
          if (!direction && b.marks.includes(x) && b.interval - b.phase < 0.65)
            x += i === run.arena + 4 ? -63 : 63;
        }
        return { right: x > a.x + 1, left: x < a.x - 1, jump };
      }
      for (let n = 0; n < 25000 && !flight.done && !flight.retries; n++) flight.tick(drive(flight));
      return [flight.done, flight.retries, flight.count];
    });
    console.log('assisted migrated Tiny Orbit', outcome);
    assert.deepEqual(outcome, [true, 0, 6]);
    await page.waitForSelector('#continue');
    await page.reload();
    assert(await page.evaluate(() => save.completed.includes(2) && save.suits.includes(5)));
    await page.close();
  }
  assert.deepEqual(errors, []);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
