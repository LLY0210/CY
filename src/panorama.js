'use strict';
// A single, native, horizontally scrollable strip stays usable without animation.
Site.panorama = function (root, key, stages=[], openStage) {
  const { $, $$, asset, media, reduced, icon, escape } = Site;
  const strip = $('.strip',root);
  const title = key==='roles'?'角色长卷':'舞台长卷';
  const height = key==='roles'?272:976;
  const width = key==='roles'?5152:16369;
  const band = document.createElement('div');
  band.className='band';
  band.innerHTML='<img class="long-image" src="'+asset(media[key])+'" alt="'+title+'" width="'+width+
    '" height="'+height+'" draggable="false" loading="lazy" decoding="async">';
  stages.forEach((it,i)=>{
    const [x,y,w,h]=it.spot.split(',').map(Number);
    const spot=document.createElement('button');
    spot.className='stage-spot';
    // The accessible song list follows the moving image.
    spot.tabIndex=-1;
    spot.dataset.stage=i;
    spot.setAttribute('aria-label',it.title+(it.gifs?'，查看高光动图':'，查看舞台写真'));
    spot.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;';
    spot.innerHTML='<span class="over-icon">'+icon(it.gifs?'play':'expand')+'</span>';
    band.append(spot);
  });
  const repeat = band.cloneNode(true);
  repeat.setAttribute('aria-hidden','true');
  strip.append(band,repeat);
  const buttons = $('.strip-tools',root);
  buttons.innerHTML = '<button class="tool go-left" aria-label="向左看'+title+'">'+icon('left')+'</button>'+
    '<button class="tool toggle"></button>'+
    '<button class="tool go-right" aria-label="向右看'+title+'">'+icon('right')+'</button>';
  const toggle = $('.toggle',buttons);

  let running=!reduced.matches, inView=false, hover=false, touching=false, holding=false, resume=0;
  let loop=0, position=0, last=0, cycle=0, dragging=false;
  const active = () => running && inView && !hover && !touching && !holding && !document.hidden &&
    !document.querySelector('dialog[open]');
  function tick(now) {
    loop=0;
    if (!active()) { last=0; return; }
    if (now>resume && cycle>0) {
      if (!last || Math.abs(strip.scrollLeft - position)>1) position=strip.scrollLeft;
      const delta=last?Math.min(now-last,50):0;
      position=(position+delta*.085)%cycle;
      strip.scrollLeft=position;
    }
    last=now;
    loop=requestAnimationFrame(tick);
  }
  function sync() {
    if (active() && !loop) loop=requestAnimationFrame(tick);
    else if (!active() && loop) { cancelAnimationFrame(loop); loop=last=0; }
  }
  function display() {
    toggle.innerHTML=icon(running?'pause':'play');
    toggle.setAttribute('aria-label',(running?'暂停':'播放')+title);
    toggle.setAttribute('aria-pressed',String(running));
    sync();
  }
  toggle.onclick=()=>{ running=!running; resume=0; display(); };
  reduced.addEventListener('change',()=>{running=!reduced.matches;display();});
  const visibility = new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();});
  visibility.observe(root);
  new ResizeObserver(()=>{
    const next=band.getBoundingClientRect().width;
    if (cycle && next) strip.scrollLeft=strip.scrollLeft/ cycle * next;
    cycle=next;
  }).observe(band);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  strip.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse') {hover=true;sync();} });
  strip.addEventListener('pointerleave',()=>{hover=false;sync();});
  strip.addEventListener('touchstart',()=>{touching=true;sync();},{passive:true});
  for (const type of ['touchend','touchcancel']) strip.addEventListener(type,()=>{
    resume=performance.now()+2400; touching=false; sync();
  },{passive:true});
  const wrap = x => cycle ? (x%cycle+cycle)%cycle : 0;
  function move(direction) {
    if (!cycle) return;
    resume=performance.now()+2400;
    const distance = Math.min(strip.clientWidth*.76,cycle/3)*direction;
    const current=wrap(strip.scrollLeft);
    const from = current+distance<0 ? current+cycle : current;
    strip.scrollLeft=from;
    strip.scrollTo({left:from+distance,behavior:reduced.matches?'auto':'smooth'});
  }
  $('.go-left',buttons).onclick=()=>move(-1);
  $('.go-right',buttons).onclick=()=>move(1);
  strip.addEventListener('keydown',e=>{
    if (['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault();move(e.key==='ArrowRight'?1:-1); }
    if (e.key===' ' && e.target===strip) { e.preventDefault();toggle.click(); }
  });

  // Keep the native touch pan. Mouse drags cross the seam without a jump.
  let startX, startScroll;
  strip.addEventListener('pointerdown',e=>{
    dragging=false;
    if (e.button!==0 || e.pointerType!=='mouse') return;
    startX=e.clientX; startScroll=strip.scrollLeft;
    holding=true;sync();
  });
  strip.addEventListener('pointermove',e=>{
    if (!holding || e.pointerType!=='mouse') return;
    if (!e.buttons) { holding=false;sync();return; }
    if (!dragging && Math.abs(e.clientX-startX)<5) return;
    if (!dragging) {
      strip.setPointerCapture(e.pointerId);
      strip.classList.add('dragging');
      dragging=true;
    }
    strip.scrollLeft=wrap(startScroll+startX-e.clientX);
  });
  function release() {
    if (!holding) return;
    holding=false;strip.classList.remove('dragging');
    if (dragging) resume=performance.now()+2300;
    sync();
  }
  for(const name of ['pointerup','pointercancel','blur']) window.addEventListener(name,release);
  strip.addEventListener('click',event=>{
    if (dragging) return;
    const spot=event.target.closest('.stage-spot');
    if (spot) openStage(+spot.dataset.stage);
  });
  strip.addEventListener('pointerover',e=>{
    const spot=e.target.closest('.stage-spot');
    if(e.pointerType!=='mouse' || reduced.matches || !spot || spot.contains(e.relatedTarget)) return;
    const it=stages[+spot.dataset.stage];
    if (!it.gifs) return;
    const holder=document.createElement('span');
    holder.className='stage-hover';
    holder.innerHTML=it.gifs.map(src=>'<img alt="" src="'+asset(src)+'">').join('')+'<b>'+escape(it.title)+'</b>';
    spot.append(holder);
  });
  strip.addEventListener('pointerout',e=>{
    const spot=e.target.closest('.stage-spot');
    if (spot && !spot.contains(e.relatedTarget)) $$('.stage-hover',spot).forEach(el=>el.remove());
  });
  display();
};
