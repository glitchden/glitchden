const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const source = ['campaign', 'flight']
  .map((name) =>
    fs.readFileSync(__dirname + '/../../glitchden-game-two/games/game-one/' + name + '.js', 'utf8'),
  )
  .join('\n');
const { missions, Flight, available, settle, migrate, STEP, buy } = vm.runInThisContext(
  source + '\n;({missions,Flight,available,settle,migrate,STEP,buy})',
);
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
// This controller only changes inputs. No repositioning or passing through gates.
const save = migrate();
let duration = 0,
  visited = 0;
for (const m of missions) {
  assert(available(save, m.id));
  const r = new Flight(m, save.up);
  let landed = new Set();
  for (let n = 0; n < 330 / STEP && !r.done; n++) {
    r.tick(drive(r));
    landed.add(r.last.index);
    if (r.retries) break;
  }
  console.log(
    m.id + 1,
    Math.round(r.clock),
    r.done,
    r.retries,
    r.count,
    r.last.index,
    r.gems,
    r.challenge,
    landed.size,
    r.pads.length,
  );
  duration += r.clock;
  visited += landed.size;
  assert(r.bonus);
  assert(r.done);
  assert.equal(r.retries, 0);
  assert.equal(landed.size, r.pads.length);
  assert(r.gems >= r.challenge);
  settle(save, r);
}
console.log('Duration / unique pads', duration, visited);
const fork = migrate();
fork.completed.push(0, 2);
assert(!available(fork, 4));
assert(available(fork, 3));
fork.completed = [0, 1];
assert(available(fork, 3));

const old = {
  completed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  unlocked: 12,
  up: { jet: 2 },
  best: { 11: 440 },
  suits: [2],
  suit: 2,
};
const migrated = migrate(old);
assert.equal(migrated.best[17], 440);
assert.equal(migrated.completed.length, 12);
assert(available(migrated, 18));
assert.equal(migrated.up.jet, 2);
assert.equal(migrated.suit, 2);

const u = migrate().up;
const tiny = new Flight(missions[2], u);
for (let n = 0; n < 240; n++) tiny.tick({});
assert.equal(tiny.player.y, tiny.pads[0].y);
tiny.player.y += 14;
tiny.tick({});
assert.equal(tiny.player.on, null, 'No underside snap');
tiny.restart();
tiny.player.x = tiny.last.x + tiny.last.width / 2 + 13;
tiny.tick({});
assert.equal(tiny.player.on, null);
tiny.tick({ jump: true });
assert(tiny.player.vy < 0, 'Coyote jump');
tiny.restart();
tiny.player.y -= 16;
tiny.player.vy = 200;
tiny.player.on = null;
tiny.player.grace = 0;
tiny.tick({ jump: true });
for (let i = 0; i < 12; i++) tiny.tick({});
assert(tiny.player.vy < 0, 'Buffered jump after touchdown');

const timed = new Flight(missions[4], u);
timed.clock = timed.m.limit - 0.001;
timed.tick({});
assert.equal(timed.clock, 0);
assert.equal(timed.retries, 1);

const trained = migrate({ dust: 5000 });
for (const k of Object.keys(trained.up)) assert(buy(trained, k));
assert(!buy(trained, 'double'));
const f = new Flight(missions[0], trained.up);
assert.equal(f.capacity, 118);
f.tick({ jump: true });
assert(f.player.vy < -650);
for (let n = 0; n < 50; n++) f.tick({});
f.tick({ jump: true });
assert(!f.player.extra && f.player.vy < -650);
f.collect({ item: 'gem' });
assert.equal(f.score, 36);
f.collect({ item: 'shield' });
assert.equal(f.player.shield, 15);
f.fail('Fall');
assert.equal(f.lives, 1);
f.fail('Fall');
assert.equal(f.lives, 0);
f.fail('Fall');
assert.equal(f.score, 0);
console.log('Migration, forks, collision, timer and upgrade checks passed');
