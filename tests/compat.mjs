import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../tools/build.mjs';
import { launch,inspect,helpers } from './browser.mjs';

const standalone='104光年.html';

async function play(page,allowBlobFallback=false) {
  const { click,get,text,escape }=helpers(page);
  await click('#ear');
  await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.08 || document.querySelector('#audio-help').open);
  if(await get('#audio-help').isVisible()) {
    // The Windows port of Playwright WebKit can play local MP3 files but has no
    // audio decoder for Blob URLs. This is a separate, explicitly tested path.
    assert(allowBlobFallback,'Unexpected media decoding failure');
    assert.equal(await get('#audio').evaluate(a=>a.error?.code),4);
    assert(await get('#audio').evaluate(a=>a.paused));
    assert.equal(await get('.record').getAttribute('aria-pressed'),'false');
    await text('#audio-help','无法播放');
    const pending=page.waitForEvent('download');
    await click('#audio-help a');
    const song=await pending;
    assert.equal(song.suggestedFilename(),'爱你.mp3');
    const file=await page.evaluate(()=>window.QIZAI.media.music);
    assert(readFileSync(await song.path()).equals(readFileSync(file)));
    await escape();
    console.log('LIMITATION Windows Playwright WebKit rejected embedded MP3 (media error 4). Verified notice and byte-identical local export.');
    return;
  }
  await page.waitForFunction(()=>Number.isFinite(document.querySelector('#audio').duration));
  const duration=await get('#audio').evaluate(a=>a.duration);
  assert(Math.abs(duration-214.52)<.1);
  await click('.record');
  assert(await get('#audio').evaluate(a=>a.paused));
  assert.equal(await get('.record').getAttribute('aria-pressed'),'false');
  console.log('MP3 playback time advanced and pause worked.');
}

async function navigate(page) {
  const { click,get,text,count,decode,escape }=helpers(page);
  await decode('img');
  await count('#home .cover-photo',1);
  await click('#expand-cover');
  await decode('#viewer img');
  await count('#viewer .prev,#viewer .next',0);
  await text('#viewer','白开水女孩');
  await escape();
  await click('#theme');
  await page.reload();
  await page.waitForSelector('html[data-theme=dark]');
  await click('#search-button');
  await get('#query').fill('霍元甲');
  await get('#results button').filter({hasText:'舞台'}).first().click();
  await text('#performance-title','霍元甲');
  await click('.clip-toggle');
  await decode('.performance-still img');
  await escape();
  await click('#nav [href="#calendar"]');
  await click('[data-month="2"]');
  await click('[data-date="28"]');
  await click('#next-day');
  await text('#date-label','03 / 01');
  await click('#switch-month-view');
  await click('[data-date="27"]');
  await text('#date-label','03 / 27');
  await click('#enlarge-month');
  await decode('#viewer img');
  await escape();
  await click('#compose');
  await get('#letter-text').fill('一封浏览器中的测试信。');
  await click('#letter-form .primary');
  await count('#saved-letters button',1);
  await page.reload();
  await click('#saved-letters button');
  await text('.letter-copy','一封浏览器中的测试信。');
  await escape();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
  console.log('Gallery, theme, search, clips, both calendar views and local letter persistence checked.');
}

async function narrow(page) {
  const { click,get,text,escape }=helpers(page);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
  await click('#menu-button');
  await click('#nav [href="#works"]');
  await click('#work-prev');
  await click('.role-card[aria-current=true]');
  await text('#archive-detail','待官宣');
  await escape();
  await click('#menu-button');
  await click('#nav [href="#letters"]');
  await click('.mail-scene');
  assert(await get('#letter-text').isVisible());
  await escape();
}

for(const engine of ['edge','firefox','webkit']) {
  const browser=await launch(engine);
  const large={width:1366,height:768};
  try {
    console.log(engine+' '+browser.version());
    await inspect(browser,'index.html',{...large,name:engine+'-source'},page=>play(page));
    await inspect(browser,standalone,{...large,name:engine+'-single'},async page=>{
      await play(page,engine==='webkit' && process.platform==='win32');
      await navigate(page);
    });
    await inspect(browser,standalone,{width:390,height:844,mobile:true,name:engine+'-narrow'},narrow);
  } finally { await browser.close(); }
}
