'use strict';
(() => {
  const {$,$$,storage,reduced}=Site;
  const dialog=$('#arcade'), title=$('#arcade-title'), list=$('#game-list'), back=$('#to-games');
  const board=$('#game-board'), ctx=board.getContext('2d'), help=$('#game-help');
  const cover=$('#game-cover'), play=$('#game-start'), pause=$('#game-pause');
  const intro=title.textContent;
  let kind='',state='menu',score=0,best=0,frame,last,game,pointer=null;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const random=n=>Math.floor(Math.random()*n);
  const ink='#522b31';

  // Two-pixel steps give the round shapes the same edges as the room sprites.
  function box(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function oval(c,x,y,rx,ry,color){
    for(let i=1-ry;i<ry;i+=2){
      const half=Math.round(rx*Math.sqrt(1-i*i/(ry*ry)));
      box(c,x-half,y+i-1,2*half,2,color);
    }
  }
  function text(c,value,x,y,size,color=ink){
    c.fillStyle=color;c.font='bold '+size+'px Arial, "Microsoft YaHei", sans-serif';c.textAlign='center';c.fillText(value,x,y);
  }
  function face(c,x,y,s,blush){
    for(const dir of [-1,1]){
      const a=x+dir*3*s;
      box(c,a-s/2,y-s,s,2*s,ink);
      box(c,a+dir*s-s,y+1.6*s,s*2,s,blush);
    }
    box(c,x-s/2,y+2*s,s,s,ink);
    box(c,x-1.5*s,y+s,s,s,ink);box(c,x+s/2,y+s,s,s,ink);
  }
  // Frames follow the supplied order, from the brown cap to the baby.
  const faces=$('#dabao-faces'),order=$('#dabao-order'),example=$('#dabao-example');
  const levels=[
    [20,'#b5784c','棕帽口罩'],[25,'#ea668b','鼓脸'],[31,'#9969cc','白蝴蝶结'],
    [38,'#528ed6','双丸子头'],[47,'#389e87','米色开衫'],[58,'#ef7445','小粉帽'],[72,'#e8a128','大宝']
  ];
  const finalLevel=levels.length-1;
  function disc(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function portrait(c,x,y,level,r=levels[level][0]){
    const rim=Math.max(2.6,r*.1);
    disc(c,x,y+1,r,'#763948');
    disc(c,x,y,r-.7,levels[level][1]);
    disc(c,x,y,r-rim,'#fff9e9');
    const size=faces.naturalHeight,inner=r-rim-1.3;
    if(size)c.drawImage(faces,level*size,0,size,size,x-inner,y-inner,inner*2,inner*2);
    else text(c,level+1,x,y+r*.3,r);
  }
  function crown(c,x,y){
    c.save();c.translate(x,y);
    c.beginPath();c.moveTo(-14,0);c.lineTo(-18,-16);c.lineTo(-7,-9);
    c.lineTo(0,-21);c.lineTo(7,-9);c.lineTo(18,-16);c.lineTo(14,0);c.closePath();
    c.fillStyle='#ffcb48';c.strokeStyle='#8b492c';c.lineJoin='round';c.lineWidth=2;
    c.fill();c.stroke();disc(c,0,-7,3,'#ec4d78');
    c.restore();
  }
  function drawOrder(highest){
    const c=order.getContext('2d');
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,360,56);
    levels.forEach((level,i)=>{
      const x=24+i*52;
      if(i)text(c,'›',x-26,32,18,'#954253');
      portrait(c,x,26,i,19);
      if(i===highest){
        disc(c,x+12,40,9,'#a02850');
        text(c,'✓',x+12,44,12,'white');
      }
    });
    order.setAttribute('aria-label','合成顺序：'+levels.map(l=>l[2]).join('、')+'。当前最高第 '+(highest+1)+' 级');
  }
  function drawExample(){
    const c=example.getContext('2d');
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,210,90);
    if(state==='finished'){
      portrait(c,105,53,finalLevel,35);crown(c,105,23);
    }else{
      portrait(c,30,51,0,24);text(c,'+',63,58,21,'#a02850');
      portrait(c,96,51,0,24);text(c,'→',134,58,20,'#a02850');portrait(c,177,51,1,29);
    }
  }
  function drawIcon(){
    const icon=$('[data-game=dabao] canvas'),c=icon.getContext('2d');
    icon.width=icon.height=160;c.scale(2,2);
    box(c,0,0,80,80,'#ffd3db');
    text(c,'✦',10,24,17,'white');text(c,'✦',70,70,19,'white');
    portrait(c,47,41,finalLevel,29);
    c.save();c.translate(49,16);c.rotate(.12);c.scale(.7,.7);crown(c,0,0);c.restore();
    portrait(c,20,58,0,18);
  }
  drawIcon();
  faces.addEventListener('load',()=>{
    drawIcon();
    if(kind==='dabao'){
      game.refreshOrder();game.draw();
      if(!example.hidden)drawExample();
    }
  });
  // Keep the original purple berry on the matching game's card.
  function berry(c){
    oval(c,0,0,14,14,ink);oval(c,0,0,12,12,'#7d4da3');oval(c,0,-2,11,11,'#c493ff');
    box(c,-1,-17,3,7,ink);oval(c,3,-13,4,3,'#346441');oval(c,3,-14,3,1,'#95c949');
    oval(c,-6,-7,2,2,'#fff3c9');face(c,0,1,2,'#e77064');
  }
  const smile=$('#mole-face');
  function mole(c,x,y,gold){
    disc(c,x,y+1,33,'#71343c');
    disc(c,x,y,32,gold?'#ffbf2c':'#f1859f');
    disc(c,x,y,29,'#fff5db');
    if(smile.naturalWidth)c.drawImage(smile,x-27,y-27,54,54);
    else face(c,x,y,4,'#ed7893');
    if(gold){
      c.save();c.translate(x,y-27);c.scale(.85,.85);crown(c,0,0);c.restore();
      for(const d of [-1,1])text(c,'✦',x+d*32,y-17,15,'#fff5a6');
    }
    for(const d of [-1,1]){
      disc(c,x+22*d,y+24,8,'#703838');
      disc(c,x+22*d,y+23,6,gold?'#ffc82e':'#ffe6e4');
    }
  }
  function moleIcon(){
    const icon=$('[data-game=mole] canvas'),c=icon.getContext('2d');
    icon.width=icon.height=160;c.scale(2,2);
    box(c,0,0,80,80,'#ccd978');oval(c,40,67,46,13,'#68392d');mole(c,40,37);
  }
  moleIcon();smile.addEventListener('load',moleIcon);
  const card=$('[data-game=pairs] canvas');
  card.width=card.height=80;
  const cardCtx=card.getContext('2d');
  box(cardCtx,0,0,80,80,'#ffcfad');
  for(const n of [0,1]){
    cardCtx.save();cardCtx.translate(26+n*23,40);cardCtx.rotate(n?.18:-.18);
    box(cardCtx,-21,-29,42,58,ink);box(cardCtx,-18,-26,36,52,n?'#fffadd':'#ce5384');
    if(n)berry(cardCtx);
    cardCtx.restore();
  }
  function albumField(){
    const bg=document.createElement('canvas');
    bg.width=720;bg.height=864;
    const c=bg.getContext('2d');c.scale(2,2);
    const sky=c.createLinearGradient(0,0,0,80);
    sky.addColorStop(0,'#ffb0ca');sky.addColorStop(1,'#ffe7dc');
    box(c,0,0,360,80,sky);
    for(const x of [6,74,280,355]){
      disc(c,x,77,24,'#fff6ec');disc(c,x-24,75,15,'#fff6ec');disc(c,x+22,79,16,'#fff6ec');
    }
    for(const x of [24,119,240,336])text(c,'✦',x,25,15,'#fffae9');
    const page=c.createLinearGradient(0,80,0,432);
    page.addColorStop(0,'#fff6ec');page.addColorStop(1,'#ffe0d9');
    box(c,0,80,360,352,page);
    for(let i=0;i<10;i++){
      for(let j=0;j<9;j++){
        const x=26+36*j+(i%2)*18,y=99+33*i;
        if((3*i+j)%7===0)text(c,'♥',x,y+3,11,'#facdce');
        else disc(c,x,y,1.55,'#f3c7b9');
      }
    }
    for(const x of [0,348]){
      box(c,x,80,12,352,'#9b4950');box(c,x+2,83,8,346,'#f599a0');
      box(c,x+3,83,2,332,'#ffded3');
    }
    box(c,0,417,360,15,'#9b4950');box(c,3,420,354,9,'#ed818e');
    for(let x=4;x<355;x+=19)box(c,x,420,10,7,'#ffbba9');
    return bg;
  }

  function meadowField(){
    const bg=document.createElement('canvas');
    bg.width=720;bg.height=864;
    const c=bg.getContext('2d');c.scale(2,2);
    box(c,0,0,360,432,'#96dcec');
    for(const x of [22,139,297]){
      oval(c,x,40,35,12,'#fff9de');oval(c,x+12,29,19,15,'#fff9de');
    }
    for(let x=-15;x<400;x+=35)oval(c,x,79,34,21+(x%12),'#88b853');
    box(c,0,75,360,357,'#bcda70');
    for(let i=0;i<95;i++){
      const x=random(352),y=85+random(336);
      box(c,x,y,9,3,'#9cc359');box(c,x+4,y-4,2,6,'#9cc359');
      if(i%5===0){
        box(c,x-2,y-6,12,4,'#fffeed');box(c,x+2,y-10,4,12,'#fffdea');box(c,x+2,y-6,4,4,'#f29237');
      }
    }
    return bg;
  }

  function points(amount){
    score+=amount;
    $('#game-score').textContent=score;
    if(score>best){
      best=score;storage.save('best.'+kind,best);
      $('#game-best').textContent=best;
    }
  }
  function dabao(){
    const bg=albumField(),balls=[],sparks=[];
    let aim=180,current=0,next=0,cooldown=0,overflow=0,highest=0;
    const refreshOrder=()=>drawOrder(highest);
    refreshOrder();
    const radius=()=>levels[current][0];
    function move(x){aim=clamp(x,12+radius(),348-radius());}
    function drop(){
      if(cooldown>0)return;
      balls.push({x:aim,y:40,vx:0,vy:40,r:radius(),level:current,age:0});
      current=next;next=random(Math.min(3,highest+1));cooldown=.36;move(aim);
    }
    function walls(a){
      if(a.x-a.r<12||a.x+a.r>348){
        a.x=clamp(a.x,12+a.r,348-a.r);a.vx*=-.23;
      }
      if(a.y+a.r>=417){
        a.y=417-a.r;a.vy=a.vy>55?-a.vy*.14:Math.min(0,a.vy);a.vx*=.92;
      }
    }
    function merge(a,b){
      a.level++;a.r=levels[a.level][0];a.age=0;a.merged=true;
      if(a.level>highest){highest=a.level;refreshOrder();}
      a.x=(a.x+b.x)/2;a.y=(a.y+b.y)/2;
      a.vx=(a.vx+b.vx)*.37;a.vy=-65;
      points(2**a.level);
      if(!reduced.matches)for(let i=0;i<11;i++){
        const angle=i*Math.PI*2/11;
        const dx=Math.cos(angle),dy=Math.sin(angle);
        sparks.push({x:a.x+dx*a.r,y:a.y+dy*a.r,vx:100*dx,vy:100*dy-48,life:.42,
          symbol:i%2?'✦':'♥',color:i%2?'#de8716':'#db426e'});
      }
    }
    // Resolve contacts in small time steps so fast drops cannot tunnel through
    // the stack. Each piece is consumed once and the new one can chain.
    function step(dt){
      for(const a of balls){
        a.age+=dt;a.vy+=960*dt;a.vx*=.997;
        a.x+=a.vx*dt;a.y+=a.vy*dt;walls(a);
      }
      for(let pass=0;pass<4;pass++)for(let i=0;i<balls.length;i++){
        const a=balls[i];
        for(let j=i+1;j<balls.length;j++){
          const b=balls[j],dx=b.x-a.x,dy=b.y-a.y,rr=a.r+b.r;
          if(dx*dx+dy*dy>rr*rr)continue;
          if(a.level===b.level){
            merge(a,b);balls.splice(j--,1);
            walls(a);
            if(highest===finalLevel)return;
            continue;
          }
          const d=Math.hypot(dx,dy),nx=d?dx/d:1,ny=d?dy/d:0;
          const part=b.r*b.r/(a.r*a.r+b.r*b.r);
          const overlap=rr-d;
          a.x-=nx*overlap*part;a.y-=ny*overlap*part;
          b.x+=nx*overlap*(1-part);b.y+=ny*overlap*(1-part);
          const impact=Math.min(0,(b.vx-a.vx)*nx+(b.vy-a.vy)*ny);
          const speed=impact*(impact<-70?1.18:1);
          a.vx+=speed*nx*part;a.vy+=speed*ny*part;
          b.vx-=speed*nx*(1-part);b.vy-=speed*ny*(1-part);
          walls(a);walls(b);
        }
      }
    }
    function update(dt){
      cooldown-=dt;
      while(dt>0){
        const t=Math.min(dt,1/120);
        step(t);
        if(highest===finalLevel)return '合出大宝啦！';
        const high=balls.some(a=>a.y-a.r<80&&a.age>.95);
        overflow=high?overflow+t:0;
        if(overflow>1)return '小圆脸堆过线啦';
        for(let i=sparks.length-1;i>=0;i--){
          const p=sparks[i];
          p.life-=t;p.x+=t*p.vx;p.y+=t*p.vy;p.vy+=300*t;
          if(p.life<0)sparks.splice(i,1);
        }
        dt-=t;
      }
    }
    function draw(){
      ctx.drawImage(bg,0,0,360,432);
      for(let x=12;x<348;x+=14)box(ctx,x,79,8,overflow?5:3,overflow?'#df273d':'#bb5964');
      const panel=aim>210?8:248;
      ctx.fillStyle='#fff9ed';ctx.beginPath();ctx.roundRect(panel,12,104,46,23);ctx.fill();
      text(ctx,'下一个',panel+32,40,14);
      portrait(ctx,panel+80,35,next,19);
      if(cooldown<=0){
        for(let y=88;y<416;y+=12)disc(ctx,aim,y,1.8,'#ce6387a0');
        portrait(ctx,aim,40,current);
      }
      for(const b of balls){
        const pop=b.merged&&!reduced.matches&&b.age<.22?Math.sin(b.age/.22*Math.PI)*.11:0;
        portrait(ctx,b.x,b.y,b.level,b.r*(1+pop));
      }
      for(const p of sparks){
        ctx.globalAlpha=Math.min(1,p.life*5);
        text(ctx,p.symbol,p.x,p.y,13,p.color);
      }
      ctx.globalAlpha=1;
    }
    function key(k){
      if(k==='ArrowLeft'||k==='ArrowRight')move(aim+(k==='ArrowLeft'?-15:15));
      else if(k===' '||k==='Enter')drop();
      else return false;
      return true;
    }
    return {draw,update,move,drop,key,refreshOrder,get won(){return highest===finalLevel;}};
  }
  function meadow(){
    const bg=meadowField();
    const holes=Array.from({length:9},(_,i)=>({x:64+116*(i%3),y:151+110*Math.floor(i/3),until:0,hit:0}));
    let time=0,spawn=0,lastHole=-1;
    function update(dt){
      time+=dt;
      if(time>=30){time=30;return '时间到！';}
      if(time>=spawn){
        const choices=holes.filter((h,i)=>h.until<=time && h.hit<=time && i!==lastHole);
        const h=choices[random(choices.length)];
        if(h){
          lastHole=holes.indexOf(h);
          h.start=time;h.until=time+1.23-time*.017;h.gold=random(6)===0;
        }
        spawn=time+.78-time*.014;
      }
    }
    const lift=h=>reduced.matches?1:clamp(Math.min(time-h.start,h.until-time)*10,0,1);
    function tap(h){
      if(h.until<=time)return;
      h.until=0;h.hit=time+.34;
      points(h.gold?3:1);
    }
    function draw(){
      ctx.drawImage(bg,0,0,360,432);
      box(ctx,73,18,214,40,'#fff6d5');text(ctx,'剩余 '+Math.ceil(30-time)+' 秒',180,43,20);
      box(ctx,73,55,214,6,'#804732');box(ctx,73,55,Math.ceil(214*(1-time/30)),6,time<25?'#38855c':'#ea5440');
      holes.forEach((h,i)=>{
        const {x,y}=h;
        oval(ctx,x,y+5,48,20,'#946036');oval(ctx,x,y+2,49,20,'#ecad57');
        oval(ctx,x,y,43,16,'#7b402e');oval(ctx,x,y-2,39,12,'#462533');
        if(h.until>time){
          ctx.save();ctx.beginPath();ctx.rect(x-40,y-77,80,84);ctx.clip();
          mole(ctx,x,y+38-64*lift(h),h.gold);ctx.restore();
        }else if(h.hit>time){
          text(ctx,h.gold?'+3':'+1',x,y-32,26,'#713520');
          for(const d of [-1,1])text(ctx,'✦',x+d*32,y-35,20,'#fff9df');
        }
        text(ctx,i+1,x,y+36,14,'#5b402c');
      });
    }
    return {
      draw,update,
      hit(x,y){const h=holes.find(h=>Math.abs(x-h.x)<=54&&y>=h.y-73&&y<h.y+34);if(h)tap(h);},
      key(k){if(!/^[1-9]$/.test(k))return false;tap(holes[Number(k)-1]);return true;}
    };
  }
  const descriptions={
    dabao:['合成大宝','相同头像碰在一起就会升级。合出第七张宝宝照就赢啦！','滑动瞄准，松手投放。别让头像堆过虚线。'],
    mole:['打地鼠','点中笑脸得 1 分，戴皇冠的得 3 分。限时 30 秒！','点冒头的笑脸，或按洞口对应的数字键 1–9。']
  };
  function overlay(mode,heading,info,action){
    cancelAnimationFrame(frame);state=mode;pointer=null;
    pause.disabled=true;board.tabIndex=-1;
    example.hidden=kind!=='dabao'||!(mode==='ready'||mode==='finished'&&game.won);
    if(!example.hidden)drawExample();
    $('strong',cover).textContent=heading;$('p',cover).textContent=info;
    play.textContent=action;cover.hidden=false;play.focus({preventScroll:true});
  }
  function tick(now){
    if(state!=='playing'||!dialog.open)return;
    const dt=Math.max(0,(now-last)/1000);
    last=now;
    const result=game.update(kind==='dabao'?Math.min(dt,.1):dt);
    game.draw();
    if(result)overlay('finished',result,'本局 '+score+' 分，最高 '+best+' 分','再玩一局');
    else frame=requestAnimationFrame(tick);
  }
  function reset(){
    game=kind==='dabao'?dabao():meadow();score=0;
    best=Number(storage.read('best.'+kind,0))||0;
    $('#game-best').textContent=best;
    points(0);game.draw();
  }
  function select(id){
    kind=id;list.hidden=true;back.hidden=false;
    if(id==='pairs'){
      title.textContent='翻翻乐';$('#memory-round').hidden=false;
      Leisure.movePairs(true);$('#tiles button').focus({preventScroll:true});
      return;
    }
    $('#game-round').hidden=false;
    const photo=id==='dabao';
    order.hidden=!photo;
    board.width=720;board.height=864;
    ctx.setTransform(2,0,0,2,0,0);
    ctx.imageSmoothingQuality='high';
    const [label,info,instruction]=descriptions[id];
    title.textContent=label;help.textContent=photo&&matchMedia('(pointer:fine)').matches?'点击投放，或用 ← → 瞄准、空格投放。':instruction;
    board.setAttribute('aria-label',label);
    reset();overlay('ready',photo?'小圆脸，碰一碰':label,info,'开始游戏');
  }
  function menu(){
    cancelAnimationFrame(frame);state='menu';pointer=null;game=null;
    if(kind==='pairs')Leisure.movePairs(false);
    title.textContent=intro;
    back.hidden=$('#memory-round').hidden=$('#game-round').hidden=true;
    list.hidden=false;
    if(dialog.open)($('[data-game="'+kind+'"]')||$('button',list)).focus({preventScroll:true});
    kind='';
  }
  function open(){
    if(dialog.open||$('#lounge').classList.contains('knocking'))return;
    dialog.showModal();menu();
  }
  play.onclick=()=>{
    if(state==='finished')reset();
    state='playing';last=performance.now();
    cover.hidden=true;pause.disabled=false;board.tabIndex=0;
    board.focus({preventScroll:true});
    frame=requestAnimationFrame(tick);
  };
  function suspend(){
    if(state==='playing')overlay('paused','休息一下','当前得分 '+score,'继续游戏');
  }
  pause.onclick=suspend;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
  window.addEventListener('blur',suspend);
  const coords=e=>{
    const rect=board.getBoundingClientRect();
    return [(e.clientX-rect.x)*360/rect.width,(e.clientY-rect.y)*432/rect.height];
  };
  board.onpointerdown=e=>{
    if(state!=='playing'||e.button!==0||pointer!==null)return;
    const [x,y]=coords(e);
    board.focus({preventScroll:true});
    if(kind==='mole')game.hit(x,y);
    else {pointer=e.pointerId;board.setPointerCapture(pointer);game.move(x);}
  };
  board.onpointermove=e=>{
    if(state==='playing'&&kind==='dabao'&&(pointer===e.pointerId||pointer===null&&e.pointerType==='mouse'))
      game.move(coords(e)[0]);
  };
  board.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;
    if(state==='playing'&&kind==='dabao'){game.move(coords(e)[0]);game.drop();}
  };
  board.onlostpointercapture=board.onpointercancel=e=>{if(pointer===e.pointerId)pointer=null;};
  board.onkeydown=e=>{
    if(state!=='playing'||e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.repeat&&!e.key.startsWith('Arrow')){e.preventDefault();return;}
    if(e.key.toLowerCase()==='p')suspend();
    else if(game.key(e.key))e.preventDefault();
  };
  back.onclick=menu;
  for(const opener of $$('.open-games')){
    opener.setAttribute('aria-haspopup','dialog');
    opener.addEventListener('click',open);
  }
  for(const button of $$('#game-list button'))button.onclick=()=>select(button.dataset.game);
  dialog.addEventListener('close',()=>{
    menu();
    if(['#games','#dabao','#mole'].includes(location.hash))history.replaceState(null,'','#welcome');
  });
  function route(){
    if(['#games','#dabao','#mole'].includes(location.hash)){
      if(dialog.open)menu();else open();
      if(location.hash!=='#games'&&dialog.open)select(location.hash.slice(1));
    }else dialog.close();
  }
  window.addEventListener('hashchange',route);
  route();
})();
