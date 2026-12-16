(() => {
  const actors = {
    cosmic: [],
    hell: ['dragon'],
    neon: ['racer'],
    wild: ['flight'],
    legends: ['stride'],
  };
  const active = new Set();
  const clamp = (n) => Math.max(0, Math.min(n, 1));
  const wave = Math.sin;
  let request = 0,
    previous = 0;

  function schedule() {
    if (!request && active.size && !document.hidden) request = requestAnimationFrame(render);
  }
  window.refreshScenes = schedule;
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    schedule();
  });

  // Static landscapes use responsive images. Only transparent effects are redrawn.
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const scene = target.scene;
      if (!isIntersecting) {
        active.delete(scene);
        continue;
      }
      scene.layers ??= actors[scene.kind].map((name) => {
        const img = new Image();
        img.onload = schedule;
        img.src = 'assets/arcade/' + name + '.webp';
        return img;
      });
      active.add(scene);
    }
    schedule();
  });
  const resize = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const width = Math.min(
        innerWidth < 700 ? 1080 : 1920,
        Math.round(contentRect.width * devicePixelRatio),
      );
      target.width = width;
      target.height = Math.round(width / 3);
    }
    schedule();
  });
  function mount(box, bg) {
    const canvas = document.createElement('canvas');
    box.append(canvas);
    const kind = canvas.closest('section').dataset.world;

    bg.addEventListener('load', schedule);
    canvas.scene = { kind, bg, canvas, ctx: canvas.getContext('2d'), elapsed: 0 };
    observer.observe(canvas);
    resize.observe(canvas);
  }
  function render(now) {
    request = 0;
    // A high-refresh monitor should not multiply the cost of the effect layers.
    if (motion && previous && now - previous < (innerWidth < 700 ? 31 : 15.5)) return schedule();
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    for (const scene of active) {
      const { ctx, canvas, layers, bg, kind } = scene;
      if (!bg.naturalWidth || !layers.every((i) => i.naturalWidth)) continue;
      if (motion) scene.elapsed += dt;
      const clock = motion ? scene.elapsed : 0;
      const rect = canvas.getBoundingClientRect();
      const progress = motion ? clamp((innerHeight - rect.top) / (innerHeight + rect.height)) : 0.5;
      ctx.setTransform(canvas.width / 1500, 0, 0, canvas.height / 500, 0, 0);
      ctx.clearRect(0, 0, 1500, 500);
      ctx.save();
      painters[kind](ctx, clock, progress, bg, ...layers);
      ctx.restore();
    }
    if (motion) schedule();
  }
  function glow(c, x, y, w, h, color) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'transparent');
    c.fillStyle = gradient;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  const ease = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
function launch(c,t){const mod=x=>x-Math.floor(x);c.globalCompositeOperation="lighter";
 for(let i=0;i<300;i++){let d=1+i%5,x=1500*mod(i*.754+t*.014*d)+14*Math.sin(i+t),y=500*mod(i*.618+t*d*.042);
 c.globalAlpha=.6;c.strokeStyle='#dcffff';c.lineWidth=d*.54;c.beginPath();c.moveTo(x,y);c.lineTo(x+d,y+d*1.25);c.stroke()}
 glow(c,750,330,165,120,'rgba(48,212,255,'+(.2+.16*Math.sin(t))+')')
}
  // A tileable noise field shared by the currents and the flame front.
  let noise, magma, fireField;
  function turbulence() {
    if (noise) return;
    noise = new Uint8Array(65536);
    let seed = 421;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let n = 8; n <= 256; n *= 2) {
      const grid = Float32Array.from({ length: n * n }, rand);
      for (let y = 0; y < 256; y++)
        for (let x = 0; x < 256; x++) {
          let u = (x * n) / 256,
            v = (y * n) / 256,
            a = u | 0,
            b = v | 0,
            l = ease(u - a),
            m = ease(v - b);
          const row = (j) => grid[j * n + a] * (1 - l) + grid[j * n + ((a + 1) % n)] * l;
          noise[y * 256 + x] += Math.floor((row(b) * (1 - m) + row((b + 1) % n) * m) * 128 * (8 / n));
        }
    }
  }
  function sample(x, y) {
    return noise[((y & 255) << 8) + (x & 255)];
  }
  function field(w, h) {
    let surface = document.createElement('canvas');
    surface.width = w;
    surface.height = h;
    const g = surface.getContext('2d'),
      buf = g.createImageData(w, h);
    return { surface, g, buf, data: buf.data };
  }
  // Project uneven cross sections along the river and cascades. Each pixel stores
  // distance down the channel and depth from the cooler banks.
  function channel(path) {
    const pad = 35,
      x0 = Math.floor(Math.min(...path.map((a) => a[0])) - pad),
      y0 = Math.floor(Math.min(...path.map((a) => a[1])) - pad),
      w = Math.ceil(Math.max(...path.map((a) => a[0])) + pad - x0),
      h = Math.ceil(Math.max(...path.map((a) => a[1])) + pad - y0);
    const tex = field(w, h),
      flow = new Float32Array(w * h),
      depth = new Float32Array(w * h);
    let travel = 0;
    for (let i = 1; i < path.length; i++) {
      const [a, b, r] = path[i - 1],
        [x, y, s] = path[i],
        len = Math.ceil(Math.hypot(x - a, y - b));
      for (let j = 0; j < len; j++) {
        const f = j / len,
          cx = a + (x - a) * f - x0,
          cy = b + (y - b) * f - y0,
          radius = r + (s - r) * f;
        travel += 1;
        for (let v = Math.floor(cy - radius); v <= cy + radius; v++)
          for (let u = Math.floor(cx - radius); u <= cx + radius; u++) {
            const k = v * w + u,
              d = 1 - Math.hypot(u - cx, v - cy) / radius;
            if (d > depth[k]) {
              depth[k] = d;
              flow[k] = travel;
            }
          }
      }
    }
    const pixels = [];
    for (let k = 0; k < w * h; k++) if (depth[k] > 0) pixels.push(k);
    return { ...tex, pixels, depth, flow, x0, y0, w };
  }
  function caldera(c, t) {
    turbulence();
    magma ??= [
      channel([
        [725, 329, 3],
        [738, 334, 4],
        [727, 339, 5],
        [686, 349, 6],
        [679, 351, 6],
        [715, 359, 8],
        [700, 364, 8],
        [668, 371, 8],
        [614, 380, 9],
        [550, 389, 11],
        [525, 394, 10],
        [559, 403, 13],
        [585, 412, 13],
        [564, 420, 14],
        [511, 433, 15],
        [457, 441, 15],
        [403, 454, 16],
        [428, 462, 17],
        [454, 469, 19],
        [504, 490, 23],
        [546, 507, 29],
      ]),
      channel([
        [1371, 181, 6],
        [1366, 198, 6],
        [1363, 217, 6],
        [1365, 246, 9],
      ]),
      channel([
        [1257, 244, 5],
        [1241, 255, 6],
        [1229, 276, 7],
        [1213, 311, 9],
      ]),
      channel([
        [53, 306, 4],
        [58, 333, 6],
        [61, 353, 6],
        [66, 382, 7],
      ]),
      channel([
        [358, 444, 3],
        [406, 443, 5],
        [464, 436, 5],
        [510, 430, 5],
      ]),
      channel([
        [212, 193, 2],
        [240, 203, 3],
        [263, 222, 3],
        [266, 251, 4],
        [274, 271, 4],
      ]),
    ];
    for (let k = 0; k < magma.length; k++) {
      const { pixels, depth, flow, w, data, g, buf, surface, x0, y0 } = magma[k];
      let time = t * (k ? 83 : 43);
      for (let i of pixels) {
        let x = i % w,
          y = (i / w) | 0,
          d = depth[i],
          a = flow[i] - time * (0.86 + 0.13 * d);
        let curl = sample(x * 3 + time * 0.4, y * 4 - t * 4) - 123;
        let n =
          sample(a * 1.35 + curl * 0.16, k ? x * 7 + y * 0.51 : x * 0.42 + y * 5 + curl * 0.09) +
          0.43 * sample(a * 3.6, x * 3 + y * 9 - time * 0.2) -
          166;
        let crust = clamp((n + d * 14 - 37) * 0.032) * (k === 0 ? 0.84 : 0.18),
          heat = clamp((n + 44 * d + 28) * 0.012),
          j = i * 4;
        data[j] = 255 - 193 * crust;
        data[j + 1] = (45 + 187 * heat) * (1 - 0.86 * crust);
        data[j + 2] = 12 + 118 * heat ** 3 * (1 - crust);
        data[j + 3] = clamp(d * 2.3 + curl * 0.004) * (k ? 150 : 197);
      }
      g.putImageData(buf, 0, 0);
      c.drawImage(surface, x0, y0);
    }
    for (const [x, y] of [
      [66, 380],
      [1367, 250],
      [1218, 311],
      [502, 482],
      [560, 410],
      [695, 364],
    ]) {
      glow(c, x, y, 76, 32 + wave(t * 3 + x) * 6, '#ff620952');
    }
    for (let i = 0; i < 86; i++) {
      const q = (i * 0.369 + t * (0.12 + (i % 7) * 0.036)) % 1,
        v = i % 3;
      c.fillStyle = 'rgba(255,' + (110 + (i % 120)) + ',56,' + wave(Math.PI * q) + ')';
      const x = [218, 447, 588][v] + wave(i * 3.7) * (v ? 54 : 89) + q * 54 * wave(i) + 16 * wave(t + i);
      c.fillRect(x, [113, 458, 416][v] - q * (v ? 65 : 120), 1 + (i % 2), 1 + (i % 4));
    }
  }
  // Combustion front advects away from the jaw. Delayed ignition and decay
  // give the plume a travelling tail after the throat stops emitting.
  function plume(c, time, age) {
    const W = 348,
      H = 142;
    const { g, buf, data, surface } = (fireField ??= field(W, H));
    data.fill(0);
    for (let u = 0; u < W; u++) {
      const q = u / W,
        life = age - q * 0.62,
        power = ease(life / 0.27) * ease((2.38 - life) / 0.36);
      if (!power) continue;
      const a = u - time * 520,
        center = H / 2 - 32 * q * q + q * (sample(a * 0.31, time * 23) - 130) * 0.16;
      const spread = (5 + 72 * q ** 0.81) * power;
      for (let v = 0; v < H; v++) {
        const warp = sample(a * 0.82, v * 1.7 - time * 36) - 132;
        let n =
          sample(a * 0.69 + warp * 0.21, v * 2.2 + warp * 0.12 - time * 23) +
          0.38 * sample(a * 2, v * 5 - time * 47) -
          170;
        let heat =
          (1 - Math.abs(v - center) / spread - q * 0.43 + n * (0.002 + 0.009 * q)) * ease((1 - q) * 4);
        let j = (v * W + W - 1 - u) * 4;
        data[j] = 255;
        data[j + 1] = 39 + heat * 322;
        data[j + 2] = 6 + Math.pow(clamp(heat * 1.12), 3) * 239;
        data[j + 3] = 245 * clamp(heat * 4) * power;
      }
    }
    g.putImageData(buf, 0, 0);
    c.drawImage(surface, -514, -103, 520, 206);
    for (let i = 0; i < 63; i++) {
      let q = (i * 0.313 + time * 1.53) % 1;
      if (age < q * 0.65 || age > q * 0.65 + 2.4) continue;
      c.fillStyle = 'rgba(255,215,83,' + (1 - q) + ')';
      c.fillRect(-q * 553, q * (58 * wave(i * 31) - q * 97), 6, 2);
    }
  }
  const wings = new Path2D('M217 0H668V192L576 202L440 177L398 184L348 173L310 204L249 175L246 136L201 99Z');
  const trunk = new Path2D(
    'M170 202L226 159L267 149L315 167L353 147L420 173L478 192L531 193H668V376H0V262H183Z',
  );
  const throat = new Path2D('M0 0H214L223 118L254 169L233 250L164 253L146 230H0Z');
  function perched(c, t, p, bg, dragon) {
    caldera(c, t);
    const phase = (t + 1.7 + p) % 7,
      age = phase - 2,
      breath = wave(2.22 * t);
    const inhale = ease((phase - 1) / 0.85) * ease((2.46 - phase) / 0.56);
    const fire = ease(age / 0.3) * ease((2.46 - age) / 0.45);
    const angle = 0.026 * breath + 0.124 * inhale - 0.09 * fire;
    glow(c, 1080, 354, 206, 17, '#0b0302');
    c.save();
    c.translate(839, 75);
    c.scale(0.765, 0.765);
    function joint(mask, x, y, a, sy) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.scale(1, sy);
      c.translate(-x, -y);
      c.clip(mask);
      c.drawImage(dragon, 0, 0, 668, 376);
      c.restore();
    }
    joint(wings, 308, 179, 0.017 * wave(t * 1.52) - 0.037 * inhale, 1 + 0.036 * breath + 0.1 * inhale);
    joint(trunk, 231, 355, 0, 1 + 0.013 * breath);
    joint(throat, 219, 180, angle, 1);
    c.translate(219, 180);
    c.rotate(angle);
    c.translate(-178, 12);
    glow(c, 9, 0, 65, 35, 'rgba(255,72,0,' + (0.1 + fire * 0.9 + inhale * 0.42) + ')');
    if (age >= 0 && age < 3.1) {
      c.rotate(-0.16 - 0.07 * wave(4 * t));
      glow(c, -177, 3, 335, 125, 'rgba(255,91,0,' + fire * 0.44 + ')');
      plume(c, t, age);
    }
    c.restore();
  }
  // Coordinates measured on the side view normalized to 630 x 189.
  // The parked coupe is part of the plate. Trace its hood in source coordinates
  // so cars pass behind it as they enter and leave the harbor crossing.
  const bridgeMask = new Path2D('M852 452 Q912 464 942 498 L954 525 H2172 V430 H852Z');
  const traffic = [
    // Width, speed, phase, direction, hue. Draw the farther lane first.
    [42, 77, 110, 1, -62],
    [42, 77, 390, 1, 22],
    [42, 77, 710, 1, 0],
    [53, 94, 120, -1, 0],
    [53, 94, 482, -1, -86],
    [53, 94, 675, -1, 95],
  ];
  function race(c, t, p, bg, car) {
    c.save();
    c.scale(1500 / 2172, 500 / 724);
    c.clip(bridgeMask);
    c.scale(2172 / 1500, 724 / 500);
    for (const [w, speed, start, direction, hue] of traffic) {
      const k = w / 630;
      const distance = t * speed + start;
      const x = distance % 990;
      const left = direction === 1 ? 585 + x : 1550 - x;
      // Deck rises slightly toward the left. Follow its slope at both axles.
      const slope = 5 / 1228;
      const road = (direction === 1 ? 347 : 352) + (left - 650) * slope;
      c.save();
      c.translate(left, road);
      c.rotate(Math.atan(slope));
      c.scale(direction * k, k);
      glow(c, 315, -3, 364, 22, '#05010c');
      if (hue) c.filter = 'hue-rotate(' + hue + 'deg)';
      c.drawImage(car, 0, -183, 630, 189);
      c.filter = 'none';
      glow(c, 586, -63, 132, 38, '#bcfaff');
      glow(c, 51, -99, 104, 32, '#ff2456');
      c.fillStyle = '#eeffff';
      c.fillRect(553, -75, 42, 11);
      c.fillStyle = '#ff4779';
      c.fillRect(38, -111, 41, 12);
      for (const hub of [132, 494]) {
        glow(c, hub, 0, 75, 7, '#030310');
        c.save();
        c.translate(hub, -54);
        c.rotate(distance / (54 * k));
        c.beginPath();
        c.arc(0, 0, 43, 0, 2 * Math.PI);
        c.clip();
        c.drawImage(car, -hub, -129, 630, 189);
        c.strokeStyle = hue ? '#83fbff' : '#ff81ea';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, 40, 0, 4.8);
        c.stroke();
        for (let i = 0; i < 5; i++) {
          c.rotate((2 * Math.PI) / 5);
          c.fillStyle = i ? '#c6cded99' : '#fff';
          c.fillRect(10, -2, 25, 4);
        }
        c.restore();
      }
      c.restore();
    }
    c.restore();
  }
  function jungle(c, t, p, bg, atlas) {
    for (const [x, y, w, h] of [
      [747, 191, 72, 75],
      [881, 190, 13, 76],
      [970, 188, 146, 145],
      [1228, 188, 50, 76],
      [1086, 111, 160, 44],
    ]) {
      for (let i = 0; i < 36; i++) {
        const q = (i * 0.713 + t * (0.8 + (i % 4) * 0.12)) % 1;
        c.fillStyle = 'rgba(235,252,255,' + 0.34 * wave(q * Math.PI) + ')';
        c.fillRect(x + w * ((i * 0.613) % 1) - q * 15, y + h * q * q, 2, 8 + q * 20);
      }
      glow(c, x + w * 0.5 + 12 * wave(t), y + h, w * 1.1, 37 + 9 * wave(t * 2), '#edffff8c');
    }
    flock(c, t, p, atlas);
  }
  function ronin(c, t, p, bg, walk) {
    veil(c, t, -1);
    const travel = (t * 124 + 440) % 1860;
    const frame = Math.floor(travel / 19.5) % 8;
    const x = travel - 180;
    const size = 186;
    const cell = walk.width / 4;
    glow(c, x + 96, 426, 103, 9, '#090513ec');
    c.drawImage(walk, (frame % 4) * cell, Math.floor(frame / 4) * cell, cell, cell, x, 246, size, size);
    veil(c, t, 1);
    glow(c, 850 + 330 * wave(t * 0.37), 350, 600, 68, '#dbdaff55');
    c.fillStyle = '#ffadcada';
    for (let i = 0; i < 106; i++) {
      const y = (i * 83 + t * (24 + (i % 6) * 5)) % 490;
      c.beginPath();
      c.fillStyle = ['#ffadcada', '#ffd5dddf', '#bd324dcc'][i % 3];
      c.ellipse(
        (i * 327 + y * 0.8 + 42 * wave(t + i) + 1500) % 1500,
        y,
        3 + (i % 7),
        1.5 + (i % 3),
        t + i,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
  }
  const painters = { cosmic: launch, hell: perched, neon: race, wild: jungle, legends: ronin };
  // The escort atlas contains two separately lit vessels, with the engines at left.
  // Flight cycles are anchored on the eyes rather than the bounding box.
  // Frames have independent raised, forward, down and recovery feather poses.
  function flock(c, t, p, atlas) {
    const rows = [
      [0, 366, 218],
      [366, 365, 564],
      [731, 355, 918],
    ];
    for (let [row, start, alt, rate, size, hz] of [
      [2, 1060, 93, 91, 0.25, 2.05],
      [0, 631, 144, 126, 0.4, 2.36],
      [1, 268, 129, 108, 0.37, 2.72],
    ]) {
      const x = ((start + t * rate + 80 * (p - 0.5)) % 1840) - 165,
        arc = x * 0.006 + row * 1.8,
        glide = ease((wave(t * 1.5 + row * 4) - 0.5) * 3),
        beat = (t * hz + row * 0.15) % 1;
      const order = [0, 3, 1, 2, 1, 3],
        k = glide > 0.75 ? 3 : order[Math.floor(beat * 6)];
      const [sy, sh, eye] = rows[row],
        y = alt + 34 * wave(arc) + 13 * wave(x * 0.012) + 5 * wave(beat * 6.283) * (1 - glide);
      c.save();
      c.translate(x, y);
      c.rotate(0.13 * Math.cos(arc) + 0.08 * Math.cos(x * 0.012));
      c.scale(size * (1 + 0.16 * wave(arc)), size * (1 + 0.16 * wave(arc)));
      const top = row === 2 && k !== 2 ? 714 : sy,
        bottom = row === 0 && k === 2 ? 372 : row === 1 && k !== 2 ? 713 : sy + sh;
      c.drawImage(atlas, k * 362 + 1, top, 360, bottom - top, -241, top - eye, 360, bottom - top);
      c.restore();
    }
  }
  function veil(c, t, depth) {
    for (let i = 0; i < 10; i++) {
      const x = ((i * 212 + depth * t * 42 + 1800) % 2100) - 300;
      glow(
        c,
        x,
        301 + depth * 56 + 32 * wave(t * 0.42 + i * 22),
        290,
        42 + 19 * wave(i + 0.54 * t),
        depth > 0 ? '#d5cdff45' : '#c1dbff38',
      );
    }
  }

  window.denScenes = { mount };
})();
