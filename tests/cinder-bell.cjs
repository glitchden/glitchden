// Run in a scratch directory with Playwright installed and the arcade served locally.
const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  const base = process.argv[2] || 'http://127.0.0.1:8000/';
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 820 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    page.setDefaultTimeout(12000);
    const err = [];
    page.on('pageerror', (e) => {
      err.push(e.message);
      console.log(e.message);
    });
    const click = (sel) => (mobile ? page.locator(sel).tap() : page.locator(sel).click());
    const close = () => click('dialog .row:first-child button');
    await page.goto(base);
    await click('a[href="games/hellfire/"]');
    await page.waitForURL('**/games/hellfire/');

    await click('#start');
    await click('#strike');
    await page.waitForFunction(() => foes.some((e) => e.warn));
    await page.screenshot({ path: 'Sprint11-fight' + mobile + '.jpg' });
    if (mobile) await click('#evade');
    else await page.keyboard.press('Shift');
    assert(await page.evaluate(() => recovery > 0 && audio.state === 'running'));
    await page.waitForTimeout(520);
    if (!mobile) {
      await page.keyboard.down('Space');
      await page.waitForFunction(() => s.kills > 0);
      await page.keyboard.up('Space');
    } else {
      const r = await page.locator('#field').boundingBox(),
        [x, y] = await page.evaluate(() => pos(nearest(hero)[0]));
      await page.touchscreen.tap(r.x + (x * r.width) / 1000, r.y + ((y - 22) * r.height) / 600);
      await page.waitForFunction(() => s.kills > 0);
    }
    console.log('real fight', mobile, await page.evaluate(() => [s.kills, hero.hp]));
    await click('#mute');
    assert(await page.evaluate(() => s.muted));
    await page.waitForTimeout(300);
    assert(await page.evaluate(() => master.gain.value < 0.01));
    const timing = await page.evaluate(() => {
      let out = [];
      for (const dodge of [false, true]) {
        reset();
        const e = foes[0];
        foes = [e];
        Object.assign(e, { x: 0, y: 0, delay: 0 });
        update(0.01);
        if (!e.warn) throw Error('no tell');
        e.warn.t = 0.01;
        const hp = hero.hp;
        if (dodge) {
          evade();
          const a = recovery;
          update(0.02);
          evade();
          if (recovery >= a) throw Error('spammed');
        } else update(0.02);
        out.push(hp - hero.hp);
      }
      return out;
    });
    console.log('hit vs evade', timing);
    assert(timing[0] > 0 && timing[1] === 0);
    const fixture = {
      items: [
        0, 1, 2, 4, 3, 5, 6, 9, 7, 29, 10, 11, 12, 15, 14, 13, 16, 18, 19, 17, 30, 22, 23, 21, 20, 24,
        26, 27, 25, 28, 31, 32,
      ],
      gear: [31, 14, 28, 21, 30, 20, 29, 22],
      ranks: [0, 1, 1, 0, 0],
      skill: 1,
      points: 25,
      kills: 64,
      cleared: 5,
      zone: 0,
      wave: 0,
      gold: 1852,
      nodes: [35, 36, 37, 38, 39],
      opened: [2, 3, 4, 5, 6, 7, 8, 9],
      sold: [8],
      volume: 0.55,
      muted: false,
    };
    await page.evaluate((f) => localStorage.setItem(key, JSON.stringify(f)), fixture);
    await page.reload();
    assert(
      await page.evaluate(
        (f) => Object.keys(f).every((k) => JSON.stringify(f[k]) === JSON.stringify(s[k])),
        fixture,
      ),
    );
    await click('#bell');
    await page.screenshot({ path: 'Sprint11-board' + mobile + '.jpg' });
    const button = (action) => click('button[onclick="' + action + '"]');
    await button('rankUp(1)');
    await button('pickCache(1)');
    await button('commission(0)');
    const run = async () =>
      page.evaluate(() => {
        attack = true;
        for (let i = 0; i < 20000 && active && !panel.open; i++) {
          goal = foes.length ? null : world(gate(), center(gate()));
          if (hero.hp < stats().max * 0.55) heal();
          if (skillTime <= 0 && foes.length) cast();
          update(1 / 60);
        }
        return [s.ash, s.gold, s.kills, s.zone, s.wave, panel.innerText.slice(0, 300)];
      });
    for (let j = 0; j < 2; j++) {
      await page.waitForFunction((z) => stage === z && !panel.open, [1, 3][j]);
      const b = await run();
      console.log('cache', b);
      await page.screenshot({ path: 'Sprint11-cache' + mobile + '.jpg' });
      assert.equal(b[0], 3 + 11 * j);
      assert(b[5].includes('Pilgrim Reliquary'));
      await close();
      const end = await run();
      console.log('boss', end);
      assert.equal(end[0], j ? 36 : 9);
      assert.equal(end[1], j ? 2566 : 2020);
      assert(await page.evaluate(() => s.items.filter((id) => id === 34).length === 1));
      assert(end[5].includes(j ? '150 gold' : 'Continue'));
      await click('dialog .hot');
      if (!j) await page.reload();
    }
    await page.waitForSelector('#bell');
    await click('#bell');
    const baseStats = await page.evaluate(() => [stats().damage, stats().armor]);
    await button('inscribe(0,1)');
    await button('inscribe(1,2)');
    await button('lootRule(1)');
    await button('rankUp(2)');
    assert(
      await page.evaluate(
        (v) => tempered() && stats().damage === v[0] + 8 && stats().armor === v[1] + 3 && s.ash === 28,
        baseStats,
      ),
    );
    await page.locator('#anvil').scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'Sprint11-forge' + mobile + '.jpg' });
    await close();
    await page.reload();
    assert(
      await page.evaluate(
        () => s.rule === 1 && s.rank === 2 && tempered() && s.ash === 28 && s.opened.length === 8,
      ),
    );
    for (let j = 0; j < 2; j++) {
      await click('#bell');
      await button('hunt(4)');
      await page.waitForFunction(() => active && stage === 4);
      const warning = await page.evaluate(() => {
        goal = world(gate(), center(gate()));
        for (let i = 0; i < 400 && !foes[0]?.warn; i++) update(1 / 60);
        goal = null;
        draw();
        return foes[0]?.warn?.big;
      });
      assert(warning);
      await page.screenshot({ path: 'Sprint11-boss' + mobile + '.jpg' });
      assert(
        await page.evaluate(() => {
          const e = foes[0];
          e.warn.t = 0.001;
          update(0.01);
          if (!e.warn?.echo) return false;
          evade();
          let hp = e.hp;
          hit(e, 10, '#fff');
          return recovery === 1.6 && hp - e.hp === 45;
        }),
      );
      const end = await run();
      console.log('repeat', end);
      assert.equal(end[0], 36 + 8 * j);
      await click('dialog .hot');
      await page.reload();
    }
    await button('oracle()');
    const total = await page.evaluate(() => s.points + refund());
    await click('#refund');
    await close();
    await page.reload();
    assert(
      await page.evaluate(
        (t) =>
          s.points === t &&
          !refund() &&
          s.skill === -1 &&
          s.ash === 44 &&
          new Set(s.items).size === s.items.length,
        total,
      ),
    );
    const rule = await page.evaluate(() => {
      enter(1);
      const before = s.ash;
      rewards({ order: 0, boss: false });
      return s.ash - before;
    });
    assert.equal(rule, 1);
    await page.reload();
    assert(
      await page.evaluate(() => {
        const n = s.ash;
        rewards({ order: 0, boss: false });
        return s.ash === n;
      }),
    );
    assert.deepEqual(err, []);
    await page.close();
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});