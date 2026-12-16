const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const base = process.argv[2] || 'http://127.0.0.1:8000/';

  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await page.locator('.game-card[href="games/game-one/"]').click();
  await page.waitForURL('**/games/game-one/');
  await page.evaluate(() => loaded.then(() => true));
  await page.screenshot({ path: 'hop-small.jpg' });
  assert(
    await page.evaluate(
      () =>
        reduced.matches && getComputedStyle(document.querySelector('.orbit')).animationName === 'none',
    ),
  );
  const click = (s) => page.locator(s).click();
  const shot = (name) => page.screenshot({ path: 'flight-' + name + '.jpg', quality: 85 });
  const launch = async () => {
    await click('#launch');
    await page.waitForFunction(() => mode === 'flight' && !intro);
  };
  await click('[data-node="2"]');
  assert(await page.locator('#launch').isDisabled());
  await click('[data-node="0"]');
  await launch();
  await page.keyboard.down('d');
  await page.waitForFunction(() => flight.retries === 1);
  await page.keyboard.up('d');
  assert(await page.evaluate(() => flight.count === 0 && flight.player.x === 150 && flight.score === 0));
  await page.keyboard.down('x');
  await page.waitForTimeout(350);
  await page.keyboard.up('x');
  assert(await page.evaluate(() => flight.player.fuel < 100 && flight.player.y < 360));
  await click('#return');
  console.log('fall, jet, locked node, reduced motion OK');
  const assisted = async (stop) =>
    page.evaluate((stop) => {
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
      const f = flight;
      const retries = f.retries;
      for (let i = 0; i < 36000 && !f.done; i++) {
        if (stop === 'before' && f.last.index === 14) break;
        if (stop === 'arena' && f.boss?.marks.length) break;
        f.tick(drive(f));
        if (f.retries !== retries) break;
      }
      return [f.done, f.count, f.last.index, f.retries, Math.round(f.clock)];
    }, stop);
  for (let i = 0; i < 24; i++) {
    if (i % 6 === 0 && i) await click('#nextSystem');
    await click('[data-node="' + i + '"]');
    await launch();
    if (i === 0) {
      await assisted('before');
      assert(
        await page.evaluate(() => {
          for (let k = 0; k < 145; k++) flight.tick({ right: true, jump: k === 0 });
          return flight.count === 0 && !flight.done && flight.player.x <= flight.target.x + 36;
        }),
      );
      await shot('rescue');
      await click('#return');
      await launch();
    }
    if (i === 2) {
      assert(await page.evaluate(() => flight.player.y === 360 && flight.player.on === flight.pads[0]));
      await page.keyboard.down('d');
      await page.keyboard.press('Space');
      await page.waitForFunction(() => flight.player.x > 322);
      await page.keyboard.up('d');
      await page.waitForTimeout(420);
      assert(await page.evaluate(() => flight.last.index === 1));
      await shot('tiny');
    }
    if (i === 5) {
      await assisted('arena');
      await shot('boss');
      await page.waitForFunction(() => flight.retries === 1);
      assert(
        await page.evaluate(
          () =>
            flight.last.index === flight.arena &&
            flight.count === 0 &&
            flight.score === flight.checkpoint,
        ),
      );
      console.log('telegraph + encounter restart OK');
      await click('#return');
      await launch();
    }
    const result = await assisted('all');
    console.log('mission', i + 1, result.join(' '));
    assert(result[0]);
    await page.waitForSelector('#continue');
    if (!i) {
      await shot('result');
      assert(await page.evaluate(() => available(save, 1) && available(save, 2) && !available(save, 3)));
      const old = await page.evaluate(() => [save.score, save.crystals, save.dust]);
      await click('#replay');
      await page.waitForFunction(() => mode === 'flight');
      assert((await assisted('all'))[0]);
      await page.waitForSelector('#continue');
      const next = await page.evaluate(() => [save.score, save.crystals, save.dust]);
      assert.equal(next[0] - old[0], Math.floor(old[0] * 0.2));
      assert.equal(next[1], old[1]);
      console.log('replay, branching OK');
    }
    await click('#map');
    if (i === 1) assert(await page.evaluate(() => available(save, 3)));
  }
  await page.reload();
  assert(await page.evaluate(() => save.completed.length === 24 && save.suits.length === 10));
  console.log(
    'all clears persisted',
    await page.evaluate(() => [save.score, save.dust, save.stars.length]),
  );
  await click('#hangar');
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.suits canvas')].every((c) => c.toDataURL().length > 2000),
  );
  await shot('hangar');
  await click('[data-suit="9"]');
  await click('#shop');
  for (const key of ['jump', 'double', 'shield', 'lives', 'treasure', 'jet'])
    await click('[data-buy=' + key + ']');
  await page.reload();
  assert(await page.evaluate(() => save.suit === 9 && Object.values(save.up).every((v) => v === 1)));
  console.log('all upgrades purchased, equipped, persisted');
  assert.deepEqual(errors, []);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
