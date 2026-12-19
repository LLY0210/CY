import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {launch, inspect, helpers, shots} from './browser.mjs';

const ids=['about','works','stage','brands','calendar','letters'];
// A missing CSS image doesn't interrupt movement or navigation. Check the
// actual painted floor, including when the high-resolution request fails.
async function checkBackdrop(browser,file,blockImage){
  const context=await browser.newContext({viewport:{width:2560,height:1271},reducedMotion:'reduce',offline:true});
  try{
    const page=await context.newPage();
    let blocked=0;
    if(blockImage)await page.route('**/assets/room/*.webp',route=>{
      blocked++;
      return route.abort();
    });
    await page.goto(pathToFileURL(file).href);
    async function checkScene(selector){
      const width=await page.locator(selector).evaluate(async (room,i)=>{
        const layers=[...getComputedStyle(room).backgroundImage.matchAll(/url\("([^"]+)"\)/g)];
        const image=new Image();
        image.src=layers[i][1];
        await image.decode();
        return image.naturalWidth;
      },blockImage?1:0);
      assert.equal(width,blockImage?768:1536);
    }
    await checkScene('#porch');
    await page.click('#start-room');
    await page.click('#dream-exit');
    await page.waitForLoadState('load');
    await checkScene('#apartment');
    for (const [w,h] of [[2560,1271],[390,844]]){
      await page.setViewportSize({width:w,height:h});
      const floor=await page.screenshot({clip:{x:Math.floor(w*.6),y:Math.floor(h*.72),width:28,height:24}});
      const red=await page.evaluate(async data=>{
        const img=new Image();
        img.src='data:image/png;base64,'+data;
        await img.decode();
        const c=document.createElement('canvas').getContext('2d');
        c.drawImage(img,0,0,1,1);
        return c.getImageData(0,0,1,1).data[0];
      },floor.toString('base64'));
      assert(red>155,'Dark empty room at '+w+'px, red channel '+red);
    }
    await page.click('#switch-room');
    await page.waitForURL('**#dining');
    await checkScene('#apartment');
    if(blockImage)assert(blocked>=3,'Missing images case was not exercised');
    console.log('PASS door, living and dining backdrops, '+(blockImage?'main images blocked':file));
  }finally{await context.close();}
}
async function audit(page) {
  // axe follows linked CSS by XHR, which cannot read file:// URLs.
  // Audit the same styles inlined in the standalone build.
  if(await page.locator('link[rel=stylesheet]').count())return;
  const issues=await page.evaluate(async ()=>(await window.axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
  assert.deepEqual(issues,[]);
}
async function desktop(page){
  const {get,click,text}=helpers(page);
  // Let Chromium finish painting each hash navigation (including its local
  // favicon request) before immediately navigating away or reloading.
  const painted=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
  await get('#visitor-form').waitFor();
  await audit(page);
  await page.screenshot({path:shots+'/room-welcome.jpg',quality:94});
  await get('#faces button').nth(1).click();
  await click('#roll-name');
  assert(await get('#visitor-name').inputValue());
  await get('#visitor-name').fill('露珠七仔');
  await click('#knock-door');
  await get('#lounge.knocking').waitFor();
  await get('#lounge[open][data-view=play]').waitFor();
  await text('#dream-text','104光年');
  await click('#dream-exit');
  await text('#edit-visitor','露珠七仔');
  await audit(page);
  await page.screenshot({path:shots+'/room-desktop.jpg',quality:94});
  await click('#room-music');
  await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.15);
  await click('#room-music');
  const player=get('#visitor');
  const start=await player.boundingBox();
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(x=>document.querySelector('#visitor').getBoundingClientRect().x < x-50,start.x);
  await page.keyboard.up('ArrowLeft');
  await click('#room-guide');
  await audit(page);
  await page.keyboard.press('Escape');
  await page.mouse.click(610,780);
  await get('#destination').waitFor({state:'hidden'});
  assert((await player.boundingBox()).y>start.y);
  for(const [index,id] of ids.entries()){
    await click('[data-place="'+id+'"]');
    await page.waitForURL('**#'+id);
    assert.equal(await get('#lounge').isVisible(),false);
    const top=(await get('#'+id).boundingBox()).y;
    assert(top>=0 && top<200,id+' not in view: '+top);
    const pos=await player.getAttribute('style');
    await click('#room-return');
    await get('#lounge[open][data-view=play]').waitFor();
    assert.equal(await player.getAttribute('style'),pos);
    await text('#room-guide',(index+1)+' / 6');
  }
  await get('#visitor.complete').waitFor();
  await click('#leave-room');
  await painted();
  await page.goBack();
  await get('#lounge[open][data-view=play]').waitFor();
  await painted();
  await page.reload();
  await text('#room-guide','6 / 6');
  await text('#edit-visitor','露珠七仔');
  await click('#edit-visitor');
  assert.equal(await get('#faces button').nth(1).getAttribute('aria-pressed'),'true');
  await click('#skip-room');
  await get('#ear').waitFor();
  await click('#nav [href="#calendar"]');
  await page.waitForURL('**#calendar');
  await painted();
  await page.reload();
  assert.equal(await get('#lounge').isVisible(),false);
}
async function touch(page) {
  const {get,text}=helpers(page);
  await page.screenshot({path:shots+'/room-mobile.jpg',quality:94});
  await page.evaluate(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied','SecurityError');}}));
  await get('#skip-room').tap();
  await get('#ear').waitFor();
  await get('#room-return').tap();
  await get('#visitor-name').fill('<b>星星</b>');
  await get('#start-room').tap();
  await get('#dream-exit').tap();
  await text('#edit-visitor','<b>星星</b>');
  assert.equal(await get('#edit-visitor b').count(),0);
  await get('#room-guide').tap();
  await get('#guide-list button').nth(1).tap();
  await page.waitForURL('**#works');
  await get('#room-return').tap();
  await get('#lounge[open][data-view=play]').waitFor();
  await get('#interact').tap();
  await page.waitForURL('**#works');
  await get('#room-return').tap();
  await get('#room-guide').tap();
  await get('#guide-list button').last().tap();
  await page.waitForURL('**#letters');
  await get('#room-return').tap();
  await page.keyboard.press('e');
  await page.waitForURL('**#letters');
  await get('#room-return').tap();
  await get('#leave-room').tap();
  await page.waitForURL('**#home');
}
async function activities(page){
  const {get,text,click,count}=helpers(page);
  const tap=selector=>get(selector).tap();
  await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
  const shot=name=>page.screenshot({path:shots+'/'+name+'.jpg',quality:94});
  await text('#header .brand','104光年');
  await tap('#knock-door');
  await tap('#dream-exit');
  await page.waitForFunction(()=>document.querySelector('#home-tv').currentTime>0);
  assert(await get('#home-tv').evaluate(v=>v.muted&&!v.paused));
  await tap('#to-bed');
  await page.waitForURL('**#bedroom');
  await get('#sleepy-cat[data-pose="sleep"]').waitFor();
  // file:// treats a sibling WebP as a different origin. Read pixels only in the embedded build.
  assert.equal(await get('#hu-poses').evaluate(img=>img.naturalWidth),1536);
  if(await page.evaluate(()=>!!window.offlineAsset))assert(await get('#sleepy-cat').evaluate(el=>{
    const c=el.getContext('2d');
    return c.getImageData(360,250,1,1).data[3]>200&&c.getImageData(0,0,1,1).data[3]===0;
  }),'小呼睡姿应有实体和透明边缘');
  const catBox=await get('#sleepy-cat').boundingBox();
  assert(catBox.x>=0&&catBox.x+catBox.width<=page.viewportSize().width,'小呼应完整出现在手机首屏');
  assert(await get('#home-tv').evaluate(v=>v.paused));
  await audit(page);await shot('bedroom');
  await tap('[data-place=bed]');
  await get('#tumbler').waitFor();
  await get('#tumbler').waitFor({state:'hidden'});
  await text('#room-note','跑掉了');
  assert(!await get('#sleepy-cat').isVisible());
  await tap('#switch-room');
  await page.waitForURL('**#room');
  await tap('#room-guide');
  await get('#guide-daily button').filter({hasText:'躺下玩手机'}).tap();
  await page.waitForURL('**#sofa');
  // The phone opens on the album (the pairs game was removed); 「小游戏」 sits beside it.
  assert(await get('#album-photo').isVisible());
  await audit(page);await shot('phone');
  const photo=await get('#album-photo').getAttribute('aria-label');
  assert(photo);
  await tap('#photo-next');
  assert.notEqual(await get('#album-photo').getAttribute('aria-label'),photo);
  await tap('#photo-back');
  assert.equal(await get('#album-photo').getAttribute('aria-label'),photo);
  await tap('#pocket .open-games');
  await audit(page);await shot('games');
  // Four games; the leaderboard entry stays hidden until src/board.js has a Supabase project.
  await count('#game-list button:not([hidden])',4);
  assert(!await get('#board-open').isVisible());
  await tap('#arcade [data-close]');
  await tap('#stand-up');
  await page.waitForURL('**#room');
  // 「躺下看电视」 on the black sofa's blanket end: lie down and watch, hugging the white rabbit.
  assert.equal(await get('[data-place=couch] .place-label').textContent(),'躺下看电视');
  await get('[data-place=couch]').evaluate(button=>button.click());
  await page.waitForURL('**#couch',{timeout:15000});
  assert(await get('#couch').isVisible()&&!await get('#pocket').isVisible());
  await text('#couch-line','白兔玩偶');
  // Xiao Hu naps at the visitor's feet (the rebuilt model) and looks up when tapped.
  await get('#couch-cat[data-pose=sleep]').waitFor();
  // A file:// page cannot read canvas pixels; the single file can.
  if(await page.evaluate(()=>!!window.offlineAsset))assert(await get('#couch-cat').evaluate(c=>c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]>0));
  assert(await get('.couch-front').evaluate(img=>img.complete&&img.naturalWidth===1672));
  await tap('#couch-cat');
  await get('#couch-cat[data-pose=awake]').waitFor();
  await text('#couch-line','小呼抬头');
  // Lying down turns the TV on with 《爱你》; 「关电视」 and 「开电视」 switch it.
  const tvPlaying=()=>page.waitForFunction(()=>{const v=document.querySelector('#couch-tv');return !v.paused&&v.currentTime>.1;},null,{timeout:15000});
  await tvPlaying();
  assert(await get('#audio').evaluate(a=>a.paused));
  await tap('#tv-power');
  assert(await get('#couch-tv').evaluate(v=>v.paused));
  await text('#tv-power','开电视');
  await tap('#tv-power');
  await tvPlaying();
  // 「选节目」 lists what the TV can play; the choice plays at once and is remembered. The single file carries one, so no list.
  if(await page.evaluate(()=>!!window.offlineAsset))assert(!await get('#tv-pick').isVisible());
  else{
    await tap('#tv-pick');
    await count('#tv-list button',12);
    await page.waitForFunction(()=>[...document.querySelectorAll('#tv-list img')].every(i=>i.complete&&i.naturalWidth));
    await audit(page);await shot('tv-menu');
    await page.keyboard.press('Escape');
    assert(!await get('#tv-menu').isVisible()&&await get('#couch').isVisible());
    for(const id of await get('#tv-list button').evaluateAll(list=>list.map(b=>b.dataset.id))){
      await tap('#tv-pick');
      await tap('#tv-list [data-id='+id+']');
      assert(!await get('#tv-menu').isVisible());
      await tvPlaying();
      assert((await get('#couch-tv').getAttribute('src')).endsWith(id==='stage'?'story/ai-ni.mp4':'tv/'+id+'.mp4'));
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('qizai.tv.v1'))),id);
    }
    await shot('tv-programme');
  }
  await tap('#hug');await text('#couch-line','软乎乎');
  // Tap the rabbit in the visitor's arms; the legs lie under the blanket, beside Xiao Hu.
  const actorBox=await get('#couch-actor').boundingBox();
  await get('#couch-actor').tap({position:{x:actorBox.width*.64,y:actorBox.height*.45}});await text('#couch-line','长耳朵');
  // A sheet mask: hugging keeps the rabbit's ears off it, the milk gets a straw, once a day.
  await page.evaluate(()=>localStorage.removeItem('qizai.mask.v1'));
  await text('#face-mask','敷面膜');
  await tap('#face-mask');await text('#couch-line','面膜');await text('#face-mask','揭面膜');
  await tap('#hug');await text('#couch-line','敷着面膜');
  // Warm milk by the hand: three sips, then the glass is empty until a trip to the kitchen.
  const milkLeft=()=>get('#couch-milk').evaluate(c=>c.width>0);
  assert(await milkLeft());
  await tap('#drink-milk');await text('#couch-line','吸管');
  assert(await get('#drink-milk').isDisabled(),'one sip at a time');
  await page.waitForFunction(()=>!document.querySelector('#drink-milk').disabled);
  await tap('#face-mask');await text('#couch-line','揭');
  await text('#face-mask','今天敷过啦');assert(await get('#face-mask').isDisabled());
  for(let i=0;i<2;i++){
    await tap('#drink-milk');
    await page.waitForFunction(()=>!document.querySelector('#drink-milk').disabled||document.querySelector('#drink-milk').textContent.includes('喝完'));
  }
  await text('#drink-milk','牛奶喝完了');await text('#couch-line','喝完了');
  await audit(page);await shot('couch');
  await tap('#stand-up');
  await page.waitForURL('**#room');
  assert(!await get('#couch').isVisible());
  await tap('#switch-room');
  await page.waitForURL('**#dining');
  await audit(page);
  await tap('#guest-recipes');
  await count('#recipe-list button',5);
  await tap('#recipe-book [data-close]');
  await tap('[data-place=recipes]');
  await text('#recipe-title','丫之菜谱');
  await audit(page);
  await get('#recipe-list button').first().tap();
  await audit(page);
  const names=['苹果玫瑰热茶','红烧豆腐','金桔雪梨汤','红烧鲈鱼','土豆泥早餐'];
  for(const [i,name] of names.entries()){
    if(i)await tap('#recipe-next');
    const recipe=get('#recipe-pages article:visible');
    assert.equal(await recipe.locator('h3').innerText(),name);
    assert.equal(await recipe.locator('li').count(),[6,8,5,6,9][i]);
    assert.equal(await recipe.locator('dt').count(),[5,12,6,6,12][i]);
    await recipe.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
  }
  await text('#recipe-pages article:visible','红糖醪糟汤圆');
  await tap('#recipe-prev');
  await text('#recipe-pages article:visible','勾芡水');
  await tap('#recipe-index');
  await get('#recipe-list button').nth(1).tap();
  await text('#recipe-pages article:visible','红烧豆腐');
  await tap('#recipe-book [data-close]');
  assert(page.url().endsWith('#dining'));
  await tap('[data-place=cake]');
  await text('#room-note','拿破仑');
  await get('#visitor img').evaluate(img=>img.decode());
  await tap('#interact');
  await text('#table-title','拿破仑上桌');
  await tap('#order-cake');
  assert(!await get('#cake-memory').isVisible());
  const cakePortions=new Set();
  // file:// 下绘制外部图片后，浏览器会禁止导出画布，直接比对玩家看到的画面。
  const plateShot=async()=> (await get('#activity-actor').screenshot({animations:'disabled'})).toString('base64');
  for(let i=0;i<3;i++){
    cakePortions.add(await plateShot());
    await tap('#take-bite');
    await get('#cake-memory img').waitFor();
    await get('#cake-memory img').evaluate(img=>img.decode());
  }
  assert.equal(cakePortions.size,3);
  await tap('#new-meal');
  assert(!await get('#cake-memory').isVisible());
  await tap('#stand-up');
  await page.waitForURL('**#dining');
  assert(!await get('#visitor img').isVisible());
  for(const [id,message] of [['coffee','咖啡'],['coconut','椰汁']]){
    await tap('[data-place='+id+']');
    await text('#room-note',message);
  }
  // Free play: the postcard pile next to the coffee.
  await tap('[data-place=postcards]');
  await text('#postcard-viewer .postcard-count','1 / 22');
  await tap('#postcard-viewer [data-step="1"]');await text('#postcard-viewer .postcard-count','2 / 22');
  await tap('#postcard-viewer .postcard-done');
  assert(!await get('#postcard-viewer').isVisible());
  // Free play has a way into the story.
  assert(await get('#to-story').isVisible(),'free play shows 情景模式');
  await tap('[data-place=meal]');
  await tap('#table-recipes');
  await get('#recipe-list button').last().tap();
  await text('#recipe-pages article:visible','红糖醪糟汤圆');
  await tap('#recipe-book [data-close]');
  assert(page.url().endsWith('#meal'));
  await audit(page);
  const menu=['红烧豆腐','酥肉面条','红烧鲈鱼','辣子鸡'];
  assert.deepEqual(await get('#dishes button').allTextContents(),menu);
  const pictures=await get('#dishes canvas').evaluateAll(nodes=>nodes.map(c=>c.toDataURL()));
  assert.equal(new Set(pictures).size,menu.length);
  await shot('menu');
  await tap('#order-toast');
  await text('#table-title','蛋奶烤吐司');
  await tap('#take-bite');
  await text('#sip','喝椰汁');
  await tap('#sip');
  await text('#table-title','1 / 3');
  assert(!await get('#cake-memory').isVisible());
  await tap('#take-bite');await tap('#take-bite');
  await text('#new-meal','再来一份');
  await tap('#new-meal');
  for(const [i,name] of menu.entries()){
    await page.getByRole('button',{name,exact:true}).tap();
    if(!i){await audit(page);await shot('meal');}
    const portions=new Set();
    for(let n=0;n<3;n++){
      await text('#table-title',name+'　'+n+' / 3');
      portions.add(await plateShot());
      await tap('#take-bite');
      if(i===0&&n===0){
        await tap('#table-recipes');
        await count('#recipe-book[open]',1);
        await page.keyboard.press('Escape');
        await text('#table-title',name+'　1 / 3');
      }
    }
    assert.equal(portions.size,3,name+' should shrink with each bite');
    await text('#table-title',name);
    await text('#new-meal','再来一份');
    assert(!await get('#take-bite').isVisible());
    await tap('#new-meal');
  }
  await tap('#stand-up');await tap('#switch-room');
  await page.waitForURL('**#room');
  await text('#room-guide','0 / 6');
  await tap('.room-controls .open-games');
  await tap('[data-game=dabao]');
  await text('#arcade-title','合成幸福大王');
  await get('#dabao-faces').evaluate(img=>img.decode());
  assert(await get('#dabao-faces').evaluate(img=>img.naturalWidth===7*img.naturalHeight));
  assert.match(await get('#dabao-order').getAttribute('aria-label'),/棕帽口罩、鼓脸、白蝴蝶结、双丸子头、米色开衫、小粉帽、幸福大王。当前最高第 1 级/);
  await shot('dabao-start');
  await tap('#game-start');await audit(page);
  await tap('#game-board');
  await page.waitForTimeout(700);
  await tap('#game-board');
  await page.waitForFunction(()=>Number(document.querySelector('#game-score').textContent)>0);
  await text('#game-best','2');
  assert.match(await get('#dabao-order').getAttribute('aria-label'),/当前最高第 2 级/);
  await tap('#game-pause');await text('#game-start','继续游戏');
  await tap('#game-start');
  await shot('dabao');
  await tap('#to-games');await tap('#arcade [data-close]');
  await tap('#leave-room');
  await tap('#header .open-games');
  await tap('[data-game=dabao]');await text('#game-best','2');
  await tap('#to-games');
  await text('[data-game=mole]','捏捏大宝');
  await page.clock.install({time:new Date('2026-03-08T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-03-08T12:00:03Z'));
  await tap('[data-game=mole]');
  await text('#arcade-title','捏捏大宝');
  await text('#game-help','按住笑脸');
  await text('#score-label','爱心');
  await page.evaluate(()=>{Math.random=()=>.5;});
  await tap('#game-start');
  await get('#mole-face').evaluate(img=>img.decode());
  assert(await get('#mole-face').evaluate(img=>img.naturalWidth===img.naturalHeight));
  assert(!await get('#dabao-order').isVisible());
  await page.clock.runFor(250);
  const board=await get('#game-board').boundingBox();
  const x=board.x+board.width/2,y=board.y+225*board.height/432;
  await page.touchscreen.tap(x,y);
  await page.clock.runFor(190);
  await shot('pinch');
  await page.keyboard.press('5');
  assert.equal(await get('#game-score').textContent(),'1');
  // The next smile wears a crown. It stays under the fingers until release,
  // even when the ordinary display interval has elapsed.
  await page.evaluate(()=>{Math.random=()=>0;});
  await page.clock.runFor(550);
  await page.mouse.move(board.x+64*board.width/360,board.y+115*board.height/432);
  await page.mouse.down();await page.clock.runFor(1650);
  await page.keyboard.press('1');
  assert.equal(await get('#game-score').textContent(),'4');
  await shot('pinch-hold');
  await page.mouse.up();await page.clock.runFor(245);
  await shot('pinch-release');
  await page.keyboard.press('2');
  assert.equal(await get('#game-score').textContent(),'7');
  await click('#game-pause');
  await page.clock.fastForward(31000);
  await text('#game-start','继续游戏');
  await click('#game-start');
  await page.clock.fastForward(31000);
  await text('#game-cover strong','时间到');
  await text('#game-cover p','7 颗爱心');
  await click('#game-start');await text('#game-score','0');
  await text('#game-best','7');
  await page.keyboard.press('Escape');
  assert.equal(await get('#arcade').isVisible(),false);
}
async function dabao(page){
  const {get,click,text}=helpers(page);
  await page.evaluate(()=>location.hash='dabao');
  await get('#game-start').waitFor();
  await get('#dabao-faces').evaluate(img=>img.decode());
  const visible=await get('#arcade').evaluate(d=>{
    const r=d.getBoundingClientRect();
    return r.top>=0&&r.bottom<=innerHeight&&d.scrollHeight===d.clientHeight;
  });
  assert(visible);
  await page.clock.install({time:new Date('2026-03-08T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-03-08T12:00:03Z'));
  // Always queue the highest available starter and let the real drops settle.
  await page.evaluate(()=>{Math.random=()=>.99;});
  await click('#game-start');
  const progress=new Set();
  for(let i=0;i<20;i++){
    await page.keyboard.press('Space');
    await page.clock.runFor(1050);
    progress.add((await get('#dabao-order').getAttribute('aria-label')).match(/第 (\d) 级/)[1]);
  }
  assert.equal([...progress].join(''),'1234567');
  await text('#game-cover strong','合出幸福大王啦');
  await page.screenshot({path:shots+'/dabao-won.jpg',quality:94});
  const best=await get('#game-best').innerText();
  // Alternating sizes in the same column eventually reach the dotted line.
  await page.evaluate(()=>{let n=0;Math.random=()=>n++%2?.01:.99;});
  await click('#game-start');await text('#game-score','0');
  for(let i=0;i<15&&await get('#game-cover').isHidden();i++){
    await page.keyboard.press('Space');
    await page.clock.runFor(1220);
  }
  await text('#game-cover strong','堆过线');
  assert.equal(await get('#game-best').innerText(),best);
  await page.keyboard.press('Escape');
  await page.waitForURL('**#welcome');
}
async function warm(page){
  const {get,text,count}=helpers(page);
  const pat=get('#warm-pat'),videos=get('#warm-round video');
  await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
  await get('#ear').tap();
  await page.waitForFunction(()=>!document.querySelector('#audio').paused);
  await get('#header .open-games').tap();
  assert.equal(await get('#game-list button').nth(2).getAttribute('data-game'),'warm');
  await get('[data-game=warm]').tap();
  await text('#arcade-title','暖你一整天');
  await text('#warm-pat','我生气了');
  assert(await get('#audio').evaluate(a=>a.paused));
  await audit(page);
  await page.waitForFunction(()=>[...document.querySelectorAll('#warm-round video')].every(v=>v.readyState>=2));
  assert.deepEqual(await videos.evaluateAll(list=>list.map(v=>[
    Math.round(v.duration*10),v.muted&&v.playsInline&&!v.loop&&!v.webkitAudioDecodedByteCount
  ])),[[28,true],[49,true],[30,true]]);
  await videos.evaluateAll(vs=>vs.slice(0,2).forEach(v=>v.playbackRate=4));
  for(let i=0;i<7;i++){
    await pat.tap();
    assert(await videos.nth(i%2).evaluate(v=>!v.paused&&!v.hidden));
    // A second click during the same stroke must not start another clip.
    await pat.evaluate(el=>el.click());
    await count('#warm-hearts .filled',i);
    await page.waitForFunction(n=>document.querySelectorAll('#warm-hearts .filled').length===n,i+1);
    if(i<6)assert(!await get('#warm-pig').isVisible());
  }
  await get('#warm-pig.running').waitFor();
  await page.screenshot({path:shots+'/warm-pig.jpg',quality:94});
  await page.waitForFunction(()=>{
    const pig=document.querySelector('#warm-pig');
    return !pig.hidden&&pig.getBoundingClientRect().right<pig.parentNode.getBoundingClientRect().left;
  });
  await get('#warm-replay').waitFor();
  await text('#warm-note','猪猪把坏心情带跑啦');
  await get('#warm-replay').tap();
  await get('#warm-pig.running').waitFor();
  await count('#warm-hearts .filled',7);
  await get('#warm-replay').waitFor();
  await pat.tap();
  await count('#warm-hearts .filled',0);
  await get('#to-games').tap();
  assert(await videos.evaluateAll(list=>list.every(v=>v.paused)));
  await get('#arcade [data-close]').tap();
  await page.evaluate(()=>location.hash='warm');
  await pat.waitFor();
  await count('#warm-hearts .filled',0);
  await page.keyboard.press('Escape');
  await page.waitForURL('**#welcome');
}
async function bath(page){
  const {get,text,decode,count}=helpers(page);
  const board=get('#bath-board'),sound=get('#bath-sound');
  await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
  await get('#ear').tap();
  await page.waitForFunction(()=>!document.querySelector('#audio').paused);
  await get('#header .open-games').tap();
  await get('[data-game=bath]').tap();
  await text('#arcade-title','给小呼洗澡');
  await page.waitForFunction(()=>document.querySelector('#bath-audio').currentTime>.08);
  assert(await get('#audio').evaluate(a=>a.paused));
  await sound.tap();
  assert(await get('#bath-audio').evaluate(a=>a.paused));
  await audit(page);
  const box=await board.boundingBox();
  const move=x=>page.mouse.move(box.x+box.width*x,box.y+box.height*.62,{steps:5});
  await move(.26);await page.mouse.down();
  for(let i=0;i<4;i++)await move(i%2?.26:.74);
  await page.mouse.up();
  await text('#bath-hint','花洒');
  await count('#hu-spots use[href="#hu-foam"]:visible',12);
  await board.press('Space');
  for(let i=0;i<11;i++)await board.tap();
  await text('#bath-hint','毛巾');
  await count('#hu-spots use[href="#hu-drop"]:visible',12);
  for(let i=0;i<12;i++)await get('#bath-steps button:enabled').tap();
  await get('#bath-gift').waitFor();
  await decode('#bath-gift img');
  await count('#bath-steps .finished',3);
  await audit(page);
  await get('#bath-photo').tap();
  assert(!await get('#bath-gift').isVisible());
  await get('#bath-again').tap();
  await text('#bath-hint','海绵');
  assert(await get('#bath-audio').evaluate(a=>a.paused));
  await sound.tap();
  await page.waitForFunction(()=>!document.querySelector('#bath-audio').paused);
  await get('#to-games').tap();
  assert(await get('#bath-audio').evaluate(a=>a.paused));
  await page.waitForFunction(()=>!document.querySelector('#audio').paused);
  await get('#arcade [data-close]').tap();
  await page.evaluate(()=>location.hash='bath');
  await board.waitFor();
  await page.keyboard.press('Escape');
  await page.waitForURL('**#welcome');
}
export async function checkRoom(browser,file){
  await inspect(browser,file,{name:'bath',width:390,height:844,mobile:true},bath);
  await checkBackdrop(browser,file,false);
  if(file==='index.html')await checkBackdrop(browser,file,true);
  await inspect(browser,file,{name:'room-walk',width:1440,height:900,room:true,reducedMotion:'no-preference'},desktop);
  await inspect(browser,file,{name:'room-touch',width:390,height:844,room:true,mobile:true},touch);
  await inspect(browser,file,{name:'activities',width:390,height:844,room:true,mobile:true},activities);
  await inspect(browser,file,{name:'dabao',width:1366,height:768,room:true},dabao);
  await inspect(browser,file,{name:'warm',width:390,height:844,mobile:true,reducedMotion:'no-preference'},warm);
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const browser=await launch();
  try {await checkRoom(browser,'index.html');} finally {await browser.close();}
}
