import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { launch, inspect, helpers } from './browser.mjs';

export async function runDesktop(page) {
  const {get,click,label,count,text,escape,decode}=helpers(page);
  assert.match(await page.title(),/七仔小站.*陈瑶/);
  await text('h1','陈瑶');
  await decode('#home img');
  assert(await page.evaluate(()=>document.fonts.check('400 120px "Qizai Serif"', '陈瑶')));
  assert(await get('#audio').evaluate(audio=>audio.paused));
  await click('#ear');
  await page.waitForFunction(()=>!document.querySelector('audio').paused && document.querySelector('audio').currentTime>.08);
  assert.equal(await get('.record').getAttribute('aria-pressed'),'true');
  await get('#seek').press('Home');
  await get('#seek').press('ArrowRight');
  await get('#seek').press('PageUp');
  assert(await get('audio').evaluate(a=>a.currentTime>18 && a.duration>215 && a.duration<217));
  await click('.record');
  assert(await get('#audio').evaluate(audio=>audio.paused));
  await click('#slide-prev');
  await page.waitForSelector('.spotlight img');
  await decode('.spotlight img');
  await text('#slide-index','03');
  await click('#expand-cover');
  await decode('#viewer img');
  await page.keyboard.press('ArrowLeft');
  await text('#viewer','午后暖阳');
  await escape();
  await click('#slide-next');
  await get('#ear').waitFor();
  await text('#slide-index','01');
  for(let i=0;i<7;i++) await get('.droplet').nth(i).click();
  await text('.surprise[open]','火锅');
  await escape();
  await click('#theme');
  assert.equal(await get('html').getAttribute('data-theme'),'dark');
  await click('#theme');
  await click('.discover');
  await page.waitForSelector('#header.solid');
  await click('#awards-button');
  await count('.honors li',11);
  await text('.honors','荣曜青年剧集女演员');
  await escape();
  for (const q of ['火锅店','过程','白开水']) {
    await click('#next-quote');
    await text('#quote',q);
  }
  await click('#reel .go-right');
  assert(await get('#reel .strip').evaluate(e=>e.scrollLeft>100));
  await decode('#reel .long-image');
  console.log('Cover, audio seek/pause, bubble surprise, portrait, 11 honors and 3 quotes checked.');

  await click('#nav [href="#works"]');
  await count('.role-card',2);
  await get('.role-card').first().click();
  await text('#archive-detail','岳绮罗');
  await escape();
  const workTitles=new Set();
  for(const [status,total] of [['已播',27],['待播',6],['拍摄中',1],['全部',34]]) {
    await click('#status-filter [data-group="'+status+'"]');
    await text('#work-total',String(total));
    if(status!=='全部') continue;
    for(let i=0;i<6;i++) {
      for(const title of await get('.work-row b').allTextContents()) workTitles.add(title);
      if (i<5) await click('#work-next');
    }
    assert(await get('#work-next').isDisabled());
  }
  assert.equal(workTitles.size,34);
  assert(workTitles.has('九门') && workTitles.has('少女大人'));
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
  for(let i=0;i<10;i++) {
    await click('[data-track="'+i+'"]');
    assert.equal(await label('#performance-title'),await label('[data-track="'+i+'"] span'));
    await decode('.performance-still img');
    if([1,2,9].includes(i)) {
      await click('.clip-toggle');
      await count('.clips img',3);
      await decode('.clips img');
      await click('.clip-toggle');
      await count('.clips img',0);
    }
    await escape();
  }
  console.log('All 34 works, 21 television and concert listings, 10 stages, 9 highlights checked.');
  await decode('.poster img');
  await count('.poster',15);
  await click('#poster-next');
  await page.waitForFunction(()=>document.querySelector('#posters').scrollLeft>100);
  await click('#poster-prev');
  await get('.poster').first().click();
  await text('#viewer','和平精英');
  await click('#viewer .next');
  await text('#viewer','东阿阿胶');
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
  await escape();
  await click('[data-month="12"]');
  await click('[data-date="31"]');
  assert(await get('#next-day').isDisabled());
  await text('#updates','未收录');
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

export async function runMobile(page) {
  const {get,click,label,count,text,escape,decode}=helpers(page);
  await click('#menu-button');
  await get('#nav').waitFor();
  await click('#nav [href="#stage"]');
  assert.equal(await get('#menu-button').getAttribute('aria-expanded'),'false');
  await click('[data-track="2"]');
  await click('.clip-toggle');
  await decode('.clips img');
  assert(await get('.clips').evaluate(el=>el.scrollWidth>el.clientWidth));
  await click('#stage-detail .next');
  await text('#performance-title','惊鸿一面');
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
  console.log('Mobile navigation, stage gallery, search, letter write/read/edit/export/confirmation checked.');
}

export async function checkLayouts(page) {
  for (const [width,height] of [[320,568],[360,740],[414,896],[740,390],[768,1024],[820,1180],[900,792],[1081,720],[1251,800],[1280,720],[1440,900],[1920,1080],[2560,1080]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const problems=await page.evaluate(()=>{
      const issues=[];
      const rect=sel=>document.querySelector(sel).getBoundingClientRect();
      if(document.documentElement.scrollWidth>innerWidth) issues.push('horizontal overflow');
      const nav=rect('#nav'), brand=rect('.brand'), tools=rect('.top-tools');
      if(nav.width && (nav.left<brand.right || nav.right>tools.left)) issues.push('header overlap');
      if(brand.right>tools.left) issues.push('brand collision');
      if (rect('.player').right>rect('.slide-tools').left) issues.push('overlapping cover controls');
      if (rect('.cover-copy').bottom>rect('.cover-bottom').top) issues.push('overlapping cover text');
      if (rect('.cover-bottom').bottom>innerHeight && innerHeight>=540) issues.push('clipped player');
      if (rect('.cover-name').left<0 || rect('.cover-name').right>innerWidth) issues.push('name cropped');
      if (rect('#ear').width<40) issues.push('ear target');
      const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
      if(new Set(ids).size!==ids.length) issues.push('duplicate id');
      if([...document.links].some(a=>a.hash && !document.getElementById(a.hash.slice(1)))) issues.push('dead anchors');
      return issues;
    });
    assert.deepEqual(problems,[],width+'x'+height+' '+problems.join(', '));
  }
  console.log('13 viewport sizes from 320 to 2560 CSS pixels checked.');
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
