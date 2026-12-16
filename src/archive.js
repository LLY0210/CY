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
  function showAwards() {
    openDetail('<p class="eyebrow">'+icon('star')+'Honors</p><h2 id="detail-title">奖项与提名</h2><ol class="honors">'+
      awards.map(it=>'<li><time>'+it.date+'</time><span>'+esc(it.title)+(it.sub?'<small>'+esc(it.sub)+'</small>':'')+'</span></li>').join('')+
      '</ol>','award-detail');
  }

  panorama($('#reel'),'roles');
  $('#awards-button').onclick=showAwards;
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
  function showItem(it) {
    const when = /^2026\.\d{2}\.\d{2}$/.test(it.date);
    const date=it.date==='待定'?'日期待定':it.date;
    const caption = [date,status(it)].filter(Boolean).join('　·　');
    const note = it.sub ? (it.sec==='works'?'饰 ':'')+it.sub : '';
    const photo=featured.find(r=>r.work.title===it.title);
    const image=photo?'<div class="detail-role">'+slice('roles',...photo.range,photo.name)+'</div>':'';
    const title = titleOf(it);
    openDetail('<p class="eyebrow">'+icon('star')+names[it.sec]+'</p>'+image+
      '<h2 id="detail-title">'+esc(title)+'</h2>'+
      '<p class="item-date">'+esc(caption)+'</p>'+
      (note?'<p class="item-role">'+esc(note)+'</p>':'')+
      (it.note?'<p class="item-note">'+esc(it.note)+'</p>':'')+
      (when?'<a class="text-link related-date" href="#calendar">查看当天行程 '+icon('right')+'</a>':''),
      'item-detail');
    if (it.sec==='works' && it.title==='《九门》') {
      const portrait=$('#story-photo [data-frame="portrait"]').cloneNode();
      portrait.hidden=false;
      const button=document.createElement('button');
      button.type='button';
      button.className='detail-role';
      button.setAttribute('aria-label','放大霍锦年剧照');
      button.append(portrait);
      button.onclick=()=>gallery([{image:portrait,title:portrait.dataset.caption}]);
      $('#detail-title',detail).before(button);
    }
    const jump = $('.related-date',detail);
    if (jump) jump.onclick=event=>{
      event.preventDefault();
      detail.close();
      Site.openDate(...it.date.split('.').slice(1).map(Number));
    };
  }
  const featured=[
    {name:'岳绮罗',range:[6.03,10.36],work:works.find(x=>x.title==='《无心法师》')},
    {name:'小丁猫',range:[42.45,46.55],work:works.find(x=>x.title==='《无心法师2》')}
  ];
  $('#features').innerHTML=featured.map(f=>
    '<button class="role-card"><span class="role-image">'+slice('roles',...f.range,f.name)+
    '<span class="role-sign">'+icon('star')+' '+f.work.date.slice(0,4)+'</span></span>'+
    '<span class="role-title">'+f.name+icon('out')+'</span><span class="role-show">'+esc(f.work.title)+'</span></button>').join('');
  $$('.role-card').forEach((el,i)=>el.onclick=()=>showItem(featured[i].work));

  const pageSize=6;
  let page=0, filter='全部';
  const options = ['全部','已播','待播','拍摄中'];
  function drawFilters(el, entries, activate) {
    el.innerHTML=entries.map(([key,label])=>'<button data-group="'+key+'" aria-pressed="false">'+label+'</button>').join('');
    for (const btn of $$('button',el)) btn.onclick=()=>activate(btn.dataset.group);
  }
  function markFilter(el, value) {
    for (const btn of $$('button',el)) btn.setAttribute('aria-pressed',String(btn.dataset.group===value));
  }
  drawFilters($('#status-filter'),options.map(label=>[label,label==='拍摄中'?'拍摄动态':label]),value=>{
    filter=value; page=0; renderWorks();
  });
  function renderWorks() {
    markFilter($('#status-filter'),filter);
    const rows = works.filter(it=>filter==='全部' || it.status===filter);
    const subset=rows.slice(page*pageSize,page*pageSize+pageSize);
    const max=Math.ceil(rows.length/pageSize);
    const list=$('#work-list');
    list.innerHTML=subset.map(it=>'<button class="work-row">'+
      '<time>'+it.date.slice(0,4)+'</time><b>'+esc(titleOf(it))+'</b>'+
      '<small>'+(it.sub?'饰 '+esc(it.sub):'')+'</small>'+
      '<span class="status '+(it.status==='已播'?'past':'')+'">'+status(it)+'</span>'+icon('out')+'</button>').join('');
    $$('button',list).forEach((el,i)=>el.onclick=()=>showItem(subset[i]));
    $('#page-num').textContent=pad(page+1)+' / '+pad(max);
    $('#work-total').textContent='共 '+rows.length+' 部作品';
    $('#work-prev').disabled=!page;
    $('#work-next').disabled=page===max-1;
  }
  function turnPage(amount) {
    page+=amount;
    renderWorks();
    const list = $('.film-index');
    if(list.getBoundingClientRect().top<$('#header').offsetHeight) list.scrollIntoView({block:'start'});
  }
  $('#work-prev').onclick=()=>turnPage(-1);
  $('#work-next').onclick=()=>turnPage(1);
  renderWorks();
  const stageDialog=$('#stage-detail');
  const bgm=$('#audio');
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
  const pictures=posters.map(it=>({src:it.img,title:it.title,note:[it.date,it.sub,it.note].filter(Boolean).join('　·　')}));
  wall.innerHTML=posters.map(it=>'<button class="poster">'+
    '<span class="poster-photo"><img loading="lazy" decoding="async" src="'+asset(it.img)+'" alt="'+esc(it.title)+'官宣海报">'+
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
      case 'award': showAwards(); break;
      case 'stage': showStage(stages.indexOf(it)); break;
      case 'endorse': gallery(pictures,posters.indexOf(it)); break;
      case 'bio': location.hash='about'; break;
      default:showItem(it);
    }
  };
})();
