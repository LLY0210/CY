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

  // Silver tabby. The tail, forepaws and eyelids move separately.
  function drawCat(t,running=false,alert=false){
    const c=cat.getContext('2d'),fur='#fffaf1',shade='#dfdcd9',rim='#78655d',stripe='#aaa5a4';
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,96,60);
    c.lineJoin=c.lineCap='round';
    const paint=(path,color,stroke=0,ink=rim)=>{
      if(color){c.fillStyle=color;c.fill(path);}
      if(stroke){c.lineWidth=stroke;c.strokeStyle=ink;c.stroke(path);}
    };
    const oval=(x,y,w,h,color,line=0)=>{
      const p=new Path2D();p.ellipse(x,y,w,h,0,0,2*Math.PI);paint(p,color,line);
    };
    const trace=(d,w,color=rim)=>paint(new Path2D(d),null,w,color);
    const step=Math.sin(t/65),breath=Math.sin(t/610);
    oval(44,52,36,4,'#65372d38');
    const tip=running?15+step*4:39+breath*5;
    const tail='M62 43 Q88 53 89 '+tip;
    trace(tail,10);trace(tail,7,stripe);
    for(let i=1;i<=3;i++){
      const u=i*.22,x=62+52*u-25*u*u,y=43+20*u+(tip-63)*u*u;
      trace('M'+x+' '+y+'l1 0',6,shade);
    }
    if(running)for(const d of [-1,1])for(const x of [30,60]){
      const foot=x+d*step*10;
      const paw='M'+x+' 33 L'+foot+' '+(49-4*d*Math.cos(t/65));
      trace(paw,9);trace(paw,6,d===1?fur:shade);
    }
    c.translate(0,running?-8-2*Math.abs(step):breath*.8);
    oval(50,38,26,14,shade,1.5);oval(47,39,23,11,fur);
    oval(62,41,12,10,shade);oval(62,43,11,8,fur);
    for(let x=45;x<=62;x+=7)trace('M'+x+' 26 l-2 5',2.5,stripe);
    if(!running){
      oval(25,49,10,4,fur,1.2);oval(40,49,9,4,fur,1.2);
    }
    c.translate(0,alert?-7:running?-3:2);
    paint(new Path2D('M11 31 L10 12 Q11 9 23 19 Q29 17 35 19 Q47 9 48 13 L47 31 Z'),shade,1.6);
    paint(new Path2D('M13 16 L21 22 L14 27 Z M45 16 L38 22 L44 27 Z'),'#efb8b0');
    oval(29,32,20,15,fur,1.4);oval(29,25,15,7,shade);
    for(const x of [24,29,34])trace('M'+x+' 19 l0 '+(x===29?6:4),2,stripe);
    for(const d of [-1,1]){
      const x=29+9*d;
      if(!alert&&!running&&t%4800<3700)trace('M'+(x-4)+' 32 q4 4 8 0',1.8,'#473c3c');
      else{
        oval(x,32,3.8,4.4,'#7eb2c4',1);oval(x-.6,31.5,2.4,3.7,'#373139');oval(x-1.6,30,1,1,'white');
      }
      oval(29+13*d,38,3,1.6,'#ffd4c5');
      for(const j of [0,3])trace('M'+(29+14*d)+' '+(36+j)+'l'+(8*d)+' '+(j-1),.85);
    }
    oval(29,36,2,1.4,'#cb817f');trace('M25 38 q2 3 4 0 q2 3 4 0',1.1);
  }
  const pos=(node,x,y)=>{node.style.left=x/15.36+'%';node.style.top=y/10.24+'%';};
  let anim,idle,busy=false;
  function rest(){
    pos(cat,1282,481);cat.hidden=false;drawCat(0);
    if(!reduced.matches)idle=setInterval(()=>{if(!document.hidden)drawCat(performance.now());},130);
  }
  function roll(avatar,note){
    if(busy)return;
    busy=true;clearInterval(idle);
    bed.classList.add('rolling');cat.hidden=hero.hidden=false;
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
        else pos(cat,1282-144*leap-1310*Math.max(0,(run-.37)/.63),481+335*leap-146*Math.sin(leap*Math.PI)-Math.abs(Math.sin(run*28))*13);
      }
      if(run<1){anim=requestAnimationFrame(frame);return;}
      bed.classList.remove('rolling');cat.hidden=hero.hidden=true;busy=false;
      note('滚了两圈，小呼一溜烟跑掉了！');
      idle=setTimeout(rest,4700);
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
    if(!bed.hidden)rest();
  }
  return {show,roll,get rolling(){return busy;},set snowy(test){snowy=test;}};
})();
