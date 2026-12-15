document.getElementById('year').textContent=new Date().getFullYear();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const worldSections=[...document.querySelectorAll('.world-section')];
const palettes={cosmic:['#071629','#67e6f0','#b49aff'],hell:['#220910','#ff6a3d','#ffc06b'],neon:['#071629','#4eeaff','#b36dff'],wild:['#06201f','#65e0ca','#e6bd80'],legends:['#160f27','#c4a2ff','#ef9bb9']};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let progress=0,active='cosmic',raf=false;
function updateScroll(){const vh=innerHeight;let best=null,bestDist=Infinity;for(const s of worldSections){const r=s.getBoundingClientRect(),p=clamp((vh-r.top)/(r.height+vh*.25),0,1);s.style.setProperty('--world-progress',p.toFixed(4));const d=Math.abs(r.top+Math.min(r.height,vh)*.5-vh*.5);if(d<bestDist){bestDist=d;best=s}}if(best){active=best.dataset.world;document.body.dataset.world=active;progress=parseFloat(best.style.getPropertyValue('--world-progress'))||0}raf=false}
function schedule(){if(!raf){requestAnimationFrame(updateScroll);raf=true}}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);updateScroll();
const canvases=[...document.querySelectorAll('.world-canvas')];
const scenes=canvases.map(canvas=>({canvas,ctx:canvas.getContext('2d'),kind:canvas.dataset.scene,w:0,h:0,seed:Array.from({length:95},(_,i)=>({x:((i*73)%997)/997,y:((i*137)%991)/991,r:1+(i%4),speed:.3+(i%7)*.16,phase:i*.71}))}));
function fit(scene){const r=scene.canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.7);const w=Math.max(1,Math.floor(r.width*d)),h=Math.max(1,Math.floor(r.height*d));if(scene.canvas.width!==w||scene.canvas.height!==h){scene.canvas.width=w;scene.canvas.height=h}scene.w=r.width;scene.h=r.height;scene.ctx.setTransform(d,0,0,d,0,0)}
function glow(ctx,x,y,r,color){ctx.save();ctx.shadowBlur=r*.8;ctx.shadowColor=color;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r*.22,0,Math.PI*2);ctx.fill();ctx.restore()}
function drawCosmic(ctx,w,h,p,t,seed){ctx.fillStyle='#061020';ctx.fillRect(0,0,w,h);for(const s of seed){let x=(s.x*w+t*s.speed*12)%w,y=(s.y*h+Math.sin(t*.3+s.phase)*12+p*25)%h;ctx.fillStyle='rgba(210,229,255,'+(.18+(s.r%3)*.12)+')';ctx.fillRect(x,y,s.r*.8,s.r*.8)}let cx=w*(.65-p*.12),cy=h*.38,planet=h*.19;let g=ctx.createRadialGradient(cx-planet*.3,cy-planet*.35,planet*.05,cx,cy,planet);g.addColorStop(0,'#d8f9ff');g.addColorStop(.18,'#4b98b7');g.addColorStop(.55,'#26365e');g.addColorStop(1,'#080d1c');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,planet,0,7);ctx.fill();ctx.strokeStyle='rgba(133,225,245,.45)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(cx,cy,planet*1.65,planet*.42,-.25,0,7);ctx.stroke();for(let i=0;i<16;i++){let x=((i*157+t*(18+i%4*5)+p*210)%(w+100))-50,y=(i*83%h);let r=5+(i%5)*5;ctx.save();ctx.translate(x,y);ctx.rotate(i*.9+t*.08);ctx.fillStyle=i%3?'#6b6d85':'#b6a9bd';ctx.beginPath();ctx.moveTo(-r,-r*.6);ctx.lineTo(r*.7,-r);ctx.lineTo(r,r*.1);ctx.lineTo(r*.3,r);ctx.lineTo(-r,r*.55);ctx.closePath();ctx.fill();ctx.restore()}let sx=w*(.12+p*.72),sy=h*(.25+Math.sin(t*1.2)*.07);ctx.save();ctx.translate(sx,sy);ctx.rotate(-.15);ctx.shadowBlur=24;ctx.shadowColor='#62e9ff';ctx.fillStyle='#e5fbff';ctx.beginPath();ctx.moveTo(34,0);ctx.lineTo(-23,-12);ctx.lineTo(-13,0);ctx.lineTo(-23,12);ctx.closePath();ctx.fill();ctx.fillStyle='#4adcf2';ctx.fillRect(-31,-3,17,6);ctx.fillStyle='#ffb46e';ctx.fillRect(-48,-3,17,6);ctx.restore();if(p>.28){for(let i=0;i<3;i++){let ex=w*(.3+i*.22),ey=h*(.24+(i%2)*.25),q=(t*1.7+p*3+i)%1,rr=8+q*80;ctx.strokeStyle='rgba(255,174,103,'+(1-q)*.65+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(ex,ey,rr,0,7);ctx.stroke()}}}
function drawHell(ctx,w,h,p,t,seed){ctx.fillStyle='#19070c';ctx.fillRect(0,0,w,h);let g=ctx.createRadialGradient(w*.5,h*(.65-p*.2),2,w*.5,h*.7,h*.8);g.addColorStop(0,'#b83a20');g.addColorStop(.35,'#5b1717');g.addColorStop(1,'#13070d');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);for(const s of seed){let x=s.x*w+Math.sin(t+s.phase)*18,y=(h-(s.y*h+t*s.speed*22+p*75)%h);ctx.fillStyle='rgba(255,'+(95+s.r*18)+',55,'+(.18+s.r*.09)+')';ctx.beginPath();ctx.ellipse(x,y,s.r*.7,s.r*1.8,0,0,7);ctx.fill()}ctx.fillStyle='#10070b';ctx.beginPath();ctx.moveTo(0,h*.78);for(let x=0;x<=w;x+=30)ctx.lineTo(x,h*(.72+Math.sin(x*.013+t*.3)*.07));ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();ctx.strokeStyle='#ff6a37';ctx.lineWidth=4;ctx.shadowBlur=18;ctx.shadowColor='#ff4c22';ctx.beginPath();ctx.moveTo(w*.1,h);ctx.lineTo(w*.25,h*.78);ctx.lineTo(w*.3,h*.86);ctx.lineTo(w*.48,h*.65);ctx.lineTo(w*.56,h*.8);ctx.lineTo(w*.76,h*.62);ctx.lineTo(w*.84,h*.78);ctx.stroke();ctx.shadowBlur=0}
function drawNeon(ctx,w,h,p,t,seed){ctx.fillStyle='#06101f';ctx.fillRect(0,0,w,h);let sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#080b20');sky.addColorStop(.7,'#123047');sky.addColorStop(1,'#070b16');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);for(let i=0;i<28;i++){let bw=w*(.018+(i%4)*.009),bh=h*(.18+(i*37%48)/100),x=(i/28)*w;ctx.fillStyle=i%2?'#0c1b35':'#10152e';ctx.fillRect(x,h*.65-bh,bw,bh);for(let y=h*.65-bh+10;y<h*.65-5;y+=16){ctx.fillStyle=i%3?'rgba(64,224,255,.38)':'rgba(199,111,255,.4)';ctx.fillRect(x+5,y,3,5)}}ctx.strokeStyle='rgba(58,232,255,.42)';ctx.lineWidth=2;for(let i=0;i<5;i++){let y=h*(.72+i*.065);ctx.beginPath();ctx.moveTo(w*.5,y);ctx.lineTo(w*(.5-(i+1)*.23),h);ctx.moveTo(w*.5,y);ctx.lineTo(w*(.5+(i+1)*.23),h);ctx.stroke()}for(let i=0;i<16;i++){let x=(i*83+t*80+p*180)%(w+50)-25,y=h*(.7+(i%4)*.07);ctx.fillStyle=i%2?'#43eaff':'#ff4db9';ctx.fillRect(x,y,20+(i%3)*12,3)}ctx.fillStyle='#101a2e';ctx.fillRect(0,h*.86,w,h*.14);ctx.fillStyle='#43eaff';ctx.fillRect(0,h*.86,w,2)}
function drawWild(ctx,w,h,p,t,seed){ctx.fillStyle='#061d25';ctx.fillRect(0,0,w,h);let sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#07182b');sky.addColorStop(.48,'#176070');sky.addColorStop(1,'#051a24');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);let sunX=w*(.72-p*.18);glow(ctx,sunX,h*.28,h*.22,'rgba(114,241,215,.35)');for(let layer=0;layer<4;layer++){ctx.beginPath();ctx.moveTo(0,h);for(let x=0;x<=w;x+=12){let y=h*(.56+layer*.1)+Math.sin(x*.009+t*(.5+layer*.2)+layer)*h*.025+Math.sin(x*.021-t*.3)*h*.009;ctx.lineTo(x,y)}ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=['#0a3944','#07515a','#063843','#041d2a'][layer];ctx.fill();ctx.strokeStyle='rgba(114,240,215,'+(0.22-layer*.035)+')';ctx.stroke()}for(const s of seed.slice(0,24)){let x=(s.x*w+t*s.speed*25)%w,y=h*(.25+s.y*.3);ctx.strokeStyle='rgba(210,244,237,.24)';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+10,y+3);ctx.lineTo(x+19,y);ctx.stroke()}}
function drawLegends(ctx,w,h,p,t,seed){ctx.fillStyle='#100c1c';ctx.fillRect(0,0,w,h);let moon=ctx.createRadialGradient(w*.72,h*.25,2,w*.72,h*.25,h*.22);moon.addColorStop(0,'#fff4e9');moon.addColorStop(.35,'#d9c0e9');moon.addColorStop(1,'rgba(157,120,191,0)');ctx.fillStyle=moon;ctx.fillRect(0,0,w,h);ctx.fillStyle='#090810';for(let i=0;i<7;i++){let x=i*w/7,bh=h*(.22+(i*31%30)/100);ctx.fillRect(x,h*.62-bh,w/10,bh)}ctx.strokeStyle='rgba(190,158,232,.5)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(w*.28,h*.8);ctx.lineTo(w*.28,h*.34);ctx.quadraticCurveTo(w*.5,h*.22,w*.72,h*.34);ctx.lineTo(w*.72,h*.8);ctx.stroke();ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(w*.22,h*.35);ctx.lineTo(w*.78,h*.35);ctx.stroke();for(const s of seed.slice(0,42)){let x=(s.x*w+Math.sin(t+s.phase)*20)%w,y=(s.y*h+t*s.speed*12+p*20)%h;ctx.fillStyle='rgba(239,164,202,.55)';ctx.beginPath();ctx.ellipse(x,y,3,1.5,t+s.phase,0,7);ctx.fill()}let mist=ctx.createLinearGradient(0,h*.55,0,h);mist.addColorStop(0,'rgba(179,153,207,0)');mist.addColorStop(1,'rgba(179,153,207,.18)');ctx.fillStyle=mist;ctx.fillRect(0,h*.5,w,h*.5)}

function drawCinematicDetails(kind,ctx,w,h,p,t,seed){
  ctx.save();
  if(kind==='cosmic'){
    // Passing fighters, meteor streaks and pulsing debris fields.
    for(let i=0;i<4;i++){let x=(w*(.12+i*.24)+t*(24+i*13)+p*160)%(w+180)-90,y=h*(.18+(i%3)*.19)+Math.sin(t*.7+i)*18;ctx.save();ctx.translate(x,y);ctx.rotate(-.12);ctx.shadowBlur=22;ctx.shadowColor='#62e9ff';ctx.fillStyle='#dffaff';ctx.beginPath();ctx.moveTo(25,0);ctx.lineTo(-18,-8);ctx.lineTo(-8,0);ctx.lineTo(-18,8);ctx.closePath();ctx.fill();ctx.fillStyle='#45dfff';ctx.fillRect(-38,-2,22,4);ctx.restore()}
    for(let i=0;i<9;i++){let q=(t*.42+p*.8+i*.13)%1,x=(i*173+q*w*.8)%w,y=(i*91%h)+Math.sin(t+i)*16;ctx.strokeStyle='rgba(255,190,130,'+(1-q)*.6+')';ctx.lineWidth=2+q*2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-24-q*70,y+10+q*20);ctx.stroke()}
    if(p>.32){let ex=w*(.28+Math.sin(t*.5)*.08),ey=h*.42,r=18+Math.abs(Math.sin(t*2))*30;ctx.strokeStyle='rgba(255,170,94,.65)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(ex,ey,r,0,Math.PI*2);ctx.stroke()}
  }else if(kind==='hell'){
    // Tall ash columns, lava splashes and drifting sparks.
    for(let i=0;i<28;i++){let x=(seed[i].x*w+Math.sin(t*.35+i)*28+p*60)%w,y=(h-(seed[i].y*h+t*(15+seed[i].speed*18)+p*90)%h);ctx.fillStyle='rgba(255,'+(80+i%5*22)+',35,'+(.2+(i%4)*.12)+')';ctx.beginPath();ctx.ellipse(x,y,2+i%3,5+i%8,Math.sin(t+i),0,Math.PI*2);ctx.fill()}
    for(let i=0;i<3;i++){let x=w*(.18+i*.31),base=h*(.76+(i%2)*.06);ctx.strokeStyle='rgba(255,100,35,.68)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,base);ctx.lineTo(x+Math.sin(t+i)*18,base-40-Math.abs(Math.sin(t*.8+i))*60);ctx.stroke()}
    ctx.fillStyle='rgba(255,90,30,.12)';ctx.fillRect(0,h*(.72+Math.sin(t*.7)*.02),w,h*.28)
  }else if(kind==='neon'){
    // Dense rain, animated light trails and traffic crossing the skyline.
    for(let i=0;i<100;i++){let x=(i*71+t*(45+i%5*14)+p*120)%w,y=(i*113+t*(90+i%4*20))%h;ctx.strokeStyle=i%3?'rgba(112,224,255,.22)':'rgba(255,76,196,.3)';ctx.lineWidth=i%4===0?2:1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+14+i%9*3);ctx.stroke()}
    for(let i=0;i<5;i++){let x=(i*241+t*(55+i*12)+p*200)%(w+180)-90,y=h*(.48+i%3*.08);ctx.shadowBlur=18;ctx.shadowColor=i%2?'#ff4cbd':'#40eaff';ctx.fillStyle=i%2?'#ff72ca':'#8af7ff';ctx.fillRect(x,y,55+i%3*20,3);ctx.shadowBlur=0}
    ctx.fillStyle='rgba(49,220,255,.07)';ctx.fillRect(0,h*.55,w,h*.02)
  }else if(kind==='wild'){
    // Windblown spray, distant birds and layered sea glints.
    for(let i=0;i<42;i++){let x=(seed[i].x*w+t*(12+seed[i].speed*20)+p*35)%w,y=h*(.2+seed[i].y*.55);ctx.strokeStyle='rgba(205,250,240,'+(.12+(i%4)*.06)+')';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+12+seed[i].r*2,y-2);ctx.stroke()}
    for(let i=0;i<3;i++){let x=(w*(.12+i*.31)+t*(18+i*7))%w,y=h*(.27+i*.06);ctx.strokeStyle='rgba(10,27,37,.72)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-14,y);ctx.quadraticCurveTo(x,y-10,x+12,y);ctx.quadraticCurveTo(x+24,y-9,x+34,y);ctx.stroke()}
    for(let i=0;i<8;i++){let x=(i*197+t*36)%w,y=h*(.73+(i%3)*.06);ctx.fillStyle='rgba(167,248,230,.22)';ctx.fillRect(x,y,25+i%3*16,2)}
  }else if(kind==='legends'){
    // Sakura petals, moonlit drifting fog and lantern glimmers.
    for(let i=0;i<60;i++){let x=(seed[i].x*w+Math.sin(t*.5+i)*30+p*24)%w,y=(seed[i].y*h+t*(8+seed[i].speed*13))%h;ctx.save();ctx.translate(x,y);ctx.rotate(t*.4+i);ctx.fillStyle='rgba(255,173,211,'+(.22+(i%4)*.1)+')';ctx.beginPath();ctx.ellipse(0,0,3+i%3,1.8,0,0,Math.PI*2);ctx.fill();ctx.restore()}
    let mist=ctx.createLinearGradient(0,h*.58,0,h);mist.addColorStop(0,'rgba(204,185,225,0)');mist.addColorStop(1,'rgba(204,185,225,.2)');ctx.fillStyle=mist;ctx.fillRect(0,h*.58,w,h*.42);
    for(let i=0;i<7;i++){let x=(i*237+Math.sin(t*.3+i)*10)%w,y=h*(.55+(i%3)*.09);ctx.fillStyle='rgba(255,194,128,'+(.28+Math.sin(t*2+i)*.12)+')';ctx.shadowBlur=18;ctx.shadowColor='#ffb86e';ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}
  }
  ctx.restore();
}
function render(){const now=performance.now()/1000;for(const scene of scenes){const r=scene.canvas.getBoundingClientRect();if(r.width<1||r.height<1||r.bottom<0||r.top>innerHeight)continue;if(scene.w!==r.width||scene.h!==r.height)fit(scene);const s=scene.ctx,w=scene.w,h=scene.h,p=clamp(parseFloat(scene.canvas.parentElement.style.getPropertyValue('--world-progress'))||parseFloat(getComputedStyle(scene.canvas.parentElement).getPropertyValue('--world-progress'))||0,0,1);s.clearRect(0,0,w,h);if(scene.kind==='cosmic')drawCosmic(s,w,h,p,now,scene.seed);else if(scene.kind==='hell')drawHell(s,w,h,p,now,scene.seed);else if(scene.kind==='neon')drawNeon(s,w,h,p,now,scene.seed);else if(scene.kind==='wild')drawWild(s,w,h,p,now,scene.seed);else drawLegends(s,w,h,p,now,scene.seed);drawCinematicDetails(scene.kind,s,w,h,p,now,scene.seed)}if(!reduced)requestAnimationFrame(render)}
if(reduced){for(const sc of scenes){fit(sc);const p=0,ctx=sc.ctx;if(sc.kind==='cosmic')drawCosmic(ctx,sc.w,sc.h,p,0,sc.seed);else if(sc.kind==='hell')drawHell(ctx,sc.w,sc.h,p,0,sc.seed);else if(sc.kind==='neon')drawNeon(ctx,sc.w,sc.h,p,0,sc.seed);else if(sc.kind==='wild')drawWild(ctx,sc.w,sc.h,p,0,sc.seed);else drawLegends(ctx,sc.w,sc.h,p,0,sc.seed);drawCinematicDetails(sc.kind,ctx,sc.w,sc.h,p,0,sc.seed)}}else requestAnimationFrame(render);


// World selector tiles are portals to a section, not shortcuts into a game.
document.querySelectorAll('.world-tile[data-highlight-game]').forEach(tile=>{
  tile.addEventListener('click',event=>{
    event.preventDefault();
    const section=document.querySelector(tile.getAttribute('href'));
    const targetPath=tile.dataset.highlightGame;
    if(!section)return;
    const card=[...section.querySelectorAll('.game-card')].find(item=>{
      const link=item.getAttribute('href')||'';
      return link.replace(/^\.\//,'').replace(/\/$/,'')===targetPath.replace(/\/$/,'');
    });
    document.querySelectorAll('.game-card.is-highlighted').forEach(item=>item.classList.remove('is-highlighted'));
    section.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});
    if(card){
      card.classList.add('is-highlighted');
      card.setAttribute('tabindex','-1');
      window.setTimeout(()=>{card.focus({preventScroll:true});},reduced?0:500);
      window.setTimeout(()=>card.classList.remove('is-highlighted'),6500);
    }
    history.replaceState(null,'',tile.getAttribute('href'));
  });
});
