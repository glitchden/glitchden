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
const lobby=document.querySelector('#worlds');
let inLobby=false;
function syncLobby(){lobby.classList.toggle('playing',!!motion&&inLobby&&!document.hidden)}
new IntersectionObserver(([entry])=>{inLobby=entry.intersectionRatio>=.001;syncLobby()},{threshold:.001}).observe(lobby);
document.addEventListener('visibilitychange',syncLobby);
function setMotion(enabled) {
  motion = enabled;syncLobby();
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
  convoy(c,t);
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
  caldera(c,t);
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
  sentries(c,t);
  for (let i=0;i<48;i++) {
    const q = (i*.369+t*.37)%1;
    c.fillStyle = 'rgba(255,170,54,'+(1-q)+')';
    c.fillRect(218+q*140*wave(i)+18*wave(t+i),116-q*127,2,4);
  }
}
// Coordinates measured on the side view normalized to 630 x 189.
// Tire bottoms at y=183. The panorama's lane divider runs straight at y=415.
function race(c,t,p,bg,car) {
 for(const far of [true,false]){
 const w=far?242:352,k=w/630,road=far?384:459;
 const distance=t*(far?274:376)+(far?1010:392);
 const x=distance%(1500+w)-w;
 c.save();
 c.translate(x,road);c.scale(k,k);
 glow(c,315,-3,364,22,'#05010c');
 glow(c,604,-64,236,17,'#c6fcff');
 glow(c,-46,-98,224,14,'#ff156e');
 c.save();c.scale(1,-.55);c.globalAlpha=.19;c.drawImage(car,0,-183,630,189);c.restore();
 if(far)c.filter='hue-rotate(105deg)';
 c.drawImage(car,0,-183,630,189);
 c.filter='none';
 for(const hub of [132,494]){
 glow(c,hub,0,75,7,'#030310');
 c.save();c.translate(hub,-54);
 c.rotate(distance/(54*k));
 c.beginPath();c.arc(0,0,43,0,2*Math.PI);c.clip();
 c.drawImage(car,-hub,-129,630,189);
 c.strokeStyle=far?'#83fbff':'#ff81ea';c.lineWidth=4;
 c.beginPath();c.arc(0,0,40,0,4.8);c.stroke();
 for(let i=0;i<5;i++){
 c.rotate(2*Math.PI/5);c.fillStyle=i?'#c6cded99':'#fff';c.fillRect(10,-2,25,4)
 }
 c.restore()
 }
 c.restore()
 }
 c.fillStyle='#bcdfff70';
 for(let i=0;i<120;i++){
 const y=(i*79+t*(620+i%5*60))%500;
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
  for(const [x,y,w,h] of [[747,191,72,75],[881,190,13,76],[970,188,146,145],[1228,188,50,76],[1086,111,160,44]]){
    for(let i=0;i<36;i++){
      const q=(i*.713+t*(.8+i%4*.12))%1;
      c.fillStyle='rgba(235,252,255,'+(.34*wave(q*Math.PI))+')';
      c.fillRect(x+w*((i*.613)%1)-q*15,y+h*q*q,2,8+q*20);
    }
    glow(c,x+w*.5+12*wave(t),y+h,w*1.1,37+9*wave(t*2),'#edffff8c');
  }
  wildlife(c,t);
  const x = ((t/13+.19+.18*p)%1)*1700-200;
  c.drawImage(bird,x,80+35*wave(t*1.4),131,108);
}
function ronin(c,t,p,bg,walk) {
  veil(c,t,-1);
  const travel = (t*124+440)%1860;
  const frame = Math.floor(travel/19.5)%8;
  const x = travel-180;
  const size = 186;
  const cell = walk.width/4;
  glow(c,x+96,426,103,9,'#090513ec');
  c.drawImage(walk,frame%4*cell,Math.floor(frame/4)*cell,cell,cell,x,246,size,size);
  veil(c,t,1);
  glow(c,850+330*wave(t*.37),350,600,68,'#dbdaff55');
  c.fillStyle='#ffadcada';
  for(let i=0;i<106;i++) {
    const y=(i*83+t*(24+i%6*5))%490;
    c.beginPath();
    c.fillStyle=["#ffadcada","#ffd5dddf","#bd324dcc"][i%3];c.ellipse((i*327+y*.8+42*wave(t+i)+1500)%1500,y,3+i%7,1.5+i%3,t+i,0,Math.PI*2);
    c.fill();
  }
}
const painters = { cosmic:launch, hell:perched, neon:race, wild:jungle, legends:ronin };
// Distant escorts travel on separate depth planes behind the launch pad.
const scout = new Path2D('M-47 -4L-68 -28L-31 -21L-3 -8L29 -7L66 2L17 9L-32 23L-22 9L-53 7Z');
const barge = new Path2D('M-57 -12H-40L-32 -25H-2L14 -11H41L62 2L46 12H-13L-27 19H-45L-39 10H-59Z');
function convoy(c,t){
 for(let i=0;i<5;i++){
 const x=((t*(24+i*8)+[420,1090,745,1530,1350][i])%1780)-140;
 const y=[82,145,224,65,302][i]+17*wave(.65*t+i*3);
 const k=[.53,.83,.42,1.14,.94][i],color=i%2?'#ffb26d':'#60efff';
 c.save();c.translate(x,y);c.scale(k,k);c.rotate(.08*wave(t*.56+i));
 glow(c,-76,0,65+6*wave(t*17),10,color);
 const hull=c.createLinearGradient(0,-24,0,17);
 ['#fdedff','#8190b3','#26304b','#070e22','#466594'].forEach((v,j)=>hull.addColorStop(j/4,v));
 c.fillStyle=hull;c.strokeStyle='#acc7e8';c.lineWidth=1.2;
 const shape=i%2?barge:scout;
 c.fill(shape);c.stroke(shape);
 c.fillStyle='#14162d';c.fillRect(-39,-5,62,12);
 c.fillStyle=color;c.fillRect(-55,-6,4,12);c.fillRect(18,-5,14,4);
 for(let j=0;j<6;j++)c.fillRect(-33+j*7,-1,4,2);
 c.fillStyle='#d6f6ff';c.fillRect(-59,-2,5,4);
 c.restore()
 }
}
const river=new Path2D('M731 328 Q767 343 702 347 Q759 357 581 382 Q473 391 555 409 Q613 425 453 452 Q356 470 495 500');
const fiend=new Path2D('M-24 0L-17 -6L-19 -27L-11 -38L-22 -60L-30 -48L-34 -28L-40 -39L-37 -67L-26 -73L-32 -88L-15 -76L-9 -81Q-26 -93 -18 -107L-6 -91L6 -91L18 -107Q26 -93 9 -81L15 -76L32 -88L26 -73L37 -67L40 -39L34 -28L30 -48L22 -60L11 -38L19 -27L17 -6L24 0H8L7 -19L0 -31L-7 -19L-8 0Z');
function caldera(c,t){
 c.save();c.lineCap='round';
 const heat=c.createLinearGradient(0,330,0,500);
 heat.addColorStop(0,'#ffa43944');heat.addColorStop(1,'#ff5306b0');
 c.strokeStyle=heat;c.lineWidth=13;c.stroke(river);
 c.setLineDash([24,20,8,32]);c.lineDashOffset=-t*52;c.strokeStyle='#fff399ac';c.lineWidth=4;c.stroke(river);
 c.setLineDash([]);
 for(const [x,y,dx,h] of [[1371,181,-4,66],[1249,246,-38,76],[55,305,12,77]]){
 for(let j=0;j<11;j++){
 const q=(j*.371+t*1.28)%1;
 c.fillStyle='#ffce5199';c.fillRect(x+j%4*3+dx*q,y+h*q*q,2,4+q*12)
 }
 glow(c,x+dx,y+h,48,22+wave(t*5)*4,'#ff6816ab')
 }
 c.restore();
 for(let i=0;i<7;i++){
 const x=800+245*wave(t*.33+i*1.7),y=167+64*wave(t*.82+i*3.2);
 c.save();c.translate(x,y);c.scale(.32+i*.075,.32+i*.075);
 for(const side of [-1,1]){
 c.save();c.scale(side,1);c.rotate(.7*wave(t*6+i));c.fillStyle='#210e15';
 c.fill(new Path2D('M-2 0Q12 -23 43 -17Q26 -9 30 4Q18 -1 15 9L0 6Z'));c.restore()
 }
 c.fillRect(-4,-5,8,19);c.restore()
 }
}
function sentries(c,t){
 for(const [x,y,k] of [[1258,384,.76],[1374,405,1.04],[1158,370,.52]]){
 glow(c,x,y,47,7,'#160408');c.save();c.translate(x,y);
 c.scale(k,k*(1+.033*wave(t*2+x)));c.rotate(.03*wave(t*1.6+y));
 c.fillStyle='#200e16';c.strokeStyle='#f36934';c.lineWidth=1.3;c.fill(fiend);c.stroke(fiend);
 glow(c,0,-83,20,9,'#ff3600');c.fillStyle='#ffee74';
 c.fillRect(-7,-85,5,3);c.fillRect(2,-85,5,3);
 c.fillStyle='#ff530e';c.fill(new Path2D('M-14 -68L0 -61L14 -68L0 -48Z'));
 c.restore()
 }
}

const feather=new Path2D('M-9 0Q-16 -32 -63 -38L-50 -28L-61 -30L-47 -22L-53 -21Q-29 -6 -16 5Z');
function wildlife(c,t){
 for(let i=0;i<5;i++){
 const x=(t*(82+i*7)+i*340+526)%1750-130,y=124+27*i+44*wave(.93*t+i*2);
 const k=.44+i*.1;
 c.save();c.translate(x,y);c.scale(k,k);c.rotate(.21*Math.cos(t*.93+i*2));
 const flap=wave(7*t+i);
 c.fillStyle='#113153';c.fill(new Path2D('M-11 3L-81 19L-24 -1Z'));
 c.save();c.scale(-.63,.8);c.rotate(flap*.95);c.fill(feather);c.restore();
 c.fillStyle=i%2?'#f3491f':'#0d92bd';
 c.beginPath();c.ellipse(-9,0,24,9,-.19,0,7);c.ellipse(9,-6,10,10,0,0,7);c.fill();
 c.fillStyle='#ffca4a';c.fill(new Path2D('M16 -11Q28 -10 22 2L15 -3Z'));
 c.fillStyle='#08091a';c.fillRect(10,-10,4,4);
 c.save();c.rotate(.98*flap);
 c.fillStyle='#103676';c.fill(feather);
 c.scale(.72,.78);c.fillStyle='#08d4dc';c.fill(feather);
 c.scale(.68,.6);c.fillStyle='#ffcf39';c.fill(feather);
 c.restore();c.restore()
 }
 for(let i=0;i<9;i++){
 const x=292+i*115+62*wave(t*1.54+i*72),y=376+57*wave(t*2+i);
 c.save();c.translate(x,y);c.rotate(.46*wave(t*3+i));
 c.scale(.15+Math.abs(wave(t*10+i)),1);
 for(let side of [1,-1]){
 c.scale(side,1);c.fillStyle=i%2?'#4edaff':'#ff9d31';c.strokeStyle='#15151e';c.lineWidth=2;
 c.beginPath();c.ellipse(8,-4,7,13,.8,0,7);c.ellipse(6,7,5,7,-.6,0,7);c.fill();c.stroke();
 }
 c.restore()
 }
}
function veil(c,t,depth){
 for(let i=0;i<10;i++){
 const x=(i*212+depth*t*42+1800)%2100-300;
 glow(c,x,301+depth*56+32*wave(t*.42+i*22),290,42+19*wave(i+.54*t),depth>0?'#d5cdff45':'#c1dbff38')
 }
}
