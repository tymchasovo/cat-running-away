'use strict';
const canvas = document.querySelector('main > canvas');
const ctx = canvas.getContext('2d');
const el = id => document.getElementById(id);
const panel = el('panel'), hint = el('hint');
let best = 0;
try { best = Number(localStorage.getItem('cat-running-away.best')) || 0; } catch {}
el('best').textContent = best;
let mode = 'menu', distance = 0, fish = 0, lane = 0, x = 0, air = 0;
let elapsed = 0, nextRow = 0, objects = [], last = 0, pointer = null;
let W, H, slide = 0, diving = false;
let jumpOrigin=0, jumpCount=0, slideCount=0;
let pausedFrom = '', bonusLeft = 0, nextTrail = 0, nextGold = 0;
let magnetLeft=0, nextRod=0;
let mintLeft=0, nextMint=0, waiting=false;
const durations={gold:8,rod:6,mint:4};
const meters={};
for(const [type,label,color] of [['gold','Золотая рыбка','#e9a129'],['rod','Удочка','#459599'],['mint','Кошачья мята','#559361']]){
  const row=document.createElement('div'),icon=document.createElement('canvas'),bar=document.createElement('progress');
  row.className='power-meter';row.hidden=true;row.style.setProperty('--fill',color);
  icon.width=icon.height=56;icon.setAttribute('aria-hidden','true');
  const brush=icon.getContext('2d');brush.translate(28,53);brush.scale(1.12,1.12);drawPowerup(brush,type);
  bar.max=durations[type];bar.setAttribute('aria-label',label);row.append(icon,bar);el('bonus').append(row);
  meters[type]={row,bar};
}
function updateMeter(type,left){
  meters[type].row.hidden=left<=0;
  meters[type].bar.value=left;
}
let wallLeft=0, wallSide=1, crashSide=0;
let crashTime=0,spinLeft=0,goldFlash=0;
const menuHeading=panel.querySelector('h1').innerHTML;
let attempted = false;
const tutorialKey = 'cat-running-away.started';
function firstAttempt(){
  try {
    attempted ||= localStorage.getItem(tutorialKey)==='1' || best>0;
    localStorage.setItem(tutorialKey,'1');
  } catch {}
  const first=!attempted;
  attempted=true;
  return first;
}
function pauseGame(){
  if(mode!=='run' && mode!=='intro') return;
  pausedFrom=mode;
  mode='paused';pointer=null;soundtrack.silence();
  el('pause').hidden=true;el('break').hidden=false;
  el('pause-title').textContent='Пауза';el('resume').hidden=false;
}
el('pause').onclick=pauseGame;
el('resume').onclick=()=>{
  if(mode!=='paused')return;
  mode=pausedFrom;last=performance.now();soundtrack.unlock();
  el('break').hidden=true;el('pause').hidden=false;
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseGame();soundtrack.silence();}});
window.addEventListener('pagehide',()=>{pauseGame();soundtrack.silence();});
for(const event of ['pointerup','keydown']) document.addEventListener(event,soundtrack.unlock);
for(const event of ['gesturestart','gesturechange']){
  document.addEventListener(event,e=>e.preventDefault(),{passive:false});
}
document.addEventListener('touchmove',e=>{
  if(e.touches.length>1 || !el('goods').contains(e.target))e.preventDefault();
},{passive:false});
document.addEventListener('wheel',e=>{
  if(e.ctrlKey || !el('goods').contains(e.target))e.preventDefault();
},{passive:false});
let introTime = 0, playedIntro = false, lesson = '';
const firstCrate = 28, firstStall = 58, firstTable = 82, introDuration = 2.65;
function addCrate(at, lane) {
  objects.push({at, lane, type:'crate'});
  for (const offset of [-1.5, 0, 1.5]) {
    objects.push({at:at+offset, lane, type:'fish', rise:offset === 0 ? 58 : 38});
  }
}
function resize() {
  W = canvas.clientWidth; H = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * ratio; canvas.height = H * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
function start() {
  scenerySeed=Math.floor(Math.random()*0x7fffffff);
  mode = playedIntro || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'run' : 'intro';
  soundtrack.start(); slide=0; diving=false;jumpCount=slideCount=jumpOrigin=0;petStarted=-Infinity; el('fish').textContent=0;
  playedIntro = true; introTime = 0; pointer = null;
  distance = fish = lane = x = air = elapsed = 0;
  lesson = firstAttempt() ? 'jump' : ''; objects = [];
  wallLeft=crashTime=spinLeft=goldFlash=0;waiting=false;mintLeft=0;nextMint=(lesson?110:60)+Math.random()*40;
  magnetLeft=0; nextRod=100+Math.random()*60; bonusLeft=0; nextGold=lesson?110:30; el('bonus').hidden=true;
  el('pause').hidden=false;
  if(lesson){
  addCrate(firstCrate, 0);
  objects.push({at:firstStall, lane:0, type:'stall'});
  for(const tableLane of [-1,0,1]) objects.push({at:firstTable,lane:tableLane,type:'table'});
  }
  nextRow = lesson ? 104 : 24; panel.hidden = true; hint.hidden = true; el('score').textContent = '0';
  last = performance.now();
}
function action(dir) {
  if (mode !== 'run') return;
  if(dir==='up'||dir==='down')spinLeft=0;
  if(dir==='up'){
    if(air && jumpCount>=2)return;
    jumpOrigin=height();jumpCount=air?jumpCount+1:1;
    slide=slideCount=0;diving=false;air=.86;
  }else if(dir==='down'){
    if(air){
      if(!diving){
        jumpOrigin=height();diving=true;air=.18;
      }
    }else if(!slide||slideCount<2){
      slideCount=slide?slideCount+1:1;slide=.8;
    }
  }
  else if(Math.abs(lane+dir)>1){
    if(wallLeft>0){finish(dir);return;}
    soundtrack.impact();
    wallSide=dir;wallLeft=3;
  }else lane+=dir;
}
el('start').onclick = start;
el('open-shop').onclick=()=>{petStarted=-Infinity;waiting=mode==='over';panel.hidden=true;el('shop').hidden=false;refreshMenu();};
el('close-shop').onclick=()=>{notice.remove();el('shop').hidden=true;panel.hidden=false;};
for(const button of document.querySelectorAll('[data-audio]')){
  const key=button.dataset.audio;
  button.onclick=()=>changeProfile(p=>{
    p[key]=!p[key];
    if(key==='music'&&!p.music)soundtrack.silence();
    soundtrack.unlock();
  });
}
refreshMenu();
canvas.onpointerdown = e => {
  if (!e.isPrimary) return;
  canvas.setPointerCapture(e.pointerId); pointer = [e.clientX,e.clientY];
};
function swipe(e) {
  if (!pointer || !e.isPrimary) return;
  const dx = e.clientX-pointer[0], dy = e.clientY-pointer[1];
  if (Math.max(Math.abs(dx),Math.abs(dy)) < 18) return;
  pointer = null;
  if (Math.abs(dx)>Math.abs(dy)) action(Math.sign(dx));
  else action(dy<0?'up':'down');
}
canvas.onpointermove = swipe;
canvas.onpointerup = e => { swipe(e); pointer=null; };
canvas.onpointercancel = () => { pointer=null; };
window.onkeydown = e => {
  if(e.key==='Escape' && !e.repeat){pauseGame();return;}
  const keys = {ArrowLeft:-1,ArrowRight:1,ArrowUp:'up',ArrowDown:'down',' ':'up'};
  if (mode==='run' && e.key in keys) {e.preventDefault(); if(!e.repeat) action(keys[e.key]);}
};
function height(){
  if(!air)return 0;
  if(diving)return jumpOrigin*air/.18;
  return Math.sin(Math.PI*air/.86)+jumpOrigin*(air/.86);
}
const points = () => Math.floor(distance)+10*fish;
function saveRecord(){
  best = Math.max(points(),best);
  try { localStorage.setItem('cat-running-away.best',best); } catch {}
  el('best').textContent=best;
}
el('pause-menu').onclick=()=>{
  if(mode!=='paused')return;
  saveRecord();soundtrack.silence();mode='menu';waiting=false;objects=[];
  distance=elapsed=air=slide=x=lane=fish=magnetLeft=mintLeft=bonusLeft=spinLeft=goldFlash=0;
  for(const id of ['break','pause','bonus','hint'])el(id).hidden=true;
  el('score').textContent='0';panel.hidden=false;panel.querySelector('h1').innerHTML=menuHeading;
  el('start-label').textContent='Играть';refreshMenu();
};
function finish(side=0) {
  if(profile.vibration && navigator.vibrate)navigator.vibrate(24);
  crashSide=side;
  soundtrack.silence();soundtrack.impact();el('bonus').hidden=true;el('pause').hidden=true;
  mode='over';wallLeft=0;crashTime=0;spinLeft=0; hint.hidden=true; panel.hidden=false;
  saveRecord();
  panel.querySelector('h1').innerHTML='Забег<br><em>окончен</em>';
  el('detail').textContent=points()+' очк. · '+Math.floor(distance)+' м · 🐟 '+fish;
  el('start-label').textContent='Ещё раз';
  refreshMenu();
}
function spawnSchool(start){
  const count=6+Math.floor(Math.random()*5);
  let at=start;
  for(let i=0;i<count;i++){
    const free=[-1,0,1].filter(l=>!objects.some(o=>o.lane===l && Math.abs(o.at-at)<1.7));
    if(free.length)objects.push({at,lane:free[Math.floor(Math.random()*free.length)],type:'fish',emergeAt:elapsed+i*.032});
    at+=.8+Math.random()*1.6;
  }
  return at+2+Math.random()*8;
}
function tick(dt) {
  wallLeft=Math.max(0,wallLeft-dt);
  spinLeft=Math.max(0,spinLeft-dt);goldFlash=Math.max(0,goldFlash-dt);
  const ramp=Math.max(0,Math.min(1,(durations.mint-mintLeft)/.35,mintLeft/.35));
  const baseSpeed=8+.2*Math.min(elapsed,45)+.045*Math.max(0,elapsed-45);
  const speed=baseSpeed*(1+.2*ramp);
  mintLeft=Math.max(0,mintLeft-dt);
  let advance = speed*dt;
  if (lesson) {
    const jumping = lesson === 'jump';
    const sliding = lesson === 'slide';
    const cue = jumping ? firstCrate-3.6 : sliding ? firstTable-3 : firstStall-4;
    if (distance+advance >= cue) {
      if (sliding ? slide >= .46 : lane !== 0 || (jumping && air >= .60) || (!jumping && jumpCount===2 && air>=.60)) {
        lesson = jumping ? 'dodge' : sliding ? '' : 'slide';
        hint.hidden = true;
      } else {
        advance = Math.max(0, cue-distance);
        hint.textContent = jumping ? '↑  Смахни вверх' : sliding ? '↓  Проскользни под прилавком' : '↔ Обойди или прыгни дважды ↑↑';
        hint.hidden = false;
      }
    }
  }
  elapsed += advance/speed; distance += advance;
  x += Math.sign(lane-x)*Math.min(Math.abs(lane-x),dt*7);
  slide=Math.max(0,slide-dt);
  air=Math.max(0,air-dt);
  if(diving && !air){slide=.8;slideCount=1;diving=false;}
  while(nextRow < distance+90) {
    const blocked=Math.floor(Math.random()*3)-1;
    const open=(blocked+2)%3-1;
    const roll=Math.random();
    const type=roll<.38?'crate':roll<.58?'table':roll<.76?'lowTable':'stall';
    if(type==='crate') addCrate(nextRow,blocked);
    else {
      objects.push({at:nextRow,lane:blocked,type});
      if(type==='table'){
        for(const offset of [-1.5,0,1.5])objects.push({at:nextRow+offset,lane:blocked,type:'fish'});
      }else objects.push({at:nextRow,lane:open,type:'fish'});
    }
    if(nextRow>185 && Math.random()<.65) objects.push({at:nextRow,lane:-blocked-open,type:'stall'});
    if(nextRow>=nextGold){
      objects.push({at:nextRow-5,lane:open,type:'gold'});
      nextGold=nextRow+155+Math.random()*55;
    }
    if(nextRow>=nextMint){
      objects.push({at:nextRow-9,lane:open,type:'mint'});
      nextMint=nextRow+160+Math.random()*100;
    }
    nextRow+=nextRow<185?24:17+Math.random()*7;
  }
  if(nextRod<distance+82){
    const free=[-1,0,1].filter(l=>!objects.some(o=>o.lane===l && Math.abs(o.at-nextRod)<3));
    if(free.length){
      objects.push({at:nextRod,lane:free[Math.floor(Math.random()*free.length)],type:'rod'});
      nextRod+=220+Math.random()*140;
    }else nextRod+=3;
  }
  if(bonusLeft>0){
    bonusLeft=Math.max(0,bonusLeft-dt);
    if(bonusLeft && nextTrail<distance+30)nextTrail=spawnSchool(nextTrail);
  }
  magnetLeft=Math.max(0,magnetLeft-dt);
  for(const o of objects) {
    if(o.done)continue;
    if(o.type==='fish' && magnetLeft>0 && o.at>=distance && o.at-distance<16)o.pulling=true;
    if(o.pulling){
      o.lane+=(x-o.lane)*Math.min(1,dt*9);
      o.at-=dt*22;
      o.rise=(o.rise||14)*(1-dt*5)+height()*55*dt*5;
    }
    if(o.at>distance)continue;
    o.done=true;
    if(!o.pulling && Math.abs(o.lane-x)>.48) continue;
    if(o.type in durations)o.collected=true;
    if(o.type==='gold'){
      goldFlash=.38;bonusLeft=durations.gold;nextTrail=spawnSchool(distance+6);
      soundtrack.fish();
    } else if(o.type==='rod'){
      spinLeft=air||slide?0:.4;magnetLeft=durations.rod;soundtrack.fish();
    } else if(o.type==='mint'){
      mintLeft=durations.mint;soundtrack.fish();
    } else if(o.type==='fish') {
      if(o.pulling || (o.rise?height()>.35:height()<.65)){
        o.collected=true;fish++; el('fish').textContent=fish;
        soundtrack.fish(); changeProfile(p=>{p.balance++;});
      }
    }
    else {
      const cleared=(o.type==='crate' || o.type==='lowTable') && height()>=.35
        || o.type==='stall' && jumpCount===2 && height()>=1.08
        || (o.type==='table' || o.type==='lowTable') && slide>0;
      if(!cleared){finish();break;}
    }
  }
  objects=objects.filter(o=>o.at>distance-14 && !o.collected);
  updateMeter('gold',bonusLeft);updateMeter('rod',magnetLeft);updateMeter('mint',mintLeft);
  el('bonus').hidden=mode!=='run'||!(bonusLeft||magnetLeft||mintLeft);
  el('score').textContent=points();

}
// All scenery is drawn in world order, from the far market gate to the cat.
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function poly(points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fill();}
function oval(x,y,a,b,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill();}
function project(z,lane){
  const scale=15/(15+Math.max(-12,z));
  return {x:W*(.5+lane*.255*scale),y:H*(.27+.54*scale),s:W/410*scale};
}
function passingPoint(z,lane){
  const p=project(Math.max(z,-9),lane);
  if(z<0)p.y+=Math.pow(-z/10,3)*W;
  return p;
}
function booth(color){
  rect(-37,-80,5,79,'#795441');rect(31,-80,5,79,'#795441');
  rect(-40,-33,81,31,'#a85e3e');rect(-36,-27,73,4,'#d99158');
  for(let i=0;i<9;i++) oval(-32+i*8,-34-(i%2)*3,6,5,i%3?'#ec9a44':'#819447');
  for(let i=0;i<8;i++){
    const left=-40+i*10;
    poly([[left*.78,-89],[(left+10)*.78,-89],[left+10,-68],[left,-68]],i%2?'#ffde9c':color);
    rounded(ctx,left,-70,10,10,4,i%2?'#f2ca87':color);
  }
}
function ropeCoil(){
  oval(0,-3,30,5,'#896d68');
  for(let layer=0;layer<3;layer++){
    const y=-6-layer*4;
    oval(-4,y,23-layer,7,'#72523d');
    oval(-4,y-1,20-layer,5,'#dbad69');
    oval(-4,y-1,11-layer,2.5,'#8d6948');
  }
  oval(17,-14,8,10,'#ba502f');oval(16,-16,7,8,'#f18c43');
  rect(11,-17,11,3,'#fff1c5');
}
function strawberryTable(){
  for(const x of [-33,28]){rect(x,-44,5,44,'#67463a');rect(x,-40,2,37,'#bf8956');}
  rect(-39,-44,78,5,'#985b38');
  for(const x of [-26,0,26]){
    for(let j=0;j<4;j++){
      const bx=x-8+j*5, by=-51-j%2*3;
      poly([[bx-3,by],[bx,by+6],[bx+4,by]],j%2?'#cc4037':'#ec6650');
      poly([[bx-4,by-1],[bx,by-3],[bx+4,by-1],[bx,by+1]],'#44815a');
    }
    rect(x-12,-48,24,5,'#dbaf71');
  }
}
// Draw the tall silhouette behind the obstacle, leaving the slide opening clear.
function drawOverhead(place){
  if(place==='park'){
    poly([[-37,-54],[-34,-94],[-40,-116],[-33,-113],[-27,-98],[-9,-112],[-4,-111],[-25,-89],[-29,-56]],'#634735');
    poly([[-29,-64],[-5,-90],[21,-97],[33,-112],[36,-108],[27,-92],[0,-84]],'#785037');
    for(const [x,y,r,color] of [[-24,-113,17,'#af532e'],[-6,-123,19,'#cf702a'],[17,-118,19,'#db892f'],[30,-103,13,'#c67930'],[-18,-95,19,'#cc772f'],[2,-101,18,'#e99a36']]){
      oval(x,y,r,r*.85,color);
    }
  }else if(place==='square'){
    poly([[-38,-64],[-34,-101],[-19,-110],[0,-135],[19,-110],[34,-101],[38,-64]],'#39695e');
    poly([[-40,-99],[0,-139],[40,-99],[30,-102],[24,-99],[0,-124],[-25,-99]],'#f1f6ec');
    for(let row=0;row<2;row++)for(let i=-2;i<=2;i++){
      const y=-76-row*14-Math.abs(i)*2;
      oval(i*13,y,4,4,['#f5c85d','#d36559','#e9e7bd'][(i+2+row)%3]);
    }
  }else if(place==='pier'){
    // The upper boat and lower hull share a two-tier storage rack.
    for(const x of [-30,26])rect(x,-125,5,70,'#795e49');
    rect(-37,-106,74,5,'#a7805c');
    poly([[-45,-125],[-24,-121],[24,-121],[45,-128],[37,-113],[23,-106],[-26,-106],[-39,-114]],'#914d39');
    poly([[-45,-125],[-21,-123],[23,-123],[45,-128],[38,-119],[23,-115],[-24,-115],[-39,-119]],'#e2a65d');
    for(let j=-24;j<26;j+=8){
      poly([[j,-106],[j+2,-106],[j+12,-78],[j+10,-78]],'#ae9471');
      poly([[j+10,-106],[j+12,-106],[j+2,-78],[j,-78]],'#ae9471');
    }
  }else{
    rect(-35,-111,5,49,'#916444');rect(30,-111,5,49,'#916444');
    rect(-32,-110,64,34,'#975f41');
    for(let i=0;i<8;i++){
      const x=-40+i*10,color=i%2?'#ffe4ac':'#b94f40';
      poly([[x*.78,-130],[(x+10)*.78,-130],[x+10,-109],[x,-109]],color);
      rect(x,-110,10,6,color);
    }
    // A painted citrus sign hangs beneath the striped canopy.
    oval(0,-91,10,8,'#f5bb4c');
    poly([[0,-98],[4,-104],[11,-103],[7,-98]],'#7aa36b');
  }
}
function kayakRack(){
  for(const x of [-29,29]){
    poly([[x-3,-55],[x+3,-55],[x+8,0],[x+3,0]],'#775841');
    poly([[x-4,-54],[x+1,-54],[x-3,0],[x-9,0]],'#bb8d60');
  }
  rect(-39,-55,78,5,'#735742');
  poly([[-46,-57],[-33,-68],[-8,-75],[17,-74],[40,-66],[48,-58],[30,-54],[-30,-54]],'#275866');
  poly([[-44,-58],[-29,-67],[-4,-71],[19,-70],[40,-64],[47,-58],[22,-59],[-19,-58]],'#51908d');
  poly([[-39,-63],[-8,-76],[15,-76],[39,-66],[13,-72],[-9,-72]],'#c1885e');
  rect(-19,-63,13,1.5,'#f1c89c');rect(13,-62,7,1,'#a2c3ad');
}
function crabPots(){
  for(const x of [-26,26]){
    oval(x,-7,7,7,'#34454b');oval(x,-7,3,3,'#bac5ba');
  }
  rect(-39,-18,78,8,'#744f41');rect(-40,-96,4,81,'#45585b');
  rect(-46,-96,11,4,'#bd996f');
  const net='#526a68', rim='#c2a979';
  for(const [left,top] of [[-33,-44],[0,-44],[-33,-71],[0,-71],[-19,-98]]){
    rect(left,top,33,27,net);
    for(let i=4;i<32;i+=7)rect(left+i,top,1.5,26,'#9ca99a');
    for(let i=6;i<26;i+=7)rect(left,top+i,32,1.5,'#9ca99a');
    rect(left,top,33,3,rim);rect(left,top+24,33,3,rim);
    oval(left+15,top+13,6,4,'#3c5154');
  }
  rect(5,-101,2,12,'#e6c995');oval(6,-90,4,7,'#e97749');
  rect(-2,-103,2,9,'#e6c995');oval(-1,-94,4,6,'#edc258');
}
const sprite=[
'    xx       xx    ','   xOOx     xOOx   ','   xOpOxxxxxOpOx   ','   xOOOObbbOOOox   ',
'  xOOOOObObOOOOOx  ','  xOOOOOOOOOOOOOx  ','   xOOOOOOOOOOOx   ','    xbbbbbbbbbx    ',
'     xOOOOOOOx     ','    xOOObbbOOOx    ','    xOOOOOOOOOx    ','    xOOObbbOOOx    ',
'     xOOOOOOOx     ','      xxxxxxx      '];
const coats={
  ginger:{x:'#654135',O:'#f29b46',b:'#bf592e',p:'#efac85',o:'#e18741',tip:'#f4a458'},
  tux:{x:'#21242b',O:'#333641',b:'#fff3d7',p:'#e7a4a3',o:'#e7e3ce',tip:'#fff5de'},
  calico:{x:'#443934',O:'#fff0d6',b:'#ce7340',p:'#dc9e95',o:'#523f3a',tip:'#fff5e1'},
  siamese:{x:'#352e34',O:'#ddc9a6',b:'#695146',p:'#c58b86',o:'#70584d',tip:'#665048'},
  silver:{x:'#3e414a',O:'#d7d7d1',b:'#626574',p:'#dbaca8',o:'#9296a0',tip:'#eeeee4'},
  grey:{x:'#454451',O:'#a3a4b1',b:'#636776',p:'#e2a4ac',o:'#828695',tip:'#ccd0d3'}
};
function wear(neckY,hatY,beat,view='front'){
  for(const [id,y] of [[profile.neck,neckY],[profile.hat,hatY]]){
    ctx.save();ctx.translate(0,y);drawWear(ctx,id,beat,view);ctx.restore();
  }
}
function heldRod(palette,beat){
  if(magnetLeft<=0)return;
  ctx.save();ctx.translate(13,slide>0?-12:-20);ctx.rotate(slide>0?.73:.15);
  ctx.strokeStyle='#533b34';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-2,6);
  ctx.quadraticCurveTo(5,-28,18,-48+beat);ctx.stroke();
  const bob=18+beat*2;
  ctx.strokeStyle='#e1edde';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(18,-48+beat);
  ctx.lineTo(bob,-32+beat);ctx.stroke();
  oval(bob,-31+beat,2,3,'#e65b48');oval(-1,0,4,3,palette.tip);ctx.restore();
}
function rubHead(palette){
  if(!wallLeft || (mode!=='run' && mode!=='paused'))return;
  const t=3-wallLeft,side=wallSide,ear=slide?-27:-41;
  ctx.save();ctx.scale(side,1);
  const paw=ear+3*Math.sin(t*15);
  ctx.strokeStyle=palette.b;ctx.lineWidth=5;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(10,ear+17);ctx.quadraticCurveTo(23,ear+10,15,paw);ctx.stroke();
  oval(15,paw,4,3,palette.tip);
  for(let i=0;i<3;i++){
    const angle=t*4+i*Math.PI*2/3,cx=Math.cos(angle)*17,cy=ear-22+Math.sin(angle)*4;
    const points=Array.from({length:10},(_,j)=>{
      const r=j%2?2:4.6,a=j*Math.PI/5-1.57;
      return [cx+r*Math.cos(a),cy+r*Math.sin(a)];
    });
    poly(points,'#ffdc66');
  }
  ctx.restore();
}
function suitedRunner(p,beat,front){
  if(front){drawPortrait(ctx,profile.coat,0,true);return;}
  ctx.save();
  ctx.scale(slide?1.04:1,slide?.59:.88);
  for(const side of [-1,1]){
    const y=slide?-2:-3+side*beat*3;
    oval(side*10,y,5,4,p.b);oval(side*10,y+1,4,2.5,p.tip);
    const ear=profile.coat==='calico'?(side<0?p.b:p.o):profile.coat==='siamese'?p.o:p.O;
    poly([[side*18,-56],[side*19,-40],[side*5,-45]],p.x);
    poly([[side*17,-53],[side*17,-41],[side*8,-45]],ear);
  }
  fishSuit(ctx);fishHood(ctx,true);
  oval(0,-7,5.2,4.2,'#244854');
  const tipX=10+beat*5,tipY=slide?6:-13;
  ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,-7);
  ctx.bezierCurveTo(0,5,tipX+4,6,tipX,tipY);
  ctx.strokeStyle=p.x;ctx.lineWidth=7;ctx.stroke();
  ctx.strokeStyle=p.O;ctx.lineWidth=4.7;ctx.stroke();
  oval(tipX,tipY,2.4,3,p.tip);
  ctx.restore();
}
function cat(cx,cy,s,time){
  ctx.save();ctx.translate(cx,cy);ctx.scale(s,s);
  const beat=Math.sin(time*12+(mintLeft>0?(durations.mint-mintLeft)*Math.PI*2:0));
  if(mintLeft>0){
    for(let i=0;i<4;i++){
      const drift=(time*1.8+i/4)%1,side=i%2?1:-1;
      const lx=side*(14+drift*17),ly=-10+drift*19;
      poly([[lx,ly],[lx+side*5,ly-4],[lx+side*4,ly],[lx,ly+2]],'#458858');
    }
  }
  const palette=coats[profile.coat]||coats.ginger;
  const fittedHat=profile.hat==='beret'||profile.hat==='captain';
  const facing=Math.cos((.4-spinLeft)/.4*Math.PI*2);
  if(spinLeft>0)ctx.scale(Math.sign(facing||1)*(.3+.7*Math.abs(facing)),1);
  if(profile.suit==='fishSuit'){
    suitedRunner(palette,beat,spinLeft>0 && facing<0);
    heldRod(palette,beat);rubHead(palette);ctx.restore();return;
  }
  if(slide>0){
    // Fold the limbs and move the head forward without scaling the standing sprite.
    const tuck=Math.min(1,slide/.10,(.8-slide)/.10);
    ctx.translate(0,-3*(1-tuck));
    for(const side of [-1,1]){
      oval(12*side,-5,6,4,palette.x);oval(12*side,-6,5,3,palette.b);
    }
    oval(0,-12,15,12,palette.x);oval(0,-13,13,10,palette.O);
    oval(0,-22,15,10,palette.x);oval(0,-22,14,9,palette.O);
    for(const side of [-1,1]){
      poly([[side*8,-27],[side*17,-28-4*(1-tuck)],[side*14,-21]],palette.b);
    }
    rect(-4,-29,3,5,palette.b);rect(2,-29,3,4,palette.b);
    wear(-17,fittedHat?-25:-29,beat,'back');
    ctx.lineCap='round';ctx.beginPath();ctx.moveTo(1,-8);ctx.quadraticCurveTo(8,2,23+beat*2,1);
    ctx.strokeStyle=palette.x;ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle=palette.O;ctx.lineWidth=4;ctx.stroke();
    oval(23+beat*2,1,3,2.5,palette.tip);
    heldRod(palette,beat);rubHead(palette);ctx.restore();return;
  }
  rect(-13,-9+beat*3,9,9,palette.b);rect(4,-9-beat*3,9,9,palette.b);
  sprite.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(!palette[v])return;
    let shade=v;
    if(profile.coat==='calico' && v==='O'){
      if(i>10 && j<7)shade='o';
      if(i<10 && j>7 || i<7 && j<4)shade='b';
    }
    if(profile.coat==='siamese' && v==='O' && j<4)shade='o';
    if(profile.coat==='silver' && v==='O' && (j===8||j===11))shade='b';
    rect((i-9.5)*3,(j-15)*3,3.15,3.15,palette[shade]);
  }));
  if(mintLeft>durations.mint-.4){
    const twitch=Math.sin((durations.mint-mintLeft)*Math.PI/.4)*4;
    for(const side of [-1,1])poly([[side*11,-38],[side*(17+twitch),-44+twitch],[side*18,-34]],palette.O);
  }
  ctx.lineCap='round';ctx.beginPath();ctx.moveTo(1,-10);ctx.quadraticCurveTo(16,-4,20+beat*3,-21);
  ctx.strokeStyle=palette.x;ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle=palette.O;ctx.lineWidth=5;ctx.stroke();
  if(profile.coat==='silver'){
    oval(15,-12,2.5,3,palette.b);oval(18+beat*2,-16,2.8,2,palette.b);
  }
  oval(20+beat*3,-21,3.2,3.8,palette.tip);
  if(spinLeft>0 && facing<0){
    for(const side of [-1,1]){oval(side*9,-33,2,2.8,palette.x);oval(side*4,-29,5,3,palette.tip);}
    poly([[-3,-31],[3,-31],[0,-28]],palette.p);
  }
  wear(-23,fittedHat?-33:-41,beat,facing<0?'front':'back');heldRod(palette,beat);rubHead(palette);
  ctx.restore();
}
const petScenes={walk:2.6,dash:2.1,play:2.7,wash:2.6};
let petScene='walk',petStarted=-Infinity;
function petProgress(){return (performance.now()/1000-petStarted)/petScenes[petScene];}
canvas.addEventListener('click',event=>{
  if(!(mode==='menu'||waiting)||panel.hidden||petProgress()<1)return;
  const bounds=canvas.getBoundingClientRect(),size=Math.min(W/175,H/270);
  const dx=event.clientX-bounds.left-W*.5,dy=event.clientY-bounds.top-H*.94;
  if(Math.abs(dx)>27*size||dy< -64*size||dy>5*size)return;
  const choices=Object.keys(petScenes).filter(scene=>petStarted===-Infinity||scene!==petScene);
  petScene=choices[Math.floor(Math.random()*choices.length)];
  petStarted=performance.now()/1000;
});
function sittingCat(time){
  const size=Math.min(W/175,H/270);
  const t=petProgress(),active=t<1;
  let offset=0,step=0,pose=0,facing=1;
  if(active){
    pose=Math.sin(Math.PI*Math.min(1,t*4)/2)*Math.sin(Math.PI*Math.min(1,(1-t)*4)/2);
    if(petScene==='walk'||petScene==='dash'){
      const trip=Math.sin(Math.PI*t)**2;
      offset=trip*(petScene==='dash'?W*.5+size*32:-W*.29);
      facing=Math.sign(offset||1)*(t<.5?1:-1);
      step=Math.sin(t*Math.PI*(petScene==='dash'?20:12))*pose;
    }
  }
  ctx.save();ctx.translate(W*.5+offset,H*.94);ctx.scale(size,size);
  drawPortrait(ctx,profile.coat,time,true,{scene:active?petScene:'',pose,step,facing,progress:active?t:0});
  ctx.restore();
}
function drawFish(x,y){
  poly([[x-10,y],[x-18,y-7],[x-18,y+7]],'#245963');
  oval(x,y,12,7,'#42aaa9');oval(x+5,y-2,1.7,1.7,'#173e44');
}
function drawTheft(){
  // A side-on shot cuts to the running camera when the cat leaves the stall.
  const t=introTime, p=coats[profile.coat]||coats.ginger;
  const dusk=profile.place==='pier';
  rect(0,0,W,H,dusk?'#545678':'#f5c99b');
  ctx.save();ctx.translate(W*.5,H*.67);const scale=Math.min(W/340,H/400);ctx.scale(scale,scale);
  rect(-220,-210,440,125,dusk?'#364364':'#dfac83');
  for(let i=-5;i<=5;i++)rect(i*43,-204,19,53,dusk?'#edc788':'#97b8aa');
  rect(-200,-89,400,150,'#bb8d69');
  for(let i=0;i<9;i++)rect(4+i*18,-154,18,15,i%2?'#ffe4ab':'#be5747');
  rect(21,-55,139,11,'#694f46');rect(29,-44,10,48,'#866047');rect(142,-44,10,48,'#866047');
  const rise=Math.min(1,Math.max(0,(t-.4)/.55)), flee=Math.min(1,Math.max(0,(t-1.48)/.88));
  const cx=-32-210*flee*flee, headY=-33-rise*20;
  ctx.save();ctx.translate(cx,-4*Math.abs(Math.sin(flee*12)));
  oval(0,0,29,5,'#9d7960');
  if(profile.suit!=='fishSuit')oval(-3,-21,20,22,p.O);
  if(profile.suit==='fishSuit'){ctx.save();ctx.translate(-3,0);ctx.scale(1,1.2+rise*.45);fishSuit(ctx);ctx.restore();oval(4,headY,23,19,'#579e99');}
  oval(4,headY,20,16,p.O);
  poly([[-12,headY-8],[-10,headY-26],[-1,headY-15]],p.x);
  poly([[3,headY-14],[11,headY-26],[14,headY-9]],p.O);
  oval(t<.42?5:13,headY-3,2.8,3.4,p.x);oval(21,headY+2,6,4,p.tip);
  rect(-16,-6,13,6,p.b);rect(3,-6,14,6,p.b);
  if(profile.suit==='fishSuit'){
    ctx.lineCap='round';ctx.strokeStyle=p.O;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-14,-7);
    ctx.quadraticCurveTo(-38,-3,-38,-24);ctx.stroke();oval(-38,-24,3,4,p.tip);
  }else poly([[-18,-16],[-31,-20],[-42,-35],[-46,-32],[-35,-12],[-15,-8]],p.O);
  wear(headY+12,headY-15,Math.sin(t*8));
  const paw=14+rise*43;
  poly([[2,-30],[paw,-36-rise*20],[paw+3,-31-rise*20],[8,-20]],p.O);
  if(t>=1.13)drawFish(paw,-39-rise*20);
  ctx.restore();
  if(t<1.13)drawFish(26,-62);
  const reach=Math.min(1,Math.max(0,(t-1.42)/.35));
  const palm=175-144*reach;
  rect(palm+13,-82,180,20,'#426872');rect(palm,-78,25,16,'#e6a37a');
  for(let i=0;i<3;i++)rect(palm-9+i*3,-77+i*5,14,4,'#edb18c');
  ctx.restore();
}
const marketRows=[
  {name:'flowers', awnings:['#568979','#78976c'], stripe:'#eee2bd', wall:'#e5c4a1'},
  {name:'fish', awnings:['#467d9a','#548e9e'], stripe:'#c7e1de', wall:'#d5c5ac'},
  {name:'bakery', awnings:['#b76947','#bb8048'], stripe:'#ffe0a1', wall:'#edc49a'}
];
function marketBay(z,side,index,row){
  // Each bay shares its end wall and paving level with the next shop.
  const front=project(z,side*2.05), back=project(z+10,side*2.05);
  const awning=row.awnings[Math.abs(index)%2];
  const i=((index%4)+4)%4;
  const height=[126,140,129,135][i];
  const ridge=project(z,side*3.1),ridgeEnd=project(z+10,side*3.1);
  const outer=project(z,side*5.4),outerEnd=project(z+10,side*5.4);
  poly([[front.x,front.y],[outer.x,outer.y],[outer.x,outer.y-height*front.s],[ridge.x,ridge.y-(height+32)*front.s],[front.x,front.y-height*front.s]],row.wall);
  poly([[outer.x,outer.y],[outerEnd.x,outerEnd.y],[outerEnd.x,outerEnd.y-height*back.s],[outer.x,outer.y-height*front.s]],'#c39c7c');
  poly([[outer.x,outer.y-height*front.s],[outerEnd.x,outerEnd.y-height*back.s],
        [ridgeEnd.x,ridgeEnd.y-(height+32)*back.s],[ridge.x,ridge.y-(height+32)*front.s]],'#d7a487');
  poly([[front.x,front.y-height*front.s],[back.x,back.y-height*back.s],
        [ridgeEnd.x,ridgeEnd.y-(height+32)*back.s],[ridge.x,ridge.y-(height+32)*front.s]],['#b9755e','#bf8067','#ba7d65','#cc8f70'][i]);

  ctx.save();
  ctx.transform(back.x-front.x,back.y-front.y,0,-front.s,front.x,front.y);
  const ratio=back.s/front.s;
  function point(u,h){return [u,h*(1+u*(ratio-1))];}
  function face(u,v,b,t,color){poly([point(u,b),point(v,b),point(v,t),point(u,t)],color);}
  face(0,1,0,height,row.wall);
  face(0,1,height-4,height+2,'#b77960');
  face(0,1,0,4,'#ae8068');
  for(const u of [.14,.56]){
    const v=u+.24;
    ctx.fillStyle='#728c81';ctx.beginPath();ctx.moveTo(...point(u,85));
    ctx.lineTo(...point(u,99));ctx.bezierCurveTo(...point(u,115),...point(v,115),...point(v,99));
    ctx.lineTo(...point(v,85));ctx.fill();
    face(u-.02,v+.02,83,86,'#f5d8ab');
  }
  face(.06,.94,5,54,'#816f60');face(.09,.91,10,42,'#9d8770');
  face(.06,.94,17,22,'#e6bc88');
  for(let j=0;j<8;j++){
    const u=.14+j*.1;
    ctx.fillStyle=['#e3aa58','#c97850','#a4a164'][(j+i)%3];
    ctx.beginPath();ctx.ellipse(...point(u,24),.047,4*(1+u*(ratio-1)),0,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
  // The curved cloth projects into the street and casts a short shadow.
  const lip=project(z,side*1.77), end=project(z+10,side*1.77);
  poly([[front.x,front.y-64*front.s],[back.x,back.y-64*back.s],
        [end.x,end.y-52*end.s],[lip.x,lip.y-52*lip.s]],awning);
  for(let j=1;j<6;j+=2){
    const near=z+10*j/6,far=near+10/6;
    const corners=[[near,2.05,64],[far,2.05,64],[far,1.77,52],[near,1.77,52]];
    poly(corners.map(([depth,l,h])=>{const p=project(depth,l*side);return [p.x,p.y-h*p.s];}),row.stripe);
  }
  for(let j=0;j<5;j++){
    const a=j/5,b=(j+1)/5;
    const edge=t=>[lip.x+(end.x-lip.x)*t,lip.y+(end.y-lip.y)*t-52*(lip.s+(end.s-lip.s)*t)];
    const [ax,ay]=edge(a),[bx,by]=edge(b);
    ctx.fillStyle=j%2?row.stripe:awning;ctx.beginPath();ctx.moveTo(ax,ay-1);ctx.lineTo(bx,by-1);
    ctx.quadraticCurveTo((ax+bx)/2,(ay+by)/2+12*lip.s,ax,ay);ctx.fill();
  }
}
function marketBouquet(index,time){
  const sway=Math.sin(time*1.8+index)*1.7;
  const color=['#cb5264','#e9a13f','#ae719b'][Math.abs(index)%3];
  for(const [base,y] of [[-12,-34],[-6,-45],[1,-38],[8,-48],[14,-33]]){
    const x=base+sway;
    poly([[0,-12],[x-1,y],[x+1,y],[3,-12]],'#497451');
    oval(x*.55+3,y*.76,4,2,'#74915a');
    for(const [dx,dy] of [[-3,0],[3,0],[0,-3],[0,3]])oval(x+dx,y+dy,3,3,color);
    oval(x,y,2,2,'#ffe4a3');
  }
  poly([[-11,-20],[12,-20],[8,0],[-7,0]],'#508681');
  rect(-12,-21,25,4,'#94b9ab');
}
function marketFishCounter(){
  rect(-20,-13,4,13,'#765740');rect(16,-13,4,13,'#765740');
  poly([[-24,-25],[18,-25],[25,-16],[-19,-16]],'#a6d5e1');
  poly([[-19,-16],[25,-16],[24,-10],[-19,-10]],'#487c91');
  for(const [x,y] of [[-12,-22],[3,-21],[-3,-17],[13,-17]]){
    poly([[x-4,y],[x-9,y-3],[x-8,y+2]],'#698a97');
    oval(x,y,6.5,2.8,'#6f949f');oval(x+1,y+.6,5.2,1.6,'#e3eeee');
    oval(x+4,y-.7,.8,.8,'#344e5e');
  }
}
function marketBreadBasket(){
  for(const x of [-13,-5,4,12]){
    ctx.save();ctx.translate(x,-19+Math.abs(x)*.24);ctx.rotate(x*.034);
    oval(0,-5,5.5,16,'#ad713d');oval(-.6,-6,4.8,14,'#e9b664');
    for(const y of [-14,-8,-2])poly([[-3,y+2],[2,y-2],[3,y],[-2,y+3]],'#fff0b5');
    ctx.restore();
  }
  poly([[-22,-16],[22,-16],[16,0],[-15,0]],'#a67446');
  for(const y of [-13,-8,-4])rect(-15,y,31,2,'#d3a461');
  rect(-22,-17,44,4,'#e1b170');
}
function marketCart(){
  for(const x of [-14,13]){oval(x,-5,5,5,'#564f48');oval(x,-5,2,2,'#d4b48b');}
  rect(-20,-13,39,5,'#8c674a');poly([[17,-12],[30,-23],[32,-21],[20,-9]],'#775c47');
  for(const [x,y] of [[-18,-25],[1,-25],[-12,-37]]){
    rect(x,y,18,12,'#bb8656');rect(x+1,y+4,16,2,'#946c48');rect(x+2,y+1,2,10,'#e3b880');
  }
}
function marketDisplay(z,side,index,row,time,changeover){
  const p=passingPoint(z,side*1.66);
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.s,p.s);
  oval(0,1,24,4,'#c59a72');
  if(changeover)marketCart();
  else if(row.name==='flowers')marketBouquet(index,time);
  else if(row.name==='fish')marketFishCounter();
  else marketBreadBasket();
  ctx.restore();
  if(index%3!==1 || row.name==='flowers' || changeover)return;
  const roof=project(z,side*2.07);
  ctx.save();ctx.translate(roof.x,roof.y);ctx.scale(roof.s,roof.s);
  ctx.scale(-side,1);
  if(row.name==='fish'){
    const y=-[126,140,129,135][((index%4)+4)%4];
    rect(-2,y-5,1.5,5,'#a47744');rect(3,y-5,1.5,5,'#a47744');
    poly([[-4,y-7],[-14,y-11],[-9,y-5]],'#6f7e84');
    oval(0,y-7,9,4.5,'#f6f2de');oval(-2,y-8,6,2.7,'#a2abad');
    const groom=(1+Math.sin(time*2+index))/2;
    ctx.translate(6-groom*5,y-11+groom*2);ctx.rotate(groom*1.8);
    oval(0,0,3.4,3.4,'#fff8e7');poly([[2,-1],[7,0],[2,1.5]],'#dda54c');
  }else{
    for(let k=0;k<3;k++){
      const t=(time*.38+k/3)%1;
      ctx.globalAlpha=.58*Math.sin(Math.PI*t);
      oval(Math.sin(t*5+index)*3,-93-t*21,2+t*3,3+t*4,'#fff5db');
    }
  }
  ctx.restore();
}
function marketStreet(time){
  const horizon=H*.27, gate=project(140,0);
  const sky=ctx.createLinearGradient(0,0,0,gate.y);
  sky.addColorStop(0,'#8ebfb8');sky.addColorStop(.68,'#f0d6b0');sky.addColorStop(1,'#f8d1a1');
  rect(0,0,W,H,sky);oval(W*.66,H*.14,W*.053,W*.053,'#ffebbd');
  for(let i=0;i<2;i++){
    ctx.fillStyle=i?'#c7b5a0':'#c0bfb0';ctx.beginPath();ctx.moveTo(0,gate.y);
    ctx.lineTo(0,H*(.14+i*.045));
    ctx.bezierCurveTo(W*.22,H*(.055+i*.06),W*.36,H*(.27-i*.02),W*.56,H*(.16+i*.05));
    ctx.quadraticCurveTo(W*.81,H*(.05+i*.07),W,H*(.13+i*.05));ctx.lineTo(W,gate.y);ctx.fill();
  }
  const base=ctx.createLinearGradient(0,horizon,0,H);
  base.addColorStop(0,'#efd0aa');base.addColorStop(.45,'#e2b78d');base.addColorStop(1,'#d7a77e');
  rect(0,gate.y-1,W,H,base);
  ctx.save();ctx.translate(gate.x,gate.y);const unit=Math.min(W/370,H/600);ctx.scale(unit,unit);
  ctx.fillStyle='#ddb693';ctx.beginPath();ctx.moveTo(-60,0);ctx.lineTo(-60,-20);
  ctx.quadraticCurveTo(-21,-24,-17,-34);ctx.quadraticCurveTo(0,-55,17,-34);
  ctx.quadraticCurveTo(26,-22,60,-24);ctx.lineTo(60,0);ctx.lineTo(10,0);ctx.lineTo(10,-10);
  ctx.bezierCurveTo(10,-24,-10,-24,-10,-10);ctx.lineTo(-10,0);ctx.fill();
  oval(0,-31,4.2,4.2,'#fff0cf');rect(0,-34,.8,3,'#937961');rect(0,-31,2,1,'#937961');
  ctx.restore();
  // Low-contrast stones taper into the same vanishing point as the facades.
  for(let z=140-distance%3.4;z>-7;z-=3.4){
    const row=Math.round((z+distance-140)/3.4);
    const near=Math.max(-7,z-3.4);
    for(let k=-3;k<3;k++){
      const lane=k*.66+(Math.abs(row)%2)*.33;
      const a=project(z,lane),b=project(z,lane+.61),c=project(near,lane+.61),d=project(near,lane);
      ctx.globalAlpha=Math.min(.46,d.s*.45);
      poly([[a.x,a.y],[b.x,b.y],[c.x,c.y-d.s],[d.x,d.y-d.s]],(k+row)%3?'#edc7a0':'#f4d2ac');
    }
    ctx.globalAlpha=1;
    for(const edge of [-1.65,-.5,.5,1.65]){
      const a=project(z,edge),b=project(near,edge);
      poly([[a.x-a.s,a.y],[a.x+a.s,a.y],[b.x+b.s,b.y],[b.x-b.s,b.y]],'#c99e7b');
    }
  }
  for(let z=140-distance%10;z>-22;z-=10){
    const index=Math.round((z+distance)/10);
    for(const side of [-1,1]){
      // Stagger the two sides so adjacent trades share a short stretch of street.
      const bay=Math.max(0,index)+(side>0?1:0);
      const row=marketRows[Math.floor(bay/10)%marketRows.length];
      const variant=index+(side>0?2:0);
      marketBay(z,side,variant,row);
      marketDisplay(z+3,side,variant,row,time,side<0 && bay%10===9);
    }
  }
  // Suspended bunting links opposite shopfronts across the lane.
  for(let z=130-distance%35;z>-14;z-=35){
    const a=passingPoint(z,-2.05),b=passingPoint(z,2.05),y=a.y-116*a.s;
    ctx.save();ctx.globalAlpha=Math.min(1,(z+14)/4,(140-z)/10);
    ctx.strokeStyle='#856e59';ctx.lineWidth=Math.max(.5,a.s*1.4);
    ctx.beginPath();ctx.moveTo(a.x,y);ctx.quadraticCurveTo(W*.5,y+23*a.s,b.x,y);ctx.stroke();
    for(let j=1;j<9;j++){
      const t=j/9,px=a.x+(b.x-a.x)*t,py=y+46*a.s*t*(1-t);
      poly([[px-4*a.s,py],[px+4*a.s,py],[px+a.s,py+10*a.s]],['#b56e59','#e6bb72','#6c9281'][j%3]);
    }
    ctx.restore();
  }
}
function drawImpact(){
  const t=crashTime/.26, arc=Math.sin(t*Math.PI);
  const contact=project(0,x),front=crashSide ? project(0,x-crashSide*.65*Math.sin(t*Math.PI/2)) : project(-2.6*t,x);
  ctx.save();ctx.translate(front.x,front.y);ctx.scale(front.s,front.s);
  oval(0,0,26,6,'#a27b61');
  ctx.save();ctx.translate(0,-height()*65*(1-t)-arc*16);ctx.rotate(crashSide ? -crashSide*.38*t : -.19*t);
  ctx.scale(1+.12*t,1-.24*t);cat(0,0,1.55,elapsed);ctx.restore();ctx.restore();
  if(t<1){
    ctx.save();ctx.translate(contact.x,contact.y-42*contact.s);ctx.scale(contact.s,contact.s);
    ctx.globalAlpha=1-t;
    for(const angle of [-2.8,-2.25,-1.7,-.9,-.35]){
      ctx.save();ctx.rotate(angle);poly([[17+t*10,-2],[38+t*8,0],[17+t*10,2]],'#fff1a6');ctx.restore();
    }
    ctx.restore();
  }
}
function draw(time){
  if(mode==='intro'||(mode==='paused'&&pausedFrom==='intro')){drawTheft();return;}
  const dusk=profile.place==='pier';
  const route=routes[profile.place];
  if(profile.place==='market')marketStreet(time);
  else routeStreet(profile.place,time);
  const items=[];
  if(dusk)for(let z=100-distance%12;z>-14;z-=12)for(const side of [-1,1])items.push({z,l:side*1.54,type:'side'});
  if(!waiting)for(const o of objects){
    const z=o.at-distance;
    if(z<100 && z>-14)items.push({z,l:o.lane,type:o.type,rise:o.rise,emergeAt:o.emergeAt});
  }
  if(!waiting && mode!=='over' && mode!=='menu')items.push({z:0,l:x,type:'cat'});
  items.sort((a,b)=>b.z-a.z);
  for(const obj of items){
    const p=passingPoint(obj.z,obj.l);
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.s,p.s);
    if(obj.type==='table' && profile.place!=='depot')drawOverhead(profile.place);
    if(obj.type==='lowTable'){
      if(route){
        ctx.save();ctx.scale(1,.75);drawRouteObject(ctx,profile.place,'table',obj.l);ctx.restore();
      }else if(profile.place==='market'){
        strawberryTable();
      }else{
        rect(-35,-43,6,43,'#775841');rect(29,-43,6,43,'#775841');
        rect(-39,-50,78,9,dusk?'#779a9b':'#ce9761');
      }
    }else if(route && ['crate','table','stall'].includes(obj.type)){
      drawRouteObject(ctx,profile.place,obj.type,obj.l,time);
    } else if(dusk && obj.type==='side'){
      if(obj.l<0){
        rect(-3,-102,6,102,'#414657');oval(0,-109,8,11,'#ffe6ae');rounded(ctx,-10,-119,20,7,3,'#504d58');
      } else {
        rect(-7,-24,14,24,'#61575a');oval(0,-24,10,4,'#a49280');
        for(let i=0;i<3;i++)rect(-8,-18+i*3,16,2,'#d1ac77');
      }
    } else if(dusk && obj.type==='crate'){
      ropeCoil();
    } else if(dusk && obj.type==='table'){
      kayakRack();
    } else if(dusk && obj.type==='stall'){
      crabPots();
    } else if(obj.type==='table'){
      rect(-38,-55,7,55,'#654d40');rect(31,-55,7,55,'#654d40');
      rect(-42,-63,84,12,'#9c5d41');rect(-43,-65,86,5,'#f3c47d');
      for(let i=0;i<7;i++)oval(-30+i*10,-68-i%2*3,6,5,i%3?'#de8549':'#889951');
      for(let i=0;i<7;i++)rect(-42+i*12,-59,12,7,i%2?'#ffdf9e':'#43867a');
      poly([[-6,-57],[6,-57],[0,-51]],'#243d39');

    } else if(obj.type==='stall')booth(obj.l<0?'#c45b48':'#3b8983');
    else if(obj.type==='crate'){
      for(let i=0;i<7;i++){
        const lx=-21+i*7,ly=-23-i%3*2;
        oval(lx,ly,5,4,i%2?'#eab636':'#ffdc55');
        poly([[lx,ly-3],[lx+2,ly-7],[lx+6,ly-7],[lx+3,ly-4]],'#547b49');
      }
      rect(-27,-23,54,23,'#805039');rect(-24,-21,48,8,'#ce8b4f');rect(-24,-10,48,7,'#dc9b59');
      rect(-21,-23,5,23,'#a06640');rect(16,-23,5,23,'#a06640');
    } else if(obj.type in durations){
      drawPowerup(ctx,obj.type,time*4+obj.l);
    } else if(obj.type==='fish'){
      const entry=obj.emergeAt===undefined?1:Math.min(1,Math.max(0,(elapsed-obj.emergeAt)/.38));
      const arc=Math.sin(entry*Math.PI);
      ctx.globalAlpha=.35+.65*entry;ctx.translate((1-entry)*14,-18*arc);ctx.rotate(-arc*.28);
      drawFish(0,-(obj.rise || 14)+Math.sin(time*3+obj.z*.1)*1.5);

    } else {
      if(goldFlash>0){
        ctx.save();ctx.globalAlpha=goldFlash/.38;ctx.translate(10,-65-30*(1-goldFlash/.38));
        drawPowerup(ctx,'gold',time*5);ctx.restore();
      }
      const recoilTime=(3-wallLeft)/.38;
      if(wallLeft>0 && recoilTime<1){
        const recoil=Math.sin(Math.PI*recoilTime);
        ctx.translate(-wallSide*32*recoil,-4*recoil);
        ctx.rotate(-wallSide*.17*recoil);
      }
      oval(0,0,22-height()*6,6,'#a07c62');cat(0,-height()*65,1.55,time);
    }
    if(['crate','table','lowTable'].includes(obj.type)){
      const y=obj.type==='crate'?-15:obj.type==='table'?-57:-43;
      const mark=obj.type==='crate'?'↑':obj.type==='table'?'↓':'↑↓';
      const width=mark.length===2?31:19;
      rect(-width/2,y-9,width,18,'#294a46');
      ctx.fillStyle='#fff2bf';ctx.font='bold 17px system-ui';ctx.textAlign='center';
      ctx.textBaseline='middle';ctx.fillText(mark,0,y);
    }
    ctx.restore();
  }
}
function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  if(mode==='over'&&!waiting)crashTime=Math.min(.26,crashTime+dt);
  if(mode==='intro') {
    introTime += dt;
    if(introTime >= introDuration) mode='run';
  } else if(mode==='run')tick(dt);
  if(mode!=='paused') soundtrack.update(mode==='menu'||mode==='over');
  const sceneTime=waiting?now/1000:mode==='menu'?now/1500:elapsed;
  ctx.save();
  if(mode==='run' && wallLeft && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const shake=Math.min(W/300,2)*wallLeft/3;
    ctx.translate(Math.sin(wallLeft*44)*shake,Math.cos(wallLeft*52)*shake);
    ctx.translate(W/2,H/2);ctx.scale(1+5/W,1+5/H);ctx.translate(-W/2,-H/2);
  }
  draw(sceneTime);
  ctx.restore();
  if(waiting||mode==='menu')sittingCat(sceneTime);
  else if(mode==='over')drawImpact();
  requestAnimationFrame(frame);
}
soundtrack.unlock();resize();window.addEventListener('resize',resize);requestAnimationFrame(frame);
