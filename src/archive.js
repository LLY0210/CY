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
      const clip=portraitRecords.indexOf(it);
      const replay=clip<0?'':'<button class="award-replay" data-replay="'+clip+'" aria-haspopup="dialog" aria-label="播放'+
        esc(year+'年'+prize)+'领奖视频">'+icon('play')+'领奖视频</button>';
      const date=day?month+' / '+day:Number(month)+' 月';
      return '<li tabindex="-1" data-award="'+it.at+'">'+
        '<time datetime="'+it.date.replaceAll('.','-')+'">'+year+'<small>'+date+'</small></time>'+
        '<span class="honor-mark">'+icon('star')+'</span>'+
        '<div><h3>'+esc(prize||event)+(isNomination(it)?'<span>提名</span>':'')+'</h3>'+
        (prize?'<p>'+esc(event)+(it.sub?' <span>'+esc(it.sub)+'</span>':'')+'</p>':'')+replay+'</div></li>';
    }).join('');
  }
  drawFilters(awardFilter,[['all','全部 '+awards.length],['win','获奖 '+(awards.length-nominations)],['nomination','提名 '+nominations]],renderAwards);
  honors.addEventListener('click',e=>{
    const button=e.target.closest('[data-replay]');
    if(button) playAward(Number(button.dataset.replay));
  });
  function revealAward(it){
    $('#award-archive').open=true;
    renderAwards('all');
    location.hash='awards';
    const row=$('[data-award="'+it.at+'"]',honors);
    row.focus({preventScroll:true});
    row.scrollIntoView({block:'center'});
  }

  // Each outline follows a supplied event photo. The shared frame aligns the eyes
  // and keeps the original faces and trophies at the same scale on selection.
  const portraits=[
    {
      date:'2026.10.31',picture:'assets/photos/award-2026-weibo.webp',width:600,video:'assets/awards/2026-weibo.mp4',duration:'0:37',
      path:'M153 620 Q165 554 199 512 Q164 513 131 505 Q111 500 118 469 L120 445 124 436 Q135 336 141 298 Q147 262 180 255 Q183 242 194 244 C197 225 220 222 221 208 C219 186 203 155 214 126 L233 70 Q238 50 252 43 C282 11 316 10 345 22 Q363 30 371 66 Q386 84 368 117 L369 126 Q384 145 380 171 Q377 184 387 219 Q388 238 373 255 L379 255 Q383 246 388 259 Q414 263 427 289 Q432 296 428 323 L434 323 C437 295 472 296 479 322 L537 322 549 377 424 377 418 437 421 442 419 451 422 468 417 479 Q420 493 409 513 L408 519 401 527 388 550 377 558 401 620Z '+
        'M184 372 L173 438 Q179 440 176 456 L202 456Z M375 412 Q350 446 350 508 L357 501 360 479 367 453 366 448 372 432 375 432Z '+
        'M469 377 L475 377 505 620 499 620Z'
    },
    {
      date:'2026.10.24',picture:'assets/photos/award-2026-wenrong.webp',width:600,video:'assets/awards/2026-wenrong.mp4',duration:'0:45',
      path:'M117 620 L118 612 126 609 126 599 122 590 Q112 545 125 514 Q99 500 104 470 Q97 450 106 431 C114 408 115 366 119 344 L116 344 12 620 7 620 113 333 109 321 114 313 122 309 127 252 Q129 241 145 231 C141 189 187 179 186 219 L201 215 228 198 Q231 192 228 186 C186 185 202 178 198 152 C196 136 185 129 191 114 L199 98 196 92 199 91 Q197 82 201 75 C203 40 242 13 274 17 C305 9 343 33 351 62 Q358 86 348 110 L350 122 346 130 Q352 135 347 141 Q356 152 344 162 L342 177 339 182 335 183 334 190 325 187 314 194 306 195 300 190 309 205 323 187 Q349 196 424 247 L396 288 436 249 Q448 283 478 313 L518 361 561 402 Q505 445 484 451 L489 475 C486 517 419 571 361 554 L369 620Z '+
        'M155 380 Q145 418 151 445 L170 442 Q167 413 155 380Z M347 560 Q340 570 350 620 L352 620Z'
    },
    {
      date:'2025.11',picture:'assets/photos/award-2025-weibo.webp',width:500,video:'assets/awards/2025-weibo.mp4',duration:'0:21',
      path:'M130 620 L134 600 140 597 139 587 154 558 Q113 541 99 522 L89 519 92 494 99 484 100 387 103 300 Q106 271 147 266 L151 263 160 263 Q196 244 189 220 C188 200 147 188 173 148 L172 137 C185 105 180 45 235 26 Q243 25 248 20 C286 -1 341 54 359 111 Q369 147 365 187 Q364 211 387 224 Q402 235 400 258 C403 286 443 313 414 349 L425 427 Q432 429 438 426 Q432 432 425 433 L427 467 432 472 431 480 438 485 442 511 435 510 Q428 542 396 531 L335 510 350 524 354 534 362 537 369 562 375 594 382 620Z '+
        'M149 391 Q139 450 142 501 L178 525 Q173 461 157 415 L157 394Z M344 429 L341 472 384 481 377 432 Q375 453 373 457 Q370 446 371 437 Q358 450 344 429Z M184 176 Q190 193 197 197 L194 170Z'
    },
    {
      date:'2019.01.12',picture:'assets/photos/award-2019-guduo.webp',width:500,video:'assets/awards/2019-guduo.mp4',duration:'0:14',
      path:'M101 620 Q112 562 127 525 Q83 529 71 508 Q64 500 77 468 C99 404 94 377 102 338 L75 322 117 267 117 249 C118 229 152 223 171 240 Q184 242 191 251 Q224 243 219 193 C204 185 191 148 194 123 Q185 100 196 69 Q212 20 255 17 C303 19 338 51 334 98 L331 117 Q342 125 327 141 Q328 155 319 157 L323 164 314 164 Q327 178 316 202 Q322 178 305 174 L301 182 287 183 Q283 236 300 242 L318 253 Q343 230 357 244 L360 250 Q374 255 380 286 C398 319 397 365 407 405 C418 458 441 517 414 526 Q384 533 335 537 L353 620Z '+
        'M138 414 Q122 453 115 482 L138 488 140 472 150 458Z M353 391 L307 473 315 498 Q350 492 375 477Z'
    },
    {
      date:'2016.08.18',picture:'assets/photos/award-2016-guduo.webp',width:500,video:'assets/awards/2016-guduo.mp4',duration:'1:06',
      path:'M87 620 Q113 540 127 485 L111 486 Q91 484 106 426 L108 418 72 395 103 322 104 305 C85 291 83 272 100 269 L119 261 Q125 259 129 270 L157 253 177 249 183 208 183 195 C165 176 182 155 196 155 L192 140 191 97 185 76 Q183 56 205 39 L203 37 217 33 216 29 225 30 Q238 15 251 20 Q301 17 326 58 L331 78 334 99 329 127 313 148 307 157 312 174 303 169 288 186 Q289 222 309 232 L359 259 Q378 271 379 306 C387 375 401 455 398 481 Q398 509 362 497 L302 484 307 508 330 620Z '+
        'M222 196 L222 222 216 226 222 229 224 196Z M334 356 Q314 385 307 440 L348 445 Q342 373 334 356Z'
    }
  ];
  const portraitStrip=$('#award-portraits');
  const portraitRecords=portraits.map(p=>awards.find(it=>it.date===p.date));
  renderAwards('all');
  function playAward(index){
    const it=portraitRecords[index];
    const [event,prize]=it.title.split(' · ');
    selectAward(index);
    centerAward();
    openDetail('<p class="eyebrow">'+icon('star')+esc(event)+'</p><h2 id="detail-title">'+esc(prize)+
      '</h2><div class="highlight"></div>','award-player');
    playHighlight(portraits[index].video,prize+' · 领奖视频');
  }
  function selectAward(index){
    const it=portraitRecords[index];
    awardButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    $('#selected-award').textContent=[it.date,it.title.split(' · ')[0],it.sub].filter(Boolean).join('　·　');
  }
  const awardButtons=portraits.map((portrait,i)=>{
    const it=portraitRecords[i];
    const prize=it.title.split(' · ')[1];
    const button=document.createElement('button');
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-description','播放领奖视频，时长 '+portrait.duration);
    button.type='button';
    button.setAttribute('aria-pressed','false');
    button.setAttribute('aria-controls','selected-award');
    button.innerHTML='<span class="award-figure"></span><span class="award-caption"><time>'+it.date.slice(0,4)+
      '</time><b>'+esc(prize)+'</b></span>';
    const figure=$('.award-figure',button);
    const mask='honor-mask-'+i;
    const inset=(600-portrait.width)/2;
    figure.innerHTML='<svg viewBox="0 0 600 620" preserveAspectRatio="xMidYMax meet" aria-hidden="true">'+
      '<defs><clipPath id="'+mask+'"><path clip-rule="evenodd" d="'+portrait.path+'"/></clipPath></defs>'+
      '<g transform="translate('+inset+' 0)"><image width="'+portrait.width+'" height="620" '+
      'href="'+asset(portrait.picture)+'" clip-path="url(#'+mask+')"/></g></svg>';
    button.onclick=()=>playAward(i);
    button.onkeydown=e=>{
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      e.preventDefault();
      const next=(i+(e.key==='ArrowRight'?1:-1)+portraits.length)%portraits.length;
      awardButtons[next].focus({preventScroll:true});
      selectAward(next);
      centerAward();
    };
    portraitStrip.append(button);
    return button;
  });
  selectAward(0);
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
    if (it.status!=='拍摄中') return workGroup(it,Date.now());
    const {year,month,day}=Site.beijingDate();
    return it.date>[year,pad(month),pad(day)].join('.') ? '待开机' : it.status;
  }
  // Optional per-title fields: src (poster), video (highlight), intro (synopsis).
  // Share the album's actual image nodes as sources, including in the offline edition.
  const albumPhoto = title => $$('#story-photo img').find(img=>img.dataset.caption?.startsWith(title));
  // Cards share a portrait crop. Open the wider frame only in the online viewer.
  const still = (name,role) => ({
    src:'assets/roles/'+name+'.webp', original:'assets/roles/hd/'+name+'.webp', role
  });
  const films = {
    '《刑警时刻1风华正茂》': still('yu-zhiqiao','俞之桥'),
    '《情满九道弯》': still('shi-xiaona','史小娜'),
    '《心诉》': still('ye-lingfeng','叶灵风'),
    '《蛮好的人生》': still('wu-ya','吴雅'),
    '《照镜辞》': still('zhou-ruoxi','周若兮 / 扶薇'),
    '《伤心料理》': {...still('customer','女顾客'),position:'50% 40%'},
    '《宿命之敌》': still('shen-qiuping','沈秋萍 / 田柳'),
    '《无心法师2》': {...still('xiao-dingmao'),shortRole:'小丁猫'},
    '《皓衣行》': still('shi-mei'),
    '《狐妖小红娘月红篇》': still('lv-jianwen','律笺文'),
    '《烈探》': {...still('qin-maosu','钦貌苏'),position:'50% 38%'},
    '《长安二十四计》': still('chaolu','朝露'),
    '《橙红年代》': still('li-wan','李纨'),
    '《像我们一样年轻》': still('yang-xiaorou','杨晓柔'),
    '《无心法师3》': still('liu-xuanhu','柳玄鹄 / 柳青鸾'),
    '《穿盔甲的少女》': still('sang-tian'),
    '《颜心记》': still('jiang-suoluo','江桫椤'),
    '《旋风十一人》': still('tang-qiqi'),
    '《初恋教我的18件事》': still('tian-xiaole'),
    '《最遥远的距离》': still('mi-bai','米白 / 米素'),
    '《新聊斋》': still('suqiu','素秋'),
    '《明日生存指南》': {...still('aimi','艾米（Amy）'),shortRole:'艾米',position:'50% 17%'},
    '《青丘狐传说》': still('huayue'),
    '《半城花雨伴君离》': still('hua-zhuyu','花著雨'),
    '《少女大人》': still('su-ci'),
    '《水龙吟》': still('xifang-tao','西方桃'),
    '《指尖少年》': still('gu-ling','谷翎'),
    '《致青春》': still('zheng-wei'),
    '《九门》': still('huo-xiangu'),
    '《柜中美人》': still('feiluan','飞鸾'),
    '《无心法师》': {image:albumPhoto('《无心法师》'),position:'39% center'},
    '《灼华录》': {image:albumPhoto('《灼华录》'),role:'李意迟',position:'50% 9%',scale:2},
    '《玫瑰的故事》': {image:albumPhoto('《玫瑰的故事》'),role:'白晓荷',position:'26% center'}
  };
  // Broadcast dates only. Production milestones in the source are not premieres.
  const premieres = {
    '《伤心料理》':'2014.11.28', '《青丘狐传说》':'2016.02.08',
    '《旋风十一人》':'2016.04.01', '《致青春》':'2016.07.11',
    '《无心法师2》':'2017.08.14', '《柜中美人》':'2018.02.08',
    '《像我们一样年轻》':'2018.05.28', '《橙红年代》':'2018.09.17',
    '《穿盔甲的少女》':'2020.08.23', '《初恋教我的18件事》':'2020.08.25',
    '《少女大人》':'2020.08.27', '《指尖少年》':'2021.04.22',
    '《烈探》':'2022.07.08', '《情满九道弯》':'2023.02.17',
    '《宿命之敌》':'2023.09.16', '《明日生存指南》':'2023.09.29',
    '《最遥远的距离》':'2023.10.26', '《狐妖小红娘月红篇》':'2024.05.23',
    '《玫瑰的故事》':'2024.06.08', '《颜心记》':'2024.06.21',
    '《蛮好的人生》':'2025.04.17', '《照镜辞》':'2025.09.19',
    '《水龙吟》':'2025.10.24', '《长安二十四计》':'2025.12.12',
    '《新聊斋》':'2026.12.16', '《心诉》':'2026.12.18'
  };
  // 北京大视听 https://xinwen.bjd.com.cn/content/s6b211135d5def922be346982.html
  // CCTV-8 https://epg.wwwsta.com/channel/9/?date=2026-12-18
  const broadcasts = {
    '《新聊斋》': {time:'18:00',note:'腾讯视频 · 《素秋》单元'},
    '《心诉》': {time:'19:30',note:'CCTV-8、爱奇艺、咪咕视频'}
  };
  for(const it of works){
    if(it.title==='《聊斋》') it.title='《新聊斋》';
    const role=films[it.title]?.role;
    if(role) it.sub=role;
    if(it.title==='《灼华录》') it.date='待定';
    if(premieres[it.title]) it.date=premieres[it.title];
    const airing=broadcasts[it.title];
    if(airing){
      it.note=airing.note;
      it.airtime=Date.parse(it.date.replaceAll('.','-')+'T'+airing.time+':00+08:00');
    }
  }
  const options = ['全部','待播','已播','拍摄中'];
  function workGroup(it,now){
    if(it.airtime) return now<it.airtime?'待播':'已播';
    return it.status;
  }
  function orderedWorks(now){
    return [...works].sort((a,b)=>{
      const group=workGroup(a,now);
      const diff=options.indexOf(group)-options.indexOf(workGroup(b,now));
      if(diff) return diff;
      if(group==='已播') return b.date.localeCompare(a.date);
      if(group==='待播'){
        if(a.date==='待定' || b.date==='待定') return (a.date==='待定')-(b.date==='待定');
        return a.date.localeCompare(b.date);
      }
      return 0;
    });
  }
  const hasPhoto = film => film.image || film.src;
  function paintPhoto(box,film,title) {
    const img=new Image();
    img.loading='lazy';
    img.draggable=false;
    if(film.position)img.style.objectPosition=film.position;
    if(film.scale)img.style.scale=film.scale;
    img.alt=film.image?.alt || title;
    img.src=film.image?.src || asset(film.src);
    box.append(img);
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
    video.onwaiting=()=>box.classList.add('buffering');
    video.onplaying=()=>box.classList.remove('buffering');
    video.onplay=()=>{
      if(video.isConnected && !bgm.paused){resumeAfterFilm=true;bgm.pause();}
    };
    video.onerror=()=>{
      if(!video.isConnected)return;
      stopHighlight();
      box.classList.remove('buffering');
      const retry=document.createElement('button');
      retry.textContent='视频加载失败，点击重试';
      retry.onclick=()=>playHighlight(path,title);
      box.replaceChildren(retry);
    };
    if(detail.classList.contains('award-player')){
      // Avoid stretching archival footage beyond its encoded size in the dialog.
      video.onloadedmetadata=()=>{
        if(video.isConnected) detail.style.setProperty('--clip-width',video.videoWidth+'px');
      };
      detail.style.removeProperty('--clip-width');
    }
    const onlineAward=path.startsWith('assets/awards/') && /^https?:$/.test(location.protocol);
    video.src=onlineAward ? path+'?v=2' : asset(path);
    box.replaceChildren(video);
    video.play().catch(error=>{
      if(error.name==='NotAllowedError'&&video.isConnected){
        video.muted=true;
        video.play().catch(()=>{});
      }
    });
  }
  function showItem(it) {
    const when = /^2026\.\d{2}\.\d{2}$/.test(it.date) && !it.airtime;
    const date=it.airtime ? it.date+' '+broadcasts[it.title].time+' 首播（北京时间）' :
      it.date==='待定'?'日期待定':it.date;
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
  // Keep the two ends of the chronology visually separate, even when arrows cycle.
  function selectWork(index,focus=false){
    const total=rows.length;
    selection=(index+total)%total;
    const cards=workList.children;
    workList.style.setProperty('--balance',Math.min(selection,2)-Math.min(total-1-selection,2));
    for(let i=0;i<total;i++){
      const offset=i-selection;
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
  function renderWorks(filter,keep){
    const now=Date.now();
    markFilter($('#status-filter'),filter);
    const sorted=orderedWorks(now);
    sorted.forEach((it,i)=>it.workOrder=i);
    rows=sorted.filter(it=>filter==='全部' || workGroup(it,now)===filter);
    workList.replaceChildren(...rows.map((it,i)=>{
      const film=films[it.title] || {};
      const title=titleOf(it);
      const role=film.shortRole || it.sub || film.role;
      const date=it.date==='待定'?'未定档':it.status==='拍摄中'?it.date.slice(0,4):it.date;
      const card=document.createElement('button');
      card.className='role-card';
      card.setAttribute('aria-haspopup','dialog');
      card.innerHTML='<span class="role-image"><span class="role-art" aria-hidden="true"></span>'+
        '<span class="role-sign">'+date+'<i></i>'+esc(status(it))+'</span>'+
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
    selectWork(Math.max(0,rows.indexOf(keep)));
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
  // A tab can stay open through a premiere, or resume after the device sleeps.
  const scheduled=works.filter(it=>it.airtime || it.status==='拍摄中');
  const scheduleState=()=>scheduled.map(status).join(',');
  let lastState=scheduleState();
  function refreshWorks(){
    const state=scheduleState();
    if(state===lastState)return;
    lastState=state;
    const hadFocus=workList.contains(document.activeElement);
    const filter=$('#status-filter [aria-pressed=true]').dataset.group;
    renderWorks(filter,selection?rows[selection]:null);
    if(hadFocus)workList.children[selection].focus({preventScroll:true});
  }
  document.addEventListener('visibilitychange',refreshWorks);
  window.addEventListener('pageshow',refreshWorks);
  setInterval(refreshWorks,30000);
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

  // The second act opens the same award player from the trophy cabinet.
  Site.playAward=date=>{
    const index=portraits.findIndex(p=>p.date===date);
    if(index>=0)playAward(index);
    return index>=0;
  };
  // The second act's record box plays the sound of the same stage clip.
  Site.stageClip=it=>{
    const index=stages.indexOf(it);
    return index<0?'':stageSource(index);
  };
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
