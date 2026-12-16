'use strict';
const Warm=(()=>{
  const {$,$$,asset}=Site;
  const round=$('#warm-round'),photo=$('#warm-photo'),pig=$('#warm-pig'),gift=$('#warm-gift');
  const videos=$$('video',round),bonus=videos[2];
  const pat=$('#warm-pat'),replay=$('#warm-replay'),note=$('#warm-note'),hearts=$('#warm-hearts');
  const notes=[
    '点一下，让瑶瑶给你摸摸头。',
    '不气不气，先摸摸头。',
    '这回换我来哄你啦。',
    '气鼓鼓的，也很可爱呀。',
    '今天辛苦啦，歇一会儿吧。',
    '还有一点点生气吗？',
    '再摸一下，有个小惊喜！',
    '咦，谁跑出来啦？'
  ];
  const goal=notes.length-1;
  for(let i=1;i<goal;i++)hearts.append(hearts.firstElementChild.cloneNode(true));
  Visitor.draw($('canvas',gift),2);
  let count=0,current=null;

  function progress(n){
    count=n;
    [...hearts.children].forEach((heart,i)=>heart.classList.toggle('filled',i<n));
    $('#warm-count').textContent=n+' / '+goal;
    note.textContent=notes[n];
  }
  function show(clip){
    photo.hidden=clip===bonus||!clip;
    pig.hidden=clip!==bonus;
    gift.hidden=!!clip;
    for(const video of videos)video.hidden=video!==clip;
  }
  function action(label,busy=false){
    pat.textContent=label;
    pat.setAttribute('aria-disabled',String(busy));
  }
  function failed(clip){
    if(current!==clip)return;
    current=null;
    pig.classList.remove('running');
    note.textContent='刚才没能播放，点一下再试试。';
    action(clip===bonus?'播放彩蛋':'重新摸摸头');
  }
  function play(clip){
    current=clip;
    replay.hidden=true;
    show(clip);
    if(clip.error)clip.load();
    action(clip===bonus?'快看猪猪！':'摸摸头…',true);
    clip.play().catch(()=>{
      if(pat.getAttribute('aria-disabled')==='true')failed(clip);
    });
  }
  function start(){
    if(pat.getAttribute('aria-disabled')==='true')return;
    if(current){play(current);return;}
    if(!gift.hidden)progress(0);
    note.textContent=count?notes[count]:'来，头靠过来一点。';
    play(count===goal?bonus:videos[count%2]);
  }
  pat.onclick=start;
  pat.onkeydown=e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();};
  replay.onclick=()=>{
    pat.focus({preventScroll:true});
    note.textContent=notes[goal];
    play(bonus);
  };
  // Only a completed pat earns a heart. A double tap, failed playback or
  // leaving the arcade mid-clip cannot advance the sequence.
  for(const clip of videos){
    clip.onerror=()=>failed(clip);
    clip.onended=()=>{
      if(current!==clip)return;
      current=null;
      action('我生气了');
      if(clip===bonus){
        pig.classList.remove('running');
        show(null);
        note.textContent='猪猪把坏心情带跑啦！';
        replay.hidden=false;
      }else{
        progress(count+1);
        if(count===goal)play(bonus);
      }
    };
  }
  bonus.onplaying=()=>{
    pig.style.animationDuration=bonus.duration+'s';
    pig.classList.add('running');
    pig.style.animationPlayState='running';
  };
  bonus.onwaiting=bonus.onpause=()=>{pig.style.animationPlayState='paused';};
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden||!current||current.ended)return;
    current.pause();
    action(current===bonus?'继续看彩蛋':'继续摸摸头');
  });
  function enter(){
    $('#audio').pause();
    if(!videos[0].src){
      videos[0].poster=$('.warm-icon img').src;
      for(const [i,name] of ['table','crown','pig'].entries()){
        videos[i].muted=true;
        videos[i].preload='auto';
        videos[i].src=asset('assets/room/warm-'+name+'.mp4');
      }
    }
    progress(0);
    show(videos[0]);
    round.hidden=false;
    replay.hidden=true;
    action('我生气了');
    pat.focus({preventScroll:true});
  }
  function leave(){
    current=null;
    round.hidden=true;
    pig.classList.remove('running');
    for(const clip of videos){
      clip.pause();
      if(clip.currentTime)clip.currentTime=0;
    }
  }
  return {enter,leave};
})();
