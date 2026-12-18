// Run after node tools/build.mjs --game. The trial copy for friends: only the game, no way into the website.
// node tests/game.mjs ../cy-play/index.html checks the online trial made by tools/play.mjs instead.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {launch,inspect,helpers,shots} from './browser.mjs';
const folder='output/醒在104光年·试玩版';
const file=process.argv[2]||folder+'/醒在104光年.html';
if(!process.argv[2])assert(existsSync(folder+'/怎么玩.txt'));
const browser=await launch();
try{
  for(const mobile of [false,true]){
    await inspect(browser,file,{name:'game-only',room:true,mobile,width:mobile?390:1280,height:mobile?844:800},async page=>{
      const {get,click,text}=helpers(page);
      const options=()=>get('#dream-actions button').allTextContents();
      const shot=name=>page.screenshot({path:shots+'/game-only-'+name+(mobile?'-mobile':'')+'.jpg',quality:90});
      const atDoor=async()=>{
        await page.waitForFunction(()=>location.hash==='#welcome'&&document.querySelector('#lounge').open&&document.querySelector('#lounge').dataset.view==='welcome');
      };
      assert.equal(await page.title(),'醒在104光年');
      // The door has no way to the website.
      assert(await get('#lounge').evaluate(d=>d.open));
      assert(!await get('#skip-room').isVisible());
      await shot('door');
      // Free mode: the stars keep their memories for the story instead of opening website pages.
      await get('#visitor-name').fill('小星星');
      await click('#start-room');
      await page.waitForURL('**#room');
      if(await get('#dream[open]').count())await click('#dream-exit');
      assert(!await get('#leave-room').isVisible());
      await page.evaluate(()=>document.querySelector('[data-place=calendar]').click());
      await text('#room-note','我是房主');
      assert.equal(await page.evaluate(()=>location.hash),'#room');
      // Typing a website address, or Esc in the living room, lands at the door.
      await page.evaluate(()=>{location.hash='works';});
      await atDoor();
      await page.evaluate(()=>{location.hash='room';});
      await page.waitForURL('**#room');
      await page.keyboard.press('Escape');
      await atDoor();
      // The story's menu has no 浏览网站.
      await click('#start-story');
      await get('#dream[open]').waitFor();
      for(let i=0;i<18&&await get('#dream').isVisible();i++)await click('#dream-actions button:first-child');
      await click('#story-menu');
      const menu=await options();
      assert(menu.includes('回到门口')&&!menu.some(o=>o.includes('浏览网站')),menu.join(' / '));
      await shot('menu');
      await get('#dream-actions button').filter({hasText:'回到门口'}).click();
      await atDoor();
      assert(!await get('main').isVisible()||await get('#lounge').evaluate(d=>d.open));
    });
  }
}finally{await browser.close();}
