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
    if(blockImage)await page.route('**/assets/room/living.webp',route=>{
      blocked++;
      return route.abort();
    });
    await page.goto(pathToFileURL(file).href);
    await page.click('#start-room');
    await page.waitForLoadState('load');
    if(blockImage)assert(blocked>0,'Missing image case was not exercised');
    const layer=blockImage?1:0;
    const width=await page.locator('#apartment').evaluate(async (room,i)=>{
      const layers=[...getComputedStyle(room).backgroundImage.matchAll(/url\("([^"]+)"\)/g)];
      const image=new Image();
      image.src=layers[i][1];
      await image.decode();
      return image.naturalWidth;
    },layer);
    assert.equal(width,blockImage?768:1536);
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
    console.log('PASS painted living room at desktop and mobile widths, '+(blockImage?'main image blocked':file));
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
  await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
  await get('#visitor-form').waitFor();
  await audit(page);
  await page.screenshot({path:shots+'/room-welcome.jpg',quality:94});
  await get('#faces button').nth(1).click();
  await click('#roll-name');
  assert(await get('#visitor-name').inputValue());
  await get('#visitor-name').fill('露珠七仔');
  await click('#start-room');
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
  await page.goBack();
  await get('#lounge[open][data-view=play]').waitFor();
  await page.reload();
  await text('#room-guide','6 / 6');
  await text('#edit-visitor','露珠七仔');
  await click('#edit-visitor');
  assert.equal(await get('#faces button').nth(1).getAttribute('aria-pressed'),'true');
  await click('#skip-room');
  await get('#ear').waitFor();
  await click('#nav [href="#calendar"]');
  await page.waitForURL('**#calendar');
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
export async function checkRoom(browser,file){
  await checkBackdrop(browser,file,false);
  if(file==='index.html')await checkBackdrop(browser,file,true);
  await inspect(browser,file,{name:'room-walk',width:1440,height:900,room:true,reducedMotion:'no-preference'},desktop);
  await inspect(browser,file,{name:'room-touch',width:390,height:844,room:true,mobile:true},touch);
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const browser=await launch();
  try {await checkRoom(browser,'index.html');} finally {await browser.close();}
}
