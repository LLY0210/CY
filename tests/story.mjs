import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {launch, inspect, helpers, shots} from './browser.mjs';

export async function checkStory(browser,file){
  const mobile=file!=='index.html';
  await inspect(browser,file,{name:'story',width:mobile?390:1280,height:mobile?844:800,mobile,room:true},async page=>{
    const {get,text}=helpers(page);
    const press=async selector=>{
      const button=get(selector).first();
      if(mobile)await button.tap();else await button.click();
    };
    const next=()=>press('#dream-actions button');
    const clue=()=>press('#next-clue');
    const panel='#dream[open]';
    const shot=name=>page.screenshot({path:shots+'/story-'+name+(mobile?'-mobile':'')+'.jpg',quality:92});
    const finish=async()=>{
      for(let n=0;n<16&&await get(panel).isVisible();n++)await next();
      assert.equal(await get(panel).isVisible(),false);
    };
    async function audit(){
      if(!mobile)return;
      const issues=await page.evaluate(async ()=>(await window.axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
      assert.deepEqual(issues,[]);
    }
    const name='星星<b>七仔';
    const faces=await get('#faces canvas').evaluateAll(nodes=>nodes.map(c=>c.toDataURL()));
    assert.equal(new Set(faces).size,4);
    assert.deepEqual(await get('#faces button').evaluateAll(nodes=>nodes.map(b=>b.title)),['弯弯笑眼','星星眼','爱心眼','淡定脸']);
    await get('#visitor-name').fill(name);
    await get('#faces button').nth(2).click();
    await press('#start-story');
    await page.waitForURL('**#story');
    if(mobile)await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
    await text('#dream-text','黑色沙发');
    await shot('awake');await audit();
    assert(await get('#activity-actor').isVisible());
    assert(!await get('#pocket').isVisible());
    await finish();
    await text('.visitor-tag span','？？？');
    await text('#memory-book','0 / 5');
    await audit();
    await press('[data-place=letters]');
    await text('#dream-text','偷看');
    await get('#dream-actions button').last().click();
    await clue();await text('#dream-text','兔子');await finish();
    await text('#next-clue','红相册');await clue();
    await text('#dream-actions','抽出证件照');await next();
    await text('#dream-text','霍仙姑');
    const print=get('#album-print');
    assert(await print.isVisible());
    await helpers(page).decode('#album-print img');
    await shot('portrait');await audit();
    await press('#album-print');
    assert(await get('#album-print.poster').isVisible());
    await press('#dream-exit');assert(!await print.isVisible());
    await next();assert(await get('#album-print.poster').isVisible());
    await press('#dream-actions button:last-child');
    assert(!await get('#album-print.poster').isVisible());
    await next();await next();await next();
    await text('#dream-letter','《九门》 · 霍仙姑');
    await press('#dream-actions button:last-child');
    assert(await print.isVisible());await finish();
    await text('#memory-book','1 / 5');
    await press('#story-menu');await text('#dream-text','初见');
    await press('#dream-exit');
    await page.reload();
    if(mobile)await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
    await text('#memory-book','1 / 5');await text('#next-clue','钢琴');
    await clue();await shot('piano');await audit();
    await press('#piano-key');await press('#piano-key');
    await text('#dream-text','瑶瑶');
    for(let n=0;n<5;n++)await next();
    const cheer='#cheer-prop';
    // Compare the visible poses. A browser can change how it antialiases
    // edges after reading a canvas, even when the pose stays the same.
    const frame=()=>get(cheer+' canvas').evaluate(c=>{
      const sample=document.createElement('canvas');
      sample.width=90;sample.height=65;
      const ctx=sample.getContext('2d');
      ctx.drawImage(c,0,0,90,65);
      const pixels=ctx.getImageData(0,0,90,65).data;
      return Array.from({length:90*65},(_,i)=>pixels[4*i+1]*pixels[4*i+3]/255);
    });
    const difference=(a,b)=>a.reduce((total,x,i)=>total+Math.abs(x-b[i]),0)/(255*a.length);
    await text('#dream-text','给坐在我旁边的你');
    const unlit=await frame();
    await press(cheer);await text('#dream-actions','挥一挥');
    const lit=await frame();assert(difference(lit,unlit)>.025);
    await press('#dream-exit');assert(!await get(cheer).isVisible());
    await next();await text('#dream-actions','挥一挥');
    assert(difference(await frame(),lit)<.005);
    await next();await text('#dream-actions','收好应援棒');
    const waving=await frame();assert(difference(waving,lit)>.025);
    await shot('cheer');await audit();
    await press(cheer);assert(difference(await frame(),waving)>.0005);
    await finish();await text('#memory-book','2 / 5');
    await press('[data-place=stage]');
    await text('#dream-actions','重温这段记忆');
    await next();await finish();await text('#memory-book','2 / 5');
    async function film(){
      await press('[data-place=brands]');
      await text('#dream-text','0104');
      for(let n=0;n<6;n++)await next();
      await get('#dream-actions button').last().click();
      await text('#dream-text','拖鞋');await finish();
    }
    if(!mobile)await film();
    await press('[data-place=dining]');
    await page.waitForURL('**#story-dining');
    await clue();await finish();
    await get('#dishes button').nth(mobile?1:3).click();
    for(let i=0;i<3;i++){
      await press('#take-bite');
      if(!i){await text('#dream-text',mobile?'一、二、三':'第一筷子');await shot('meal');}
      await finish();
    }
    await text('#next-clue','回客厅');
    await clue();
    if(mobile)await film();
    await text('#memory-book','4 / 5');
    await clue();
    await text('#dream-letter','一年后的我');
    await audit();await shot('letter');
    for(let n=0;n<6;n++)await next();
    await text('#dream-text','折');
    await next();
    await text('#dream-letter',name);
    assert.equal(await get('#dream-letter b').count(),0);
    await text('.visitor-tag span',name);
    const lines=[];
    for(let n=0;n<30;n++){
      if((await get('#dream-heading').textContent()).includes('· 完'))break;
      if(await get(cheer).isVisible() && (await get('#dream-text').textContent()).includes('小纸条')){
        await text('#dream-actions','递出应援棒');
      }
      lines.push(await get('#dream-text').textContent());
      await next();
    }
    assert(lines.some(l=>l.includes('一直喜欢陈瑶')));
    await text('#dream-text','敲门来答了');
    await shot('end');
    await get('#dream-actions button').last().click();
    const greeting=lines.findIndex(line=>line.includes('这里是104光年吗'));
    for(let n=0;n<9;n++){
      assert.equal(lines[greeting+n],await get('#dream-text').textContent());
      if(n===6)await text('#dream-actions','接过应援棒');
      if(n===7)await text('#dream-actions','一起挥一挥');
      if(n===8){await shot('together');await audit();}
      await next();
    }
    assert(!await get(panel).isVisible());
    await page.waitForURL('**#room');
    await text('#room-guide','0 / 6');
    await text('#edit-visitor',name);
    await press('#edit-visitor');
    await text('#start-story','重温');
    await press('#start-story');
    await text('#dream-text','黑色沙发');
    await press('#dream-exit');
    await get('#dream-actions button').filter({hasText:'自由玩'}).click();
    await page.waitForURL('**#room');
    await press('[data-place=letters]');
    await page.waitForURL('**#letters');
    assert.equal(await get('#saved-letters button').count(),0);
  });
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const browser=await launch();
  try{await checkStory(browser,'index.html');await checkStory(browser,'104光年.html');}
  finally{await browser.close();}
}
