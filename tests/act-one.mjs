// Run after node tools/build.mjs --act-one. Check the local-only scene picker.
import assert from 'node:assert/strict';
import {launch,inspect,helpers,shots} from './browser.mjs';
const browser=await launch();
const file='output/醒在104光年·第一幕.html';
try{
  for(const mobile of [true,false]){
    await inspect(browser,file,{name:'act-one',room:true,mobile,width:mobile?390:1280,
      height:mobile?844:800,reducedMotion:'no-preference'},async page=>{
      const {get,click,text}=helpers(page);
      const next=()=>click('#dream-actions button:first-child');
      const pick=name=>get('#dream-actions button').filter({hasText:name}).first().click();
      const shot=name=>page.screenshot({path:shots+'/act-one-'+name+(mobile?'-mobile':'')+'.jpg',quality:92});
      const choose=async name=>{await click('#preview-scenes');await pick(name);};
      const leave=async()=>{await click('#dream-exit');await pick('回到门口');};
      const progress=()=>page.evaluate(()=>localStorage.getItem('qizai.dream.preview.v1'));
      await click('#start-story');
      for(let i=0;i<18&&await get('#dream').isVisible();i++)await next();
      await click('#story-menu');await pick('回到门口');
      const save=await progress();
      assert(JSON.parse(save).awake);
      await choose('角色长卷');await next();
      await helpers(page).decode('#dream-scroll img');
      await click('#dream-scroll button:last-child');
      await page.waitForFunction(()=>document.querySelector('#dream-scroll div').scrollLeft>0);
      await leave();
      await choose('片尾');await next();await next();
      await get('#prop-caption').filter({hasText:'00:20'}).waitFor();
      await next();await page.waitForTimeout(1100);await shot('end');
      assert.equal(await page.evaluate(()=>localStorage.getItem('qizai.act2.preview.v1')),null);
      await next();await click('#edit-visitor');
      if(mobile){
        for(const [i,food] of ['豆腐','面','鱼肚','鸡肉','拿破仑','吐司'].entries()){
          // Fridge note, then the postcard pile before ordering.
          await choose('餐桌');await next();await next();await next();await next();await pick('先吃饭');await next();await next();
          if(i<4)await get('#dishes button').nth(i).click();
          else await click(i===4?'#order-cake':'#order-toast');
          for(let n=0;n<2;n++){await click('#take-bite');await next();}
          await text('#dream-text',food);await text('#dream-text','半空');
          await next();await next();await next();await click('#take-bite');
          await get('#meal-finish').waitFor();
          await leave();
        }
      }
      assert.equal(await progress(),save);
      await click('#start-story');await text('#memory-book','0 / 5');
      assert(!await get('#dream').isVisible());
    });
  }
}finally{await browser.close();}
