import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { launch, inspect, helpers } from './browser.mjs';

export async function runDesktop(page) {
  const {get,click,label,count,text,escape,decode}=helpers(page);
  assert.match(await page.title(),/104光年.*陈瑶/);
  await text('h1','陈瑶');
  await decode('#home img');
  await count('#home .cover-photo',1);
  await count('#slide-prev,#slide-next,#slide-index,.slide-position',0);
  assert.deepEqual(await get('#forest').evaluate(img=>[img.naturalWidth,img.naturalHeight]),[5088,3392]);
  assert(!await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('forest-original.jpg'))));
  await click('#expand-cover');
  await page.waitForFunction(()=>{
    const img=document.querySelector('#viewer img');
    return img?.complete && img.naturalWidth===5088 && img.naturalHeight===3392 &&
      (window.offlineAsset ? img.src===document.querySelector('#forest').src : img.src.endsWith('/forest-original.jpg'));
  });
  await click('.magnify');
  const framed=await get('#viewer img').boundingBox();
  assert(framed.width>1440 && framed.width<5088);
  await page.keyboard.press('0');
  assert.equal(await get('.magnify').getAttribute('aria-pressed'),'false');
  await count('#viewer .prev,#viewer .next',0);
  await page.keyboard.press('ArrowLeft');
  await text('#viewer','白开水女孩');
  await click('#viewer img');
  assert.equal(await get('#viewer img').evaluate(img=>img.clientWidth),5088);
  await escape();
  assert(await page.evaluate(()=>document.fonts.check('400 120px "Qizai Serif"', '陈瑶')));
  assert(await get('#audio').evaluate(audio=>audio.paused));
  await click('#ear');
  await page.waitForFunction(()=>!document.querySelector('#audio').paused && document.querySelector('#audio').currentTime>.08);
  assert.equal(await get('.record').getAttribute('aria-pressed'),'true');
  await get('#seek').press('Home');
  await get('#seek').press('ArrowRight');
  await get('#seek').press('PageUp');
  assert(await get('#audio').evaluate(a=>a.currentTime>18 && Math.abs(a.duration-214.52)<.1));
  await click('.record');
  assert(await get('#audio').evaluate(audio=>audio.paused));
  for(let i=0;i<7;i++) await get('.droplet').nth(i).click();
  await text('.surprise[open]','火锅');
  await escape();
  await click('#theme');
  assert.equal(await get('html').getAttribute('data-theme'),'dark');
  await click('#theme');
  await click('.discover');
  await page.waitForSelector('#header.solid');
  await text('.facts','2017');
  for (const q of ['火锅店','过程','白开水']) {
    await click('#next-quote');
    await text('#quote',q);
  }
  await click('#reel .go-right');
  assert(await get('#reel .strip').evaluate(e=>e.scrollLeft>100));
  await decode('#reel .long-image');
  console.log('Cover, audio seek/pause, bubble surprise, portrait and 3 quotes checked.');

  await click('#nav [href="#works"]');
  await count('.role-card',34);
  await count('#work-list img',33);
  await count('#work-list .role-show',33);
  await text('.role-card:has(.landscape)','待官宣');
  await decode('#work-list img');
  assert.equal(await get('#work-list img').evaluateAll(imgs=>
    new Set(imgs.filter(i=>i.naturalWidth===704 && i.naturalHeight===1000).map(i=>i.src)).size),30);
  const current='.role-card[aria-current="true"]';
  const firstTitle=await label(current+' b');
  const secondTitle=await label('.role-card[data-slot="1"] b');
  await text(current,'待播');
  await count('.role-card[data-slot="-1"]',0);
  await get('.role-card[data-slot="1"]').click();
  await text('#detail-title',secondTitle);
  await text('#archive-detail','基本介绍');
  await text('#archive-detail','高光片段');
  await text('.highlight','片段待补充');
  await count('.highlight video',0);
  await decode('.detail-role img');
  await click('.detail-role');
  await decode('#viewer img');
  await click('#viewer .close');
  await escape();
  await text(current,secondTitle);
  await click('#work-prev');
  await text('#page-num','01');
  await text(current,firstTitle);
  const signs=await get('.role-sign').allTextContents();
  const aired=signs.filter(s=>s.endsWith('已播'));
  assert(aired.length>=27 && aired.length<=29);
  assert.deepEqual(aired,[...aired].sort().reverse());
  assert.deepEqual(signs.slice(-aired.length-1,-1),aired);
  assert.match(signs.at(-1),/待开机|拍摄中/);
  for(const [status,total] of [['已播',aired.length],['待播',33-aired.length],['拍摄中',1],['全部',34]]) {
    await click('#status-filter [data-group="'+status+'"]');
    await text('#work-total',String(total).padStart(2,'0'));
    await count('.role-card',total);
    await count(current,1);
    assert.equal(await get('#work-prev').isDisabled(),total===1);
    assert.equal(await get('#work-next').isDisabled(),total===1);
    assert.equal(await get('#work-progress').isDisabled(),total===1);
  }
  const workTitles=new Set(await get('.role-title b').allTextContents());
  await click('#work-next');
  await text('#page-num','02');
  await text(current,secondTitle);
  await get('#work-progress').fill('6');
  await text('#page-num','06');
  await click(current);
  await text('#detail-title',Array.from(workTitles)[5]);
  await decode('#archive-detail img');
  await click('.detail-role');
  await decode('#viewer img');
  await click('#viewer .close');
  await escape();
  await get(current).press('End');
  await text('#page-num','34');
  await page.keyboard.press('Home');
  await text('#page-num','01');
  await page.keyboard.press('ArrowLeft');
  await text(current,'待官宣');
  await get('#work-progress').fill('29');
  await get(current).press('ArrowLeft');
  await page.keyboard.press('Enter');
  await text('#detail-title','无心法师2');
  await text('.item-role','小丁猫');
  await decode('.detail-role img');
  assert.equal(await get('.detail-role img').evaluate(img=>img.naturalWidth),704);
  await escape();
  assert.equal(workTitles.size,34);
  assert(workTitles.has('九门') && workTitles.has('少女大人'));
  await count('#works + #awards + #stage',1);
  await click('#nav [href="#awards"]');
  await page.waitForSelector('#nav [href="#awards"][aria-current]');
  await count('#awards-button, dialog[open]',0);
  await count('#award-portraits button',5);
  await count('.award-duration',0);
  await text('#selected-award','2026 微博视界大会');
  const sources=await get('.award-figure image').evaluateAll(nodes=>nodes.map(el=>el.href.baseVal));
  assert.equal(new Set(sources).size,5);
  await page.evaluate(urls=>Promise.all(urls.map(src=>{
    const img=new Image();
    img.src=src;
    return img.decode();
  })),sources);
  const awardVideo='.award-player video';
  const offline=await page.evaluate(()=>!!window.offlineAsset);
  const sizes=[[1920,1080],[1280,720],[1920,1080],[1920,1080],[640,360]];
  const playingAward=()=>page.waitForFunction(()=>{
    const v=document.querySelector('.award-player video');
    return v && !v.paused && v.currentTime>0 && v.readyState>=2;
  });
  await get('#award-portraits button').first().press('ArrowRight');
  await text('#selected-award','文荣奖');
  await count('dialog[open]',0);
  await click('.dock');
  await page.waitForFunction(()=>!document.querySelector('#audio').paused);
  for(const [i,name] of ['年度闪耀演员','荣曜青年剧集女演员','年度魅力演员','年度网络实力演员','最佳女配角'].entries()){
    const portrait=get('#award-portraits button').nth(i);
    await portrait.click();
    await text('#award-portraits [aria-pressed=true]',name);
    await text('#detail-title',name);
    await playingAward();
    const [duration,controls,inline,muted]=await get(awardVideo).evaluate(v=>[v.duration,v.controls,v.playsInline,v.muted]);
    assert(Math.abs(duration-[37.31,45.21,21.34,14.58,66.32][i])<.12);
    assert(controls && inline && !muted);
    const [w,h,width]=await get(awardVideo).evaluate(v=>[v.videoWidth,v.videoHeight,v.clientWidth]);
    assert.deepEqual([w,h],offline && w===384 ? [384,216] : sizes[i]);
    assert(width<=w,'Avoid upscaling award videos in the dialog');
    assert(await get('#audio').evaluate(audio=>audio.paused));
    await escape();
    await page.waitForFunction(()=>!document.querySelector('.award-player video')&&!document.querySelector('#audio').paused);
  }
  await click('.dock');
  await text('#selected-award','金骨朵奖');
  await text('#selected-award','《无心法师》');
  await click('#award-archive summary');
  await count('.honors li',11);
  await text('.honors','荣曜青年剧集女演员');
  await count('.award-replay',5);
  await click('.honors [data-replay="4"]');
  await playingAward();
  await text('#detail-title','最佳女配角');
  await click('.award-player .close');
  await get(awardVideo).waitFor({state:'detached'});
  const dates=await get('.honors time').evaluateAll(nodes=>nodes.map(el=>el.dateTime));
  assert.deepEqual(dates,[...dates].sort().reverse());
  await click('#award-filter [data-group=win]');
  await count('.honors li',9);
  await click('#award-filter [data-group=nomination]');
  await count('.honors li',2);
  await text('.honors','《玫瑰的故事》');
  await click('#search-button');
  await get('#query').fill('最佳女配角');
  await get('#query').press('Enter');
  await text('.honors li:focus','金骨朵奖');
  await count('.honors li',11);
  await count('dialog[open]',0);
  await click('#nav [href="#stage"]');
  console.log('Standalone honors chapter, all 11 records, filters and search checked.');
  for(const [type,total] of [['variety',11],['gala',7],['concert',3]]) {
    await click('#stage-filter [data-group="'+type+'"]');
    await count('#show-list button',total);
    await get('#show-list button').first().click();
    await text('#detail-title',await get('#show-list b').first().textContent());
    await escape();
  }
  await click('#stage-filter [data-group="stage"]');
  await count('#tracklist button',10);
  await decode('#stages .long-image');
  assert.deepEqual(await get('#stages img').first().evaluate(img=>[img.naturalWidth,img.naturalHeight]),[976,16369]);
  const seconds=[8.31,8.41,9.82,8.92,11.77,10.01,8.10,8.75,12.42,11.22];
  for(let i=0;i<10;i++) {
    await click('[data-track="'+i+'"]');
    assert.equal(await label('#performance-title'),await label('[data-track="'+i+'"] span'));
    await page.waitForFunction(()=>{const v=document.querySelector('#stage-detail video');return v&&!v.paused&&v.currentTime>0;});
    const video=get('#stage-detail video');
    assert(await video.evaluate((v,i)=>v.controls&&v.playsInline&&!v.muted&&(v.videoWidth>v.videoHeight)===(i===0),i));
    assert(Math.abs(await video.evaluate(v=>v.duration)-seconds[i])<.06);
    await click('.clip-toggle');
    await count('#stage-detail video',0);
    await decode('.performance-still img');
    if(i===0){
      await click('.clip-toggle');
      await page.waitForFunction(()=>document.querySelector('#stage-detail video')?.currentTime>0);
    }
    await escape();
  }
  console.log('All 34 works, 21 television and concert listings, 10 stage videos and photos checked.');
  await decode('.poster img');
  await count('.poster',15);
  assert(await get('.poster img').evaluateAll(imgs=>imgs.every(el=>el.naturalHeight>=1080)));
  const checkPoster=async height=>page.waitForFunction(expected=>{
    const img=document.querySelector('#viewer img');
    return img?.complete && img.naturalHeight===expected;
  },offline ? Math.min(height,2048) : height);
  await click('#poster-next');
  await page.waitForFunction(()=>document.querySelector('#posters').scrollLeft>100);
  await click('#poster-prev');
  await get('.poster').first().click();
  await text('#viewer','和平精英');
  await checkPoster(3840);
  await click('#viewer .magnify');
  const peace=await get('#viewer img').boundingBox();
  assert(Math.abs(peace.height/peace.width-3750/2160)<.002);
  await click('#viewer .magnify');
  await click('#viewer .next');
  await text('#viewer','东阿阿胶');
  await checkPoster(8000);
  await escape();

  await click('#nav [href="#calendar"]');
  await count('#month-nav button',12);
  await text('#events','生日快乐');
  await text('#updates','微博 14 条');
  await click('[data-month="2"]');
  await count('.day',28);
  await click('[data-date="28"]');
  await click('#next-day');
  await text('#date-label','03 / 01');
  await get('.day[aria-pressed="true"]').press('ArrowLeft');
  await text('#date-label','02 / 28');
  await click('#switch-month-view');
  await click('[data-month="7"]');
  await click('[data-date="30"]');
  await text('#events','《九门》开播');
  await text('#updates','微博 14 条');
  await click('#switch-month-view');
  await click('#enlarge-month');
  await text('#viewer','7 月');
  await decode('#viewer img');
  await click('#viewer img');
  const box=get('#viewer .view-content');
  assert.equal((await get('#viewer img').boundingBox()).width,2400);
  const view=await box.boundingBox();
  const top=await box.evaluate(el=>el.scrollTop);
  await page.mouse.move(view.x+view.width/2,view.y+view.height/2);
  await page.mouse.down();
  await page.mouse.move(view.x+view.width/2,view.y+view.height/2+100,{steps:10});
  await page.mouse.up();
  assert.equal(await box.evaluate(el=>el.scrollTop),top-100);
  await page.keyboard.press('ArrowDown');
  assert.equal(await box.evaluate(el=>el.scrollTop),top-20);
  await page.keyboard.press('-');
  assert((await get('#viewer img').boundingBox()).width<1000);
  await escape();
  await click('[data-month="12"]');
  await click('[data-date="31"]');
  assert(await get('#next-day').isDisabled());
  await text('#updates','暂无更新');
  await click('[data-day="10-31"]');
  await text('#events','微博视界大会');
  await click('#search-button');
  await get('#query').fill('岳绮罗');
  await get('#results button').first().click();
  await text('#archive-detail','岳绮罗');
  await escape();
  await page.keyboard.press('Control+k');
  await get('#query').fill('陈瑶生日');
  await get('#query').press('Enter');
  await text('#date-label','10 / 31');
  await count('dialog[open]',0);
  console.log('15 posters, zoom, calendar boundaries, activity counts, search and keyboard navigation checked.');
}

// A real Chromium touch sequence exercises both native panning and the page's
// swipe gestures. A simulated click cannot detect competition between the two.
async function touchscreenDrag(page,from,to,y,endY=y) {
  const session=await page.context().newCDPSession(page);
  const dispatch=(type,x,cy)=>session.send('Input.dispatchTouchEvent',{
    type,touchPoints:type==='touchEnd'?[]:[{x,y:cy,id:0}],
  });
  try {
    await dispatch('touchStart',from,y);
    for(let i=1;i<=12;i++) await dispatch('touchMove',from+(to-from)*i/12,y+(endY-y)*i/12);
    // Let the finger come to rest before releasing. A fling consumes the next tap.
    await page.waitForTimeout(180);
    await dispatch('touchEnd',to);
  } finally { await session.detach(); }
}

export async function runMobile(page) {
  const {get,click,label,count,text,escape,decode}=helpers(page);
  await touchscreenDrag(page,290,82,372);
  assert(await get('#forest').isVisible());
  await touchscreenDrag(page,72,270,372);
  assert(await get('#ear').isVisible());
  await get('#expand-cover').tap();
  await touchscreenDrag(page,290,82,372);
  await count('#viewer .prev,#viewer .next',0);
  await text('#viewer','白开水女孩');
  await get('#viewer .close').tap();
  await click('#enlarge-month');
  await decode('#viewer img');
  await get('.magnify').tap();
  await get('.view-content.zoomed').waitFor();
  const box=get('#viewer .view-content');
  const left=await box.evaluate(el=>el.scrollLeft);
  assert(left>730 && await box.evaluate(el=>el.scrollTop)>1000,'focus on selected birthday');
  await touchscreenDrag(page,100,310,350);
  await page.waitForFunction(x=>document.querySelector('.zoomed').scrollLeft<x-50,left);
  const top=await box.evaluate(el=>el.scrollTop);
  await touchscreenDrag(page,180,180,280,490);
  await page.waitForFunction(y=>document.querySelector('.zoomed').scrollTop<y-50,top);
  await text('#viewer','10 月');
  await get('.magnify').tap();
  await get('.view-content:not(.zoomed)').waitFor();
  await touchscreenDrag(page,292,94,350);
  await text('#viewer','11 月');
  await decode('#viewer img');
  await get('#viewer img').tap();
  await get('.view-content.zoomed').waitFor();
  await page.touchscreen.tap(188,360);
  await get('.view-content:not(.zoomed)').waitFor();
  await get('#viewer .close').tap();
  await count('dialog[open]',0);
  await get('#work-list').evaluate(el=>el.scrollIntoView({block:'center'}));
  await touchscreenDrag(page,315,80,420);
  await text('#page-num','02');
  await count('dialog[open]',0);
  await get('#work-prev').tap();
  await text('#page-num','01');
  await get('.role-card[aria-current=true]').tap();
  await text('.work-detail','高光片段');
  await get('.work-detail .close').tap();
  await click('#search-button');
  await get('#query').fill('霍仙姑');
  await get('#results button').filter({hasText:'影视'}).first().click();
  await decode('#archive-detail .detail-role img');
  await click('#archive-detail .detail-role');
  await text('#viewer .view-caption','霍仙姑');
  await click('#viewer .close');
  await click('.related-date');
  await text('#date-label','07 / 30');
  const agenda=await get('.agenda').boundingBox();
  assert(agenda.y>=60 && agenda.y<200,'mobile date link shows the daily agenda');
  await get('#menu-button').press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('href')),'#home');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'menu-button');
  await click('#menu-button');
  await get('#nav').waitFor();
  await click('#nav [href="#awards"]');
  await page.waitForURL('**#awards');
  await text('#award-portraits [aria-pressed=true]','年度闪耀演员');
  await get('#award-portraits button').nth(1).tap();
  await text('#selected-award','文荣奖');
  await page.waitForFunction(()=>document.querySelector('.award-player video')?.currentTime>0);
  await get('.award-player .close').tap();
  await get('.award-player video').waitFor({state:'detached'});
  await click('#award-archive summary');
  await count('.honors li',11);
  await click('#award-filter [data-group=nomination]');
  await count('.honors li',2);
  await click('#award-filter [data-group=all]');
  await click('#menu-button');
  await click('#nav [href="#stage"]');
  assert.equal(await get('#menu-button').getAttribute('aria-expanded'),'false');
  await click('[data-track="2"]');
  await page.waitForFunction(()=>document.querySelector('#stage-detail video')?.currentTime>0);
  await click('#stage-detail .next');
  await text('#performance-title','惊鸿一面');
  await page.waitForFunction(()=>document.querySelector('#stage-detail video')?.currentTime>0);
  await click('#stage-detail .close');
  await click('#search-button');
  await get('#query').fill('乘风总决赛');
  await text('#results','总决赛直播');
  await get('#query').fill('总决赛直播');
  await get('#results button').first().click();
  await text('#events','总决赛直播');
  await click('#switch-month-view');
  await click('[data-date="7"]');
  await text('#date-label','06 / 07');
  assert(await get('.day[aria-pressed=true]').isVisible());
  await click('#menu-button');
  await click('#nav [href="#letters"]');
  await click('.mail-scene');
  await get('#letter-text').fill('    ');
  await click('#letter-form .primary');
  await text('#letter-warning','想说的话');
  // Synthetic letter in an isolated browser context. Literal angle brackets must round trip.
  const body='那年夏天看到岳绮罗的红衣。\n<b>七仔</b> & 星星';
  await get('#letter-text').fill(body);
  await get('#author').fill('七仔测试');
  await click('#letter-form .primary');
  await count('#saved-letters button',1);
  await count('#saved-letters b',0);
  await page.reload();
  await click('#saved-letters button');
  assert.equal(await label('.letter-copy'),body);
  await text('.letter-signature','七仔测试');
  await click('#read-dialog .edit');
  await get('#letter-text').fill('第二个夏天。');
  await click('#letter-form .primary');
  await count('#saved-letters button',1);
  await click('#saved-letters button');
  await text('.letter-copy','第二个夏天。');
  const download=page.waitForEvent('download');
  await click('.download');
  assert.match((await download).suggestedFilename(),/七仔来信.*\.txt/);
  await click('.remove');
  await click('.keep');
  await count('#saved-letters button',1);
  await click('.remove');
  await click('.remove-now');
  await count('#saved-letters button',0);
  await click('#compose');
  await escape();
  console.log('Touch swipes, zoom and pan, mobile navigation, stage gallery, search and letter write/read/edit/export/confirmation checked.');
}

export async function checkLayouts(page) {
  const sizes=[[320,568],[360,740],[390,844],[414,896],[430,335],[540,720],[568,320],[640,360],[680,540],
    [700,740],[720,595],[740,390],[760,590],[760,600],[768,1024],[820,1180],[844,390],[880,735],[900,792],
    [900,600],[1024,600],[1080,620],[1081,720],[1150,720],[1199,680],[1200,820],[1250,800],[1251,800],
    [1260,768],[1280,720],[1440,900],[1691,900],[1780,950],[1920,1080],[2560,1080]];
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const problems=await page.evaluate(()=>{
      const issues=[];
      const rect=sel=>document.querySelector(sel).getBoundingClientRect();
      if(document.documentElement.scrollWidth>innerWidth) issues.push('horizontal overflow');
      const nav=rect('#nav'), brand=rect('.brand'), tools=rect('.top-tools');
      if(nav.width && (nav.left<brand.right || nav.right>tools.left)) issues.push('header overlap');
      if(brand.right>tools.left) issues.push('brand collision');
      if (rect('.player').right>rect('#expand-cover').left) issues.push('overlapping cover controls');
      if (rect('.cover-copy').bottom>rect('.cover-bottom').top) issues.push('overlapping cover text');
      if (rect('.cover-bottom').bottom>innerHeight) issues.push('clipped player');
      if (rect('.cover-name').left<0 || rect('.cover-name').right>innerWidth) issues.push('name cropped');
      if (rect('#ear').width<40) issues.push('ear target');
      for (const el of document.querySelectorAll('.droplet,#ear,.discover,#expand-cover,.record')) {
        const b=el.getBoundingClientRect();
        if(!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
          issues.push('blocked '+(el.id || el.ariaLabel || el.className));
      }
      const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
      if(new Set(ids).size!==ids.length) issues.push('duplicate id');
      if([...document.links].some(a=>a.hash && !document.getElementById(a.hash.slice(1)))) issues.push('dead anchors');
      return issues;
    });
    assert.deepEqual(problems,[],width+'x'+height+' '+problems.join(', '));
  }
  console.log(sizes.length+' viewport sizes from 320 to 2560 CSS pixels checked, including cover hit testing.');
}

export async function runSite(file) {
  const browser=await launch();
  try {
    console.log('Browser '+browser.version());
    await inspect(browser,file,{name:'desktop',width:1440,height:900},runDesktop);
    await inspect(browser,file,{name:'mobile',width:390,height:844,mobile:true},runMobile);
    await inspect(browser,file,{name:'layout',width:1280,height:800},checkLayouts);
  } finally { await browser.close(); }
}

if(import.meta.url===pathToFileURL(process.argv[1]).href) await runSite('index.html');
