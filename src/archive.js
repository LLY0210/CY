'use strict';
(() => {
  const { $, $$, asset, media, reduced, category, escape:esc, icon, pad, slice, gallery, modal, panorama, swipe } = Site;
  const closeButton = '<button class="tool close" autofocus data-close aria-label="关闭">'+icon('close')+'</button>';
  const works = category('works');
  const posters = category('endorse');
  const awards = category('award');
  const quotes = category('quote');
  const stages = category('stage').reverse();
  const names = {works:'影视作品',variety:'综艺',gala:'晚会与盛典',concert:'演唱会与直播',stage:'乘风 2026'};
  const detail = $('#archive-detail');
  const titleOf = it => it.title.replace(/^《|》$/g,'');

  function openDetail(html, type) {
    detail.className = 'detail '+type;
    detail.innerHTML = closeButton+html;
    modal(detail);
  }
  const awardFilter=$('#award-filter');
  const honors=$('.honors');
  const isNomination=it=>it.title.endsWith('（提名）');
  const nominations=awards.filter(isNomination).length;
  function renderAwards(group){
    markFilter(awardFilter,group);
    const entries=awards.filter(it=>group==='all'||isNomination(it)===(group==='nomination'));
    honors.style.setProperty('--rows',Math.ceil(entries.length/2));
    honors.innerHTML=entries.map(it=>{
      const [event,prize]=it.title.replace(/（提名）$/,'').split(' · ');
      const [year,month,day]=it.date.split('.');
      const date=day?month+' / '+day:Number(month)+' 月';
      return '<li tabindex="-1" data-award="'+it.at+'">'+
        '<time datetime="'+it.date.replaceAll('.','-')+'">'+year+'<small>'+date+'</small></time>'+
        '<span class="honor-mark">'+icon('star')+'</span>'+
        '<div><h3>'+esc(prize||event)+(isNomination(it)?'<span>提名</span>':'')+'</h3>'+
        (prize?'<p>'+esc(event)+(it.sub?' <span>'+esc(it.sub)+'</span>':'')+'</p>':'')+'</div></li>';
    }).join('');
  }
  drawFilters(awardFilter,[['all','全部 '+awards.length],['win','获奖 '+(awards.length-nominations)],['nomination','提名 '+nominations]],renderAwards);
  renderAwards('all');
  function revealAward(it){
    $('#award-archive').open=true;
    renderAwards('all');
    location.hash='awards';
    const row=$('[data-award="'+it.at+'"]',honors);
    row.focus({preventScroll:true});
    row.scrollIntoView({block:'center'});
  }

  // Pixel coordinates on the original 764 × 1080 poster. Each view shares the same unaltered photograph.
  // A standalone image in picture replaces the clipping path. video enables playback on selection.
  const portraits=[
    {
      date:'2016.10.26',picture:'',video:'',view:'476 34 134 156',
      path:'M485 190 Q488 164 492 142 C495 127 515 130 523 116 Q525 113 525 103 L519 98 516 99 519 94 515 89 Q507 82 510 61 C511 43 530 38 546 40 Q563 43 565 61 L562 76 562 91 Q575 95 566 106 L567 126 576 129 Q579 133 578 150 L579 155 587 138 Q588 126 603 137 L599 147 591 172 Q595 179 590 188 L590 190 Z M563 111 L564 119 565 120 565 111Z'
    },
    {
      date:'2019.01.12',picture:'',video:'',view:'137 100 160 211',
      path:'M164 311 L165 304 Q151 302 158 281 L159 276 158 274 163 252 Q155 245 161 234 L152 228 Q159 218 166 204 C174 188 186 191 197 196 L206 192 207 176 Q193 175 194 171 L189 158 189 144 C184 123 195 104 212 104 Q247 102 246 141 Q257 150 248 162 Q240 160 231 166 Q231 184 241 194 Q257 183 267 206 C275 218 273 245 280 274 Q286 304 273 306 L249 311Z M254 258 L236 289 241 298 262 288Z'
    },
    {
      date:'2026.10.24',picture:'',video:'',view:'157 160 575 570',
      path:'M205 730 Q170 684 204 653 L215 581 196 552 220 489 240 441 Q229 403 259 388 Q283 380 289 417 L331 400 Q345 390 340 376 Q298 376 305 358 L304 339 302 321 Q285 304 303 273 L306 250 Q306 214 338 193 Q380 162 443 180 Q501 197 482 293 L481 317 Q492 343 466 381 L578 444 589 454 742 638 675 687 647 694 652 730Z'
    },
    {
      date:'2025.11',picture:'',video:'',view:'493 212 202 252',
      path:'M511 343 L519 321 536 319 Q537 302 557 294 L552 280 C549 252 549 218 593 218 C631 219 633 266 636 292 Q637 302 648 306 Q637 302 631 303 Q639 309 650 313 L642 313 Q655 322 659 355 L677 420 669 430 644 425 658 460 575 460 559 435 552 425 549 384 542 347 542 341Z'
    },
    {
      date:'2019.12.10',picture:'',video:'',view:'38 323 221 289',
      path:'M93 606 L105 581 Q58 582 64 556 L68 541 76 472 Q77 454 104 445 Q117 427 112 407 Q111 390 121 375 Q118 349 137 337 Q162 316 186 343 Q200 356 191 381 C202 397 198 422 189 448 Q212 453 214 466 C214 488 207 511 196 528 Q185 546 182 572 L178 606Z M98 504 L93 553 107 553Z'
    }
  ];
  const portraitStrip=$('#award-portraits');
  const portraitRecords=portraits.map(p=>awards.find(it=>it.date===p.date));
  function selectAward(index){
    const it=portraitRecords[index];
    awardButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    $('#selected-award').textContent=[it.date,it.title.split(' · ')[0],it.sub].filter(Boolean).join('　·　');
  }
  const awardButtons=portraits.map((portrait,i)=>{
    const it=portraitRecords[i];
    const [event,prize]=it.title.split(' · ');
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-pressed','false');
    button.setAttribute('aria-controls','selected-award');
    button.innerHTML='<span class="award-figure"></span><span class="award-caption"><time>'+it.date.slice(0,4)+
      '</time><b>'+esc(prize)+'</b></span>';
    const figure=$('.award-figure',button);
    if(portrait.picture){
      const image=new Image();
      image.src=asset(portrait.picture);
      image.alt='';
      image.draggable=false;
      figure.append(image);
    }else{
      const mask='honor-mask-'+i;
      figure.innerHTML='<svg viewBox="'+portrait.view+'" preserveAspectRatio="xMidYMax meet" aria-hidden="true">'+
        '<defs><clipPath id="'+mask+'"><path clip-rule="evenodd" d="'+portrait.path+'"/></clipPath></defs>'+
        '<image width="764" height="1080" href="'+asset('assets/photos/honors.jpg')+'" clip-path="url(#'+mask+')"/></svg>';
    }
    button.onclick=()=>{
      selectAward(i);
      centerAward();
      if(!portrait.video)return;
      openDetail('<p class="eyebrow">'+icon('star')+esc(event)+'</p><h2 id="detail-title">'+esc(prize)+
        '</h2><div class="highlight"></div>','award-player');
      playHighlight(portrait.video,prize+' · 领奖视频');
    };
    button.onkeydown=e=>{
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      e.preventDefault();
      const next=awardButtons[(i+(e.key==='ArrowRight'?1:-1)+portraits.length)%portraits.length];
      next.focus({preventScroll:true});
      next.click();
    };
    portraitStrip.append(button);
    return button;
  });
  selectAward(portraits.findIndex(p=>p.date==='2026.10.24'));
  function centerAward(){
    const active=$('[aria-pressed=true]',portraitStrip);
    portraitStrip.scrollLeft=active.offsetLeft+(active.offsetWidth-portraitStrip.clientWidth)/2;
  }
  portraitStrip.addEventListener('scrollend',()=>{
    if(portraitStrip.scrollWidth<=portraitStrip.clientWidth)return;
    const center=portraitStrip.scrollLeft+portraitStrip.clientWidth/2;
    const index=awardButtons.findIndex(btn=>Math.abs(btn.offsetLeft+btn.offsetWidth/2-center)<=btn.offsetWidth/2);
    if(index>=0)selectAward(index);
  });
  new ResizeObserver(centerAward).observe(portraitStrip);
  centerAward();

  panorama($('#reel'),'roles');
  $('#enlarge-portrait').onclick=()=>gallery([{src:media.portrait,title:'午后暖阳',note:'陈瑶写真'}]);
  $('#bio').textContent=category('bio')[0].title.split('毕业于北京电影学院。').pop();
  let quoteIndex=0;
  function showQuote(i) {
    quoteIndex=(i+quotes.length)%quotes.length;
    const it=quotes[quoteIndex];
    $('#quote-position').textContent=pad(quoteIndex+1)+' / '+pad(quotes.length);
    $('#quote').textContent=it.title;
    $('#citation').textContent=it.sub.split('（')[0]+'　·　'+it.date;
  }
  $('#prev-quote').onclick=()=>showQuote(quoteIndex-1);
  $('#next-quote').onclick=()=>showQuote(quoteIndex+1);
  showQuote(0);

  function status(it) {
    // The exported database labels the 20 December start as filming even before it happens.
    if (it.status!=='拍摄中') return it.status;
    const {year,month,day}=Site.beijingDate();
    return it.date>[year,pad(month),pad(day)].join('.') ? '待开机' : it.status;
  }
  // Optional per-title fields: src (poster), video (highlight), intro (synopsis).
  // Share the album's actual image nodes as sources, including in the offline edition.
  const albumPhoto = title => $$('#story-photo img').find(img=>img.dataset.caption?.startsWith(title));
  const films = {
    '《无心法师》': {image:albumPhoto('《无心法师》'),position:'39% center'},
    '《无心法师2》': {crop:['roles',42.45,46.55],shortRole:'小丁猫'},
    '《九门》': {image:albumPhoto('《九门》')},
    '《灼华录》': {image:albumPhoto('《灼华录》'),role:'李意迟',position:'50% 9%'},
    '《玫瑰的故事》': {image:albumPhoto('《玫瑰的故事》'),role:'白晓荷',position:'26% center'}
  };
  // Open on 九门, with two album portraits on either side of the wrap.
  const rank=it=>({'《九门》':-3,'《灼华录》':-2,'《玫瑰的故事》':-1,'《无心法师2》':1,'《无心法师》':2}[it.title] || 0);
  const orderedWorks=[...works].sort((a,b)=>rank(a)-rank(b));
  const hasPhoto = film => film.crop || film.image || film.src;
  function paintPhoto(box,film,title) {
    if(film.crop) {
      box.innerHTML=slice(...film.crop,title);
    } else {
      const img=new Image();
      img.loading='lazy';
      img.draggable=false;
      if(film.position)img.style.objectPosition=film.position;
      img.alt=film.image?.alt || title;
      img.src=film.image?.src || asset(film.src);
      box.append(img);
    }
  }
  // The text-only titles share a small set of illustrated backgrounds without additional assets.
  function paintLandscape(box,it){
    const scenes=[
      ['#b2d0c3','#ede8c5','#183f38'],
      ['#365c6a','#d7dabb','#142e3d'],
      ['#cf956c','#f3d9aa','#673627'],
      ['#a4bdc8','#f1e2d2','#344358'],
      ['#e1b5a3','#fdf0c7','#563735']
    ];
    const n=works.indexOf(it);
    const [sky,haze,ink]=scenes[n%scenes.length];
    box.classList.add('landscape');
    box.style.background='linear-gradient('+sky+','+haze+' 55%,'+ink+')';
    box.style.color=ink;
    const skyline='<path opacity=".36" d="M0 213h30v-95h20v73h15v-40h25v32h25v-56h15l5-44 4 44h7v91h25v-60h29v145H0z"/>'+
      '<path opacity=".74" d="M0 192h26v-23h12v46h33v-80h22v69h17v18h37v-42h41v39h12v90H0z"/>'+
      '<path d="M77 144v52m9-52v41m72 4v37m10-37v24" stroke="#fff4cc" stroke-width="3" stroke-dasharray="2 5"/>';
    const hills='<path opacity=".25" d="M0 139L32 122 67 148 105 129 127 141 167 105 200 122V300H0Z"/>'+
      '<path opacity=".45" d="M0 113Q26 118 46 150L74 154 130 187 170 143 200 127V300H0Z"/>'+
      '<path opacity=".8" d="M0 200L33 185 82 195 132 170 161 168 200 143V300H0Z"/>'+
      '<path d="M60 92q5-1 8 4 1-6 7-8m3-6q4 0 6 3 2-4 5-5" fill="none" stroke="currentColor"/>';
    box.innerHTML='<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" fill="currentColor" aria-hidden="true">'+
      '<g transform="'+(n%2?'translate(200) scale(-1 1)':'')+'">'+
      '<circle cx="128" cy="93" r="44" fill="#fff6d5" opacity=".8"/>'+
      '<circle cx="128" cy="93" r="51" fill="none" stroke="#fff6d5" stroke-width=".6"/>'+
      (n%3===0?skyline:hills)+'</g></svg>';
  }
  const bgm=$('#audio');
  let resumeAfterFilm=false;
  function stopHighlight(){
    const video=$('.highlight video',detail);
    if(video){
      video.pause();
      video.remove();
      video.removeAttribute('src');
      video.load();
    }
    if(resumeAfterFilm)bgm.play().catch(()=>{});
    resumeAfterFilm=false;
  }
  detail.addEventListener('close',()=>{if(!detail.open)stopHighlight();});
  function playHighlight(path,title){
    const box=$('.highlight',detail);
    const video=document.createElement('video');
    video.controls=video.playsInline=true;
    video.setAttribute('aria-label',title);
    video.onplay=()=>{
      if(video.isConnected && !bgm.paused){resumeAfterFilm=true;bgm.pause();}
    };
    video.onerror=()=>{
      if(!video.isConnected)return;
      stopHighlight();
      box.textContent='片段暂时无法播放';
    };
    video.src=asset(path);
    box.replaceChildren(video);
    video.play().catch(error=>{
      if(error.name==='NotAllowedError'&&video.isConnected){
        video.muted=true;
        video.play().catch(()=>{});
      }
    });
  }
  function showItem(it) {
    const when = /^2026\.\d{2}\.\d{2}$/.test(it.date);
    const date=it.date==='待定'?'日期待定':it.date;
    const caption = [date,status(it)].filter(Boolean).join('　·　');
    const title = titleOf(it);
    const film=it.sec==='works' ? films[it.title] || {} : null;
    const role=it.sub || film?.role;
    const info='<p class="item-date">'+esc(caption)+'</p>'+
      (role?'<p class="item-role">'+(film?'饰 ':'')+esc(role)+'</p>':'')+
      (it.note?'<p class="item-note">'+esc(it.note)+'</p>':'')+
      (film?.intro?'<p class="item-intro">'+esc(film.intro)+'</p>':'')+
      (when?'<a class="text-link related-date" href="#calendar">查看当天行程 '+icon('right')+'</a>':'');
    const header='<p class="eyebrow">'+icon('star')+names[it.sec]+'</p><h2 id="detail-title">'+esc(title)+'</h2>';
    if(film){
      const photo=hasPhoto(film);
      const cover=photo?'<button class="detail-role" aria-label="放大'+esc(title)+'剧照">'+
        '<span class="role-art"></span><span class="over-icon">'+icon('expand')+'</span></button>':
        '<div class="detail-role" aria-hidden="true"><span class="role-art"></span></div>';
      openDetail(cover+'<div class="work-content">'+header+
        '<section><h3>基本介绍</h3>'+info+'</section>'+
        '<section><h3>高光片段</h3><div class="highlight"><span>'+icon('star')+'片段待补充</span></div></section></div>','work-detail');
      const art=$('.role-art',detail);
      if(photo){
        paintPhoto(art,film,title);
        $('.detail-role',detail).onclick=()=>{
          $('.highlight video',detail)?.pause();
          gallery([{...film,title:film.image?.dataset.caption || [it.title,role].filter(Boolean).join(' · ')}]);
        };
      }else paintLandscape(art,it);
      if(film.video)playHighlight(film.video,title+' · 高光片段');
    }else{
      openDetail(header+info,'item-detail');
    }
    const jump = $('.related-date',detail);
    if (jump) jump.onclick=event=>{
      event.preventDefault();
      detail.close();
      Site.openDate(...it.date.split('.').slice(1).map(Number));
    };
  }
  const options = ['全部','已播','待播','拍摄中'];
  function drawFilters(el, entries, activate) {
    el.innerHTML=entries.map(([key,label])=>'<button data-group="'+key+'" aria-pressed="false">'+label+'</button>').join('');
    for (const btn of $$('button',el)) btn.onclick=()=>activate(btn.dataset.group);
  }
  function markFilter(el, value) {
    for (const btn of $$('button',el)) btn.setAttribute('aria-pressed',String(btn.dataset.group===value));
  }
  const workList=$('#work-list');
  const prevWork=$('#work-prev'), nextWork=$('#work-next'), scrub=$('#work-progress');
  let selection=0, rows=[];
  // Place the five nearest posters on an arc. Wrapping keeps each work a single button.
  function selectWork(index,focus=false){
    const total=rows.length;
    selection=(index+total)%total;
    const cards=workList.children;
    for(let i=0;i<total;i++){
      let offset=i-selection;
      if(offset>total/2)offset-=total;
      if(offset< -total/2)offset+=total;
      const card=cards[i];
      card.dataset.slot=Math.max(-3,Math.min(3,offset));
      card.tabIndex=offset===0?0:-1;
      card.setAttribute('aria-current',String(!offset));
      card.inert=Math.abs(offset)>2;
    }
    scrub.value=selection+1;
    scrub.setAttribute('aria-valuetext',titleOf(rows[selection])+'，第 '+(selection+1)+' 部，共 '+total+' 部');
    scrub.style.setProperty('--played',(selection/Math.max(1,total-1)*100)+'%');
    $('#page-num').textContent=pad(selection+1);
    if(focus)cards[selection].focus({preventScroll:true});
  }
  function renderWorks(filter){
    markFilter($('#status-filter'),filter);
    rows=orderedWorks.filter(it=>filter==='全部' || it.status===filter);
    workList.replaceChildren(...rows.map((it,i)=>{
      const film=films[it.title] || {};
      const title=titleOf(it);
      const role=film.shortRole || it.sub || film.role;
      const card=document.createElement('button');
      card.className='role-card';
      card.setAttribute('aria-haspopup','dialog');
      card.innerHTML='<span class="role-image"><span class="role-art" aria-hidden="true"></span>'+
        '<span class="role-sign">'+it.date.slice(0,4)+'<i></i>'+esc(status(it))+'</span>'+
        '<span class="role-title"><b>'+esc(title).replace('刑警时刻1风华正茂','刑警时刻1<br>风华正茂')+'</b>'+
        (role?'<span class="role-show">饰 '+esc(role)+'</span>':'')+'</span>'+
        '<span class="role-open">'+icon('out')+'</span></span>';
      const art=$('.role-art',card);
      if(hasPhoto(film))paintPhoto(art,film,title);
      else paintLandscape(art,it);
      card.onclick=e=>{
        if(e.detail && dragged)return;
        selectWork(i,true);
        showItem(it);
      };
      return card;
    }));
    scrub.max=rows.length;
    scrub.disabled=prevWork.disabled=nextWork.disabled=rows.length===1;
    $('#work-total').textContent=pad(rows.length);
    selectWork(0);
  }
  prevWork.onclick=()=>selectWork(selection-1);
  nextWork.onclick=()=>selectWork(selection+1);
  scrub.oninput=()=>selectWork(Number(scrub.value)-1);
  workList.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const target={ArrowRight:selection+1,ArrowLeft:selection-1,Home:0,End:rows.length-1}[e.key];
    if(!Number.isInteger(target))return;
    e.preventDefault();
    selectWork(target,true);
  });
  // Only horizontal gestures move the posters. Leave vertical page scrolling to the browser.
  let drag, dragged=false;
  workList.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    dragged=false;
    drag={id:e.pointerId,x:e.clientX};
  });
  workList.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id || !e.buttons || rows.length===1)return;
    const dx=e.clientX-drag.x;
    if(!dragged && Math.abs(dx)<7)return;
    if(!dragged){
      dragged=true;
      workList.setPointerCapture(e.pointerId);
      workList.classList.add('dragging');
    }
    workList.style.setProperty('--pull',Math.max(-90,Math.min(90,dx*.4))+'px');
  });
  function release(e){
    if(e.pointerId!==drag?.id)return;
    const dx=e.clientX-drag.x;
    drag=null;
    workList.classList.remove('dragging');
    workList.style.removeProperty('--pull');
    if(e.type==='pointerup' && dragged && Math.abs(dx)>32){
      const step=workList.children[selection].offsetWidth;
      const skip=Math.max(1,Math.round(Math.abs(dx)/step));
      selectWork(selection-Math.sign(dx)*skip);
    }
  }
  for(const name of ['pointerup','pointercancel'])window.addEventListener(name,release);
  let wheelTime=-Infinity;
  workList.addEventListener('wheel',e=>{
    if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY)||rows.length===1)return;
    e.preventDefault();
    if(e.timeStamp-wheelTime>200){
      selectWork(selection+Math.sign(e.deltaX));
      wheelTime=e.timeStamp;
    }
  },{passive:false});
  drawFilters($('#status-filter'),options.map(label=>[label,label==='拍摄中'?'拍摄动态':label]),renderWorks);
  renderWorks('全部');
  const stageDialog=$('#stage-detail');
  let activeStage=0, resumeMusic=false;
  const stageSource=index=>asset('assets/stage/'+pad(index+1)+'.mp4');
  function stopStage(video=$('video',stageDialog)){
    if(!video)return;
    video.onerror=null;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  // A single, silent preview can move straight into the full player on click.
  let previewTimer, preview;
  function clearPreview(promoteIndex){
    clearTimeout(previewTimer);
    if(!preview)return;
    const {box,video,index}=preview;
    preview=null;
    video.onerror=video.onplaying=null;
    box.remove();
    if(index===promoteIndex)return video;
    stopStage(video);
  }
  function previewStage(button,index){
    if(document.hidden||document.querySelector('dialog[open]')||!button.matches(':hover'))return;
    const box=document.createElement('span');
    box.className='stage-preview';
    box.setAttribute('aria-hidden','true');
    const rect=button.getBoundingClientRect();
    if(button.hasAttribute('data-track')){
      // Keep every song accessible while a preview is open.
      const list=$('#tracklist').getBoundingClientRect();
      const top=list.top-$('#header').getBoundingClientRect().bottom-20;
      const bottom=innerHeight-list.bottom-20;
      if(Math.max(top,bottom)<96)return;
      const below=bottom>top;
      const ratio=index===0?16/9:9/16;
      const width=Math.min(index===0?320:174,innerWidth-24,Math.max(top,bottom)*ratio);
      const left=Math.max(12,Math.min(innerWidth-width-12,rect.left+(rect.width-width)/2));
      box.style.width=width+'px';
      box.style.left=(left-rect.left)+'px';
      box.style[below?'top':'bottom']=(below?list.bottom-rect.top:rect.bottom-list.top)+'px';
    }else{
      // Keep the preview in the visible part of a partly scrolled panel.
      box.style.left=Math.max(0,-rect.left)+'px';
      box.style.right=Math.max(0,rect.right-document.documentElement.clientWidth)+'px';
    }
    const video=document.createElement('video');
    preview={box,video,index};
    video.muted=true;
    video.loop=true;
    video.playsInline=true;
    video.onplaying=()=>box.classList.add('playing');
    video.onerror=()=>clearPreview();
    video.src=stageSource(index);
    box.append(video);
    button.append(box);
    video.play().catch(()=>{if(preview?.video===video)clearPreview();});
  }
  function showStage(index) {
    const current=clearPreview(index);
    if(!stageDialog.open)resumeMusic=!bgm.paused;
    bgm.pause();
    stopStage();
    activeStage=(index+stages.length)%stages.length;
    const it=stages[activeStage], number=pad(activeStage+1);
    const [x,,w]=it.spot.split(',').map(Number);
    const still='<div class="performance-still" style="--ratio:'+w/100*16369/976+'">'+slice('stage',x,x+w,it.title)+'</div>';
    const controls='<div class="controls"><button class="circle prev" aria-label="上一个舞台">'+icon('left')+'</button>'+
      '<button class="circle next" aria-label="下一个舞台">'+icon('right')+'</button></div>';
    stageDialog.innerHTML=closeButton+'<div class="performance-media"></div>'+
      '<div class="performance-caption"><div><p>'+esc(it.sub)+'　/　'+number+'</p><h2 id="performance-title">'+esc(it.title)+'</h2></div>'+
      '<button class="clip-toggle"></button>'+controls+'</div>';
    const box=$('.performance-media',stageDialog), toggle=$('.clip-toggle',stageDialog);
    const photo=error=>{
      stopStage();
      stageDialog.classList.remove('vertical');
      box.innerHTML=still;
      toggle.textContent=error?'重试视频':'看视频';
      toggle.onclick=()=>play();
    };
    function play(video=document.createElement('video')){
      stageDialog.classList.toggle('vertical',activeStage!==0);
      video.loop=false;
      video.controls=true;
      video.playsInline=true;
      video.muted=false;
      video.setAttribute('aria-label',it.title+' · 舞台视频');
      video.onerror=()=>photo(true);
      if(!video.src)video.src=stageSource(activeStage);
      box.replaceChildren(video);
      toggle.textContent='看写真';
      toggle.onclick=()=>photo(false);
      video.play().catch(error=>{
        if(error.name==='NotAllowedError'&&video.isConnected){
          video.muted=true;
          video.play().catch(()=>{}); // Native controls remain available.
        }
      });
    }
    $('.prev',stageDialog).onclick=()=>showStage(activeStage-1);
    $('.next',stageDialog).onclick=()=>showStage(activeStage+1);
    modal(stageDialog);
    play(current);
  }
  stageDialog.onclose=()=>{
    if(stageDialog.open)return;
    stopStage();
    stageDialog.replaceChildren();
    if(resumeMusic)bgm.play().catch(()=>{});
    resumeMusic=false;
  };
  stageDialog.onkeydown=e=>{
    if(e.target.tagName==='VIDEO')return;
    if(e.key==='ArrowRight')showStage(activeStage+1);
    if(e.key==='ArrowLeft')showStage(activeStage-1);
  };
  swipe(stageDialog,dir=>showStage(activeStage+dir));
  panorama($('#stages'),'stage',stages,showStage);
  $('#tracklist').innerHTML=stages.map((it,i)=>'<button data-track="'+i+'"><small>'+pad(i+1)+'</small><span>'+esc(it.title)+'</span>'+
    icon('play')+'</button>').join('');
  $$('#tracklist button').forEach((btn,i)=>btn.onclick=()=>showStage(i));
  for(const button of $$('.stage-spot,#tracklist button')){
    const index=Number(button.dataset.stage??button.dataset.track);
    button.onpointerenter=e=>{
      if(e.pointerType!=='mouse'||e.buttons)return;
      clearTimeout(previewTimer);
      if(preview?.box.parentElement===button)return;
      previewTimer=setTimeout(()=>{
        clearPreview();
        previewStage(button,index);
      },140);
    };
    button.onpointerleave=()=>{
      clearTimeout(previewTimer);
      // Allow the mouse to cross a row of songs on its way to the preview.
      if(preview&&button.hasAttribute('data-track'))previewTimer=setTimeout(clearPreview,170);
      else clearPreview();
    };
  }
  window.addEventListener('blur',()=>clearPreview());
  window.addEventListener('resize',()=>clearPreview());
  document.addEventListener('visibilitychange',()=>clearPreview());
  document.addEventListener('keydown',e=>{if(e.key==='Escape')clearPreview();});
  const groups = [['stage','乘风 2026'],['variety','综艺'],['gala','晚会盛典'],['concert','演唱会']];
  drawFilters($('#stage-filter'),groups,value=>{
    clearPreview();
    markFilter($('#stage-filter'),value);
    $('#performances').hidden=value!=='stage';
    const list=$('#show-list');
    list.hidden=value==='stage';
    if (list.hidden) return;
    const shows=category(value);
    list.innerHTML=shows.map(it=>
      '<button><time>'+it.date+'</time><span><b>'+esc(titleOf(it))+'</b>'+
      (it.sub?'<small>'+esc(it.sub)+'</small>':'')+'</span>'+icon('out')+'</button>').join('');
    $$('button',list).forEach((el,i)=>el.onclick=()=>showItem(shows[i]));
  });
  markFilter($('#stage-filter'),'stage');

  const wall=$('#posters');
  const pictures=posters.map(it=>({src:it.img,original:it.img+'?v=2',frame:Site.posterFrame(it.img),
    title:it.title,note:[it.date,it.sub,it.note].filter(Boolean).join('　·　')}));
  wall.innerHTML=posters.map((it,i)=>'<button class="poster">'+
    '<span class="poster-photo"><img data-frame="'+pictures[i].frame+'" loading="lazy" decoding="async" src="'+asset(it.img)+'" alt="'+esc(it.title)+'官宣海报">'+
    '<span class="over-icon">'+icon('expand')+'</span></span>'+
    '<span class="poster-label"><time>'+it.date+'</time><strong>'+esc(it.title)+'</strong><span>'+esc(it.sub)+'</span></span></button>').join('');
  const cards=$$('.poster',wall);
  cards.forEach((card,i)=>card.onclick=()=>gallery(pictures,i));
  function updatePosters() {
    const inset=+getComputedStyle(wall).paddingInlineStart.replace('px','');
    const first=cards.findIndex(card=>card.getBoundingClientRect().right>inset+1);
    $('#poster-prev').disabled=wall.scrollLeft<=1;
    $('#poster-next').disabled=wall.scrollLeft>=wall.scrollWidth-wall.clientWidth-1;
    $('#poster-index').textContent=pad(Math.max(0,first)+1)+' / '+pad(cards.length);
  }
  function movePosters(d) {
    const padding=parseFloat(getComputedStyle(wall).paddingInlineStart);
    const card=cards[0].getBoundingClientRect();
    const step=Math.max(card.width,wall.clientWidth-2*padding-card.width*.35);
    wall.scrollBy({left:step*d,behavior:reduced.matches?'auto':'smooth'});
  }
  $('#poster-prev').onclick=()=>movePosters(-1);
  $('#poster-next').onclick=()=>movePosters(1);
  wall.addEventListener('keydown',e=>{
    if (e.key==='ArrowRight' || e.key==='ArrowLeft') { e.preventDefault();movePosters(e.key==='ArrowRight'?1:-1); }
  });
  wall.addEventListener('scroll',updatePosters,{passive:true});
  wall.addEventListener('load',updatePosters,true);
  new ResizeObserver(updatePosters).observe(wall);
  updatePosters();

  Site.openRecord=it=>{
    switch (it.sec) {
      case 'quote': showQuote(quotes.indexOf(it)); location.hash='about'; break;
      case 'award': revealAward(it); break;
      case 'stage': showStage(stages.indexOf(it)); break;
      case 'endorse': gallery(pictures,posters.indexOf(it)); break;
      case 'bio': location.hash='about'; break;
      default:showItem(it);
    }
  };
})();
