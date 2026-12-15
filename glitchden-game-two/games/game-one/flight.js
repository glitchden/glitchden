'use strict';
const STEP = 1 / 120;
const cap = (x, a, b) => Math.max(a, Math.min(x, b));
const stations = ['escape', 'rescue', 'salvage', 'survey'];
const sequences = [
  [2, 4, 1, 3],
  [4, 1, 3, 0, 2],
  [1, 4, 0, 3, 1, 4],
  [4, 0, 3, 1, 4, 0, 2],
];
class Flight {
  constructor(m, up, emit = () => {}) {
    this.m = m;
    this.up = up;
    this.emit = emit;
    this.retries = 0;
    this.pads = course(m);
    this.exit = this.pads.at(-1);
    this.arena = m.type === 'boss' ? this.exit.index - 5 : null;
    this.required = this.pads.filter((p) => stations.includes(p.item) || p.item === 'scrap');
    this.usedJet = false;
    this.challenge = Math.ceil(this.pads.filter((p) => p.item === 'gem').length * 0.8);
    this.capacity = 100 + 18 * up.jet;
    this.restart();
  }
  restart() {
    for (const p of this.pads) Object.assign(p, { age: 0, taken: false, x: p.origin, y: p.base });
    this.clock = this.score = this.gems = this.count = this.cargo = this.index = 0;
    this.lives = this.up.lives;
    this.boss = null;
    this.done = false;
    this.spawn(0);
  }
  spawn(i) {
    const p = this.pads[i];
    p.age = 0;
    this.player = {
      x: p.x,
      y: p.y,
      vy: 0,
      vx: 0,
      on: p,
      face: 1,
      extra: true,
      fuel: this.capacity,
      grace: 0.11,
      buffer: 0,
      shield: 0,
      boost: 0,
      jet: false,
      land: 0,
      stride: 0,
    };
    this.last = p;
    this.charge = 0;
    this.cameraX = Math.max(0, p.x - 290);
    this.cameraY = p.y - 365;
  }
  encounter() {
    this.score = this.checkpoint;
    this.count = 0;
    this.spawn(this.arena);
    this.boss = { cycle: 0, phase: 0, marks: [], interval: 4.8 - this.m.system * 0.48 };
    this.emit('arena');
  }
  fail(reason) {
    this.retries++;
    if (this.boss) {
      this.encounter();
      this.emit('retry', 'Encounter reset');
    } else if (reason !== 'Timeout' && (this.player.shield > 0 || this.lives > 0)) {
      if (!this.player.shield) this.lives--;
      this.spawn(this.last.index);
      this.emit('retry', 'Emergency recovery');
    } else {
      this.restart();
      this.emit('retry', reason + ' · Mission reset');
    }
  }
  get target() {
    if (this.count >= this.m.quota) return this.exit;
    if (!this.arena) return this.required[this.index];
    return this.pads[this.arena + (this.boss ? sequences[this.m.system][this.count] : 0)];
  }
  get bonus() {
    if (this.m.type === 'boss') return !this.retries;
    if (this.m.type === 'escape') return this.clock <= this.m.limit - 25;
    if (this.m.type === 'rescue') return !this.usedJet;
    return this.gems >= this.challenge;
  }
  get tip() {
    if (this.target === this.exit) return 'Board the shuttle';
    if (this.m.type === 'salvage')
      return this.target.item === 'scrap' ? 'Crates ' + this.cargo + '/2' : 'Bank cargo';
    if (this.arena)
      return this.boss ? 'Reach relay ' + (this.target.index - this.arena + 1) : 'Reach the arena';
    return {
      rescue: 'Rescue crew',
      survey: 'Scan relays',
      salvage: 'Recover cargo',
      escape: 'Power gates',
    }[this.m.type];
  }
  danger(dt) {
    const b = this.boss;
    if (!b || this.count === this.m.quota) return;
    b.phase += dt;
    if (b.phase > b.interval) {
      b.phase = 0;
      b.marks = [];
      b.cycle++;
    }
    if (b.phase >= b.interval - 1.7 && !b.marks.length) {
      const pad = this.pads[this.arena];
      const column = cap(Math.round((this.player.x - pad.x) / 170), 0, 4);
      b.marks = [pad.x + 170 * column];
      if (this.m.system >= 1) b.marks.push(pad.x + 170 * ((column + 2 + (b.cycle % 2)) % 5));
      if (this.m.system === 3) b.marks.push(pad.x + 170 * ((column + 4) % 5));
      this.emit('warning');
    }
    if (b.phase > b.interval - 0.32 && b.marks.some((x) => Math.abs(x - this.player.x) < 56)) {
      this.fail('Impact');
    }
  }
  collect(p) {
    const a = this.player;
    p.taken = true;
    if (p.item === 'gem') {
      this.gems++;
      this.score += 30 + 6 * this.up.treasure;
    } else if (p.item === 'boost') {
      a.boost = 12;
      a.fuel = this.capacity;
    } else a.shield = 12 + this.up.shield * 3;
    this.emit(p.item);
  }
  tick(input, dt = STEP) {
    if (this.done) return;
    this.clock += dt;
    if (this.m.limit && this.clock >= this.m.limit) return this.fail('Timeout');
    const a = this.player;
    const oldY = a.y;
    const oldX = a.x;
    const ground = a.on;
    for (const p of this.pads) {
      p.prev = p.y;
      const previousX = p.x;
      const angle = this.clock * 1.55 + p.index;
      if (p.kind === 'M') p.x = p.origin + Math.sin(angle) * 22;
      if (p.kind === 'R') {
        p.x = p.origin + Math.cos(angle) * 13;
        p.y = p.base + Math.sin(angle) * 18;
      }
      if (ground === p) a.x += p.x - previousX;
      if (p.age > 0) {
        p.age += dt;
        if (p.age > 4.2) p.age = 0;
      }
    }
    a.land = Math.max(0, a.land - dt);
    a.shield = Math.max(0, a.shield - dt);
    a.boost = Math.max(0, a.boost - dt);
    a.grace = ground ? 0.11 : Math.max(0, a.grace - dt);
    a.buffer = input.jump ? 0.135 : Math.max(0, a.buffer - dt);
    const dir = Number(!!input.right) - Number(!!input.left);
    if (dir) a.face = dir;
    a.vx = dir * 236;
    a.stride += Math.abs(a.vx) * dt;
    if (a.buffer > 0 && (a.grace > 0 || ((this.up.double || a.boost) && a.extra))) {
      if (!a.grace) a.extra = false;
      a.vy = -650 - 22 * Math.min(6, this.up.jump);
      a.buffer = a.grace = 0;
      this.emit('jump');
    }
    a.jet = !!input.jet && a.fuel > 0;
    if (a.jet) {
      this.usedJet = true;
      a.vy = Math.max(-520, a.vy - (1850 + this.up.jet * 85) * dt);
      a.fuel = Math.max(0, a.fuel - 76 * dt);
    } else if (ground) a.fuel = Math.min(this.capacity, a.fuel + 82 * dt);
    a.vy = Math.min(850, a.vy + 1300 * dt);
    const barrier = this.arena ? this.pads[this.arena] : this.target;
    const left = this.boss ? barrier.x - 66 : 32;
    const right =
      this.boss && this.count < this.m.quota
        ? barrier.x + 746
        : !this.boss
          ? barrier.x + 35
          : this.exit.x + 40;
    a.x = cap(a.x + a.vx * dt, left, right);
    a.y += a.vy * dt;
    a.on = null;
    // A single surface coordinate drives art, spawning, carrying and swept landings.
    // Compare relative motion to avoid snapping up through the underside.
    let first = Infinity;
    for (const p of this.pads) {
      if (p.age > 1.25 || Math.abs(a.x - p.x) > p.width / 2 + 16) continue;
      const before = oldY - p.prev,
        after = a.y - p.y;
      const ride = p === ground && Math.abs(before) < 0.001 && a.vy >= 0;
      if (!ride && (before > 0.001 || after < 0 || after <= before)) continue;
      const hit = ride ? 1 : cap(-before / (after - before), 0, 1);
      if (hit < first && Math.abs(oldX + (a.x - oldX) * hit - p.x) <= p.width / 2 + 12) {
        first = hit;
        a.on = p;
      }
    }
    if (a.on) {
      a.y = a.on.y;
      a.vy = 0;
      a.extra = true;
      if (!ground) {
        a.land = 0.115;
        this.emit('land');
      }
      if (a.on.kind === 'C' && !a.on.age) a.on.age = dt;
      this.last = a.on;
    }
    if (a.y > this.last.y + 225) return this.fail('Fall');
    for (const p of this.pads) {
      if (p.taken || !['gem', 'boost', 'shield'].includes(p.item)) continue;
      if (Math.abs(a.x - p.x) < 42 && Math.abs(a.y - p.y + 31) < 77) this.collect(p);
    }
    if (this.arena && !this.boss && a.on?.index === this.arena) {
      this.checkpoint = this.score;
      return this.encounter();
    }
    if (a.on === this.target && Math.abs(a.x - a.on.x) < 57) {
      if (this.target === this.exit) {
        this.done = true;
        this.emit('extract');
        return;
      }
      const duration = this.boss
        ? 0.18
        : a.on.item === 'scrap' || this.m.type === 'escape'
          ? dt
          : this.m.type === 'survey'
            ? 1.4
            : this.m.type === 'rescue'
              ? 1
              : 0.6;
      this.charge += dt / duration;
      if (this.charge >= 1) {
        if (!this.boss) a.on.taken = true;
        this.charge = 0;
        this.index++;
        if (a.on.item === 'scrap') {
          this.cargo++;
          this.score += 60;
          this.emit('gem');
          return;
        }
        this.cargo = 0;
        if (this.m.type === 'rescue') a.shield = 6 + this.up.shield * 3;
        this.count++;
        this.score += this.boss ? 350 : 180;
        this.emit(this.boss ? 'hit' : 'objective');
      }
    } else this.charge = 0;
    this.danger(dt);
    const focus = this.boss && this.target !== this.exit ? this.pads[this.arena].x - 140 : a.x - 290;
    this.cameraX += (cap(focus, 0, this.exit.x - 750) - this.cameraX) * Math.min(1, dt * 7);
    const targetY = Math.min(this.last.y - 365, a.y - 143);
    this.cameraY += (targetY - this.cameraY) * Math.min(1, dt * 6);
  }
}
