'use strict';
const Leisure=(()=>{
  const {$,asset,media,category,swipe,reduced}=Site;
  const lounge=$('#lounge'), viewport=$('#room-viewport'), world=$('#apartment');
  const actor=$('#activity-actor'), exit=$('#stand-up'), phone=$('#pocket'), table=$('#table-menu');
  const dishes=[
    {name:'红烧豆腐',id:'tofu',done:'红烧豆腐，拌饭刚刚好！'},
    {name:'酥肉面条',id:'noodles',done:'酥肉面条，最后一根面条也吃完啦！'},
    {name:'红烧鲈鱼',id:'fish',done:'红烧鲈鱼，鱼肉好嫩！'},
    {name:'辣子鸡',id:'chicken',done:'辣子鸡，只剩辣椒啦！'}
  ];
  let mode='',avatar=0,paintTimer,tapUntil=0,drink='coconut';
  let scene=null,hugStart=0;
  const couchView=$('#couch'),couchActor=$('#couch-actor'),line=$('#couch-line');
  const phoneTime=()=>{$('.phone-bar time').textContent=new Date().toTimeString().slice(0,5);};

  // Keep the seat and the on-screen controls visible together, even after
  // rotating the device or entering an activity from a panned view.
  function frameView(){
    const w=viewport.clientWidth,h=viewport.clientHeight;
    const W=world.clientWidth,H=world.clientHeight;
    if(!mode||!w||!h)return;
    if(mode==='couch')return;
    const stacked=w<=h,sofa=mode==='sofa';
    const scale=sofa?(stacked?2.54:2.02):(stacked?Math.min(1.65,w/W*4.25):1.9);
    const zoom=Math.max(scale,1.05);
    const focusX=sofa?264:776, focusY=sofa?690:430;
    const compact=(!sofa||!!scene)&&!stacked&&h<=530;
    const destX=compact ? .205 : sofa&&!stacked ? .28 : .5;
    const destY=sofa ? (scene?.rest ? .36 : stacked ? .235 : .48) : stacked||h<750 ? .268 : .315;
    const offset=(v,s,origin,center)=>Math.min(0,Math.max(v-s*zoom,v*center-s*zoom*origin))-Math.max(0,(v-s)/2);
    const x=offset(w,W,focusX/1536,destX),y=offset(h,H,focusY/1024,compact ? .4 : destY);
    viewport.scrollLeft=0;
    world.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
  }
  function paint(){
    if(!mode)return;
    const t=reduced.matches?0:performance.now();
    if(mode==='sofa')Poses.recline(actor,avatar,t,!reduced.matches&&t<tapUntil,scene?.sleeping);
    else if(mode==='couch'){
      const now=performance.now(),since=now-hugStart;
      const sip=sipUntil>now?(reduced.matches ? .5 : 1-(sipUntil-now)/sipTime):0;
      Poses.cuddle(couchActor,avatar,t,hugStart&&since<900?(reduced.matches ? .5 : since/900):0,
        {mask:masked,sip,milk:milk/3});
      // While it is in the hand, the glass is gone from beside it.
      Poses.milk($('#couch-milk'),sip?null:milk/3,masked);
    }
    else Poses.seated(actor,avatar,t,dish?.id,left,chewing?Math.min(1,(t-biteStart)/650):0,drink,!!scene,$('#napoleon'),held,sipping?(reduced.matches ? .5 : Math.min(1,(t-sipStart)/1000)):0);
  }
  function open(activity,id,options=null){
    mode=activity;avatar=id;scene=options;
    lounge.dataset.activity=mode;
    viewport.inert=true;
    exit.hidden=false;
    const sofa=mode==='sofa',couch=mode==='couch';
    actor.hidden=couch;couchView.hidden=!couch;
    $('span',exit).textContent=couch?'站起来':sofa?'放下手机':'离开餐桌';
    phone.hidden=!sofa||!!scene?.rest;table.hidden=sofa||couch;
    if(couch){
      hugStart=0;catPose('sleep');tvOn(true);
      // A glass of warm milk by the hand. Finished last time? Standing up was the trip to the kitchen for more.
      if(!milk)milk=3;sipUntil=0;masked=false;catNoticed=catSniffed=false;clearTimeout(maskTimer);tools();
      say('抱着白兔玩偶，躺在沙发上看电视，小呼趴在脚边。'+(milk===3?'手边放着一杯温牛奶。':milk===2?'手边那杯牛奶，还剩大半杯。':'手边那杯牛奶，还剩一点。'));
    }
    if(sofa&&!scene?.rest){
      phoneTime();
      browse(0);
    }else if(!sofa&&!couch)menu();
    frameView();paint();
    exit.focus({preventScroll:true});
    paintTimer=setInterval(()=>{
      if(document.hidden)return;
      if(mode==='sofa')phoneTime();
      if(!reduced.matches)paint();
    },100);
  }
  function close(){
    if(!mode)return;
    memory.hidden=true;
    clearInterval(paintTimer);clearTimeout(chewing);chewing=0;resetSip();
    // Standing up takes the mask off too.
    if(masked){masked=false;maskDone(true);}
    // A sip already on its way still counts.
    if(sipUntil){milk=Math.max(0,milk-1);sipUntil=0;}
    clearTimeout(maskTimer);clearTimeout(milkTimer);
    if(mode==='meal')drink='coconut';
    mode='';tapUntil=0;scene=null;
    exit.hidden=actor.hidden=phone.hidden=table.hidden=couchView.hidden=true;
    say('');
    tvChoose(false);
    if(tvPlaying)tvOn(false);
    delete lounge.dataset.activity;
    viewport.inert=false;
    world.style.removeProperty('transform');
  }

  phone.addEventListener('click',()=>{tapUntil=performance.now()+360;paint();});
  // Hugging the rabbit: a squeeze, two hearts and a line.
  const hugLines=['软乎乎的，还带着一点太阳的味道。','兔子的长耳朵蹭到脸上，有点痒。','抱紧一点。电视里的歌，正唱到好听的地方。','白兔窝在怀里，乖乖的。','把下巴搁在兔子头上，刚刚好。'];
  let hugs=0,lineTimer;
  function say(words){
    clearTimeout(lineTimer);line.textContent=words;
    if(words)lineTimer=setTimeout(()=>{line.textContent='';},5000);
  }
  // What the TV can play: [id, title, video, picture]. To add one, put its files in assets/tv and add a line.
  // The offline single file leaves assets/tv out, so it keeps only what it carries.
  const programmes=[
    ['stage','爱你（舞台）','assets/story/ai-ni.mp4','assets/tv/stage.jpg'],
    ...[
      ['ai-ni','爱你（竖屏）'],['shuo-ai-ni','说爱你'],['man-man-xi-huan-ni','慢慢喜欢你'],['ci-bu-da-yi','词不达意'],
      ['da-mian','大眠'],['na-xie-hua-er','那些花儿'],['yang-wang','仰望'],['ni-ya-ni-ya','你啊你啊'],
      ['qi-miao-neng-li-ge','奇妙能力歌'],['bu-xiang-dong-de','不想懂得'],['zhe-tiao-xiao-yu','这条小鱼在乎']
    ].map(([id,title])=>[id,title,'assets/tv/'+id+'.mp4','assets/tv/'+id+'.jpg'])
  ].filter(([,,video])=>!window.offlineAsset||window.offlineAsset.has(video));
  // Sitting down turns the TV on with the last choice (《爱你》 at first); the game's songs wait until it is off.
  const tv=$('#couch-tv'),power=$('#tv-power');
  let tvPlaying=false;
  function tvOn(on){
    tvPlaying=on;
    power.textContent=on?'关电视':'开电视';
    tv.classList.toggle('on',on);
    if(!on){tv.pause();Site.music.hold(false);return;}
    Site.music.hold(true);
    if(!tv.getAttribute('src'))tune(Site.storage.read('tv.v1',''));
    tv.muted=false;
    // Opened straight from an address, before any tap: play quietly until the first tap.
    tv.play().catch(error=>{
      if(error.name!=='NotAllowedError'||!tvPlaying)return;
      tv.muted=true;tv.play().catch(()=>{});
    });
  }
  power.onclick=()=>tvOn(!tvPlaying);
  const tvMenu=$('#tv-menu'),tvList=$('#tv-list'),pick=$('#tv-pick');
  function tune(id){
    const [chosen,title,video]=programmes.find(item=>item[0]===id)||programmes[0];
    tv.src=asset(video);
    tv.setAttribute('aria-label','电视里在放《'+title+'》');
    for(const button of tvList.children)button.setAttribute('aria-pressed',button.dataset.id===chosen);
  }
  function tvChoose(open){
    if(open===!tvMenu.hidden)return;
    tvMenu.hidden=!open;
    pick.setAttribute('aria-expanded',open);
    if(open){
      // Pictures load the first time the list opens.
      for(const img of tvList.querySelectorAll('img:not([src])'))img.src=asset(img.dataset.picture);
      (tvList.querySelector('[aria-pressed=true]')||tvList.firstElementChild).focus();
    }else if(mode==='couch')pick.focus({preventScroll:true});
  }
  for(const [id,title,,picture] of programmes){
    const button=document.createElement('button'),img=document.createElement('img'),name=document.createElement('span');
    button.dataset.id=id;img.alt='';img.dataset.picture=picture;name.textContent=title;
    button.append(img,name);tvList.append(button);
    button.onclick=()=>{
      Site.storage.save('tv.v1',id);
      tune(id);tvOn(true);tvChoose(false);
      say('拿起遥控器，换了一个节目。');
    };
  }
  // With a single programme there is nothing to choose.
  pick.hidden=programmes.length<2;
  pick.onclick=()=>tvChoose(tvMenu.hidden);
  tv.onclick=()=>{if(!pick.hidden)tvChoose(true);};
  $('#tv-menu-close').onclick=()=>tvChoose(false);
  tvMenu.addEventListener('keydown',e=>{
    // Keep the room's own shortcuts out of the list.
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();tvChoose(false);}
  });
  tv.onerror=()=>{if(tvPlaying&&tv.hasAttribute('src'))say('这个节目没有信号，换一个看看吧。');};
  couchView.addEventListener('pointerdown',()=>{if(tvPlaying&&tv.muted)tv.muted=false;});
  function hug(){
    if(sipUntil>performance.now())return;
    hugStart=performance.now();
    // A wet sheet mask and a furry rabbit do not mix: hold it, but keep its ears off the face.
    say(masked?maskHugLines[hugs++%maskHugLines.length]:hugLines[hugs++%hugLines.length]);
    paint();
    if(reduced.matches)setTimeout(paint,950);
  }
  couchActor.onclick=$('#hug').onclick=hug;

  // A sheet mask: about fifteen minutes in real life, half a minute here. One per day is enough.
  const maskHugLines=['敷着面膜呢，兔子抱远一点，别让耳朵蹭到脸。','轻轻搂着兔子，脸可不能乱蹭。'];
  const maskButton=$('#face-mask'),milkButton=$('#drink-milk');
  const maskTime=30000,sipTime=1100;
  let masked=false,maskSince=0,maskTimer;
  // Remembered for the day, across visits.
  const today=()=>new Date().toDateString();
  function maskDone(set){
    if(set)Site.storage.save('mask.v1',today());
    return Site.storage.read('mask.v1','')===today();
  }
  let milk=3,sipUntil=0,milkTimer,catNoticed=false;
  function tools(){
    maskButton.textContent=masked?'揭面膜':maskDone()?'今天敷过啦':'敷面膜';
    maskButton.disabled=maskDone()&&!masked;
    milkButton.textContent=milk?'喝牛奶':'牛奶喝完了';
    milkButton.disabled=!milk;
  }
  maskButton.onclick=()=>{
    if(maskDone()&&!masked)return;
    clearTimeout(maskTimer);
    if(!masked){
      masked=true;maskSince=performance.now();
      say('撕开一片面膜敷在脸上，凉凉的。敷着的时候，可别乱蹭。');
      maskTimer=setTimeout(()=>{if(masked&&mode==='couch')say('面膜敷够时间了，可以揭下来啦。');},maskTime);
    }else{
      masked=false;maskDone(true);
      say(performance.now()-maskSince<maskTime?'还没敷够时间呢……先揭下来吧，剩下的精华拍一拍。':'揭下面膜，把剩下的精华拍一拍。脸摸起来滑滑的。');
    }
    tools();paint();
  };
  milkButton.onclick=()=>{
    const now=performance.now();
    if(!milk||sipUntil>now)return;
    hugStart=0;sipUntil=now+sipTime;milkButton.disabled=true;
    clearTimeout(milkTimer);
    milkTimer=setTimeout(()=>{
      milk=Math.max(0,milk-1);sipUntil=0;tools();paint();
      if(!milk)say('一杯温牛奶喝完了，肚子暖暖的。想再喝，得起来去厨房倒。');
    },sipTime);
    if(masked)say('敷着面膜不好张嘴，插根吸管，小口小口地喝。');
    else if(milk===3)say('撑起一点身子，喝了一口温牛奶。甜甜的。');
    else if(catNoticed)say('再喝一口，暖暖的。');
    else{
      // The smell wakes Xiao Hu; milk is not for cats.
      catNoticed=true;pet();say('小呼闻到牛奶的味道，抬起头看你。……这个，小猫咪可不能喝哦。');
    }
    paint();
  };
  // Xiao Hu naps at the visitor's feet: the rebuilt model's pose sheet (also used in src/home.js).
  const couchCat=$('#couch-cat'),sheet=$('#hu-poses');
  // The knitted blanket laid over the visitor is the same artwork, clipped in src/leisure.css.
  $('.couch-front').src=$('.couch-rest').src=$('.couch-stage img').getAttribute('src');
  const cells={sleep:[0,0],awake:[1,0]};
  const catLines=['小呼抬头看了看你，尾巴轻轻扫了两下。','小呼打了个哈欠，往你脚边又挤了挤。','小呼竖起耳朵，也盯着电视看了一会儿。'];
  let catNaps=0,catTimer,catSniffed=false;
  function catPose(name){
    clearTimeout(catTimer);
    if(!sheet.naturalWidth){sheet.addEventListener('load',()=>catPose(couchCat.dataset.pose||name),{once:true});return;}
    const c=couchCat.getContext('2d'),[col,row]=cells[name],w=sheet.naturalWidth/2,h=sheet.naturalHeight/2;
    c.clearRect(0,0,couchCat.width,couchCat.height);
    c.drawImage(sheet,col*w,row*h,w,h,0,0,couchCat.width,couchCat.height);
    couchCat.dataset.pose=name;
  }
  function pet(){
    catPose('awake');
    say(masked&&!catSniffed?(catSniffed=true,'小呼凑过来闻了闻你脸上的面膜，打了个小喷嚏。'):catLines[catNaps++%catLines.length]);
    catTimer=setTimeout(()=>catPose('sleep'),3800);
  }
  couchCat.onclick=pet;
  couchCat.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pet();}};
  const photos=[
    [media.forest,'绿意耳畔'],[media.portrait,'午后暖阳'],
    ...category('endorse').filter(item=>item.img).map(item=>[item.img,item.title])
  ];
  let photo=0;
  function browse(step){
    photo=(photo+step+photos.length)%photos.length;
    const [path,title]=photos[photo];
    const frame=$('#album-photo');
    frame.style.backgroundImage='url("'+asset(path)+'")';
    frame.dataset.frame=Site.posterFrame(path);
    frame.setAttribute('aria-label',title);
    $('.photo-tools span').textContent=title+'　'+(photo+1)+' / '+photos.length;
    tapUntil=performance.now()+360;
  }
  // The phone opens on the album; 「小游戏」 beside it opens the game room.
  $('#open-album').onclick=()=>browse(0);
  $('#photo-next').onclick=()=>browse(1);
  $('#photo-back').onclick=()=>browse(-1);
  swipe($('#album-photo'),browse);
  phone.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();browse(e.key==='ArrowRight'?1:-1);
    }
  });

  const choice=$('#dishes'),title=$('#table-title'),biteButton=$('#take-bite'),again=$('#new-meal');
  const recipes=$('#table-recipes');
  recipes.onclick=()=>RecipeBook.show();
  const dessert=$('#order-cake').parentElement,memory=$('#cake-memory');
  const cake={name:'香草拿破仑',id:'cake',done:'最后一点酥皮也吃掉啦！'};
  const toast={name:'蛋奶烤吐司',id:'toast',done:'蛋奶烤吐司，连小面包屑都吃光了！'};
  const toastPic=$('#order-toast canvas');
  Poses.thumbnail(toastPic,'toast');
  const sipButton=$('#sip'),sipText=$('#sip span');
  Poses.drinkIcon($('#sip canvas'));
  let sipping=0,sipStart=0,held='';
  function resetSip(){
    clearTimeout(sipping);sipping=0;
    sipButton.disabled=false;sipText.textContent='喝椰汁';
  }
  sipButton.onclick=()=>{
    if(sipping||chewing)return;
    drink='coconut';sipStart=performance.now();
    sipText.textContent='咕噜咕噜';sipButton.disabled=biteButton.disabled=recipes.disabled=true;
    sipping=setTimeout(()=>{
      resetSip();biteButton.disabled=recipes.disabled=false;paint();
      sipButton.focus({preventScroll:true});
    },1020);
    paint();
  };
  const carried=$('#napoleon').cloneNode();
  carried.removeAttribute('id');
  carried.hidden=true;
  $('#visitor').append(carried);
  carried.onload=paint;
  function takeDessert(id){
    held=id;
    carried.src=id==='toast'?toastPic.toDataURL():$('#napoleon').src;
    carried.hidden=false;
  }
  function clearDessert(){carried.hidden=true;held='';}
  let dish=null,left=3,chewing=0,biteStart=0;
  function menu(){
    clearTimeout(chewing);chewing=0;dish=null;left=3;
    resetSip();memory.hidden=true;dessert.hidden=false;sipButton.hidden=true;
    title.textContent=carried.hidden?'今天吃点什么？':(held==='toast'?toast.name:'拿破仑')+'上桌啦！';
    choice.hidden=false;$('#eating').hidden=true;
    recipes.disabled=false;
    paint();
  }
  function plate(){
    const count=3-left;
    title.textContent=left?dish.name+'　'+count+' / 3':dish.done;
    $('#bites').textContent='♥'.repeat(count)+'♡'.repeat(left);
    biteButton.hidden=!left;
    biteButton.disabled=sipButton.disabled=!!chewing;
    recipes.disabled=!!chewing;
    again.textContent=left?'换一道':'再来一份';
    paint();
  }
  function serve(item){
    dish=item;left=3;sipButton.hidden=false;
    dessert.hidden=choice.hidden=true;$('#eating').hidden=false;
    plate();biteButton.focus({preventScroll:true});
  }
  $('#order-cake').onclick=()=>serve(cake);
  $('#order-toast').onclick=()=>serve(toast);
  dishes.forEach(item=>{
    const button=document.createElement('button'),pic=document.createElement('canvas');
    Poses.thumbnail(pic,item.id);
    pic.setAttribute('aria-hidden','true');
    button.append(pic,item.name);choice.append(button);
    button.onclick=()=>serve(item);
  });
  function takeBite(){
    if(chewing||sipping||dish===null||!left)return;
    if(dish===cake)memory.hidden=false;
    function finish(){
      chewing=0;left--;
      if(dish.id===held&&!left)clearDessert();
      plate();
      (left?biteButton:again).focus({preventScroll:true});
      scene?.onBite?.(dish,3-left);
    }
    if(reduced.matches){finish();return;}
    biteStart=performance.now();
    sipButton.disabled=biteButton.disabled=recipes.disabled=true;
    chewing=setTimeout(finish,670);
    paint();
  }
  biteButton.onclick=takeBite;
  again.onclick=()=>{menu();choice.firstElementChild.focus({preventScroll:true});};
  lounge.addEventListener('keydown',e=>{
    if(mode==='meal' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase()==='e'){
      e.preventDefault();takeBite();
    }
  });
  return {open,close,frameView,paint,takeDessert,clearDessert,get heldDessert(){return held;},setDrink(value){drink=value;}};
})();
