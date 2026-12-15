'use strict';
const ctx = field.getContext('2d'),
  pi = Math.PI;
let g = ctx;
const pos = (p) => [(stage ? 0 : 500) - camera() + (p.x - p.y) * 0.6, 326 + (p.x + p.y) * 0.34];
function rect(x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function oval(x, y, w, h, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, 2 * pi);
  g.fill();
}
function poly(color, ...p) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fill();
}
function line(color, w, ...p) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
}
function text(t, x, y, color = '#fff2d8', size = 20) {
  g.textAlign = 'center';
  g.font = 'bold ' + size + 'px Georgia';
  g.fillStyle = '#080711';
  g.fillText(t, x + 1, y + 2);
  g.fillStyle = color;
  g.fillText(t, x, y);
}
function light(x, y, r, color) {
  const a = g.createRadialGradient(x, y, 0, x, y, r);
  a.addColorStop(0, color);
  a.addColorStop(1, 'transparent');
  rect(x - r, y - r, 2 * r, 2 * r, a);
}
function scenery() {
  ground = document.createElement('canvas');
  ground.width = 1000;
  ground.height = 600;
  g = ground.getContext('2d');
  rect(0, 0, 1000, 600, ['#160f15', '#08151c', '#2d090d'][stage]);
  let seed = 84;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = -10; i <= 10; i++)
    for (let j = -10; j <= 10; j++) {
      const [x, y] = pos({ x: i * 36, y: j * 36 });
      const path = Math.abs(i) <= 1 || Math.abs(j) <= 1;
      const hue = [23, 182, 3][stage];
      poly(
        'hsl(' + hue + ' ' + (path ? 12 : 23) + '% ' + (14 + rnd() * 7 + (path ? 9 : 0)) + '%)',
        x - 21,
        y,
        x,
        y - 12,
        x + 21,
        y,
        x,
        y + 12,
      );
      line('#ffffff12', 1, x - 19, y, x, y - 11, x + 17, y - 1);
      for (let k = 0; k < 12; k++)
        rect(
          x + rnd() * 23 - 11,
          y + rnd() * 9 - 4,
          rnd() * 4,
          1,
          rnd() > 0.5 ? '#0c091344' : '#c9ba9330',
        );
    }
  // Inlaid brass seal at the center of the square.
  g.save();
  g.translate(500, 326);
  g.scale(1, 0.566);
  for (const radius of [121, 134, 160]) {
    g.beginPath();
    g.arc(0, 0, radius, 0, 2 * pi);
    g.strokeStyle = '#c78c484d';
    g.lineWidth = 3;
    g.stroke();
  }
  for (let j = 0; j < 24; j++) {
    g.rotate(pi / 12);
    line('#d1a36d55', 3, 0, 139, 0, 154);
    if (j % 3 === 0) poly('#e3bd7544', -8, 110, 0, 71, 8, 110, 0, 119);
  }
  g.restore();
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = 500 + side * (120 + i * 75),
        y = 105 + i * 38;
      g.save();
      g.translate(x, y);
      if (stage === 0 && i % 2 === 0) {
        poly('#604138', -65, -22, 0, -51, 69, -22, 69, 10, 0, 39, -65, 6);
        poly('#302129', 0, -51, 69, -22, 69, 10, 0, 39);
        for (let j = 0; j < 5; j++) line('#2e1917', 4, -64, -20 + j * 7, 0, 10 + j * 7, 68, -21 + j * 7);
        poly('#4d2830', -81, -29, -39, -91, 42, -64, 80, -25, 0, 12);
        for (let j = 0; j < 8; j++)
          line('#a45237', 3, -74 + j * 10, -30 + j * 5, -34 + j * 10, -88 + j * 4);
        poly('#241922', 0, 12, 42, -64, 80, -25);
        rect(-42, -6, 19, 18, '#ffac53');
        rect(-34, -6, 3, 18, '#382225');
        light(-33, 1, 53, '#ff761e99');
      } else if (stage === 1) {
        oval(0, 0, 55, 15, '#03070b99');
        line('#14141c', 17, 0, 0, 8, -66, -8, -105);
        line('#13141a', 8, 5, -44, -35, -68, -43, -96);
        line('#15141b', 6, 4, -54, 39, -82, 43, -112);
        for (let j = -1; j <= 1; j++) {
          rect(j * 29 - 7, 3, 14, 28, '#445057');
          rect(j * 29 - 13, 9, 26, 6, '#596971');
        }
      } else {
        poly('#19151f', -28, 4, -15, -69, 0, -100, 15, -72, 26, 5);
        poly('#493541', -28, 4, -15, -69, 0, -100, -5, 2);
        line('#f65b23', 3, -6, -71, -10, -43, 0, -26, -3, -6);
      }
      g.restore();
    }
  for (const x of [60, 940])
    for (const y of [400, 510]) {
      const col = ['#ff982a', '#5efaef', '#ff3b15'][stage];
      rect(x - 5, y - 44, 10, 46, '#322a31');
      light(x, y - 45, 105, col + '88');
      oval(x, y - 47, 9, 16, col);
    }
  g = ctx;
}
function actor(e) {
  const [x, y] = pos(e),
    player = e === hero,
    ally = e === pet,
    boss = e.boss;
  const skin = player
    ? '#efbe86'
    : ally
      ? '#dcffd5'
      : boss
        ? '#ed582b'
        : ['#93ac69', '#70c3b1', '#dd8550', '#baddff', '#f4bd6d'][stage];
  const mail = player
    ? s.gear[2] != null
      ? '#e0bd75'
      : '#b4b5cc'
    : ally
      ? '#93d598'
      : ['#4e5235', '#416574', '#802928', '#566bae', '#734124'][stage];
  if (!player && !ally) {
    if (stage === 1) light(x, y - 28, 48, '#20ffdb55');
    if (stage === 2) light(x, y - 28, boss ? 110 : 42, '#ff360067');
  }
  const stride = Math.sin(time * 12) * 4 * ((player && !hero.walk) || e.freeze > 0 ? 0 : 1);
  g.save();
  g.translate(x, y);
  g.scale((player ? e.face : x < pos(hero)[0] ? 1 : -1) * (boss ? 1.85 : 1.27), boss ? 1.85 : 1.27);
  oval(0, 1, 17, 6, '#07040ac9');
  if (player || ally || e === target)
    oval(0, 0, 17, 4, player ? '#ffcb6c88' : ally ? '#73fa9699' : '#ff5139aa');
  if (e.flash > 0) g.filter = 'brightness(2.7)';
  if (e.freeze > 0) g.filter = 'hue-rotate(140deg) brightness(1.7)';
  if (player || boss) poly('#9a1c23', -9, -36, 4, -26, -8, -5, -23, -8);
  for (let d of [-1, 1]) {
    rect(d * 6 - 4, -19, 8, 15, '#35232a');
    rect(d * 6 - 4, -8 + d * stride, 11, 7, '#17131d');
  }
  poly('#151320', -14, -33, 0, -40, 14, -32, 10, -13, -9, -13);
  poly(mail, -10, -32, -2, -36, 10, -32, 7, -19, -7, -19);
  rect(-9, -19, 18, 5, '#482a25');
  rect(-1, -19, 4, 5, '#efbf64');
  for (let d of [-1, 1]) {
    rect(d * 12 - 4, -32, 9, 10, mail);
    rect(d * 12 - 4, -32, 9, 3, '#fff0c688');
    rect(d * 13 - 3, -23, 6, 7, skin);
  }
  rect(-9, -50, 19, 17, '#160f19');
  rect(-7, -48, 16, 13, skin);
  rect(-9, -52, 19, 7, player ? '#8993ae' : '#382b31');
  if (player) {
    rect(-7, -54, 14, 3, '#e2d0af');
    rect(-8, -46, 18, 7, '#201927');
    rect(-9, -36, 16, 5, '#d72e1e');
  }
  if (!player && !ally && stage === 1) {
    poly('#173241', -16, -37, 0, -64, 15, -36, 10, -13, 0, -6, -12, -20);
    rect(-8, -49, 16, 12, '#101423');
  }
  if (!player && !ally && stage === 2) {
    poly('#be4928', -15, -41, -18, -60, -4, -47, 11, -44, 16, -57, 12, -34);
  }
  if (boss) {
    for (const d of [-1, 1]) poly('#ffa545', d * 6, -48, d * 20, -65, d * 12, -43);
  }
  rect(-2, -44, 3, 3, player ? '#fff4c8' : '#ff432d');
  rect(6, -44, 3, 3, player ? '#fff4c8' : '#ff432d');
  if (player && s.items.length) {
    g.translate(14, -22);
    g.rotate(hero.swing > 0 ? 1.45 - hero.swing * 7 : 0.36);
    const type = stats().weapon;
    if (type === 'Bow') {
      line('#ffc465', 4, 0, -21, 10, 0, 0, 20);
      line('#ddd', 1, 0, -21, 0, 20);
    } else {
      rect(-2, -28, 4, 39, '#9b5f32');
      if (type === 'Staff') oval(0, -34, 7, 10, '#d296ff');
      else if (type === 'Mace') {
        rect(-8, -36, 16, 16, '#b9a594');
        rect(-8, -33, 16, 3, '#ffca77');
      } else {
        rect(-9, -5, 18, 4, '#eca945');
        const h = type === 'Dagger' ? 20 : 38;
        poly('#e5faff', -4, -5, -3, -h, 0, -h - 6, 4, -h, 4, -5);
      }
    }
  }
  g.restore();
  if (!player && !ally) {
    const w = boss ? 92 : 40;
    rect(x - w / 2, y - (boss ? 126 : 84), w, 5, '#210b12');
    rect(x - w / 2, y - (boss ? 126 : 84), (w * e.hp) / e.max, 5, '#ff5843');
  }
}
function draw() {
  if (stage) paintRoad();
  else {
    if (!ground) scenery();
    g.drawImage(ground, 0, 0);
    if (s.cleared) villagers();
  }
  if (!stage)
    for (const x of [244, 756]) {
      const y = 338;
      oval(x, y, 22, 8, '#0c0709aa');
      rect(x - 6, y - 53, 12, 54, '#171119');
      poly('#402836', x - 20, y - 58, x + 20, y - 58, x + 9, y - 37, x - 9, y - 37);
      line('#cd8454', 4, x - 19, y - 56, x + 19, y - 56);
      const flicker = reduced.matches ? 0 : 6 * Math.sin(time * 13 + x);
      light(x, y - 63, 83 + flicker, '#ff812c8a');
      poly('#fa762e', x - 12, y - 57, x + flicker, y - 93, x + 11, y - 57);
      poly('#ffefaa', x - 7, y - 57, x - flicker, y - 76, x + 8, y - 57);
    }
  const color = ['#ff953a', '#64f4db', '#ff4729', '#84ddff', '#f1bc62'][stage];
  for (let i = 0; i < (reduced.matches ? 0 : 56); i++)
    rect((i * 217 + time * 9) % 1000, 580 - ((i * 139 + time * 25) % 580), 2, 3, color + '8a');
  if (!s.items.length) {
    light(575, 299, 60, '#ffbd38cc');
    rect(572, 263, 6, 48, '#fff');
    rect(562, 273, 26, 5, '#ffbd49');
    text('Take sword', 575, 251);
  }
  if (goal) {
    const [x, y] = pos(goal);
    oval(x, y, 10, 4, '#effaff88');
  }
  for (const e of foes)
    if (e.warn) {
      const [x, y] = pos(e.warn);
      const w = e.warn,
        p = 1 - w.t / w.duration,
        rx = w.radius * 0.849,
        ry = w.radius * 0.481;
      const col = w.big ? '#ff5143' : '#ffc451';
      oval(x, y, rx, ry, w.big ? '#b9001f73' : '#ff930944');
      oval(x, y, rx * p, ry * p, col + '85');
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, 2 * pi);
      g.strokeStyle = col;
      g.lineWidth = 3;
      g.stroke();
      if (w.big) text(w.echo ? 'AFTERSHOCK' : 'ERUPTION', x, y - ry - 18, '#fff0ca', 21);
    }
  [...foes, hero, ...(pet ? [pet] : [])].sort((a, b) => a.x + a.y - b.x - b.y).forEach(actor);
  const [hx, hy] = pos(hero);
  if (ward > 0) {
    light(hx, hy - 32, 79, '#48ffda88');
    oval(hx, hy, 35, 10, '#97ffed88');
  }
  if (hero.primed) text('✦', hx, hy - 92, '#76ffeb', 26);
  for (const e of foes) {
    const [x, y] = pos(e);
    if (e.herald) text('HERALD', x, y - 99, '#ffae36', 17);
    if (e.warn) {
      const w = e.warn,
        b = e.boss ? 144 : 95;
      const color = w.big ? '#ff6657' : '#ffbc54';
      rect(x - 30, y - b, 60, 6, '#190707');
      rect(x - 30, y - b, 60 * (1 - w.t / w.duration), 6, color);
      text('!', x, y - b - 4, color, 24);
    }
  }
  if (hurt > 0 && !reduced.matches) {
    g.strokeStyle = '#f8443399';
    g.lineWidth = 17;
    g.strokeRect(0, 0, 1000, 600);
  }
  for (const f of fx) {
    const [x, y] = pos(f),
      [u, v] = pos({ x: f.u, y: f.v }),
      a = f.life / 0.32;
    g.globalAlpha = a;
    if (f.kind === 'arrow') {
      g.save();
      g.translate(x + (u - x) * (1 - a), y - 28 + (v - y) * (1 - a));
      g.rotate(Math.atan2(v - y, u - x));
      line(f.color, 3, -46, 0, 0, 0);
      poly('#fff7cc', 9, 0, -8, -6, -4, 0, -8, 6);
      g.restore();
    } else if (f.kind === 'ray') line(f.color, 4, x, y - 28, u, v - 26);
    else if (f.kind === 'ring') {
      g.strokeStyle = f.color;
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(x, y, f.size * (1 - a) * 0.85, f.size * (1 - a) * 0.48, 0, 0, 2 * pi);
      g.stroke();
    } else if (f.kind === 'slash') {
      g.save();
      g.translate(u, v - 31);
      g.rotate(Math.atan2(v - y, u - x));
      const theta = (1 - a) * 2.5 - 1.25;
      g.beginPath();
      g.arc(-34, 0, 50, theta - 0.94, theta + 0.38);
      g.lineWidth = 7 * a;
      g.strokeStyle = f.color;
      g.stroke();
      if (!reduced.matches) {
        light(0, 0, 55, f.color + '75');
        for (let j = 0; j < 6; j++) {
          const angle = j * 2.4,
            r = (1 - a) * 62;
          line(
            f.color,
            2,
            r * Math.cos(angle),
            r * Math.sin(angle),
            (r + 11) * Math.cos(angle),
            (r + 11) * Math.sin(angle),
          );
        }
      }
      g.restore();
    } else text(f.kind, x, y - 64 - 40 * (1 - a), f.color, 25);
    g.globalAlpha = 1;
  }
  rect(0, 0, 1000, 66, '#090812dd');
  text(names[stage], 500, 27, '#ffcd8d', 25);
  text(
    s.items.length ? objective() : 'Claim the fallen guard’s blade',

    500,
    54,
  );
  if (until > time) {
    rect(210, 553, 580, 43, '#080710dd');
    text(banner, 500, 582, '#ffd581', 23);
  }
}
let last = 0;
function frame(now) {
  if (now - last < 15) {
    requestAnimationFrame(frame);
    return;
  }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  hud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
