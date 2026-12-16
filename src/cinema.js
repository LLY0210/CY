'use strict';
// A single player serves the three memories and their direct replay links.
// No MP4 is attached until a reader opens that chapter or selects a film.
const Cinema=(()=>{
  const {$,asset,reduced}=Site;
  const dialog=$('#cinema'),list=$('#cinema-list'),screening=$('#screening'),screen=$('#cinema-screen');
  const title=$('#cinema-title'),back=$('#cinema-exit'),fans=$('#cinema-fans'),canvas=$('canvas',fans);
  const primary=$('#cinema-main'),extra=$('#cinema-extra'),heart=$('#flying-heart'),audio=$('#audio');
  const clips={
    'ai-ni':['第三章 · 《爱你》','舞台视频　微博 @江江要开心-_','那两个音符响起来的时候，我好像又回到了台下。'],
    heart:['第四章 · 送给七仔的心','送给七仔的心　@无孩爱猫女研制中','按下红心，相机里多了一段录像。她手里拿着什么？'],
    'ten-seconds':['终章 · 陪我倒回去十秒','舞台视频　微博 @木青山海','你说的也是她转过身来笑的那一下？来，坐我旁边。']
  };
  const has=id=>id==='screenings'||Object.hasOwn(clips,id);
  const smile=25.77;
  let cleanup;
  function stop(){
    cleanup?.();cleanup=null;dialog.close();
  }
  function show(heading,label,done){
    title.textContent=heading;back.textContent=label;
    back.onclick=()=>{stop();done();};
    dialog.showModal();
  }
  dialog.oncancel=e=>{e.preventDefault();back.click();};
  function menu(select,done){
    screening.hidden=true;list.hidden=false;
    for(const button of list.querySelectorAll('button'))button.onclick=()=>select(button.dataset.clip);
    show('104光年 · 故事放映室','返回门口',done);
  }
  function open(id,avatar,done,continueLabel){
    const [heading,credit,intro]=clips[id];
    const pair=id==='ten-seconds',gift=id==='heart';
    if(!gift){canvas.width=720;canvas.height=520;}
    const video=document.createElement('video');
    const wasPlaying=!audio.paused;
    audio.pause();
    let ended=false,phase='ready',frame,stopFans,wave=-1;
    const finish=continueLabel||'回放映室';
    list.hidden=true;screening.hidden=false;
    dialog.dataset.clip=id;
    $('#cinema-credit').textContent=credit;
    fans.disabled=gift;fans.setAttribute('aria-label',gift?'七仔的表情':'挥一挥应援棒');
    video.preload='metadata';video.controls=true;video.playsInline=true;
    video.setAttribute('aria-label',heading);
    screen.replaceChildren(video);
    function say(who,words,mood=0){
      const line=$('#cinema-line');
      if(line.textContent===words)return;
      $('#cinema-speaker').textContent=who;line.textContent=words;
      if(gift)Visitor.draw(canvas,mood);
    }
    function cheer(n){
      if(gift||n===wave)return;
      stopFans?.();wave=n;
      stopFans=playCheer(canvas,avatar,{pair,lit:true,wave:n,guest:false});
    }
    fans.onclick=()=>cheer(wave===1?2:1);
    function buttons(label,click,other='',second=null){
      primary.textContent=label;primary.onclick=click;
      extra.hidden=!other;extra.textContent=other;extra.onclick=second;
    }
    const leave=()=>back.click();
    function finishButtons(){buttons(finish,leave,'再看一遍',()=>start('all',0));}
    function reply(){
      phase='reply';heart.hidden=true;
      say('我','你送我一颗，我也想回你一颗。',2);
      finishButtons();
    }
    function rewind(){start('rewind',smile-10);}
    function answer(){phase='answered';play();}
    function prompt(){
      if(phase==='question')buttons('当然满意！',answer);
      else if(phase==='smile')buttons('倒回去 10 秒',rewind,'从头看',()=>start('all',0));
      else if(phase==='together')buttons('从头看　▶',()=>start('all',0),'再倒十秒',rewind);
      else if(phase==='end'&&gift)buttons('回她一颗心',reply,'再看一遍',()=>start('first',0));
      else if(phase==='end'||phase==='reply')finishButtons();
      else if(phase==='ready')buttons(pair?'一起看　▶':'开始播放　▶',()=>start('first',pair?18:0));
      else {
        const toggle=()=>video.paused?play():video.pause();
        buttons(video.paused?'继续播放':'暂停',toggle,pair&&phase!=='all'?'从头看':gift?'':'挥一挥',
          pair&&phase!=='all'?()=>start('all',0):fans.onclick);
      }
    }
    function start(next,time){
      phase=gift?'first':next;
      video.controls=true;heart.hidden=true;
      video.currentTime=time;
      if(pair){
        if(next==='rewind')say('来客','哎，倒多了。');
        else if(next==='all')say('我','去年看到这儿，我一转头，旁边只有一只兔子。今天有你啦。');
        else say('来客','嘘……就快到她转身的地方啦。');
      }else if(!gift)say('我','瑶瑶！这次，我也要跟着台下一起挥。');
      play();
    }
    function play(){
      video.controls=true;
      video.play().catch(error=>{
        if(!ended&&!video.error&&error.name!=='AbortError')buttons('点击播放　▶',play);
      });
    }
    // The heart follows the original gesture, including the playful take-back.
    function moveHeart(t){
      heart.hidden=t<17.45||(t>27.65&&t<33.14)||phase==='reply';
      if(heart.hidden)return;
      const second=t>=33.14;
      let p=second?(t-33.14)/.96:t>26.15?1-(t-26.15)/1.44:(t-17.45)/1.23;
      p=Math.max(0,Math.min(p,1));p=reduced.matches?Math.round(p):p*p*(3-2*p);
      const a=canvas.getBoundingClientRect(),b=video.getBoundingClientRect(),base=screening.getBoundingClientRect();
      const x=b.x+b.width*(second?.51:.44),y=b.y+b.height*(second?.55:.49);
      heart.style.left=x+(a.x+a.width/2-x)*p-base.x+'px';
      heart.style.top=y+(a.y+a.height*.19-y)*p-base.y-Math.sin(p*Math.PI)*b.height*.18+'px';
      heart.style.transform='translate(-50%,-50%) scale('+(1-.43*p)+')';
    }
    function hold(next,t){
      phase=next;video.pause();video.controls=false;video.currentTime=t;
      cheer(0);prompt();
    }
    function sync(){
      const t=video.currentTime;
      if(ended||video.seeking||phase==='ready'||phase==='error')return;
      if(gift){
        moveHeart(t);
        if(phase==='reply'||phase==='end')return;
        if(t<6.45)say('我','咦，她手里那张卡片，是个飞吻？',1);
        else if(t<12.5)say('我','七仔……是在叫我吗？',1);
        else if(t<17.45)say('我','等一下，她在掏什么？',3);
        else if(t<23.25)say('我','哎呀！快接住！',2);
        else if(phase==='first'||phase==='question'){
          say('我','我拼命点头。糟了，隔着屏幕，她看不见呀！',2);
          if(t>=25.52&&phase==='first')hold('question',25.52);
        }else if(t<26.28)say('我','满意！当然满意！',2);
        else if(t<28.15)say('我','哎？怎么还往回拿呀！',1);
        else if(t<32.45)say('我','……那我把我的也给你，好不好？');
        else say('我','这回我可接稳了。',2);
      }else if(pair){
        if((phase==='first'||phase==='rewind')&&t>=smile){
          if(phase==='first'){
            hold('smile',smile);
            say('来客','就是这里！她刚刚是不是朝这边笑了？快，倒回去十秒！');
          }else{
            hold('together',smile);say('两个人','……要不，从头看吧？');
          }
        }else if(phase==='rewind'&&t>=18.9)say('我','没事没事，这里也好看。');
        else if(phase==='all'&&t>23.25)say('两个人','快看快看，这次要一起笑！');
      }
    }
    function tick(){
      sync();
      if(!ended&&!video.paused)frame=requestAnimationFrame(tick);
    }
    video.onplay=()=>{
      if(phase==='ready')phase='first';
      if(phase==='end'||phase==='reply')phase=gift?'first':'all';
      audio.pause();prompt();cheer(1);
      cancelAnimationFrame(frame);
      if(gift||pair)tick();
    };
    video.onpause=()=>{
      cancelAnimationFrame(frame);
      if(!ended&&phase!=='error')prompt();
    };
    video.onseeked=sync;
    video.onloadedmetadata=()=>{
      if(pair&&phase==='ready')video.currentTime=18;
    };
    video.onended=()=>{
      phase='end';video.controls=false;
      if(gift){moveHeart(video.duration);say('我','我终于知道，为什么每看一遍，都想点一下红心了。',0);}
      else if(pair)say('104光年','去年许的愿，今年有人敲门来答了。');
      else say('我','曲子停了，脚尖还在打着拍子。琴凳下好像藏着什么。');
      cheer(2);prompt();
    };
    function load(){
      phase='ready';video.controls=true;say('我',intro,avatar);prompt();
      video.src=asset('assets/story/'+id+'.mp4');
    }
    video.onerror=()=>{
      if(ended)return;
      phase='error';heart.hidden=true;
      say('放映室','视频加载失败。可以重试，或先继续故事。',3);
      buttons('重新加载',()=>{load();start('first',pair?18:0);},finish,leave);
    };
    const resize=()=>{if(gift&&!heart.hidden)moveHeart(video.currentTime);};
    window.addEventListener('resize',resize);
    cleanup=()=>{
      ended=true;cancelAnimationFrame(frame);stopFans?.();
      window.removeEventListener('resize',resize);
      video.pause();video.removeAttribute('src');video.load();screen.replaceChildren();
      heart.hidden=true;delete dialog.dataset.clip;
      if(wasPlaying)audio.play().catch(()=>{});
    };
    show(heading,finish,done);
    cheer(0);load();
    if(continueLabel)start('first',pair?18:0);
  }
  return {has,stop,menu,open};
})();
