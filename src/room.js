'use strict';
(() => {
  const { $, icon, storage, reduced, requestSync }=Site;
  const lounge=$('#lounge'), form=$('#visitor-form'), input=$('#visitor-name');
  const gameOnly=document.body.hasAttribute('data-game-only');
  const player=$('#visitor'), sprite=$('canvas',player), edit=$('#edit-visitor');
  const world=$('#apartment'), viewport=$('#room-viewport'), target=$('#destination');
  const guide=$('#guide'), interact=$('#interact'), homeButton=$('#room-return');
  const saved=storage.read('visitor.v1',{});
  let avatar=Number.isInteger(saved.avatar)&&Visitor.styles[saved.avatar]?saved.avatar:0;
  input.value=typeof saved.name==='string'?saved.name.slice(0,12):'';
  // The nickname is the visitor's own: the language switch leaves it as typed.
  const nickname=()=>{const name=input.value.trim()||input.placeholder;window.I18N?.keep(name);return name;};
  const visited=new Set(Array.isArray(saved.visited)?saved.visited:[]);
  let dir='down', stride=0, blink=false, shownHint=false;
  const draw=()=>{
    Visitor.draw(sprite,avatar,Leisure.heldDessert?'down':dir,stride,blink);
    loft.request();
  };
  const path=[];
  const keys=new Set();
  const locations={room:{x:825,y:858},dining:{x:666,y:910},bedroom:{x:1210,y:863}};
  let area='room', here=locations.room;
  const switchRoom=$('#switch-room');
  let goal=null, nearby=null, frame, lastTime, started, timer;
  const playing=()=>!Home.rolling && lounge.open && lounge.dataset.view==='play' && !guide.open && !RecipeBook.open && !lounge.dataset.activity && !$('#arcade').open && !$('#dream').open;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const position=(el,p)=>{
    el.style.left=p.x/1536*100+'%';
    el.style.top=p.y/1024*100+'%';
  };
  // World coordinates refer to the unscaled illustration. Each object has
  // a separate hit area and a reachable place to stand beside it.
  const chapters=[
    ['about','白兔玩偶','关于陈瑶',267,444,160,119,467,912],
    ['works','书架','影视作品',564,213,322,205,953,555],
    ['stage','钢琴','综艺舞台',303,264,180,129,811,737],
    ['brands','电子相框','品牌代言',102,739,147,104,170,922],
    ['calendar','挂历','瑶七日历',144,177,128,139,255,921],
    ['letters','茶几信封','七仔来信',703,566,165,106,733,735],
  ];
  const living=[
    // The black sofa has two spots: the backrest half for the phone, the blanket half for the TV
    // (the view from the sofa, src/leisure.js).
    ['sofa','黑色沙发','躺下玩手机',272,640,180,180,565,879],
    ['couch','黑色沙发','躺下看电视',442,735,160,130,565,879],
    ['bedroom','卧室过道','去卧室 →',872,218,156,187,1065,492],
    ['dining','过道','去餐厅 →',1140,310,204,165,1152,390],
  ];
  const bedroom=[
    ['back','门口','← 回客厅',575,679,190,154,563,659],
    ['bed','小呼趴着的床','在床上滚两圈',1220,517,552,233,1130,797],
  ];
  const kitchen=[
    ['room','门口','← 回客厅',1173,831,190,110,1170,852],
    ['meal','圆餐桌','坐下吃饭',815,540,292,166,775,873],
    ['cake','冰箱上层','拿块拿破仑',493,270,180,99,479,635],
    ['toast','冰箱中层','拿蛋奶烤吐司',493,382,180,99,466,711],
    ['coconut','冰箱下层','拿椰汁',476,502,147,99,460,805],
    ['coffee','手冲咖啡壶','冲杯咖啡',151,462,180,141,327,869],
    ['recipes','桌边的书','丫之菜谱',639,454,119,99,550,829],
    // Free play only: in the story the pile is on the dining table.
    ['postcards','咖啡壶旁的明信片','翻翻明信片',284,452,92,72,410,730],
  ];
  function makePlace([id,item,label,x,y,w,h,footX,footY],section,daily){
    const button=document.createElement('button');
    button.className='place';
    button.dataset.place=id;
    button.setAttribute('aria-label',item+' · '+label);
    position(button,{x,y});
    button.style.width=w/1536*100+'%';
    button.style.height=h/1024*100+'%';
    button.innerHTML='<span class="place-label">'+(daily?'':icon('room-star'))+label+'</span>';
    button.classList.toggle('daily',daily);
    $('#furniture').append(button);
    const row=document.createElement('button');
    row.innerHTML=daily?label:icon('room-star')+item+'<span>'+label+'　›</span>';
    $(daily?'#guide-daily':'#guide-list').append(row);
    const place={id,item,label,button,row,section,daily,x:footX,y:footY,rect:[x-w/2,y-h/2,x+w/2,y+h/2]};
    button.onclick=row.onclick=()=>{
      guide.close();
      walkTo(place,place);
    };
    return place;
  }
  // Second-act spots. They exist only while the story's second act is open.
  const rift=[
    ['tv','电视柜','电视柜',1385,640,230,170,1205,770],
    ['top','书架顶层','书架顶层',564,92,300,58,880,575],
    ['door','玄关','玄关',1440,900,150,96,1385,900],
  ];
  const stars=chapters.map(spec=>makePlace(spec,'room',false));
    const all=[...stars,...living.map(spec=>makePlace(spec,'room',true)),...kitchen.map(spec=>makePlace(spec,'dining',true)),...bedroom.map(spec=>makePlace(spec,'bedroom',true)),
    ...rift.map(spec=>Object.assign(makePlace(spec,'room',true),{rift:true}))];
  // A small pile of postcards drawn on the sideboard next to the coffee.
  all.find(p=>p.id==='postcards').button.append(Object.assign(document.createElement('span'),{className:'postcard-pile'}));
  let places=[],riftOpen=false;
  const shown=p=>p.section===area&&(!p.rift||riftOpen)&&(p.id!=='postcards'||!/^#story/.test(location.hash));
  function showPlaces(){
    places=all.filter(shown);
    for(const p of all)p.button.hidden=p.row.hidden=!shown(p);
  }
  function setRift(open){
    riftOpen=open;
    lounge.toggleAttribute('data-rift',open);
    if(area)showPlaces();
  }
  // The wide shots and the close-up have different furniture footprints.
  // Keep the player's position in each rather than placing them inside a sofa.
  const loftLocations={room:{x:775,y:834},bedroom:{x:780,y:798},dining:{x:590,y:787}};
  let preferLoft=new URLSearchParams(location.search).has('loft')||document.body.hasAttribute('data-preview-loft');
  const loft=createLoft({
    actor:()=>({...here,sprite,crown:player.classList.contains('complete'),food:Leisure.heldDessert}),
    tap(id,point,activate){
      const place=places.find(p=>p.id===id);
      if(!activate)return id==='cow'?'小蓝牛':id==='guitar'?'拨动吉他':place?.label;
      if(!playing())return;
      if(id==='guitar'){
        [146.83,196,246.94,293.66,392].forEach((hz,i)=>pianoNote(hz,i*.055));
        note('♪  ♫  ♪');return;
      }
      if(id==='cow'){note('哞～ 小蓝牛送你一颗爱心！ ♥');return;}
      if(place)walkTo(place,place);
      else if(point.x>=0&&point.x<=1536&&point.y>=0&&point.y<=1024)walkTo(point);
    },
    go:id=>navigate(id)
  });
  const foot=place=>loft.active?loft.stopPoint(place.id):place;
  function showLoft(next){
    loft.show(next);
    if(loft.active)here=loftLocations[area];
    Home.show(loft.active?'':area);
  }
  function changeView(next){
    stop();note('');preferLoft=next;
    here=locations[area];
    showLoft(next?area:'');
    placePlayer();follow(true);
  }
  $('#toggle-loft').onclick=()=>{if(playing()&&!story.active)changeView(!loft.active);};
  function selectRoom(next){
    area=next;
    // Re-enter the bedroom facing the bed, even after leaving via the far door.
    here=area==='bedroom'?{...locations.bedroom}:locations[area];
    lounge.dataset.area=area;
    const roomName={room:'客厅',dining:'餐厅',bedroom:'卧室'}[area];
    lounge.setAttribute('aria-label','104光年 · '+roomName);
    $('#to-bed').hidden=area!=='room';
    $('#to-bed').onclick=()=>places.find(p=>p.id==='bedroom').button.click();
    showPlaces();
    $('#guide-title').textContent=roomName+'探索手册';
    $('#guide p').hidden=$('#guide-list').hidden=area!=='room';
    $('#room-guide span').hidden=area!=='room';
    $('#guest-recipes').hidden=area!=='dining';
    const door=places.find(p=>p.id===(area==='room'?'dining':area==='bedroom'?'back':'room'));
    switchRoom.textContent=door.label;
    switchRoom.onclick=()=>walkTo(door,door);
    homeButton.dataset.entered=area;
  }
  const found=()=>stars.filter(p=>visited.has(p.id));
  function progress(){
    const total=found().length, done=total===stars.length;
    for(const p of stars){
      const seen=visited.has(p.id);
      for(const el of [p.row,p.button]) {
        el.classList.toggle('seen',seen);
        el.setAttribute('aria-label',p.item+' · '+p.label+(seen?'，已探索':''));
      }
    }
    $('#room-guide span').textContent=total+' / '+stars.length;
    $('#guide p').textContent=done?'集齐六颗星，获得星光花环！':'每逛一处就能点亮一颗星，集齐有惊喜。';
    player.classList.toggle('complete',done);
  }
  function save() {
    storage.save('visitor.v1',{name:input.value.trim(),avatar,visited:found().map(p=>p.id)});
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
    const name=names[Math.floor(Math.random()*names.length)];
    input.value=window.I18N?I18N.t(name):name;
    rename();
  };
  function note(text) {
    clearTimeout(timer);
    $('#room-note').textContent=text;
    timer=setTimeout(()=>$('#room-note').textContent='',Math.max(2250,text.length*145));
  }

  // Free floor, excluding the sofas, coffee table, pouf and plants.
  function free(x,y){
    if(loft.active)return loft.free(x,y);
    if(y<364||y>925||x<98||x>1430)return false;
    if(area==='bedroom')return x>348&&(y>=776||(x>468&&x<720&&y>579));
    if(area==='dining'){
      if(x<264||x>1220||y<617)return false;
      if(x<422&&y<838)return false;
      if(x>504&&x<1043&&y<788)return false;
      return (x<655||x>898||y>=854)&&(x<=1100||y>=796);
    }
    if((x<537&&y<903)||(x<660&&y<840)||(x<800&&y<720))return false;
    if((x<1050&&y<547)||(x>1230&&y<590)||(x>1290&&y<844))return false;
    return true;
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
    if(loft.active)return;
    const width=viewport.clientWidth;
    if(width>=world.clientWidth)return;
    const px=here.x/1536*world.clientWidth;
    const diff=px-viewport.scrollLeft-width/2;
    if(instant)viewport.scrollLeft=px-width/2;
    else if(Math.abs(diff)>width*.16)viewport.scrollLeft+=diff-Math.sign(diff)*width*.16;
  }
  function placePlayer() {
    position(player,here);
    loft.request();
    const reachable=places.filter(p=>foot(p));
    const closest=reachable.reduce((a,b)=>distance(foot(a),here)<distance(foot(b),here)?a:b);
    const next=distance(foot(closest),here)<93?closest:null;
    if(nearby!==next) {
      nearby?.button.classList.remove('near');
      nearby=next;
      interact.hidden=!nearby||nearby.id==='recipes';
      if(nearby){
        nearby.button.classList.add('near');
        interact.replaceChildren((nearby.id===Leisure.heldDessert?'去餐桌吃'+(nearby.id==='cake'?'拿破仑':'吐司'):nearby.storyLabel||nearby.label),Object.assign(document.createElement('kbd'),{textContent:'E'}));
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
    if(place.id==='recipes'){RecipeBook.show();return;}
    if(place.id==='postcards'){Postcards.browse();return;}
    if(place.id==='bed'){
      const over=loft.active;
      if(over){
        here={x:1130,y:797};showLoft('');placePlayer();
      }
      viewport.scrollLeft=world.clientWidth*1175/1536-viewport.clientWidth/2;
      note('');Home.roll(avatar,text=>{
        if(over){showLoft('bedroom');placePlayer();}
        note(text);
      });return;
    }
    if(place.id==='cake'||place.id==='toast'){
      Leisure.takeDessert(place.id);draw();
      const food=place.id==='cake'?'拿破仑':'吐司';
      interact.replaceChildren('去餐桌吃'+food,Object.assign(document.createElement('kbd'),{textContent:'E'}));
      note((place.id==='cake'?'香草拿破仑':'蛋奶烤吐司')+'拿好啦，去餐桌坐下吃吧！');
      return;
    }
    if(place.id==='coffee'||place.id==='coconut'){
      Leisure.setDrink(place.id);
      note(place.id==='coconut'?'椰汁拿好啦，去餐桌吃饭吧！':story.active?'用外卖买的咖啡豆冲了一杯。冲好啦，去餐桌吃饭吧！':'咖啡冲好啦，去餐桌吃饭吧！');
      return;
    }
    if(story.active){story.visit(place.id==='couch'?'sofa':place.id);return;}
    // The trial copy has no website pages behind the stars; their memories wait in the story.
    if(gameOnly&&!place.daily){note('这里藏着一段回忆。回到门口点「我是房主」，在情景模式里找回它吧。');return;}
    if(!place.daily){
      visited.add(place.id);
      progress();save();
    }
    navigate(place.id==='back'?'room':place.id);
  }
  function walkTo(point,place=null) {
    stop();
    if(place)point=foot(place);
    // In the wide view a spot without a stop (the postcards) just opens.
    if(place&&!point){enter(place);return;}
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
    // A room change can replace the tapped label before the click bubbles here.
    if(!playing()||e.composedPath().some(node=>node.tagName==='BUTTON'))return;
    const rect=world.getBoundingClientRect();
    const x=(e.clientX-rect.x)*1536/rect.width,y=(e.clientY-rect.y)*1024/rect.height;
    if(area==='room'&&x>453&&x<551&&y>351&&y<479){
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
      e.preventDefault();interact.click();
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur',stop);
  interact.onclick=()=>{
    if(nearby?.id===Leisure.heldDessert){
      const table=places.find(p=>p.id==='meal');
      walkTo(table,table);
    }else if(nearby)enter(nearby);
  };
  $('#guest-recipes').onclick=()=>{stop();RecipeBook.show();};
  $('#room-guide').onclick=()=>{stop();guide.showModal();};
  for(const opener of lounge.querySelectorAll('.open-games'))opener.addEventListener('click',stop);

  // Each room visit has a history entry. Shared links to existing chapters
  // still open the original page immediately, including after a refresh.
  function navigate(id,replace=false){
    if(location.hash!=='#'+id){
      const state=id==='sofa'||id==='couch'||id==='meal'?{fromRoom:area}:null;
      history[replace?'replaceState':'pushState'](state,'','#'+id);
    }
    display();
  }
  function sizePorch(){
    const w=lounge.clientWidth,h=lounge.clientHeight;
    if(!w||!h||!form.offsetHeight)return;
    const portrait=w<=h;
    const height=portrait?Math.max(164,(form.getBoundingClientRect().top-18)/.9):h;
    const width=Math.min(height*1.94,Math.max(w,1.5*height));
    const center=portrait?w*.5:Math.min(w*.326,form.getBoundingClientRect().left*.52);
    const left=width<w?(w-width)/2:Math.max(w-width,Math.min(0,center-width*501/1536));
    for(const [key,value] of Object.entries({'porch-h':height,'porch-w':width,'porch-x':left,seam:left+width*501/1536}))
      lounge.style.setProperty('--'+key,value+'px');
  }
  let knockTimer,sound;
  function pianoNote(hz,delay=0){
    try{
      sound??=new AudioContext();
      if(sound.state==='suspended')sound.resume().catch(()=>{});
      const start=sound.currentTime+delay;
      for(const harmonic of [1,2,3]){
        const note=sound.createOscillator(),gain=sound.createGain();
        note.frequency.value=hz*harmonic;
        gain.gain.setValueAtTime(0,start);
        gain.gain.linearRampToValueAtTime(.14/(harmonic*harmonic),start+.008);
        gain.gain.exponentialRampToValueAtTime(.0001,start+1.4/harmonic);
        note.connect(gain).connect(sound.destination);note.start(start);note.stop(start+1.5);
      }
    }catch{ /* Keep the piano playable without Web Audio. */ }
  }
  function knockSound(){
    // Two short, damped wooden knocks, only after an explicit user gesture.
    try {
      sound??=new AudioContext();
      if(sound.state==='suspended')sound.resume().catch(()=>{});
      for(const [offset,hz] of [[0,260],[.28,225]]){
        const start=sound.currentTime+offset;
        const tone=sound.createOscillator(),gain=sound.createGain();
        tone.type='triangle';
        tone.frequency.setValueAtTime(hz,start);
        tone.frequency.exponentialRampToValueAtTime(90,start+.09);
        gain.gain.setValueAtTime(0,start);
        gain.gain.linearRampToValueAtTime(.32,start+.003);
        gain.gain.exponentialRampToValueAtTime(.0001,start+.16);
        tone.connect(gain).connect(sound.destination);
        tone.start(start);tone.stop(start+.17);
      }
    }catch{ /* The door also opens without audio support. */ }
  }
  function display(){
    Cinema.stop();
    clearTimeout(knockTimer);lounge.classList.remove('knocking');
    form.inert=false;
    stop();guide.close();RecipeBook.close();note('');story.leave();Leisure.close();
    rename();progress();
    const route=location.hash.slice(1);
    const id=['games','dabao','mole','warm','bath'].includes(route)||Cinema.has(route)?'welcome':route;
    const owner=id==='story'||id==='story-dining'||id==='story-bedroom';
    const currentArea=id==='dining'||id==='meal'||id==='story-dining'?'dining':
      id==='bedroom'||id==='story-bedroom'?'bedroom':id==='room'||id==='sofa'||id==='couch'||id==='story'?'room':'';
    if(loft.active)loft.show('');
    if(currentArea!=='dining'){Leisure.clearDessert();Leisure.setDrink('coconut');}
    const activity=id==='sofa'||id==='couch'||id==='meal';
    const inRoom=!!currentArea;
    // The trial copy only has the game: any website address opens the door instead.
    if(gameOnly&&id&&!inRoom&&id!=='welcome'){history.replaceState(null,'','#welcome');display();return;}
    // The game's songs start in the rooms and stop only on the website. The door is part of the game,
    // and the little games and films open on top (their routes show the door view): all keep playing.
    if(inRoom)Site.music.game(true);
    else if(id&&id!=='welcome')Site.music.game(false);
    if(!inRoom)Home.show('');
    if(id && !inRoom && id!=='welcome'){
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
    lounge.dataset.view=inRoom?'play':'welcome';
    if(!lounge.open)lounge.showModal();
    lounge.focus({preventScroll:true});
    dir='down';draw();
    if(inRoom){
      selectRoom(currentArea);
      showLoft(preferLoft&&!owner&&!activity?area:'');
      nearby?.button.classList.remove('near');nearby=null;interact.hidden=true;
      placePlayer();follow(true);
      if(owner){
        homeButton.dataset.entered=id;
        story.begin(area);
      }else if(activity)Leisure.open(id,avatar);
      else if(area==='room' && found().length===stars.length)note('六颗星集齐啦！戴上你的星光花环吧。');
      else if(!loft.active && !shownHint && area==='room' && viewport.clientWidth<world.clientWidth){
        shownHint=true;
        note('向左找沙发，向右去餐厅和卧室');
      }
    }else{
      lounge.setAttribute('aria-label','104光年 · 欢迎来做客');
      player.style.left=player.style.top='';
      viewport.scrollLeft=0;
      sizePorch();
      if(route==='screenings')Cinema.menu(id=>navigate(id,true),()=>navigate('welcome',true));
      else if(Cinema.has(route))Cinema.open(route,avatar,next=>navigate(next||'screenings',true));
    }
    const label=homeButton.dataset.entered?.startsWith('story')?'继续故事':homeButton.dataset.entered==='dining'?'回餐厅':homeButton.dataset.entered==='bedroom'?'回卧室':homeButton.dataset.entered?'回客厅':'互动客厅';
    homeButton.querySelector('span').textContent=label;
    homeButton.setAttribute('aria-label',label);
  }
  // A nickname registered on the leaderboard by someone else cannot be used (src/board.js).
  let checking=false;
  async function nameFree(){
    if(checking)return false;
    checking=true;
    try{return await Board.door(nickname());}
    finally{checking=false;}
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    if(lounge.classList.contains('knocking')||lounge.dataset.view!=='welcome')return;
    if(!await nameFree())return;
    save();
    const enterRoom=()=>{navigate('room');story.greet();};
    knockSound();
    if(reduced.matches){enterRoom();return;}
    dir='up';draw();
    form.inert=true;
    lounge.classList.add('knocking');
    knockTimer=setTimeout(enterRoom,1190);
  };
  $('#start-story').onclick=async()=>{if(!await nameFree())return;save();story.start();};
  // Free play has its own way into the story: the same as 「我是房主」 at the door.
  $('#to-story').onclick=()=>{stop();story.start();};
  $('#open-cinema').onclick=()=>{save();navigate('screenings');};
  $('#knock-door').onclick=()=>form.requestSubmit();
  edit.onclick=()=>navigate('welcome');
  $('#skip-room').onclick=$('#leave-room').onclick=()=>navigate('home');
  homeButton.onclick=()=>navigate(homeButton.dataset.entered||'welcome');
  function standUp(){
    if(story.active){story.standUp();return;}
    if(history.state?.fromRoom===area)history.back();
    else navigate(area,true);
  }
  $('#stand-up').onclick=standUp;
  lounge.addEventListener('cancel',e=>{
    e.preventDefault();
    if(loft.active)changeView(false);
    else if(story.active)story.pause();
    else if(lounge.dataset.activity)standUp();
    else navigate(area!=='room'&&lounge.dataset.view==='play'?'room':gameOnly?'welcome':'home');
  });
  window.addEventListener('hashchange',display);
  const resize=new ResizeObserver(()=>{
    if(lounge.dataset.activity)Leisure.frameView();
    else if(playing())follow(true);
    else if(lounge.open && form.offsetHeight)sizePorch();
  });
  resize.observe(lounge);resize.observe(form);
  setInterval(()=>{
    if(!lounge.open||document.hidden||reduced.matches||frame||lounge.dataset.activity)return;
    blink=true;draw();
    setTimeout(()=>{blink=false;draw();},130);
  },3400);
  const story=createStory({
    navigate,stop,nickname,knockSound,pianoNote,places:all,avatar:()=>avatar,setRift,
    walk(id){
      const place=places.find(p=>p.id===id);
      if(place)walkTo(place,place);
    },
    wake(){
      here.x=562;here.y=890;
      placePlayer();follow(true);
    }
  });
  homeButton.hidden=false;
  paintLogo($('#room-logo'));
  rename();choose(avatar);progress();
  if(preferLoft&&!location.hash)history.replaceState(null,'','#room');
  display();

  // Hand-lettered 104光年, in the same grid as the visitor.
  function paintLogo(canvas){
    const ctx=canvas.getContext('2d');
    const blocks=[];
    let start=11;
    const rect=(x,y,w,h)=>blocks.push([start+x,4+y,w,h]);
    rect(3,0,4,17);rect(1,2,3,3);rect(0,3,3,3);rect(0,14,10,3);
    start+=13;
    rect(0,2,4,13);rect(8,2,4,13);rect(2,0,8,3);rect(2,14,8,3);
    start+=15;
    rect(7,0,4,17);rect(0,10,13,3);rect(0,8,4,3);rect(2,5,4,4);rect(4,2,4,4);
    start+=16;
    rect(7,0,3,8);rect(1,1,3,3);rect(3,3,3,3);rect(14,1,3,3);rect(12,3,3,3);
    rect(0,7,17,3);rect(4,9,3,5);rect(2,13,4,3);rect(0,15,4,2);
    rect(10,9,3,7);rect(11,14,7,3);rect(15,12,3,3);
    start+=21;
    rect(3,0,3,4);rect(1,3,4,3);rect(0,5,3,2);rect(4,2,13,3);
    rect(9,4,3,13);rect(3,7,13,2);rect(3,8,3,5);rect(0,11,18,3);
    for(const [color,pad,offset] of [['#482437',2,3],['#482437',2,0],['#99502d',1,2],['#773c28',1,0],['#ed944c',0,2],['#ffdc84',0,1],['#fff8d5',0,0]]){
      ctx.fillStyle=color;
      for(const [x,y,w,h] of blocks)ctx.fillRect(x-pad,y-pad+offset,w+2*pad,h+2*pad);
    }
    for(const [x,y] of [[4,15],[94,6],[95,21]]){
      ctx.fillStyle='#653229';ctx.fillRect(x-1,y-4,3,9);ctx.fillRect(x-3,y-1,7,3);
      ctx.fillStyle='#ffcb48';ctx.fillRect(x,y-3,1,7);ctx.fillRect(x-2,y,5,1);
      ctx.fillStyle='#fff9bb';ctx.fillRect(x,y-1,1,2);
    }
  }
})();
