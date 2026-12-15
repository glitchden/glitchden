document.getElementById('year').textContent=new Date().getFullYear();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const worldSections=[...document.querySelectorAll('.world-section')];
const actors = {cosmic:['ship'],hell:['dragon'],neon:['pink','cyan'],wild:['toucan'],legends:['samurai']};
const limit = x => Math.min(1,Math.max(0,x));
const visible = new Set();
let frame, last=0;
function schedule(){
  if(!frame) frame=requestAnimationFrame(render);
}
function asset(name){
  const image=new Image();
  image.onload=schedule;
  image.src='assets/cinema/'+name+'.webp';
  return image;
}
const observer=new IntersectionObserver(entries=>{
  for(const {target:s,isIntersecting} of entries){
    if(isIntersecting){
      s.layers ??= [s.dataset.world,...actors[s.dataset.world]].map(asset);
      visible.add(s);
    }else visible.delete(s);
  }
  schedule();
},{rootMargin:'240px'});
worldSections.forEach(s=>observer.observe(s));
addEventListener('resize',schedule);
addEventListener('scroll',schedule,{passive:true});
function render(ms){
  frame=null;
  if(!reduced && ms-last<32) return schedule();
  last=ms;
  let nearest=Infinity;
  for(const section of visible){
    const rect=section.getBoundingClientRect();
    if(rect.bottom<=0 || rect.top>=innerHeight) continue;
    const distance=Math.abs(rect.top+rect.height/2-innerHeight/2);
    if(distance<nearest){
      nearest=distance;
      document.body.dataset.world=section.dataset.world;
    }
    const p=reduced ? .54:limit((innerHeight-rect.top)/(innerHeight+rect.height));
    section.style.setProperty('--world-progress',p);
    const canvas=section.querySelector('canvas');
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const offset=Math.max(0,Math.min(-rect.top,rect.height-h));
    canvas.style.transform='translateY('+offset+'px)';
    const ratio=Math.min(devicePixelRatio,1.5,1500/w);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);
      canvas.height=Math.round(h*ratio);
    }
    const ctx=canvas.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const gap=section.querySelector('.game-grid').getBoundingClientRect().top-rect.top-offset;
    paint(ctx,w,h,p,reduced?0:ms/1000,section.dataset.world,section.layers,gap);
  }
  if(!reduced && nearest<Infinity) schedule();
}
function paint(c,w,h,p,t,kind,[bg,actor,rival],gap){
  if(!bg.naturalWidth) return;
  const scale=Math.max(w/bg.width,h/bg.height)*(1.03+p*.09);
  const bw=scale*bg.width,bh=scale*bg.height;
  const x=(w-bw)*(kind==='wild' ? .92:.48+.24*p), y=(h-bh)*.44;
  c.drawImage(bg,x,y,bw,bh);
  const size=Math.min(w*.42,h*.43);
  const mid=Math.min(h*.56,Math.max(95,gap-Math.max(74,h*.108)));
  function show(img,u,v,width){
    if(!img.naturalWidth)return;
    const height=width*img.height/img.width;
    c.drawImage(img,u*w-width/2,v-height/2,width,height);
  }
  const wave=Math.sin(t*1.6);
  if(kind==='cosmic'){
    const boost=limit((p-.38)*3);
    show(actor,.1+.72*p+.28*boost*boost,mid+44-95*p+wave*4,size*(.6+boost*.42));
  }else if(kind==='hell'){
    show(actor,.08+.95*p,mid+wave*11-34*p,size*.95);
  }else if(kind==='neon'){
    c.save();
    c.shadowBlur=20;
    c.shadowColor='#fb219c';
    show(actor,.08+p*.68,mid-24,size*.62);
    c.shadowColor='#14dcff';
    show(rival,.18+p*p*1.65,mid+15,size*.88);
    c.restore();
  }else if(kind==='wild'){
    // Draw the near canopy again, pivoting at its lower edge.
    c.save();
    c.translate(x,y+bh);
    c.rotate(.018*wave);
    c.drawImage(bg,0,bg.height*.62,bg.width*.21,bg.height*.38,0,-bh*.38,bw*.21,bh*.38);
    c.restore();
    show(actor,.12+p*.91,mid+wave*14,size*.63);
  }else{
    show(actor,.72-.24*p,mid,size*(.62+.27*p));
  }
  c.save();
  for(let i=0;i<(w<700?38:92);i++){
    const a=(i*.618+t*.018+p*.28)%1,b=(i*.359+t*.33+p)%1;
    c.globalAlpha=.2+(i%5)*.09;
    if(kind==='neon'){
      c.fillStyle='#b7eaff';
      c.fillRect(w*(1-a),h*b,1,18);
      c.fillStyle=i%2?'#12eaff':'#ff3d90';
      c.fillRect(w*a,h*(.8+b*.2),18,1);
    }else if(kind==='cosmic'){
      c.fillStyle='#cefaff';
      c.fillRect(w*(1-a),h*((i*.331)%1),1+limit((p-.38)*4)*62,1);
    }else if(kind==='hell'){
      c.fillStyle=i%3?'#ff8727':'#fff097';
      c.fillRect(a*w,(1-b)*h,2,3+i%5);
    }else if(kind==='wild'){
      c.fillStyle='#dbfaff';
      c.fillRect(x+bw*(.82+.1*((i*.37)%1)-b*.08),y+bh*(.11+b*.46),1,14);
    }else{
      c.fillStyle='#ffabc9';
      c.beginPath();
      c.ellipse(w*a,h*((i*.359+t*.065+p)%1),4,1.9,i+t,0,Math.PI*2);
      c.fill();
    }
  }
  if(kind==='legends'||kind==='wild'){
    const fog=c.createRadialGradient(0,0,0,0,0,w*.62);
    fog.addColorStop(0,'#deecff66');
    fog.addColorStop(1,'#deecff00');
    c.translate(w*(.46+.28*Math.sin(t*.28)),mid+65);
    c.scale(1,.23);
    c.globalAlpha=.8;
    c.fillStyle=fog;
    c.fillRect(-w,-w,w*2,w*2);
  }
  c.restore();
}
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
