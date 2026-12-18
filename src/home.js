'use strict';
// Living-room screen and bedroom share the room layer's lifetime.
const Home=(()=>{
  const {$,asset,reduced}=Site;
  const tv=$('#home-tv'),bed=$('#bed-scene'),cat=$('#sleepy-cat'),hero=$('#tumbler');
  // Add a site-relative MP4 here and include it in tools/build.mjs for offline use.
  const films=['assets/story/heart.mp4','assets/story/snow.mp4'];
  // Project a 512 × 288 picture onto the angled screen in the illustration.
  // Its left edge spans y=160..448 and the right edge spans y=121..609.
  new ResizeObserver(([{contentRect:{width}}])=>{
    if(!width)return;
    const ratio=288/488;
    tv.style.transform=`matrix3d(${128*ratio/512},${-39*ratio/512},0,${(ratio-1)/width},0,1,0,0,0,0,1,0,0,0,0,1)`;
  }).observe(tv);
  let channel=0,retry;
  // After act one the screen shows static until act two fixes the tapes. The story decides.
  let snowy=()=>false;
  function noise(){
    if(tv.style.getPropertyValue('--tv-noise'))return;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const c=canvas.getContext('2d');
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
      const v=40+Math.random()*215|0;c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(x,y,1,1);
    }
    tv.style.setProperty('--tv-noise','url("'+canvas.toDataURL()+'")');
  }
  function tune(){
    if(tv.hidden||document.hidden||tv.classList.contains('snow'))return;
    tv.muted=true;
    if(!tv.hasAttribute('src'))tv.src=asset(films[channel]);
    tv.play().catch(()=>{}); // A gesture can resume playback on low-power devices.
  }
  function advance(){
    if(tv.hidden)return;
    channel=(channel+1)%films.length;
    tv.removeAttribute('src');tune();
  }
  tv.onended=advance;
  tv.onerror=()=>{if(!tv.hidden)retry=setTimeout(advance,3000);};
  document.addEventListener('visibilitychange',()=>document.hidden?tv.pause():tune());
  $('#lounge').addEventListener('pointerdown',()=>{if(tv.paused&&!tv.error)tune();});

  // One transparent 2 x 2 sheet shared by the bedroom cameras and the entrance.
  const sheet=$('#hu-poses'),wideCat=$('#loft-cat');
  const poses={sleep:[0,0],awake:[1,0],wait:[0,1],leap:[1,1]};
  function pose(canvas,name){
    if(canvas.dataset.pose===name||!sheet.naturalWidth)return;
    const c=canvas.getContext('2d'),[col,row]=poses[name];
    const w=sheet.naturalWidth/2,h=sheet.naturalHeight/2;
    c.clearRect(0,0,canvas.width,canvas.height);
    c.drawImage(sheet,col*w,row*h,w,h,0,0,canvas.width,canvas.height);
    canvas.dataset.pose=name;
  }
  function loadCat(){
    pose(wideCat,'sleep');
    pose($('#hu-entry canvas'),'wait');
    if(!busy)pose(cat,'sleep');
  }
  function drawCat(t,running=false,alert=false){
    pose(cat,running?'leap':alert?'awake':'sleep');
    if(running)cat.style.rotate=Math.sin(t/85)*4+'deg';
    else cat.style.rotate='';
  }
  const pos=(node,x,y)=>{node.style.left=x/15.36+'%';node.style.top=y/10.24+'%';};
  let anim,idle,busy=false,awayUntil=0;
  if(sheet.naturalWidth)loadCat();else sheet.addEventListener('load',loadCat,{once:true});
  function rest(){
    const remaining=awayUntil-performance.now();
    cat.hidden=wideCat.hidden=remaining>0;
    if(remaining>0){idle=setTimeout(rest,Math.ceil(remaining));return;}
    if(bed.hidden)return;
    pos(cat,1254,484);drawCat(0);
    if(!reduced.matches){
      const start=performance.now();
      idle=setInterval(()=>{
        if(document.hidden)return;
        const t=performance.now()-start;
        drawCat(t,false,t%12300>10300);
      },140);
    }
  }
  function roll(avatar,note){
    if(busy)return;
    // A second tumble can begin while Xiao Hu is still off the bed.
    const away=performance.now()<awayUntil;
    busy=true;clearInterval(idle);
    bed.classList.add('rolling');cat.hidden=away;hero.hidden=false;
    Visitor.draw(hero,avatar,'down',0,true);
    const begin=performance.now(),still=reduced.matches;
    function frame(now){
      const elapsed=(now-begin)*(still?2:1);
      const turn=Math.min(1,Math.max(0,(elapsed-380)/1740));
      const progress=turn*turn*(3-2*turn);
      const jump=Math.min(1,elapsed/380);
      const run=Math.min(1,Math.max(0,(elapsed-2120)/1260));
      const x=still?1075:991+progress*153;
      const y=still?490:715-225*jump-100*Math.sin(jump*Math.PI)-14*Math.abs(Math.sin(progress*4*Math.PI));
      pos(hero,x,y);
      hero.style.transform='translate(-50%,-50%) rotate('+(still?0:720*progress)+'deg)';
      drawCat(elapsed,run>0,turn>.35);
      if(run){
        const leap=Math.min(1,run*2.7);
        if(still)cat.hidden=true;
        else pos(cat,1254-116*leap-1310*Math.max(0,(run-.37)/.63),484+332*leap-146*Math.sin(leap*Math.PI)-Math.abs(Math.sin(run*28))*13);
      }
      if(run<1){anim=requestAnimationFrame(frame);return;}
      bed.classList.remove('rolling');cat.hidden=hero.hidden=true;busy=false;
      awayUntil=performance.now()+4700;
      rest();
      note('滚了两圈，小呼一溜烟跑掉了！');
    }
    frame(begin);
  }
  function show(area){
    const snow=area==='room'&&snowy();
    tv.classList.toggle('snow',snow);
    if(snow){
      noise();tv.hidden=false;clearTimeout(retry);tv.pause();
      if(tv.hasAttribute('src')){tv.removeAttribute('src');tv.load();}
    }else if(area==='room'){
      tv.hidden=false;tune();
    }else{
      tv.hidden=true;clearTimeout(retry);tv.pause();
    }
    cancelAnimationFrame(anim);clearInterval(idle);busy=false;
    bed.classList.remove('rolling');hero.hidden=true;
    bed.hidden=area!=='bedroom';
    rest();
  }
  return {show,roll,get rolling(){return busy;},set snowy(test){snowy=test;}};
})();
