// English mode: no Chinese left on screen (other than what visitors write), and the switch works both ways.
// node tests/i18n.mjs [file]. The full story text is covered by running the other tests with I18N_AUDIT=1.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {launch,inspect,helpers,shots} from './browser.mjs';
const browser=await launch();
const file=process.argv[2]||'index.html';
const chinese=page=>page.evaluate(()=>{
  const out=[];
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode()){
    const el=n.parentElement;
    // Credits keep the uploader's own handle (@…); names with no official English stay Chinese.
    const names=(window.I18N_EN.keep||[]).slice().sort((a,b)=>b.length-a.length);
    const text=names.reduce((s,name)=>s.split(name).join(''),n.nodeValue.replace(/@\S+/g,''));
    if(!/[㐀-鿿]/.test(text)||el.closest('[translate="no"],script,style,textarea'))continue;
    if(!el.getClientRects().length||getComputedStyle(el).visibility==='hidden')continue;
    out.push(n.nodeValue.trim().slice(0,60));
  }
  return out;
});
const missing=page=>page.evaluate(()=>I18N.report().missing);
const seen=new Set();
// Keep a list of everything left untranslated for review, then fail.
async function clean(page,where){
  const found=[...await chinese(page),...await missing(page)];
  found.forEach(s=>seen.add(s));
  writeFileSync('output/i18n-left.txt',[...seen].join('\n'));
  assert.deepEqual(found,[],'Chinese left '+where);
}
try{
  for(const mobile of [false,true]){
    const size={mobile,width:mobile?390:1280,height:mobile?844:800};
    const tag=mobile?'-mobile':'';
    // The browser asks for English, so the site starts in English.
    await inspect(browser,file,{name:'english-site',locale:'en-US',...size},async page=>{
      const {get,click}=helpers(page);
      assert.equal(await page.evaluate(()=>document.documentElement.lang),'en');
      await page.screenshot({path:shots+'/en-home'+tag+'.jpg',quality:85});
      for(const id of ['about','works','awards','stage','brands','calendar','letters']){
        await page.evaluate(id=>document.getElementById(id).scrollIntoView(),id);
        await page.waitForTimeout(250);
        await page.screenshot({path:shots+'/en-'+id+tag+'.jpg',quality:85});
      }
      await get('#dates .day').first().click();
      await page.waitForTimeout(250);
      await page.screenshot({path:shots+'/en-day'+tag+'.jpg',quality:85});
      await page.keyboard.press('Escape');
      await clean(page,'on the site');
      // Switch to Chinese and back; the choice outlives the browser language.
      if(!mobile){
        await click('#header [data-lang-switch]');
        await page.waitForLoadState('load');
        await page.waitForSelector('#dates .day');
        assert.equal(await page.evaluate(()=>document.documentElement.lang),'zh-CN');
        assert.equal((await get('#nav a').first().textContent()).trim(),'首页');
        assert.equal((await get('#header [data-lang-switch]').textContent()).trim(),'EN');
        await click('#header [data-lang-switch]');
        await page.waitForLoadState('load');
        await page.waitForSelector('#dates .day');
        assert.equal(await page.evaluate(()=>document.documentElement.lang),'en');
      }
    });
    // The living room and the opening of Act One.
    await inspect(browser,file,{name:'english-room',locale:'en-US',room:true,reducedMotion:'no-preference',...size},async page=>{
      const {get,click}=helpers(page);
      await page.waitForTimeout(400);
      await page.screenshot({path:shots+'/en-door'+tag+'.jpg',quality:85});
      await clean(page,'on the door card');
      await get('#visitor-name').fill('奶糖七仔');
      await click('#start-story');
      for(let i=0;i<6&&await get('#dream').isVisible();i++){
        await page.waitForTimeout(300);
        await page.screenshot({path:shots+'/en-story-'+i+tag+'.jpg',quality:85});
        await click('#dream-actions button:first-child');
      }
      await clean(page,'in the story');
    });
  }
}finally{await browser.close();}
