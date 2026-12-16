'use strict';
const Bath=(()=>{
  const {$,$$,asset,storage,reduced}=Site;
  const round=$('#bath-round'), board=$('#bath-board'), art=$('svg',board);
  const audio=$('#bath-audio'),sound=$('#bath-sound'),music=$('#audio');
  const gift=$('#bath-gift'),photo=$('#bath-photo'),finish=$('#bath-finish');
  const steps=$$('#bath-steps button'),progress=$('#bath-progress'),hint=$('#bath-hint');
  const use=(id,x=0,y=0,s=1)=>`<use href="#hu-${id}" transform="translate(${x} ${y}) scale(${s})"/>`;
  const mirror=draw=>[1,-1].map(s=>`<g transform="scale(${s} 1)">${draw(s)}</g>`).join('');
  // All positions use the same bath coordinates as the pointer and the foam.
  const tufts=[[123,197],[153,209],[182,198],[218,205],[246,195],[138,229],
    [174,233],[209,228],[239,232],[126,110],[180,83],[231,109]];
  art.innerHTML=`
  <defs>
    <linearGradient id="hu-tile" x2="0" y2="100%"><stop stop-color="#b9ece1"/><stop offset="1" stop-color="#89cdc8"/></linearGradient>
    <pattern id="hu-wall" width="46" height="46" patternUnits="userSpaceOnUse">
      <rect width="46" height="46" fill="#ecfff5"/><rect x="1" y="1" width="44" height="44" rx="4" fill="url(#hu-tile)"/>
      <path d="M5 10Q5 5 10 5H21" fill="none" stroke="#fff" opacity=".55" stroke-width="2"/>
    </pattern>
    <radialGradient id="hu-fur" cx=".49" cy=".7" r=".7">
      <stop stop-color="#fffdf5"/><stop offset=".62" stop-color="#fff9ed"/><stop offset=".9" stop-color="#dad8d4"/><stop offset="1" stop-color="#c1c1c0"/>
    </radialGradient>
    <linearGradient id="hu-iris" x2="0" y2="1"><stop stop-color="#49566d"/><stop offset="1" stop-color="#92d7ea"/></linearGradient>
    <linearGradient id="hu-pink" x2="0" y2="1"><stop stop-color="#ff988b"/><stop offset="1" stop-color="#ffcbaf"/></linearGradient>
    <radialGradient id="hu-glass" cx=".4" cy=".32" r=".7"><stop stop-color="#eeffff" stop-opacity=".15"/><stop offset=".75" stop-color="#dbfcff" stop-opacity=".5"/><stop offset=".92" stop-color="#ffe4fa"/><stop offset="1" stop-color="#a4e5ef"/></radialGradient>
    <g id="hu-bubble"><circle r="12" fill="url(#hu-glass)" stroke="#fff" stroke-width="1.4"/><path d="M-8 -2Q-8 -7 -3 -8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="6" cy="5" r="2" fill="#fff"/></g>
    <path id="hu-glint" d="M0 -11Q1 -1 8 0Q1 1 0 11Q-2 1 -8 0Q-1 -1 0 -11" fill="#fff9b7" stroke="white" stroke-width="1.8"/>
    <path id="hu-heart" d="M0 9C-24 -6 -6 -16 0 -7C6 -16 24 -6 0 9" fill="#ff7891" stroke="#fff5ec" stroke-width="2"/>
    <g id="hu-foam">
      <path d="M-21 7C-33 1 -24 -15 -15 -10C-14 -25 9 -26 11 -13C24 -20 32 -1 20 4Q22 13 9 11Q-1 20 -10 12Q-21 16 -21 7" fill="#d2f3ff" stroke="#78b8cf" stroke-width="1.7"/>
      <path d="M-20 5C-29 -2 -22 -12 -13 -8C-13 -23 7 -24 10 -10C23 -17 29 -2 17 2Q12 7 6 4Q-4 14 -11 6Z" fill="white"/>
      ${use('bubble',15,-9,.45)}
    </g>
    <g id="hu-drop"><path d="M0 -11C-22 16 21 16 0 -11Z" fill="#8bd6ef" stroke="#5098bf" stroke-width="1.6"/><ellipse cx="-2.5" cy="1" rx="1.6" ry="3" fill="white"/></g>
    <g id="hu-sponge" stroke="#98512f" stroke-linejoin="round" stroke-width="2.8" transform="rotate(-18)">
      <path d="M-27 4V-8H27V8Q26 23 14 21Q0 16 -14 21Q-28 22 -27 4" fill="#f3a448"/>
      <path d="M-27 -6Q-27 -24 -11 -19Q0 -15 12 -19Q28 -23 27 -6Q28 11 13 10Q0 5 -12 10Q-28 12 -27 -6" fill="#ffdf72"/>
      <path d="M-22 -8Q-21 -18 -11 -14" stroke="#fff9cc" stroke-linecap="round" fill="none" stroke-width="4"/>
      <g fill="#e99f44" stroke="none"><circle cx="-14" r="3"/><circle cx="10" cy="-9" r="3.6"/><circle cx="18" cy="1" r="2.6"/><circle cx="-3" cy="-6" r="2"/></g>
      ${use('foam',14,-17,.54)}
    </g>
    <g id="hu-shower" stroke="#445a75" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-12 -14Q1 -34 12 -15L30 12Q34 22 22 22L5 -6Q1 -13 -3 -8" fill="#acdce8"/>
      <path d="M-26 -21Q-9 -34 1 -10L-28 -4Z" fill="#91d8ea"/><rect x="-32" y="-10" width="38" height="9" rx="4" fill="#ecfeff" transform="rotate(-12 -13 -6)"/>
      <path d="M-23 4L-26 13M-13 3V16M-4 1L0 11M-25 20V23M-13 24V28M3 19V22" stroke="#3996c7" stroke-width="4"/>
    </g>
    <g id="hu-towel" stroke="#97475b" stroke-width="2.8" transform="rotate(12)">
      <rect x="-26" y="-22" width="52" height="47" rx="10" fill="#f98597"/><rect x="-26" y="-22" width="52" height="38" rx="8" fill="#ffbac1"/>
      <path d="M-24 6H24M-24 11H24" stroke="white" stroke-width="2.5"/>
      ${use('heart',0,-7,.75)}
    </g>
    <g id="hu-head" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-66 -23Q-83 -83 -66 -77Q-44 -74 -26 -56Q1 -65 30 -55Q54 -77 69 -77Q80 -72 67 -24Q84 -6 80 13L86 16L78 21L83 24Q65 62 0 61Q-65 62 -83 24L-78 20L-86 15L-80 11Q-84 -4 -66 -23Z" fill="url(#hu-fur)" stroke="#604e4a" stroke-width="3.5"/>
      ${mirror(()=>`
        <path d="M40 -49Q59 -66 66 -66L61 -34Q52 -45 40 -49" fill="#f6aca5" stroke="#9e8179" stroke-width="2"/>
        <path d="M50 -47L61 -52L58 -45L66 -42L60 -39" fill="#fff6e8"/>
        <path d="M70 -16L54 -13Q68 -8 74 -11M77 2L58 5L76 9" fill="#bab7b3"/>
        <path d="M20 -51L15 -30Q28 -37 32 -48" fill="#b9b6b5"/>
        <path d="M28 -23Q37 -27 42 -23" stroke="#a3938b" fill="none" stroke-width="3"/>
        <ellipse cx="52" cy="22" rx="15" ry="7" fill="#ffb8ad" opacity=".65"/>
        <path d="M52 17L91 12M54 23L95 26M52 29L84 41" fill="none" stroke="#8a7365" stroke-width="1.8"/>`)}
      <path d="M-8 -55L0 -29L9 -55M-19 -58L-12 -68L-3 -61L7 -68L13 -59" fill="#b7b7b6"/>
      <ellipse cx="0" cy="28" rx="35" ry="24" fill="#fffdf9"/>
      <path d="M-12 25Q-8 39 0 49Q8 44 12 25" fill="#f98895" stroke="#604242" stroke-width="2.4" class="hu-grin"/>
      <path d="M-15 24Q-8 34 0 23Q8 34 15 24M0 23V19" fill="#fffdf9" stroke="#62413e" stroke-width="3"/>
      <path d="M-7 15Q0 12 7 15Q6 20 0 21Q-6 20 -7 15Z" fill="#ed8985" stroke="#794e49" stroke-width="2.3"/>
      ${[-34,34].map(x=>`<g transform="translate(${x},2)">
        <g class="hu-eye">
          <circle r="19.4" fill="url(#hu-iris)" stroke="#46393c" stroke-width="3.2"/>
          <g class="hu-pupil"><circle cy="-2" r="15.7" fill="#332d35"/><circle cx="-5.5" cy="-9" r="5.6" fill="white"/><circle cx="8" cy="4" r="2.9" fill="white"/></g>
          <path d="M-7 14L-5 12M0 15V13M7 14L5 12" stroke="white" stroke-width="1.7"/>
        </g><path class="hu-wink" d="M-15 4Q0 -10 15 4" fill="none" stroke="#473332" stroke-width="4.5"/>
      </g>`).join('')}
    </g>
    <g id="hu-portrait">${use('head',180,138,.93)}${use('foam',176,81,1.1)}${use('bubble',238,176,.85)}</g>
  </defs>
  <rect width="360" height="330" fill="url(#hu-wall)"/>
  <rect y="257" width="360" height="73" fill="#fbe4bc"/>
  <path d="M0 257H360M0 298H360M58 257L6 330M300 257L354 330M179 257V330" stroke="#dcac88" stroke-width="2"/>
  <g stroke="#98684c" stroke-width="2.4" stroke-linejoin="round">
    <rect x="-20" y="-25" width="128" height="125" rx="8" fill="#f5ba84"/>
    <rect x="-20" y="-20" width="119" height="109" rx="4" fill="#a3e4fa"/>
    <circle cx="27" cy="27" r="15" fill="#ffef9a" stroke="white" stroke-width="3"/>
    <path d="M0 55Q17 44 24 61Q48 53 53 76Q62 39 80 46Q84 31 98 32V88H0" fill="#fffdf5" stroke="none"/>
    <path d="M64 0V89M0 48H98" stroke="#ffc98d" stroke-width="7"/>
    <rect x="-10" y="92" width="128" height="10" rx="4" fill="#ffdaa3"/>
    <path d="M24 70Q-10 34 8 40Q28 43 23 62Q19 27 33 32Q46 37 29 62Q45 40 51 49Q57 63 24 70" fill="#619d63" stroke="#476949"/>
    <path d="M8 67H44L40 88Q26 94 13 88Z" fill="#ee9574"/><rect x="5" y="64" width="42" height="7" rx="3" fill="#ffb28d"/>
    <rect x="265" y="105" width="112" height="10" rx="4" fill="#eab884"/>
    <path d="M283 70V55H296V59H276" fill="none" stroke="#54615b" stroke-width="5"/>
    <rect x="268" y="68" width="30" height="36" rx="8" fill="#ffafb1"/><rect x="275" y="62" width="16" height="7" rx="2" fill="#fff3c4"/>
    ${use('heart',283,86,.67)}
    <rect x="303" y="87" width="51" height="17" rx="8" fill="#fffbd7"/>
    <rect x="309" y="71" width="48" height="16" rx="8" fill="#ffcf73"/>
    <path d="M315 78H355M311 96H352" stroke="white" stroke-width="3"/>
  </g>
  <path d="M0 1H90L266 256H138Z" fill="#fffec7" opacity=".19"/>
  <ellipse cx="180" cy="305" rx="148" ry="15" fill="#ce8764" opacity=".32"/>
  ${mirrorBathFeet()}
  <ellipse cx="180" cy="239" rx="154" ry="27" fill="#fff9df" stroke="#8d513e" stroke-width="3"/>
  <ellipse cx="180" cy="238" rx="145" ry="20" fill="#78d3e2" stroke="#609baa" stroke-width="2"/>
  <g id="hu-tail" fill="none" stroke-linecap="round">
    <path d="M237 233Q318 229 302 173Q294 151 312 153" stroke="#67544a" stroke-width="35"/>
    <path d="M237 233Q318 229 302 173Q294 151 312 153" stroke="#f6f1e7" stroke-width="29"/>
    <path d="M274 211L285 233M287 196L312 205M288 172L314 168" stroke="#b6b5b4" stroke-width="11" stroke-linecap="butt"/>
  </g>
  <g id="hu-cat">
    <path d="M99 243Q84 191 134 165H226Q276 193 261 243Z" stroke="#604e4a" stroke-width="3.5" fill="url(#hu-fur)"/>
    <path d="M127 182Q180 212 233 182L222 218L214 215L210 229L200 224L180 244L157 222L149 229L140 214L135 219Z" fill="#fffcf3"/>
    <g id="hu-face">${use('head',180,132)}</g>
  </g>
  <g id="hu-spots">${tufts.map(([x,y],i)=>`<g transform="translate(${x} ${y})">${use('foam',0,0,i===10?1.23:.86)}${use('drop',0,2,.8)}</g>`).join('')}</g>
  <g stroke="#854734" stroke-width="3">
    <path d="M35 249Q41 300 88 303Q180 317 272 303Q319 300 325 249Z" fill="url(#hu-pink)"/>
    <path d="M53 264Q61 287 79 290" stroke="#ffe0bf" stroke-linecap="round" fill="none" stroke-width="6"/>
    <path d="M35 231Q180 255 325 231C344 228 345 248 327 252Q180 280 33 252C15 249 16 228 35 231Z" fill="#fff9ec"/>
    ${use('heart',180,286,1.3)}
  </g>
  ${[121,239].map(x=>`<g transform="translate(${x} 241)" stroke="#71584e" stroke-linecap="round">
    <path d="M-21 1C-21 -31 21 -31 21 1Q20 14 0 11Q-19 14 -21 1Z" stroke-width="3" fill="#fffaf0"/>
    <path d="M-7 10V3M7 10V3" stroke-width="2.4"/>
  </g>`).join('')}
  <g id="hu-duck" stroke="#a75b2b" stroke-linejoin="round" stroke-width="2.6">
    <path d="M76 220C95 195 56 184 51 208Q49 220 36 210Q32 239 62 239Q89 241 76 220" fill="#ffdd4f"/>
    <path d="M77 208Q97 208 81 216L75 214" fill="#ff8f3b"/>
    <circle cx="70" cy="205" r="2" fill="#49333a"/><path d="M46 221Q46 232 58 229" fill="#ffae30" stroke-width="2"/>
  </g>
  ${use('foam',89,239,.58)}${use('foam',276,243,.74)}
  <g class="hu-float">${use('bubble',60,150,1.12)}${use('bubble',80,122,.53)}${use('bubble',311,129,.67)}${use('bubble',41,175,.42)}</g>
  ${use('glint',111,31,.85)}${use('glint',276,148,.65)}${use('glint',157,41,.52)}
  <g id="hu-clean">
    ${use('heart',138,42,.9)}${use('heart',196,25,1.24)}${use('heart',226,42,.7)}
    ${use('glint',74,119,1.3)}${use('glint',284,188,1.3)}
    <path d="M92 166Q99 218 182 218Q264 219 268 165Q252 192 179 196Q113 193 92 166" fill="#f88996" stroke="#a44955" stroke-width="2"/>
    <circle cx="180" cy="211" r="13" fill="#ffda59" stroke="#a45733" stroke-width="2.5"/><path d="M173 211H187M180 211V222" stroke="#a45733" stroke-width="3"/>
  </g>
  <g id="hu-tool">${use('sponge')}${use('shower',15,-28)}${use('towel')}</g>
  <g id="hu-fx"></g>`;

  function mirrorBathFeet(){
    return [65,267].map(x=>`<rect x="${x}" y="286" width="28" height="25" rx="10" fill="#df8366" stroke="#854734" stroke-width="3"/>`).join('');
  }

  const spots=$$('#hu-spots>g'),tool=$('#hu-tool'),fx=$('#hu-fx');
  const tasks=['用海绵在小呼身上来回搓一搓','滑动花洒，冲掉小呼身上的泡泡','拿毛巾来回擦，把小呼擦蓬松'];
  const names=['搓泡泡','冲干净','擦蓬松'];
  const total=spots.length;
  let stage,count,drag,rest,openGift,wasPlaying=false;
  let muted=storage.read('bath.muted',false);
  function soundLabel(){
    const playing=!audio.paused;
    sound.textContent=playing?'原声 · 开':'原声 · 关';
    sound.setAttribute('aria-pressed',String(playing));
    sound.title=playing?'关闭洗澡原声':'播放洗澡原声';
  }
  function listen(){
    if(muted||!audio.paused||round.hidden||document.hidden)return;
    if(!audio.src)audio.src=asset('assets/room/xiaohu.m4a')+(window.offlineAsset?'':'?v=2');
    if(audio.error)audio.load();
    audio.play().catch(soundLabel);
  }
  audio.onplay=audio.onpause=soundLabel;
  sound.onclick=()=>{
    muted=!audio.paused;
    storage.save('bath.muted',muted);
    if(muted)audio.pause();else listen();
    soundLabel();
  };
  function render(){
    const done=stage===3;
    round.dataset.step=stage;
    steps.forEach((s,i)=>{
      s.disabled=stage!==i;
      s.classList.toggle('finished',stage>i);
      if(stage===i)s.setAttribute('aria-current','step');else s.removeAttribute('aria-current');
    });
    [...tool.children].forEach((el,i)=>el.style.display=stage===i?'':'none');
    for(const spot of spots){
      const changed=spot.classList.contains('changed');
      const state=stage+Number(changed);
      spot.children[0].style.display=state===1?'':'none';
      spot.children[1].style.display=state===2?'':'none';
    }
    progress.max=total;
    progress.value=done?total:count;
    progress.setAttribute('aria-label',done?'洗好啦':names[stage]+'进度');
    $('#bath-track b').textContent=done?'完成':count+' / '+total;
    board.setAttribute('aria-label',done?'查看小呼照片':'给小呼'+names[stage]+'，滑动或点按');
    if(!count)hint.textContent=done?'香喷喷的小呼，送你一张洗澡照！':tasks[stage]+'，也可以点按。';
    finish.hidden=!done;
    $('#bath-track').hidden=done;
  }
  function release(){
    if(drag&&board.hasPointerCapture(drag.id))board.releasePointerCapture(drag.id);
    drag=null;
    board.classList.remove('rubbing');
    tool.setAttribute('transform','translate(293 278) rotate(-8)');
    $('#hu-face').removeAttribute('transform');
  }
  function showPhoto(on){
    clearTimeout(openGift);openGift=null;
    gift.hidden=!on;
    photo.textContent=on?'收起照片':'看小呼照片';
    if(stage===3)board.setAttribute('aria-label',on?'收起小呼照片':'查看小呼照片');
  }
  function reset(){
    clearTimeout(openGift);clearTimeout(rest);release();
    fx.replaceChildren();
    stage=count=0;
    for(const spot of spots)spot.classList.remove('changed');
    showPhoto(false);render();
    board.focus({preventScroll:true});
  }
  function float(x,y){
    if(reduced.matches)return;
    const node=document.createElementNS(art.namespaceURI,'g');
    node.innerHTML=use(['bubble','drop','glint'][stage],x,y,.9);
    fx.append(node);
    const dx=Math.random()*54-27;
    const dy=stage===1?52:-63;
    const anim=node.animate([{opacity:1,transform:'translate(0,0)'},{opacity:0,transform:`translate(${dx}px,${dy}px)`}],{duration:570,easing:'ease-out'});
    anim.onfinish=()=>node.remove();
  }
  function stroke(x,y){
    if(stage===3)return;
    let nearest=-1,distance=Infinity;
    tufts.forEach(([a,b],i)=>{
      if(spots[i].classList.contains('changed'))return;
      const d=(x-a)**2+(y-b)**2;
      if(d<distance){nearest=i;distance=d;}
    });
    spots[nearest].classList.add('changed');
    float(x,y);
    count++;
    if(count===total){
      release();
      count=0;stage++;
      for(const spot of spots)spot.classList.remove('changed');
      if(stage===3)openGift=setTimeout(()=>showPhoto(true),1500);
    }
    render();
  }
  function interact(e,first){
    const bounds=art.getBoundingClientRect();
    const x=(e.clientX-bounds.left)*360/bounds.width,y=(e.clientY-bounds.top)*330/bounds.height;
    if(x<67||x>293||y<45||y>263){drag.last=null;return;}
    board.classList.add('rubbing');
    if(!reduced.matches){
      tool.setAttribute('transform',`translate(${x} ${y}) rotate(${(x-180)/9})`);
      $('#hu-face').setAttribute('transform',`rotate(${(x-180)/21} 180 176)`);
    }
    // Count distance in scene units, independently of refresh rate and screen size.
    if(drag.last)drag.travel+=Math.hypot(x-drag.last.x,y-drag.last.y);
    else if(first||!drag.started)drag.travel=48;
    drag.started=true;drag.last={x,y};
    while(drag&&drag.travel>=48){
      drag.travel-=48;
      stroke(x,y);
    }
  }
  board.onpointerdown=e=>{
    if(drag||e.button!==0||stage===3)return;
    listen();clearTimeout(rest);release();
    drag={id:e.pointerId,travel:0};
    board.setPointerCapture(e.pointerId);
    interact(e,true);
  };
  board.onpointermove=e=>{if(drag?.id===e.pointerId)interact(e,false);};
  board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
    if(drag?.id===e.pointerId){
      drag=null;rest=setTimeout(release,140);
    }
  };
  for(const step of steps)step.onclick=()=>{
    if(drag||stage===3)return;
    const [x,y]=tufts[spots.findIndex(s=>!s.classList.contains('changed'))];
    listen();clearTimeout(rest);
    board.classList.add('rubbing');
    tool.setAttribute('transform','translate('+x+' '+y+')');
    stroke(x,y);
    rest=setTimeout(release,260);
    if(step.disabled)board.focus({preventScroll:true});
  };
  board.onclick=e=>{
    if(stage===3){
      // A click can follow the final pointer stroke. Keep the reward visible.
      if(e.detail===0||!openGift||!gift.hidden){showPhoto(gift.hidden);}
    }else if(!e.detail&&!drag)steps[stage].click();
  };
  photo.onclick=()=>{showPhoto(gift.hidden);};
  $('#bath-again').onclick=()=>{reset();audio.currentTime=0;listen();};
  document.addEventListener('visibilitychange',()=>{
    if(round.hidden)return;
    if(document.hidden){clearTimeout(rest);release();audio.pause();}
    else listen();
  });
  function enter(){
    wasPlaying=!music.paused;
    music.pause();round.hidden=false;
    reset();soundLabel();listen();
  }
  function leave(){
    clearTimeout(rest);clearTimeout(openGift);release();
    round.hidden=true;audio.pause();
    if(audio.currentTime)audio.currentTime=0;
    if(wasPlaying&&!document.hidden)music.play().catch(()=>{});
    wasPlaying=false;
  }
  return {enter,leave};
})();
