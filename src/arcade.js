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
  const fruits=[
    [14,'#f95365','#ba2648'],[18,'#c493ff','#7d4da3'],[23,'#ffb137','#e0722c'],
    [29,'#ffe45c','#e49728'],[36,'#98dd66','#52934b'],[44,'#ff918b','#f25269'],
    [53,'#ffca65','#d97b32'],[65,'#71d66d','#2d8d62']
  ];
  function fruit(c,x,y,level,r=fruits[level][0]){
    const [,base,shade]=fruits[level];
    oval(c,x,y,r,r,ink);oval(c,x,y,r-2,r-2,shade);oval(c,x,y-r*.12,r-3,r*.8,base);
    if(level===7){
      for(const d of [-1,1])for(let i=-r+6;i<r-6;i+=2){
        const edge=Math.sqrt(r*r-i*i);
        box(c,x+d*edge*.73-2,y+i,5,2,'#227354');
        if(Math.abs(i)>r*.44)box(c,x+d*edge*.32-2,y+i,5,2,'#227354');
      }
    }
    if(level===6){
      for(const a of [-.65,-.3,0,.3,.65])for(const b of [-.55,-.26,.32,.57])
        box(c,x+a*r-1,y+b*r,3,3,shade);
      for(const d of [-1,0,1])oval(c,x+d*r*.18,y-r+2,r*.13,r*.26,'#397448');
    }else{
      box(c,x-1,y-r-3,3,7,ink);
      oval(c,x+r*.23,y-r+1,r*.25,Math.max(3,r*.12),'#346441');
      oval(c,x+r*.23,y-r,r*.18,Math.max(1,r*.07),'#95c949');
    }
    oval(c,x-r*.45,y-r*.5,Math.max(2,r*.15),Math.max(2,r*.09),'#fff3c9');
    face(c,x,y+1,clamp(Math.round(r/7),2,5),level===0?'#ffc4b5':'#e77064');
  }
  function mole(c,x,y,gold){
    const fur=gold?'#ffbf35':'#a35c41',deep=gold?'#cf6727':'#6c3634';
    for(const d of [-1,1]){
      oval(c,x+d*21,y-20,10,10,ink);oval(c,x+d*21,y-20,7,7,'#ffae8b');
    }
    oval(c,x,y+8,33,38,ink);oval(c,x,y+8,30,35,deep);
    oval(c,x,y,29,27,fur);oval(c,x,y+19,22,18,'#ffe1a6');
    box(c,x-9,y-20,8,3,gold?'#fff790':'#ce8662');
    for(const d of [-1,1]){
      const a=x+d*14;
      box(c,a-3,y-6,6,9,'#351f2a');box(c,a-2,y-5,2,3,'#fff');
      box(c,a-4,y+6,10,4,'#ff9481');
      oval(c,x+d*21,y+26,10,7,ink);oval(c,x+d*21,y+25,8,5,'#ffbf89');
    }
    oval(c,x,y+6,8,6,ink);box(c,x-4,y+2,5,2,'#f19d90');
    box(c,x-5,y+12,10,7,'#fffee6');box(c,x,y+12,1,7,ink);
  }
  for(const canvas of $$('#game-list canvas')){
    canvas.width=canvas.height=80;
    const c=canvas.getContext('2d'),id=canvas.parentElement.dataset.game;
    box(c,0,0,80,80,{fruit:'#c9f3f5',mole:'#ccd978',pairs:'#ffcfad'}[id]);
    if(id==='fruit'){
      fruit(c,46,38,7,31);fruit(c,17,60,0);
    }else if(id==='mole'){
      oval(c,40,67,46,13,'#68392d');mole(c,40,40);
    }else{
      for(const n of [0,1]){
        c.save();c.translate(26+n*23,40);c.rotate(n?.18:-.18);
        box(c,-21,-29,42,58,ink);box(c,-18,-26,36,52,n?'#fffadd':'#ce5384');
        if(n)fruit(c,0,0,1,14);
        c.restore();
      }
    }
  }
  function field(grass){
    const bg=document.createElement('canvas');
    bg.width=360;bg.height=432;
    const c=bg.getContext('2d');
    box(c,0,0,360,432,'#96dcec');
    for(const x of [22,139,297]){
      oval(c,x,40,35,12,'#fff9de');oval(c,x+12,29,19,15,'#fff9de');
    }
    for(let x=-15;x<400;x+=35)oval(c,x,79,34,21+(x%12),'#88b853');
    box(c,0,75,360,357,grass?'#bcda70':'#fff2cd');
    if(grass){
      for(let i=0;i<95;i++){
        const x=random(352),y=85+random(336);
        box(c,x,y,9,3,'#9cc359');box(c,x+4,y-4,2,6,'#9cc359');
        if(i%5===0){
          box(c,x-2,y-6,12,4,'#fffeed');box(c,x+2,y-10,4,12,'#fffdea');box(c,x+2,y-6,4,4,'#f29237');
        }
      }
    }else{
      for(let y=100;y<432;y+=34){
        for(let x=22;x<342;x+=34)box(c,x,y,3,3,'#f7dcae');
      }
      for(const x of [0,348]){
        box(c,x,76,12,356,'#8e4727');box(c,x+3,78,6,356,'#ffb451');
      }
      box(c,0,417,360,15,'#843e2c');box(c,3,420,354,8,'#da7838');
      for(let x=4;x<355;x+=19)box(c,x,420,10,7,'#ffbe63');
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
  function basket(){
    const bg=field(false),balls=[],sparks=[];
    let aim=180,current=0,next=0,cooldown=0,overflow=0,won=false;
    const radius=()=>fruits[current][0];
    function move(x){aim=clamp(x,12+radius(),348-radius());}
    function drop(){
      if(cooldown>0)return;
      balls.push({x:aim,y:40,vx:0,vy:40,r:radius(),level:current,age:0});
      current=next;next=random(4);cooldown=.36;move(aim);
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
      a.level++;a.r=fruits[a.level][0];a.age=0;
      a.x=(a.x+b.x)/2;a.y=(a.y+b.y)/2;
      a.vx=(a.vx+b.vx)*.37;a.vy=-65;
      points(2**a.level);
      if(!reduced.matches)for(let i=0;i<11;i++){
        const angle=i*Math.PI*2/11;
        sparks.push({x:a.x,y:a.y,vx:160*Math.cos(angle),vy:160*Math.sin(angle),life:.4});
      }
      won=a.level===fruits.length-1;
    }
    // Resolve contacts in small time steps so fast drops cannot tunnel through
    // the stack. Each fruit is consumed once and the new one can chain.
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
            if(won)return;
            walls(a);continue;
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
        if(won)return '大西瓜诞生啦！';
        const high=balls.some(a=>a.y-a.r<80&&a.age>.95);
        overflow=high?overflow+t:0;
        if(overflow>1)return '果篮装满了';
        for(let i=sparks.length-1;i>=0;i--){
          const p=sparks[i];
          p.life-=t;p.x+=t*p.vx;p.y+=t*p.vy;p.vy+=300*t;
          if(p.life<0)sparks.splice(i,1);
        }
        dt-=t;
      }
    }
    function draw(){
      ctx.drawImage(bg,0,0);
      for(let x=12;x<348;x+=14)box(ctx,x,79,8,overflow?5:3,overflow?'#df273d':'#bb633f');
      const panel=aim>227?8:248;
      box(ctx,panel,12,104,42,'#fff9e2');text(ctx,'下一个',panel+32,38,14);
      fruit(ctx,panel+79,34,next,15);
      if(cooldown<=0){
        for(let y=85;y<416;y+=12)box(ctx,aim-1,y,3,4,'#be874d99');
        fruit(ctx,aim,40,current);
      }
      for(const b of balls)fruit(ctx,b.x,b.y,b.level);
      for(const p of sparks)box(ctx,p.x,p.y,5,5,'#ff9137');
    }
    function key(k){
      if(k==='ArrowLeft'||k==='ArrowRight')move(aim+(k==='ArrowLeft'?-15:15));
      else if(k===' '||k==='Enter')drop();
      else return false;
      return true;
    }
    return {draw,update,move,drop,key};
  }
  function meadow(){
    const bg=field(true);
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
      ctx.drawImage(bg,0,0);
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
    fruit:['西瓜果篮','相同水果碰到就合成。别让水果堆过虚线！','滑动瞄准，松手投放。键盘用 ← → 和空格。'],
    mole:['打地鼠','30 秒内尽量多抓。抓到金色地鼠得 3 分！','点冒头的地鼠，或按洞口对应的数字键 1–9。']
  };
  function overlay(mode,heading,info,action){
    cancelAnimationFrame(frame);state=mode;pointer=null;
    pause.disabled=true;board.tabIndex=-1;
    $('strong',cover).textContent=heading;$('p',cover).textContent=info;
    play.textContent=action;cover.hidden=false;play.focus({preventScroll:true});
  }
  function tick(now){
    if(state!=='playing'||!dialog.open)return;
    const dt=Math.max(0,(now-last)/1000);
    last=now;
    const result=game.update(kind==='fruit'?Math.min(dt,.1):dt);
    game.draw();
    if(result)overlay('finished',result,'本局 '+score+' 分，最高 '+best+' 分','再玩一局');
    else frame=requestAnimationFrame(tick);
  }
  function reset(){
    game=kind==='fruit'?basket():meadow();score=0;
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
    const [label,info,instruction]=descriptions[id];
    title.textContent=label;help.textContent=instruction;
    board.setAttribute('aria-label',label);
    reset();overlay('ready',label,info,'开始游戏');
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
    if(state==='playing'&&kind==='fruit'&&(pointer===e.pointerId||pointer===null&&e.pointerType==='mouse'))
      game.move(coords(e)[0]);
  };
  board.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;
    if(state==='playing'&&kind==='fruit'){game.move(coords(e)[0]);game.drop();}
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
    if(location.hash==='#games')history.replaceState(null,'','#welcome');
  });
  window.addEventListener('hashchange',()=>{if(location.hash==='#games')open();else dialog.close();});
  if(location.hash==='#games')open();
})();
