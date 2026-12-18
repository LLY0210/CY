'use strict';
// A single player serves the memories and their direct replay links.
// No MP4 is attached until a reader opens that chapter or selects a film.
const Cinema=(()=>{
  const {$,asset,reduced}=Site;
  const dialog=$('#cinema'),list=$('#cinema-list'),screening=$('#screening'),screen=$('#cinema-screen');
  const title=$('#cinema-title'),back=$('#cinema-exit'),fans=$('#cinema-fans'),canvas=$('canvas',fans);
  const primary=$('#cinema-main'),extra=$('#cinema-extra'),heart=$('#flying-heart'),audio=$('#audio');
  const clips={
    'ai-ni':['第三章 · 《爱你》','舞台视频　微博 @江江要开心-_','那两个音符响起来的时候，我好像又回到了台下。'],
    snow:['第四章 · 第二场雪','','就是这段了。十二秒的雪。'],
    heart:['第四章 · 送给七仔的心','','电子相框里多了一段录像。她手里拿着什么？'],
    'ten-seconds':['终章 · 陪我倒回去十秒','','就是她转过身来笑的那一下。准备好了吗？']
  };
  const has=id=>id==='screenings'||Object.hasOwn(clips,id);
  const smile=25.77,fist=11.2;
  const snowIntro=[
    ['我','初雪那天，我刷了好多次手机。好想看瑶瑶拍雪啊。'],
    ['我','一直没等到。那时候我还偷偷想过，她是不是没那么在意我们呀？'],
    ['电子相框','收藏夹里还有一段十二秒的录像，是她拍给七仔看的雪。'],
    ['我','咦？这天……已经是第二次下雪了。']
  ];
  const snowNotes=[
    '碰！……等一下，你的手怎么都冻紫了呀。',
    '那天我光顾着等，还以为她没想起我们。',
    '可雪一下，她就跑出去拍给我们看了。不为补什么，就是想分享给我们。',
    '看到好看的东西，她第一个想到的是七仔。我不用再一次次去猜了。',
    '瑶瑶，雪我收到啦。快把手揣回兜里！'
  ];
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
    const pair=id==='ten-seconds',gift=id==='heart',snow=id==='snow',solo=gift||snow;
    if(!solo){canvas.width=720;canvas.height=520;}
    const video=document.createElement('video');
    const wasPlaying=!audio.paused;
    audio.pause();
    let ended=false,phase='first',frame,stopFans,wave=-1;
    const finish=continueLabel||'返回放映室';
    list.hidden=true;screening.hidden=false;
    dialog.dataset.clip=id;
    const creditLine=$('#cinema-credit');
    creditLine.hidden=!credit;creditLine.textContent=credit;
    fans.disabled=solo;fans.setAttribute('aria-label',solo?'七仔的表情':'挥一挥应援棒');
    video.preload='metadata';video.controls=true;video.playsInline=true;
    video.setAttribute('aria-label',heading);
    let touch,noteIndex=0;
    if(snow){
      const wrapper=document.createElement('div');
      wrapper.id='snow-frame';
      touch=document.createElement('button');
      touch.id='snow-touch';touch.type='button';touch.hidden=true;
      touch.setAttribute('aria-label','点她伸出的手碰拳');
      touch.onclick=bump;
      wrapper.append(video,touch);screen.replaceChildren(wrapper);
    }else screen.replaceChildren(video);
    function say(who,words,mood=0){
      const line=$('#cinema-line');
      if(line.textContent===words)return;
      $('#cinema-speaker').textContent=who;line.textContent=words;
      if(solo)Visitor.draw(canvas,mood);
    }
    function cheer(n){
      if(solo||n===wave)return;
      stopFans?.();wave=n;
      stopFans=playCheer(canvas,avatar,{pair,lit:true,wave:n,guest:false});
    }
    fans.onclick=()=>cheer(wave===1?2:1);
    function buttons(label,click,other='',second=null){
      primary.hidden=!label;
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
    function bump(){
      if(phase!=='fist')return;
      phase='bumped';touch.disabled=true;primary.focus({preventScroll:true});
      say('我',snowNotes[0],1);play();
    }
    function snowPage(){
      say('我',snowNotes[noteIndex],[1,3,0,0,2][noteIndex]);
      if(noteIndex<snowNotes.length-1)buttons('下一句　›',()=>{noteIndex++;snowPage();});
      else buttons('回她一颗心',()=>{stop();done('heart');},'再看一遍',()=>start('first',0));
    }
    function prompt(){
      if(id==='ai-ni'){
        buttons(phase==='end'?finish:'',leave,'挥一挥',fans.onclick);
        return;
      }
      if(phase==='fist')buttons('和瑶瑶碰个拳',bump);
      else if(phase==='snow-note')snowPage();
      else if(phase==='question')buttons('当然满意！',answer);
      else if(phase==='smile')buttons('倒回去 10 秒',rewind,'从头看',()=>start('all',0));
      else if(phase==='together')buttons('从头看　▶',()=>start('all',0),'再倒十秒',rewind);
      else if(phase==='end'&&gift)buttons('回她一颗心',reply,'再看一遍',()=>start('first',0));
      else if(phase==='end'||phase==='reply')finishButtons();
      else {
        const toggle=()=>video.paused?play():video.pause();
        buttons(video.paused?'继续播放':'暂停',toggle,pair&&phase!=='all'?'从头看':solo?'':'挥一挥',
          pair&&phase!=='all'?()=>start('all',0):fans.onclick);
      }
    }
    function start(next,time){
      phase=solo?'first':next;
      if(snow){touch.hidden=true;touch.disabled=false;noteIndex=0;}
      video.controls=true;heart.hidden=true;
      video.currentTime=time;
      if(next==='first')say('我',intro,avatar);
      else if(next==='rewind')say('访客','哎，倒多了。');
      else if(pair)say('我','以前看到这儿，我一转头，旁边只有一只兔子。今天有你啦。');
      play();
    }
    async function play(){
      video.controls=phase!=='bumped';
      try{
        await video.play();
      }catch(error){
        if(ended||video.error||error.name==='AbortError')return;
        // A shared link may open before the browser permits playback with sound.
        if(error.name==='NotAllowedError'&&!video.muted){
          video.muted=true;
          return play();
        }
        video.controls=true;
        if(id!=='ai-ni')buttons('继续播放',play);
      }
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
      if(ended||video.seeking||phase==='error')return;
      if(snow&&phase==='first'){
        if(t>=fist){
          hold('fist',fist);touch.hidden=false;
          say('我','她把拳头伸过来啦。点一下，跟她碰个拳！',1);
        }else if(!continueLabel){
          // A direct replay includes the context normally shown by the photo frame.
          const line=t<3.6?0:t<8?1:3;
          say(...snowIntro[line],line===1?3:avatar);
        }else say('我',t<3?intro:'这是瑶瑶拍给七仔看的雪。',avatar);
      }else if(gift){
        moveHeart(t);
        if(phase==='reply'||phase==='end')return;
        if(t<3)say('我',intro,avatar);
        else if(t<6.45)say('我','咦，她手里那张卡片，是个飞吻？',1);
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
            say('访客','就是这里！她刚刚是不是朝这边笑了？快，倒回去十秒！');
          }else{
            hold('together',smile);say('两个人','……要不，从头看吧？');
          }
        }else if(phase==='first'){
          if(t<21)say('我',intro,avatar);
          else say('访客','嘘……就快到她转身的地方啦。');
        }else if(phase==='rewind'&&t>=18.9)say('我','没事没事，这里也好看。');
        else if(phase==='all'&&t>23.25)say('两个人','快看快看，这次要一起笑！');
      }else if(phase==='first'){
        say('我',t<4?intro:'瑶瑶！这次，我也要跟着台下一起挥。');
      }
    }
    function tick(){
      sync();
      if(!ended&&!video.paused)frame=requestAnimationFrame(tick);
    }
    video.onplay=()=>{
      if(ended)return;
      if(phase==='end'||phase==='reply')phase=gift?'first':'all';
      audio.pause();prompt();cheer(1);
      cancelAnimationFrame(frame);
      if(solo||pair)tick();
    };
    video.onpause=()=>{
      cancelAnimationFrame(frame);
      if(!ended&&phase!=='error')prompt();
    };
    video.onseeked=sync;
    if(id==='ai-ni')video.ontimeupdate=sync;
    video.onended=()=>{
      if(ended)return;
      if(snow){
        if(phase==='first'){sync();return;}
        if(phase==='fist')return;
        phase='snow-note';touch.hidden=true;video.controls=false;snowPage();return;
      }
      phase='end';video.controls=id==='ai-ni';
      if(gift){moveHeart(video.duration);say('我','我终于知道，为什么每看一遍，都想点一下红心了。',0);}
      else if(pair)say('104光年','进度条又走到了头。这一次，旁边也有人在笑。');
      else say('我','曲子停了，脚尖还在打着拍子。琴凳下好像藏着什么。');
      cheer(2);prompt();
    };
    function load(){
      buttons('',null);
      video.src=asset('assets/story/'+id+'.mp4');
      // Start in the same gesture that opened the film. Avoid autoplay on
      // the element itself so that the timed interactive pauses stay paused.
      start('first',pair?18:0);
    }
    video.onerror=()=>{
      if(ended)return;
      phase='error';heart.hidden=true;if(snow)touch.hidden=true;
      say('放映室','视频加载失败。可以重试，或先继续故事。',3);
      buttons('重新加载',load,finish,leave);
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
  }
  return {has,stop,menu,open,snowIntro};
})();
