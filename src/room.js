'use strict';
(() => {
  const { $, icon, storage, reduced, requestSync }=Site;
  const lounge=$('#lounge'), form=$('#visitor-form'), input=$('#visitor-name');
  const player=$('#visitor'), sprite=$('canvas',player), edit=$('#edit-visitor');
  const world=$('#apartment'), viewport=$('#room-viewport'), target=$('#destination');
  const guide=$('#guide'), interact=$('#interact'), homeButton=$('#room-return');
  const saved=storage.read('visitor.v1',{});
  let avatar=Number.isInteger(saved.avatar)&&Visitor.styles[saved.avatar]?saved.avatar:0;
  input.value=typeof saved.name==='string'?saved.name.slice(0,12):'';
  const nickname=()=>input.value.trim()||input.placeholder;
  const visited=new Set(Array.isArray(saved.visited)?saved.visited:[]);
  let dir='down', stride=0, blink=false;
  const draw=()=>Visitor.draw(sprite,avatar,dir,stride,blink);
  const path=[];
  const keys=new Set();
  const here={x:700,y:810};
  let goal=null, nearby=null, frame, lastTime, started, timer;
  const playing=()=>lounge.open && lounge.dataset.view==='play' && !guide.open;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const position=(el,p)=>{
    el.style.left=p.x/1536*100+'%';
    el.style.top=p.y/1024*100+'%';
  };
  // World coordinates refer to the unscaled illustration. Each object has
  // a separate hit area and a reachable place to stand beside it.
  const places=[
    ['about','白兔玩偶','关于陈瑶',564,254,157,122,480,428],
    ['works','书架','影视作品',1356,187,209,196,1085,370],
    ['stage','钢琴','综艺舞台',1045,207,230,135,955,393],
    ['brands','相机','品牌代言',144,562,170,113,235,704],
    ['calendar','挂历','瑶七日历',758,99,106,119,844,433],
    ['letters','茶几信封','七仔来信',698,488,229,125,688,638],
  ].map(([id,item,label,x,y,w,h,footX,footY])=>{
    const button=document.createElement('button');
    button.className='place';
    button.dataset.place=id;
    button.setAttribute('aria-label',item+' · '+label);
    position(button,{x,y});
    button.style.width=w/1536*100+'%';
    button.style.height=h/1024*100+'%';
    button.innerHTML='<span class="place-label">'+icon('room-star')+label+'</span>';
    $('#furniture').append(button);
    const row=document.createElement('button');
    row.innerHTML=icon('room-star')+item+'<span>'+label+'　›</span>';
    $('#guide-list').append(row);
    const place={id,item,label,button,row,x:footX,y:footY};
    button.onclick=row.onclick=()=>{
      guide.close();
      walkTo(place,place);
    };
    return place;
  });
  const found=()=>places.filter(p=>visited.has(p.id));
  function progress(){
    const total=found().length, done=total===places.length;
    for(const p of places){
      const seen=visited.has(p.id);
      for(const el of [p.row,p.button]) {
        el.classList.toggle('seen',seen);
        el.setAttribute('aria-label',p.item+' · '+p.label+(seen?'，已探索':''));
      }
    }
    $('#room-guide span').textContent=total+' / '+places.length;
    $('#guide p').textContent=done?'集齐六颗星，获得星光花环！':'每逛一处就能点亮一颗星，集齐有惊喜。';
    player.classList.toggle('complete',done);
  }
  function save() {
    storage.save('visitor.v1',{name:nickname(),avatar,visited:found().map(p=>p.id)});
  }
  function rename(){
    $('.visitor-tag span').textContent=nickname();
    $('span',edit).textContent=nickname();
    edit.setAttribute('aria-label',nickname()+'，修改头像和昵称');
  }
  function choose(id){
    avatar=id;
    [...$('#faces').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===id)));
    Visitor.draw($('canvas',edit),avatar);
    draw();
  }
  Visitor.styles.forEach(({name},i)=>{
    const button=document.createElement('button'), face=document.createElement('canvas');
    face.className='face-only'; face.setAttribute('aria-hidden','true');
    Visitor.draw(face,i);
    button.type='button';button.title=name;button.setAttribute('aria-label',name);
    button.append(face);
    button.onclick=()=>choose(i);
    $('#faces').append(button);
  });
  input.oninput=rename;
  $('#roll-name').onclick=()=>{
    const names=['奶糖七仔','桃子汽水','月亮邮差','薄荷团子','云朵小七','橘子星星','芝士年糕'].filter(n=>n!==nickname());
    input.value=names[Math.floor(Math.random()*names.length)];
    rename();
  };
  function note(text) {
    clearTimeout(timer);
    $('#room-note').textContent=text;
    timer=setTimeout(()=>$('#room-note').textContent='',2250);
  }

  // Free floor, excluding the sofas, coffee table, pouf and plants.
  function free(x,y){
    if(y<364||y>925||x<98||x>1430)return false;
    if(y<680 && x<365)return false;
    if(y<402 && x<900)return false;
    if(x>1103 && y<Math.min(684,410+(x-1103)*1.95))return false;
    if(x>986 && x<1140 && y>380 && y<523)return false;
    if(y>740 && (x<180||x>1350))return false;
    return !(x>517 && x<833 && y<607);
  }
  // Breadth-first search on a small floor grid. For taps on obstacles,
  // keep the nearest reachable point instead of cutting through the table.
  function route(to) {
    const queue=[{x:here.x,y:here.y}], seen=new Set();
    let best=queue[0];
    for(let i=0;i<queue.length;i++){
      const p=queue[i];
      if(distance(p,to)<distance(best,to))best=p;
      if(distance(best,to)<9)break;
      for(const dx of [-12,0,12]) for(const dy of [-12,0,12]){
        const x=p.x+dx,y=p.y+dy;
        const key=Math.round(y)*1600+Math.round(x);
        if(seen.has(key)||!free(x,y)||!free(p.x,y)||!free(x,p.y))continue;
        seen.add(key);queue.push({x,y,from:p});
      }
    }
    const result=[];
    if(distance(best,to)<10 && free(to.x,to.y))result.push(to);
    // Straighten the route between visible corners.
    for(let end=best;end.from;){
      result.push(end);
      let prev=end.from;
      while(prev.from && clearSegment(end,prev.from))prev=prev.from;
      end=prev;
    }
    return result;
  }
  function clearSegment(a,b){
    const n=Math.ceil(distance(a,b)/5);
    for(let i=1;i<n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
    return true;
  }
  function follow(instant=false){
    const width=viewport.clientWidth;
    if(width>=world.clientWidth)return;
    const px=here.x/1536*world.clientWidth;
    const diff=px-viewport.scrollLeft-width/2;
    if(instant)viewport.scrollLeft=px-width/2;
    else if(Math.abs(diff)>width*.16)viewport.scrollLeft+=diff-Math.sign(diff)*width*.16;
  }
  function placePlayer() {
    position(player,here);
    const closest=places.reduce((a,b)=>distance(a,here)<distance(b,here)?a:b);
    const next=distance(closest,here)<93?closest:null;
    if(nearby!==next) {
      nearby?.button.classList.remove('near');
      nearby=next;
      interact.hidden=!nearby;
      if(nearby){
        nearby.button.classList.add('near');
        interact.textContent=nearby.label+'　E ↵';
      }
    }
  }
  function stop(){
    cancelAnimationFrame(frame);
    frame=0;path.length=0;keys.clear();goal=null;stride=0;
    target.hidden=true;player.classList.add('idle');draw();
  }
  function enter(place){
    stop();
    visited.add(place.id);
    progress();save();
    navigate(place.id);
  }
  function walkTo(point,place=null) {
    stop();
    path.push(...route(point));
    goal=place;
    if(!path.length){if(place)enter(place);return;}
    target.hidden=false;
    position(target,path[0]);
    if(reduced.matches){
      here.x=path[0].x;here.y=path[0].y;
      placePlayer();follow(true);stop();
      if(place)enter(place);
    }else start();
  }
  const movingKeys={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
  function tick(now){
    if(!playing()){stop();return;}
    let remaining=Math.min(.05,(now-lastTime)/1000)*(keys.size?420:655);
    lastTime=now;
    let dx=0, dy=0;
    if(keys.size){
      for(const key of keys){ dx+=movingKeys[key][0];dy+=movingKeys[key][1]; }
      const len=Math.hypot(dx,dy)||1;
      while(remaining>0){
        const d=Math.min(remaining,4);
        const x=here.x+dx*d/len, y=here.y+dy*d/len;
        if(free(x,here.y))here.x=x;
        if(free(here.x,y))here.y=y;
        remaining-=d;
      }
    } else {
      while(remaining>0 && path.length){
        const p=path.at(-1),d=distance(here,p);
        dx=p.x-here.x;dy=p.y-here.y;
        if(d<=remaining){here.x=p.x;here.y=p.y;path.pop();}
        else {here.x+=dx*remaining/d;here.y+=dy*remaining/d;}
        remaining-=d;
      }
    }
    placePlayer();follow();
    if(!keys.size&&!path.length){
      if(goal)enter(goal);else stop();
      return;
    }
    const nextDir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
    const nextStep=reduced.matches?0:[0,1,0,-1][Math.floor((now-started)/100)%4];
    if(nextDir!==dir||nextStep!==stride){
      dir=nextDir;stride=nextStep;draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function start(){
    if(frame)return;
    player.classList.remove('idle');
    started=lastTime=performance.now();frame=requestAnimationFrame(tick);
  }
  // Touch devices pan the native scroll area. Allow the same drag on a
  // narrow desktop window, suppressing the click at the end of a drag.
  let pan=null, dragged=false;
  viewport.addEventListener('pointerdown',e=>{
    dragged=false;
    if(playing() && e.button===0 && e.pointerType==='mouse' && world.clientWidth>viewport.clientWidth)
      pan={x:e.clientX,offset:viewport.scrollLeft};
  });
  viewport.addEventListener('pointermove',e=>{
    if(!pan || !(e.buttons&1))return;
    if(Math.abs(e.clientX-pan.x)>6 && !dragged){
      dragged=true;stop();viewport.setPointerCapture(e.pointerId);
    }
    if(dragged)viewport.scrollLeft=pan.offset+pan.x-e.clientX;
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    viewport.addEventListener(name,()=>{pan=null;});
  viewport.addEventListener('click',e=>{
    if(dragged && e.detail){e.stopPropagation();dragged=false;}
  },true);
  world.addEventListener('click',e=>{
    if(!playing()||e.target.closest('button'))return;
    const rect=world.getBoundingClientRect();
    const x=(e.clientX-rect.x)*1536/rect.width,y=(e.clientY-rect.y)*1024/rect.height;
    if(x>1004&&x<1131&&y>379&&y<512){
      note('哞～ 小蓝牛送你一颗爱心！ ♥');
      return;
    }
    walkTo({x,y});
  });
  lounge.addEventListener('keydown',e=>{
    if(!playing()||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    const key=e.key.toLowerCase();
    if(Object.hasOwn(movingKeys,key)){
      e.preventDefault();
      if(!keys.size)stop();
      keys.add(key);start();
    }else if(nearby && (key==='e'||(key==='enter'&&e.target===lounge))){
      e.preventDefault();enter(nearby);
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur',stop);
  interact.onclick=()=>{if(nearby)enter(nearby);};
  $('#room-guide').onclick=()=>{stop();guide.showModal();};

  // Each room visit has a history entry. Shared links to existing chapters
  // still open the original page immediately, including after a refresh.
  function navigate(id){
    if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
    display();
  }
  function display(){
    stop();guide.close();note('');
    const id=location.hash.slice(1);
    if(id && id!=='room' && id!=='welcome'){
      if(!lounge.open)return;
      lounge.close();
      const section=document.getElementById(id);
      if(section && section.closest('main')){
        section.setAttribute('tabindex','-1');
        section.focus({preventScroll:true});
        section.scrollIntoView({behavior:'instant',block:'start'});
      }
      requestSync();
      return;
    }
    const room=id==='room';
    lounge.dataset.view=room?'play':'welcome';
    if(!lounge.open)lounge.showModal();
    lounge.focus({preventScroll:true});
    dir='down';draw();
    if(room){
      homeButton.dataset.entered='true';
      placePlayer();follow(true);
      if(found().length===places.length)note('六颗星集齐啦！戴上你的星光花环吧。');
    }else{
      player.style.left=player.style.top='';
      viewport.scrollLeft=0;
      lounge.style.setProperty('--form-h',form.offsetHeight+'px');
    }
    const label=homeButton.dataset.entered?'回客厅':'互动客厅';
    homeButton.querySelector('span').textContent=label;
    homeButton.setAttribute('aria-label',label);
  }
  form.onsubmit=e=>{e.preventDefault();save();navigate('room');};
  edit.onclick=()=>navigate('welcome');
  $('#skip-room').onclick=$('#leave-room').onclick=()=>navigate('home');
  homeButton.onclick=()=>navigate(homeButton.dataset.entered?'room':'welcome');
  lounge.addEventListener('cancel',e=>{e.preventDefault();navigate('home');});
  window.addEventListener('hashchange',display);
  new ResizeObserver(()=>{
    if(playing())follow(true);
    else if(lounge.open && form.offsetHeight)lounge.style.setProperty('--form-h',form.offsetHeight+'px');
  }).observe(lounge);
  setInterval(()=>{
    if(!lounge.open||document.hidden||reduced.matches||frame)return;
    blink=true;draw();
    setTimeout(()=>{blink=false;draw();},130);
  },3400);
  homeButton.hidden=false;
  paintLogo($('#room-logo'));
  rename();choose(avatar);progress();
  display();

  // Four hand-lettered grid glyphs with a dark outline and a honey-coloured bevel.
  function paintLogo(canvas){
    const ctx=canvas.getContext('2d');
    const blocks=[];
    let start=11;
    const rect=(x,y,w,h)=>blocks.push([start+x,4+y,w,h]);
    rect(5,0,3,14);rect(0,7,5,3);rect(4,6,6,3);rect(9,5,5,3);rect(14,4,3,3);
    rect(6,13,3,3);rect(7,14,9,3);rect(14,11,3,5);
    start+=20;
    rect(4,0,3,4);rect(3,3,3,3);rect(2,5,3,12);rect(0,6,3,3);
    rect(8,1,9,3);rect(13,4,3,2);rect(11,5,3,11);rect(6,8,12,3);rect(9,14,4,3);
    start+=21;
    rect(7,0,3,16);rect(5,14,4,3);rect(3,5,3,4);rect(2,8,3,3);rect(0,10,3,3);
    rect(12,5,3,4);rect(13,8,3,3);rect(15,10,3,3);
    start+=21;
    rect(2,1,3,3);rect(0,4,7,2);rect(1,7,2,6);rect(5,7,2,7);
    rect(0,13,7,2);rect(0,14,4,2);rect(10,0,3,9);rect(12,3,5,2);
    rect(8,8,9,2);rect(8,10,3,7);rect(14,10,3,7);rect(9,14,7,2);
    for(const [color,pad,offset] of [['#482437',2,3],['#482437',2,0],['#99502d',1,2],['#773c28',1,0],['#ed944c',0,2],['#ffdc84',0,1],['#fff8d5',0,0]]){
      ctx.fillStyle=color;
      for(const [x,y,w,h] of blocks)ctx.fillRect(x-pad,y-pad+offset,w+2*pad,h+2*pad);
    }
    for(const [x,y] of [[4,15],[94,6],[91,21]]){
      ctx.fillStyle='#653229';ctx.fillRect(x-1,y-4,3,9);ctx.fillRect(x-3,y-1,7,3);
      ctx.fillStyle='#ffcb48';ctx.fillRect(x,y-3,1,7);ctx.fillRect(x-2,y,5,1);
      ctx.fillStyle='#fff9bb';ctx.fillRect(x,y-1,1,2);
    }
  }
})();
