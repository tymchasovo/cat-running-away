'use strict';
// All heights are measured above the same perspective plane as the runner.
function streetPoint(z,lane,height=0){
  const p=project(z,lane);
  return [p.x,p.y-height*p.s];
}
function streetStrip(far,near,left,right,color,height=0){
  poly([streetPoint(far,left,height),streetPoint(far,right,height),
    streetPoint(near,right,height),streetPoint(near,left,height)],color);
}
function ridge(y,rise,color,phase){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-W*.3,H);
  for(let i=-1;i<6;i++){
    const x=i*W*.26,base=y+rise*.45*Math.sin(i*2+phase);
    if(i===-1)ctx.lineTo(x,base);
    ctx.quadraticCurveTo(x+W*.13,base-rise,x+W*.26,y+rise*.45*Math.sin((i+1)*2+phase));
  }
  ctx.lineTo(W*1.4,H);ctx.fill();
}
function pierDistance(time){
  const y=H*.27;
  ridge(y,H*.044,'#797c94',1);
  const water=ctx.createLinearGradient(0,y,0,H);
  water.addColorStop(0,'#8d94a3');water.addColorStop(.4,'#638396');water.addColorStop(1,'#476e82');
  rect(0,y,W,H,water);
  for(let i=0;i<65;i++){
    const t=(i*.139)%1,x=W*((i*.379)%1);
    oval(x+Math.sin(time*.7+i)*2,y+H*.74*t*t,2+13*t,.5+t,i%4?'#95a8ae':'#d1b3a1');
  }
  ctx.save();ctx.translate(W*.5,project(155,0).y);const u=Math.min(W/410,H/660);ctx.scale(u,u);
  poly([[-50,0],[-27,-4],[-10,-6],[18,-5],[42,0]],'#726c77');
  poly([[-6,-4],[-4,-38],[3,-38],[6,-4]],'#f0d5bb');
  rect(-4,-25,8,7,'#b97565');rect(-5,-43,10,6,'#ffe1a0');
  poly([[-7,-43],[0,-49],[7,-43]],'#55546c');ctx.restore();
  for(const [x,depth] of [[.19,.025],[.78,.044]]){
    const by=y+H*depth,sz=W*.048;
    poly([[W*x,by-1],[W*x,by-sz],[W*x-sz*.65,by-1]],'#ecceba');
    poly([[W*x-sz*.8,by],[W*x+sz*.4,by],[W*x+sz*.1,by+3],[W*x-sz*.55,by+3]],'#595c6b');
  }
}
function parkDistance(){
  ridge(H*.25,H*.09,'#abb59a',1);ridge(H*.28,H*.055,'#b4af78',4);
  const y=project(158,0).y;
  rect(0,y,W,H,'#a4a572');
  ctx.save();ctx.translate(W*.5,y);const u=Math.min(W/420,H/620);ctx.scale(u,u);
  for(const x of [-14,-6,6,14])rect(x,-18,2,18,'#917558');
  poly([[-20,-17],[0,-31],[20,-17]],'#748b76');rect(-18,-18,36,3,'#526e62');ctx.restore();
}
function squareDistance(time){
  ridge(H*.235,H*.06,'#676f91',3);
  for(let i=-1;i<10;i++){
    const w=W*.12,x=i*w,y=H*(.23+.023*Math.sin(i*1.7));
    rect(x,y,w+1,H*.16,i%2?'#83859e':'#777f9a');
    poly([[x-2,y],[x+w*.4,y-w*.42],[x+w+2,y]],'#d1ced7');
    for(let j=0;j<2;j++)rect(x+w*(.2+j*.4),y+5,w*.14,w*.22,'#f4d398');
  }
  const y=project(155,0).y;
  rect(0,y,W,H,'#c4d4dd');
  ctx.save();ctx.translate(W*.5,y);const u=Math.min(W/470,H/690);ctx.scale(u,u);drawRouteObject(ctx,'square','side',1,time);ctx.restore();
}
function winterFacade(z,side,index,time){
  const near=streetPoint(z,side*2.62),far=streetPoint(z+10,side*2.62);
  const colors=['#9d8994','#8992a2','#a196a0'];
  const height=100+12*(index%3);
  poly([near,streetPoint(z,side*3.9),streetPoint(z,side*3.9,height+30),
    streetPoint(z,side*2.62,height)],['#82717d','#737f90','#897d88'][index%3]);
  poly([near,far,streetPoint(z+10,side*2.62,height),streetPoint(z,side*2.62,height)],colors[index%3]);
  poly([streetPoint(z,side*2.55,height),streetPoint(z+10,side*2.55,height),
    streetPoint(z+10,side*3.9,height+30),streetPoint(z,side*3.9,height+30)],'#edf1ef');
  for(let j=1;j<9;j+=3){
    poly([streetPoint(z+j,side*2.61,35),streetPoint(z+j+1.6,side*2.61,35),
      streetPoint(z+j+1.6,side*2.61,65),streetPoint(z+j,side*2.61,65)],'#ffda9b');
  }
  // The paper star hangs inside the middle window, in the plane of the wall.
  const star=[];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5-Math.PI/2,r=i%2?.42:1;
    const depth=z+4.8+Math.cos(a)*r*.65*(.7+.3*Math.cos(time+index));
    star.push(streetPoint(depth,side*2.61,50+Math.sin(a)*r*11));
  }
  poly(star,'#fff2be');
}
function winterWire(z,time){
  const scale=project(z,0).s;
  const height=190,sag=7;
  for(const side of [-1,1]){
    const [x,y]=streetPoint(z,side*2.52,height);
    const roof=100+12*((Math.round((distance+z-5)/10)+(side>0?1:0))%3);
    ctx.save();ctx.translate(x,y);ctx.scale(-side*scale,scale);
    const foot=height-roof+4;
    // A curved rooftop bracket with a brass collar and a sprig of fir.
    ctx.lineCap='round';ctx.strokeStyle='#826e64';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(-20,foot);ctx.bezierCurveTo(-17,foot*.65,-25,-8,-9,-8);
    ctx.quadraticCurveTo(-2,-8,0,0);ctx.stroke();
    oval(-20,foot,6,2.5,'#a9937e');oval(-20,foot-2,5.5,1.8,'#eeeae1');
    for(let j=0;j<3;j++){
      const h=17+j*5;
      oval(-23,h,5,2.8,'#58786a');oval(-16,h-2,4,2.6,'#668878');
    }
    oval(-19,22,2.5,2.5,'#bf7161');oval(0,0,3.4,3.4,'#d4b17a');
    ctx.restore();
  }
  const [ax,y]=streetPoint(z,-2.52,height),[bx]=streetPoint(z,2.52,height);
  ctx.strokeStyle='#636274';ctx.lineWidth=Math.max(.5,scale);
  ctx.beginPath();ctx.moveTo(ax,y);ctx.quadraticCurveTo(W*.5,y+2*sag*scale,bx,y);ctx.stroke();
  for(let i=1;i<12;i++){
    const t=i/12;
    festiveLight(ctx,ax+(bx-ax)*t,y+4*sag*scale*t*(1-t),2.6*scale,['#ffe18a','#ff6659','#68adff'][i%3],time*Math.PI+i*Math.PI);
  }
}
function surfaceEdges(pond,t,length,depth){
  if(!pond){
    const radius=.48;
    const fromEnd=Math.min(t,1-t)*length;
    const corner=Math.max(0,1-fromEnd/.85);
    const inset=radius*(1-Math.sqrt(Math.max(0,1-corner*corner)));
    return [1.74+inset,4.05-inset];
  }
  const row=(depth+distance-165)/3;
  const low=Math.floor(row),fraction=row-low;
  const road=1.62+.085*((1-fraction)*Math.sin(low*.46)+fraction*Math.sin((low+1)*.46));
  const breadth=Math.sqrt(Math.max(0,4*t*(1-t)));
  const inner=road+.65*(1-breadth)**2;
  return [inner,inner+breadth*(2.7+.24*Math.sin(t*9))];
}
// Sample by world location so scenery stays stable as it moves through the frame.
let scenerySeed=Math.floor(Math.random()*0x7fffffff);
function scenerySample(key,salt){
  let h=scenerySeed ^ Math.imul(key,0x45d9f3b) ^ Math.imul(salt,0x27d4eb2d);
  h=Math.imul(h^(h>>>16),0x21f0aaad);
  h=Math.imul(h^(h>>>15),0x735a2d97);
  return ((h^(h>>>15))>>>0)/4294967296;
}
function routeStreet(place,time){
  const pier=place==='pier',park=place==='park';
  const palette=routes[place];
  const sky=ctx.createLinearGradient(0,0,0,H*.32);
  sky.addColorStop(0,pier?'#505780':palette.sky);sky.addColorStop(1,pier?'#efb599':palette.light);
  rect(0,0,W,H,sky);oval(W*.7,H*.13,W*.05,W*.05,'#ffe8b9');
  if(pier)pierDistance(time);
  else if(park)parkDistance();
  else squareDistance(time);
  const end=165,front=-8;
  streetStrip(end,front,-1.66,1.66,pier?'#b69484':park?'#d5af7f':'#e6ebed');
  if(pier){
    const colors=['#bd9981','#c4a58b','#b99780','#c3a18a'];
    for(let board=0;board<12;board++){
      const left=-1.66+board*3.32/12,right=left+3.32/12;
      streetStrip(end,front,left,right,colors[board%colors.length]);
      streetStrip(end,front,left,left+.009,'#8f7367');
      for(let z=end-(distance+board*7)%22;z>front;z-=22){
        streetStrip(z,Math.max(front,z-.07),left,right,'#9d8070');
        streetStrip(z,Math.max(front,z-4),left+.07,left+.076,'#ac8a75');
      }
    }
  }else{
    for(let z=end-distance%3;z>front;z-=3){
      const n=Math.max(front,z-3),row=Math.round((z+distance-end)/3);
      for(const side of [-1,1]){
        const edge=side*(1.62+.085*Math.sin(row*.46));
        poly([streetPoint(z,edge),streetPoint(z,side*2.8),streetPoint(n,side*2.8),
          streetPoint(n,side*(1.62+.085*Math.sin((row-1)*.46)))],park?'#b0a56e':'#d1dde2');
        const p=project(z,side*(1.28+.24*Math.sin(row*2.1)));
        oval(p.x,p.y,Math.max(.15,p.s*(park?4:7)),Math.max(.1,p.s*1.5),park?(row%2?'#b68050':'#df9c53'):'#d7e1e6');
      }
    }
  }
  if(pier){
    for(let z=156-distance%12;z>-8;z-=12){
      for(const side of [-1,1]){
        const a=project(z,side*1.61),b=project(Math.max(front,z-12),side*1.61);
        ctx.strokeStyle='#837570';ctx.lineWidth=Math.max(.7,b.s*2);ctx.beginPath();ctx.moveTo(a.x,a.y-23*a.s);
        ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2-8*a.s,b.x,b.y-23*b.s);ctx.stroke();
        rect(a.x-3*a.s,a.y-29*a.s,6*a.s,29*a.s,'#726660');
      }
    }
    return;
  }
  for(const l of [-1.64,-.5,.5,1.64])streetStrip(end,front,l-.009,l+.009,park?'#c9a677':'#d6e0e4');
  for(let z=150-distance%10;z>-18;z-=10){
    const bay=Math.round((z+distance)/10);
    for(const side of [-1,1]){
      const index=Math.max(0,bay+(side>0?1:0));
      const section=Math.floor(index/10)%3;
      const slot=index%10;
      const key=bay*2+(side>0?1:0);
      const cycle=Math.floor(index/30);
      const earlySide=scenerySample(cycle,1)<.5?-1:1;
      const split=3+Math.floor(scenerySample(cycle,2)*4);
      const pond=park && section===1 && (side===earlySide?slot<=split+1:slot>=split);
      const rink=place==='square' && section===1;
      if(park && !pond)parkShrubs(z,side,key);
      if(pond || rink){
        const start=pond && side!==earlySide?split:0;
        const end=pond && side===earlySide?split+2:10;
        const edges=f=>surfaceEdges(pond,(slot+f-start)/(end-start),end-start,z+10*f);
        const inner=[],outer=[];
        for(let step=0;step<=12;step++){
          const f=(1-Math.cos(Math.PI*step/12))/2,[left,right]=edges(f);
          inner.push(streetPoint(z+10*f,side*left));
          outer.push(streetPoint(z+10*f,side*right));
        }
        poly([...inner,...outer.slice().reverse()],pond?'#799f94':'#accfdc');
        const outline=pond?'#89ab94':'#e4f1ef';
        sceneLine(outer,outline,Math.max(.4,project(z,0).s*2));
        if(rink){
          sceneLine(inner,outline,Math.max(.4,project(z,0).s*2));
          if(slot===0 || slot===9){
            const cap=slot===0?0:12;
            sceneLine([inner[cap],outer[cap]],outline,Math.max(.5,project(z+10*cap/12,0).s*2));
          }
        }else{
          for(let j=0;j<4;j++){
            const f=(j+.15+.7*scenerySample(key,101+j))/4;
            const [left,right]=edges(f);
            if(right-left<.35)continue;
            const phase=time*1.2+scenerySample(key,111+j)*6.28;
            const lane=left+(right-left)*(.15+.68*scenerySample(key,121+j))+.025*Math.sin(phase);
            const p=project(z+10*f,side*lane);
            oval(p.x,p.y,(5+2*Math.sin(phase))*p.s,.9*p.s,'#9cb8aa');
          }
        }
        const count=pond?Math.floor(scenerySample(key,3)*5):Number(scenerySample(key,4)<.65);
        for(let j=count-1;j>=0;j--){
          const t=(j+.12+.76*scenerySample(key,5+j))/count;
          const [left,right]=edges(t),width=right-left;
          if(width<.35)continue;
          const phase=time*(.5+.3*scenerySample(key,12))+6*scenerySample(key,13);
          const lateral=pond ? .18+.62*scenerySample(key,15+j) : .34+.1*Math.sin(phase);
          const p=project(z+t*10,side*(left+width*lateral));
          ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.s,p.s);
          if(pond)reeds(key+j*839);
          else skatingGroup(Math.floor(scenerySample(key,21)*5),phase);
          ctx.restore();
        }
        if(rink)rinkFence(z,side);
        else if(slot%4===2){
          const [left,right]=edges(.48);
          const p=project(z+4.8,side*(left+.25*(right-left)));
          ctx.save();ctx.translate(p.x,p.y);ctx.scale(-side*p.s,p.s);pondDuck(time,side);ctx.restore();
        }
        continue;
      }
      if(place==='square' && section===0){winterFacade(z,side,index,time);continue;}
      const offset=1.97;
      const p=project(z,side*offset);
      if(p.x < -130*p.s || p.x > W+130*p.s)continue;
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(-side*p.s,p.s);
      if(park)autumnScene(section===1 && !pond?0:section,slot,time,side,key);
      else festiveScene(slot,time,side);
      ctx.restore();
    }
    // Both facing bays have houses at these positions in every 300 m cycle.
    if(place==='square' && [2,6].includes(bay%30))winterWire(z+5,time);
  }
}
function sceneLine(points,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
  ctx.moveTo(...points[0]);
  for(const point of points.slice(1))ctx.lineTo(...point);
  ctx.stroke();
}
const shrubColors=[
  ['#7e885d','#99a06a','#acac77'],
  ['#98815b','#b59a64','#c4aa74'],
  ['#997964','#b58a71','#c59d7f']
];
function parkShrubs(z,side,key){
  const count=Math.floor(scenerySample(key,140)*4);
  for(let i=count-1;i>=0;i--){
    const seed=key*4+i;
    const depth=z+10*(i+.2+.6*scenerySample(seed,141))/count;
    const lane=3.1+scenerySample(seed,142)*7;
    const p=project(depth,side*lane);
    const size=p.s*(.7+.65*scenerySample(seed,143));
    if(p.x < -35*size || p.x > W+35*size)continue;
    const colors=shrubColors[Math.floor(scenerySample(seed,144)*shrubColors.length)];
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(size*(side<0?-1:1),size);
    oval(0,0,26,3.5,'#94986a');
    oval(-11,-6,13,8,colors[0]);oval(7,-7,17,9,colors[0]);
    oval(-4,-13,14,10,colors[1]);oval(12,-10,11,7,colors[1]);
    oval(-7,-18,7,3.5,colors[2]);
    ctx.restore();
  }
}
function reeds(key){
  const count=2+Math.floor(scenerySample(key,31)*5);
  for(let j=0;j<count;j++){
    const x=(scenerySample(key,34+j)-.5)*15,y=-10-18*scenerySample(key,44+j);
    const lean=(scenerySample(key,54+j)-.4)*6;
    sceneLine([[x,0],[x+lean,y]],'#748057',1.6);
    oval(x+lean,y,1.9,4,'#786948');
  }
}
function rinkFence(z,side){
  const lane=side*1.72;
  sceneLine([streetPoint(z,lane,10),streetPoint(z+10,lane,10)],'#52786c',Math.max(.6,project(z,0).s*3));
  sceneLine([streetPoint(z,lane,14),streetPoint(z+5,lane,9),streetPoint(z+10,lane,14)],'#678e79',Math.max(.6,project(z,0).s*2));
  for(let j=0;j<3;j++){
    const depth=z+j*3.3,p=project(depth,lane),h=j?10:15;
    if(!j)rect(p.x-2*p.s,p.y-15*p.s,4*p.s,15*p.s,'#a85759');
    oval(p.x,p.y-h*p.s,2.6*p.s,2.6*p.s,['#fde3a4','#da7670','#f4d183'][j]);
  }
}
function skatingGroup(kind,phase){
  const pair=kind<2;
  const coats=[['#486889','#b85b70'],['#81629e','#378c89'],['#477588'],['#ae607f'],['#d18447']];
  const stride=Math.sin(phase*2);
  for(let i=0;i<(pair?2:1);i++){
    ctx.save();ctx.translate(pair?(i?9:-9):0,kind===1 && i?4:0);
    if(kind===4)ctx.scale(.72,.72);
    const swing=stride*(i?-1:1);
    oval(0,1,9,2,'#92b5c4');
    sceneLine([[0,-12],[3,-6],[5+swing*3,-1]],'#495a70',2.6);
    sceneLine([[0,-12],[-5,-8],[-8-swing*3,-4]],'#495a70',2.6);
    sceneLine([[2+swing*3,0],[9+swing*3,0]],'#fff6de',1.5);
    sceneLine([[-10-swing*3,-3],[-5-swing*3,-3]],'#fff6de',1.5);
    const coat=coats[kind][i];
    poly([[-3,-24],[2,-24],[5,-12],[-6,-12]],coat);
    sceneLine([[0,-22],[i?-4:4,-19],[i?-9:9,kind===0?-18:-19+swing*3]],coat,3);
    oval(0,-27,4,4,'#dfac92');oval(-.5,-30,4.2,2.8,kind===4?'#ebbb4e':'#535873');
    if(kind===4)oval(-1,-33,2,2,'#ffeed2');
    if(kind===3 || kind===1 || kind===0 && i)oval(-4,-26,2,3.4,'#775449');
    sceneLine([[2,-24],[-3,-23],[-9,-24-swing*2]],i?'#f2bc83':'#c65157',2.6);
    ctx.restore();
  }
}
function pondDuck(time,side){
  ctx.translate(Math.sin(time*.65+side)*8,-3);
  for(let j=0;j<3;j++)oval(-18-j*6,3+j,5-j,1,'#b9cdc0');
  oval(0,0,10,5,'#a78155');oval(6,-6,4,4,'#486f61');
  poly([[9,-7],[15,-5],[9,-4]],'#e5bd6e');
}
function autumnScene(section,slot,time,side,key){
  if(section===0){
    drawRouteObject(ctx,'park','side',side,time);
    for(let j=0;j<4;j++)oval(-15+j*7,-2-j%2*2,6,3,j%2?'#ce7b3a':'#ba6438');
    for(let j=0;j<2;j++){
      const period=3+scenerySample(key,70+j)*5;
      const fall=(time/period+scenerySample(key,72+j))%1*period/2.7;
      if(fall>=1)continue;
      const offset=(scenerySample(key,74+j)-.5)*46;
      ctx.save();ctx.translate(offset+7*Math.sin(fall*7+offset),-72+66*fall);ctx.rotate(fall*4+offset);
      oval(0,0,4,2,j?'#ce7738':'#ba4f2c');ctx.restore();
    }
  }else if(slot===4 || slot===9 && side<0){
    rect(-29,-5,58,5,'#9d8b70');
    for(const x of [-25,22])rect(x,-52,4,49,'#e4cca1');
    rect(-21,-16,42,4,'#906b51');rect(-18,-12,3,8,'#715b4c');rect(15,-12,3,8,'#715b4c');
    poly([[-36,-49],[-7,-70],[0,-74],[36,-49]],'#607d69');rect(-34,-50,68,4,'#415e54');
    for(let j=0;j<9;j++)oval(22-j*2,-43+j*3,4,2.7,j%2?'#a75744':'#be734d');
  }else{
    oval(0,-1,29,6,'#917b55');
    for(let j=0;j<9;j++){
      const x=-22+j*5,y=-7-(j*7%11);
      rect(x,y,2,-y,'#647852');oval(x,y,4,3,j%2?'#a37596':'#d48d9b');oval(x,y,1.5,1.4,'#f1ca76');
    }
  }
}
function festiveScene(slot,time,side){
  if(slot===5){
    rect(-3,-73,6,70,'#c3985c');
    oval(0,-3,36,7,'#ad685c');rect(-1,-89,2,14,'#d2a45a');oval(0,-91,3,4,'#f4d27a');
    for(let j=0;j<4;j++){
      const angle=time*.6+j*Math.PI/2,x=Math.cos(angle)*27,y=-21+Math.sin(angle)*3;
      rect(x,-56,1.5,49,'#d5ad67');oval(x,y,8,4,j%2?'#e4be92':'#af806c');
      oval(x+5,y-5,3,5,'#e2bc94');rect(x-5,y+2,2,5,'#916f61');rect(x+4,y+1,2,5,'#916f61');
    }
    poly([[-39,-55],[0,-79],[39,-55]],'#b8575b');
    for(const x of [-24,4])poly([[0,-79],[x,-55],[x+11,-55]],'#efd7a7');
    rect(-39,-56,78,5,'#d9aa68');
  }else if(slot%3===0)drawRouteObject(ctx,'square','side',side,time);
}
