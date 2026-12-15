'use strict';

// Keep native anchors, history and keyboard navigation. Never intercept scroll input.
let highlightTimer;
function highlightPortal() {
  const tile = [...document.querySelectorAll('.world-tile')].find(a => a.hash === location.hash);
  clearTimeout(highlightTimer);
  document.querySelector('.is-highlighted')?.classList.remove('is-highlighted');
  if (!tile) return;
  const card = document.querySelector(tile.hash + ' .game-card[href="' + tile.dataset.highlightGame + '"]');
  if (!card) return;
  card.classList.add('is-highlighted');
  highlightTimer = setTimeout(() => card.classList.remove('is-highlighted'), 8000);
}
window.addEventListener('hashchange', highlightPortal);
document.querySelectorAll('.world-tile').forEach(tile => {
  tile.addEventListener('click', () => {
    if (tile.hash === location.hash) highlightPortal();
  });
});
highlightPortal();

const preference = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector('#motion');
const actors = {
  cosmic: ['capital'], hell: ['wyrm', 'fire'], neon: ['racer'],
  wild: ['../cinema/toucan'], legends: ['stride']
};
const active = new Set();
const clamp = n => Math.max(0, Math.min(n, 1));
const wave = Math.sin;
let motion, request = 0, previous = 0;

function schedule() {
  if (!request && active.size && !document.hidden) request = requestAnimationFrame(render);
}
function setMotion(enabled) {
  motion = enabled;
  toggle.hidden = false;
  toggle.textContent = enabled ? 'Motion on' : 'Motion off';
  toggle.setAttribute('aria-pressed', enabled);
  schedule();
}
toggle.onclick = () => setMotion(!motion);
preference.addEventListener('change', () => setMotion(!preference.matches));
setMotion(!preference.matches);
document.addEventListener('visibilitychange', () => {
  previous = 0;
  schedule();
});

// Static landscapes use responsive images. Only transparent effects are redrawn.
const observer = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    const scene = target.scene;
    if (!isIntersecting) {
      active.delete(scene);
      continue;
    }
    scene.layers ??= actors[scene.kind].map(name => {
      const img = new Image();
      img.onload = schedule;
      img.src = 'assets/arcade/' + name + '.webp';
      return img;
    });
    active.add(scene);
  }
  schedule();
});
const resize = new ResizeObserver(entries => {
  for (const {target, contentRect} of entries) {
    const width = Math.min(1920, Math.round(contentRect.width * devicePixelRatio));
    target.width = width;
    target.height = Math.round(width / 3);
  }
  schedule();
});
for (const canvas of document.querySelectorAll('.panorama canvas')) {
  const kind = canvas.closest('section').dataset.world;
  const bg = canvas.previousElementSibling;
  bg.addEventListener('load', schedule);
  canvas.scene = {kind, bg, canvas, ctx:canvas.getContext('2d'), elapsed:0};
  observer.observe(canvas);
  resize.observe(canvas);
}
function render(now) {
  request = 0;
  // A high-refresh monitor should not multiply the cost of the effect layers.
  if (motion && previous && now - previous < 15.5) return schedule();
  const dt = Math.min(.05, (now - previous) / 1000);
  previous = now;
  for (const scene of active) {
    const {ctx, canvas, layers, bg, kind} = scene;
    if (!bg.naturalWidth || !layers.every(i => i.naturalWidth)) continue;
    if (motion) scene.elapsed += dt;
    const clock = motion ? scene.elapsed : 0;
    const rect = canvas.getBoundingClientRect();
    const progress = motion ? clamp((innerHeight - rect.top) / (innerHeight + rect.height)) : .5;
    ctx.setTransform(canvas.width / 1500, 0, 0, canvas.height / 500, 0, 0);
    ctx.clearRect(0, 0, 1500, 500);
    ctx.save();
    painters[kind](ctx, clock, progress, bg, ...layers);
    ctx.restore();
  }
  if (motion) schedule();
}
function glow(c,x,y,w,h,color) {
  c.save();
  c.translate(x,y);
  c.scale(w,h);
  const gradient = c.createRadialGradient(0,0,0,0,0,1);
  gradient.addColorStop(0,color);
  gradient.addColorStop(1,'transparent');
  c.fillStyle = gradient;
  c.fillRect(-1,-1,2,2);
  c.restore();
}
function launch(c,t,p,bg,ship) {
  const phase = (t + 1.6 + 3*p) % 10;
  const lift = clamp(phase / 3);
  const boost = clamp((phase - 5) / 1.6);
  const x = 130 + 48*phase + boost**3 * 1150;
  const y = 260 - 95 * lift**2 * (3-2*lift) - 46*boost;
  c.globalAlpha = clamp(phase * 2);
  glow(c,330,337,250,19,'#040718dd');
  for (const offset of [0,35]) {
    const length = 90 + 14*wave(t*30) + 650*boost;
    glow(c,x-length*.4,y+offset,length*.7,17,'#209dff');
    glow(c,x-length*.23,y+offset,length*.48,6,'#ddffff');
  }
  c.drawImage(ship,x,y-80,455,183);
  c.globalAlpha = boost * (1-clamp((phase-6.6)*2));
  glow(c,1180,132,1200,35,'#91eaff');
}

// Partition the painted silhouette at the shoulder and base of the neck.
// Transform around these joints while the feet stay fixed on the basalt ledge.
const wing = new Path2D('M0 0H626V295L445 312L363 276L258 305L196 267L0 224Z');
const neck = new Path2D('M0 224L196 267L206 326L143 394H0Z');
const body = new Path2D('M0 390H137L194 323L185 251L258 290L363 261L445 300L626 283V465H0Z');
function perched(c,t,p,bg,dragon,fire) {
  const breath = wave(t*2.3);
  const phase = (t+1.7+p) % 7;
  const flare = clamp((phase-2)*3) * clamp((4.7-phase)*2);
  const angle = .055*breath - .16*flare;
  glow(c,1080,358,200,15,'#0b0302');
  c.save();
  c.translate(856,39);
  c.scale(.69,.69);
  function joint(path,x,y,rotation,sx,sy) {
    c.save();
    c.translate(x,y);
    c.rotate(rotation);
    c.scale(sx,sy);
    c.translate(-x,-y);
    c.clip(path);
    c.drawImage(dragon,0,0);
    c.restore();
  }
  joint(wing,298,279,.027*wave(t*1.65),1,1+.04*breath);
  joint(body,265,451,0,1,1+.015*breath);
  joint(neck,196,300,angle,1.03,1.03);
  c.translate(196,300);
  c.rotate(angle);
  c.translate(-161,35);
  if (flare) {
    const length = (475+30*wave(t*31))*flare;
    const height = length*(.46+.06*wave(t*25));
    glow(c,-75,0,225,120,'#ff6400ca');
    c.drawImage(fire,-length,-height*.54,length,height);
  }
  c.restore();
  for (let i=0;i<48;i++) {
    const q = (i*.369+t*.37)%1;
    c.fillStyle = 'rgba(255,170,54,'+(1-q)+')';
    c.fillRect(218+q*140*wave(i)+18*wave(t+i),116-q*127,2,4);
  }
}
function race(c,t,p,bg,car) {
  for (const far of [true,false]) {
    const w = far ? 224 : 334;
    const h = w*.3;
    const x = ((t/(far?5.8:4.2)+(far ? .57 : .28)+p*.14)%1)*(1500+w)-w;
    const y = far ? 383 : 455;
    c.save();
    glow(c,x+w/2,y,w*.6,11,'#05010c');
    glow(c,x+w,y-h*.35,w*.4,10,'#c6fcff');
    glow(c,x-w*.13,y-h*.54,w*.33,6,'#ff156e');
    if (far) c.filter='hue-rotate(110deg)';
    c.drawImage(car,x,y-h,w,h);
    c.translate(x,y);
    c.scale(1,-.65);
    c.globalAlpha=.23;
    c.drawImage(car,0,-h,w,h);
    c.restore();
  }
  c.fillStyle='#bcdfff70';
  for(let i=0;i<120;i++){
    const y = (i*79+t*(620+i%5*60))%500;
    c.fillRect((i*117+1500-y*.09)%1500,y,1,14);
  }
}
function jungle(c,t,p,bg,bird) {
  // A narrow feathered swath of near foliage sways independently of the cliffs.
  for (let i=0;i<20;i++) {
    const y = 300+i*10;
    const dx = 5*wave(t*1.7+i*.07)*wave(i*Math.PI/20);
    c.drawImage(bg,0,bg.height*y/500,bg.width*.145,bg.height*.021,dx,y,218,10.5);
  }
  for(const [x,y,w,h] of [[753,191,46,75],[882,193,32,93],[972,188,158,135],[1230,181,52,78],[1110,115,113,45]]){
    for(let i=0;i<36;i++){
      const q=(i*.713+t*(.8+i%4*.12))%1;
      c.fillStyle='rgba(235,252,255,'+(.34*wave(q*Math.PI))+')';
      c.fillRect(x+w*((i*.613)%1)-q*15,y+h*q,2,14);
    }
    glow(c,x+w*.5+12*wave(t),y+h,w*1.1,37+9*wave(t*2),'#edffff8c');
  }
  const x = ((t/13+.19+.18*p)%1)*1700-200;
  c.drawImage(bird,x,80+35*wave(t*1.4),131,108);
}
function ronin(c,t,p,bg,walk) {
  const travel = (t*124+440)%1860;
  const frame = Math.floor(travel/19.5)%8;
  const x = travel-180;
  const size = 186;
  const cell = walk.width/4;
  glow(c,x+96,426,103,9,'#090513ec');
  c.drawImage(walk,frame%4*cell,Math.floor(frame/4)*cell,cell,cell,x,246,size,size);
  glow(c,850+330*wave(t*.37),350,600,68,'#dbdaff55');
  c.fillStyle='#ffadcada';
  for(let i=0;i<38;i++) {
    const y=(i*83+t*(24+i%6*5))%490;
    c.beginPath();
    c.ellipse((i*327+y*.8+22*wave(t+i))%1500,y,4,1.6,t+i,0,Math.PI*2);
    c.fill();
  }
}
const painters = { cosmic:launch, hell:perched, neon:race, wild:jungle, legends:ronin };
