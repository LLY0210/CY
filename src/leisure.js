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
  let scene=null;
  const phoneTime=()=>{$('.phone-bar time').textContent=new Date().toTimeString().slice(0,5);};

  // Keep the seat and the on-screen controls visible together, even after
  // rotating the device or entering an activity from a panned view.
  function frameView(){
    const w=viewport.clientWidth,h=viewport.clientHeight;
    const W=world.clientWidth,H=world.clientHeight;
    if(!mode||!w||!h)return;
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
    else Poses.seated(actor,avatar,t,dish?.id,left,chewing?Math.min(1,(t-biteStart)/650):0,drink,!!scene,$('#napoleon'),held,sipping?(reduced.matches ? .5 : Math.min(1,(t-sipStart)/1000)):0);
  }
  function open(activity,id,options=null){
    mode=activity;avatar=id;scene=options;
    lounge.dataset.activity=mode;
    viewport.inert=true;
    exit.hidden=actor.hidden=false;
    const sofa=mode==='sofa';
    $('span',exit).textContent=sofa?'放下手机':'离开餐桌';
    phone.hidden=!sofa||!!scene?.rest;table.hidden=sofa;
    if(sofa&&!scene?.rest){
      phoneTime();
      if(!$('#tiles').childElementCount)deal();
    }else if(!sofa)menu();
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
    if(mode==='meal')drink='coconut';
    mode='';tapUntil=0;scene=null;
    exit.hidden=actor.hidden=phone.hidden=table.hidden=true;
    delete lounge.dataset.activity;
    viewport.inert=false;
    world.style.removeProperty('transform');
  }

  // A round of pairs survives putting the phone away. Re-dealing cancels
  // the previous turn's pending flip so it can't change the new cards.
  const cards=$('#tiles'), score=$('#pair-status');
  const cardDishes=dishes.filter(d=>d.id==='noodles'||d.id==='chicken');
  const names=[...Visitor.styles,...cardDishes].map(item=>item.name);
  let first=null,flipTimer,moves=0,pairs=0;
  function showCard(button,show){
    const type=Number(button.dataset.kind);
    button.classList.toggle('revealed',show);
    button.setAttribute('aria-label','第 '+(+button.dataset.slot+1)+' 张，'+(show?names[type]:'翻开'));
  }
  function status(){
    score.textContent=pairs===6?'全部配对成功！共用 '+moves+' 步':'找出相同的图案　'+pairs+' / 6';
    $('#deal').textContent=pairs===6?'再玩一局':'重新洗牌';
  }
  function flip(button){
    if(flipTimer||button.classList.contains('revealed'))return;
    showCard(button,true);
    if(!first){first=button;return;}
    const other=first;
    first=null;moves++;
    if(button.dataset.kind===other.dataset.kind){
      for(const card of [button,other]){
        card.classList.add('paired');
        card.setAttribute('aria-disabled','true');
      }
      pairs++;status();
    }else{
      flipTimer=setTimeout(()=>{
        showCard(button,false);showCard(other,false);flipTimer=0;
      },780);
    }
  }
  function deal(){
    clearTimeout(flipTimer);flipTimer=0;first=null;pairs=moves=0;
    const deck=names.flatMap((_,i)=>[i,i]);
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    cards.replaceChildren();
    deck.forEach((value,i)=>{
      const button=document.createElement('button'), face=document.createElement('canvas');
      button.dataset.kind=value;button.dataset.slot=i;
      face.setAttribute('aria-hidden','true');
      if(value<Visitor.styles.length){face.className='face-only';Visitor.draw(face,value);}
      else Poses.thumbnail(face,cardDishes[value-Visitor.styles.length].id);
      button.append(face);
      showCard(button,false);
      button.onclick=()=>flip(button);cards.append(button);
    });
    status();
  }
  $('#deal').onclick=deal;
  phone.addEventListener('click',()=>{tapUntil=performance.now()+360;paint();});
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
  function tab(album){
    $('#open-album').setAttribute('aria-pressed',String(album));
    $('#open-pairs').setAttribute('aria-pressed',String(!album));
    $('#album-app').hidden=!album;$('#pairs-app').hidden=album;
    if(album)browse(0);
  }
  $('#open-album').onclick=()=>tab(true);
  $('#open-pairs').onclick=()=>tab(false);
  $('#photo-next').onclick=()=>browse(1);
  $('#photo-back').onclick=()=>browse(-1);
  swipe($('#album-photo'),browse);
  phone.addEventListener('keydown',e=>{
    if(!$('#album-app').hidden && ['ArrowLeft','ArrowRight'].includes(e.key)){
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
  function movePairs(toArcade){
    if(!cards.childElementCount)deal();
    const app=$('#pairs-app');
    app.hidden=!toArcade&&!$('#album-app').hidden;
    (toArcade?$('#memory-round'):phone).append(app);
  }
  return {open,close,frameView,paint,movePairs,takeDessert,clearDessert,get heldDessert(){return held;},setDrink(value){drink=value;}};
})();
