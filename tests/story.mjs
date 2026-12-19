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
    const next=async()=>press(await get('#cinema').isVisible()?'#cinema-exit':'#dream-actions button');
    const video=get('#cinema video');
    async function checkClip(id,seconds){
      await get('#cinema[open][data-clip="'+id+'"]').waitFor();
      await page.waitForFunction(()=>document.querySelector('#cinema video')?.readyState>=1);
      assert(Math.abs(await video.evaluate(v=>v.duration)-seconds)<.2);
      assert.equal(await get('#cinema-credit').isVisible(),id==='ai-ni');
      if(id==='ai-ni')await text('#cinema-credit','@江江要开心-_');
      assert(await get('#audio').evaluate(a=>a.paused));
      await page.waitForFunction(t=>{
        const v=document.querySelector('#cinema video');
        return v&&!v.paused&&!v.seeking&&v.currentTime>t;
      },id==='ten-seconds'?18:0);
      assert(await video.evaluate(v=>!v.muted&&v.playsInline));
      if(id==='ai-ni')await text('#cinema-line','那两个音符响起来的时候');
      if(id==='ai-ni'){
        assert(!await get('#cinema-main').isVisible());
        assert(await video.evaluate(v=>v.controls));
        await video.evaluate(v=>v.pause());
        assert(!await get('#cinema-main').isVisible());
        await video.evaluate(v=>v.play());
      }
    }
    const seek=t=>video.evaluate((v,t)=>{v.currentTime=t;},t);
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
    if(!mobile)assert.equal(await get('.postcard-scatter img').count(),22);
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
    const today=await page.evaluate(()=>{const d=new Date();return (d.getMonth()+1)+' 月 '+d.getDate()+' 日';});
    await next();await next();await next();
    await text('#dream-heading',today);await text('#dream-text','00:20');
    await next();
    const opening=get('#meal-player audio');
    await page.waitForFunction(()=>document.querySelector('#meal-player audio')?.currentTime>.08);
    assert(await opening.evaluate(a=>Math.abs(a.duration-19.57)<.1));
    await text('#dream-text','我发现有特别多粉丝');
    await shot('opening');await audit();
    await press('#meal-player');assert(await opening.evaluate(a=>a.paused));
    await opening.evaluate(a=>{a.currentTime=8.7;});
    await get('#dream-text').filter({hasText:'初心'}).waitFor();
    await press('#dream-exit');assert.equal(await opening.count(),0);
    await next();await get('#dream-text').filter({hasText:'初心'}).waitFor();
    await opening.evaluate(a=>{a.currentTime=19.3;});
    await press('#meal-player');
    await get('#meal-player').filter({hasText:'再听一遍'}).waitFor();
    await text('#dream-text','他们一开始喜欢的我的那个样子');
    await press('#meal-player');await next();
    assert.equal(await opening.count(),0);
    await text('#dream-text',today);await next();await text('#dream-text','现在，你还喜欢她吗？');
    await text('#dream-voice','录音下的留言');
    await finish();
    await text('.visitor-tag span','？？？');
    await press('#wall-scroll');await text('#dream-text','好眼熟');await next();
    await press('[data-place=calendar]');await text('#dream-text',today);
    await get('#dream-actions button').last().click();
    await text('#memory-book','0 / 5');
    await audit();
    await press('[data-place=letters]');
    await text('#dream-text','偷看');
    await get('#dream-actions button').last().click();
    await clue();await text('#dream-text','兔子');await finish();
    await text('#next-clue','红相册');await clue();
    await text('#dream-heading','第二章 · 九门档案');
    const photo='#story-photo img:not([hidden])';
    async function checkPhoto(name,id){
      await helpers(page).decode(photo);
      await text('#story-photo span',name);
      const bounds=await get(photo).boundingBox(),panel=await get('#dream-panel').boundingBox();
      assert(bounds.height>100&&bounds.y+bounds.height<panel.y);
      await shot(id);
      await press('#story-photo');
      await helpers(page).decode('#viewer img');
      await text('#viewer .view-caption',name);
      if(id==='hjn'){
        const checkFrame=async()=>{
          const img=get('#viewer img');
          const frame=await img.boundingBox();
          assert(frame.height/frame.width<1.46);
          assert.equal(await img.evaluate(el=>getComputedStyle(el).objectFit),'cover');
        };
        await checkFrame();await shot('hjn-large');
        await press('#viewer .magnify');await checkFrame();
      }
      await press('#viewer .close');
    }
    await checkPhoto('霍锦年','hjn');
    await text('#dream-actions','查阅档案');await next();
    await text('#dream-text','霍锦年');
    const record=get('#album-print');
    assert(await record.isVisible());
    await text('#album-print span','霍锦年');
    await helpers(page).decode('#album-print img');
    await shot('record');await audit();
    await press('#album-print');
    await get('#viewer .zoomed').waitFor();
    await text('#viewer .view-caption','霍锦年');
    // Both the given name and the portrait must be visible on first zoom.
    assert(await get('#viewer .view-content').evaluate(box=>{
      const bounds=box.getBoundingClientRect(),img=box.firstElementChild.getBoundingClientRect();
      return img.x+img.width*.42>=bounds.left && img.x+img.width*.87<=bounds.right &&
        img.y+img.height*.095>=bounds.top && img.y+img.height*.30<=bounds.bottom;
    }));
    await shot('record-detail');await audit();
    await press('#viewer .magnify');
    assert(!await get('#viewer .zoomed').isVisible());
    await press('#viewer .close');
    await press('#dream-exit');assert(!await record.isVisible());
    await next();assert(await record.isVisible());
    await press('#dream-actions button:last-child');
    await get('#viewer .zoomed').waitFor();
    await page.keyboard.press('Escape');
    await get('#viewer').waitFor({state:'hidden'});
    assert(await record.isVisible());
    await next();await next();await next();
    await text('#dream-letter','《九门》 · 霍锦年');
    await press('#dream-actions button:last-child');
    assert(await record.isVisible());await next();await next();await next();
    await text('#dream-text','像不像她');await next();
    await text('#dream-text','还有好几页');await next();
    for(const [name,id,line] of [['岳绮罗','yql','红斗篷'],['白晓荷','bxh','无框眼镜'],['李意迟','lyc','爆米花']]){
      await text('#dream-text',line);await checkPhoto(name,id);
      if(id==='yql'){
        const [forward,back]=await get('#dream-actions button').evaluateAll(nodes=>nodes.map(b=>b.getBoundingClientRect()));
        assert(forward.y>back.y||forward.x>back.x,'下一页应在上一页的右边或下一行');
        await get('#dream-actions button').nth(1).click();
        await text('#story-photo span','霍锦年');
        await press('#dream-actions button:first-child');
        await press('#dream-exit');await next();await text('#dream-text',line);
        await audit();
      }
      await next();
    }
    await text('#dream-text','霍锦年、岳绮罗、白晓荷、李意迟');
    await text('#memory-book','0 / 5');await next();
    await text('#dream-actions','拿起照片');await next();await next();await next();
    await text('#dream-text','两颗小星星');await shot('stars');await next();
    await text('#dream-voice','初见');await finish();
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
    await checkClip('ai-ni',234.23);
    await seek(61);
    await page.waitForFunction(()=>document.querySelector('#cinema video').currentTime>=61);
    await press('#cinema-extra');await shot('concert');
    await next();
    await text('#dream-text','琴键上');await next();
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
    await press('#wall-scroll');await text('#dream-text','陈瑶');await next();
    await helpers(page).decode('#dream-scroll img');await shot('scroll');await audit();await next();
    await press('[data-place=about]');await text('#dream-text','2015');await next();
    await press('[data-place=stage]');
    await text('#dream-actions','重温这段记忆');
    await next();await finish();await text('#memory-book','2 / 5');
    async function film(){
      await press('[data-place=brands]');
      await text('#dream-text','初雪');
      for(let n=0;n<6;n++)await next();
      await text('#dream-heading','第二场雪');
      await text('#dream-text','初雪那天');await next();
      await text('#dream-text','没那么在意');await next();
      await text('#dream-text','她拍给七仔看的雪');await next();
      await text('#dream-text','第二次下雪');await next();
      await text('#dream-text','录像日期');await next();
      await checkClip('snow',12.03);
      await seek(11.45);
      await get('#snow-touch').waitFor();
      assert(await video.evaluate(v=>v.paused&&Math.abs(v.currentTime-11.2)<.05));
      await shot('snow');
      await press(mobile?'#snow-touch':'#cinema-main');
      await get('#cinema-main').filter({hasText:'下一句'}).waitFor();
      for(const line of ['冻紫','还以为她没想起我们','就是想分享给我们','不用再一次次去猜了']){
        await text('#cinema-line',line);await press('#cinema-main');
      }
      await text('#cinema-line','快把手揣回兜里');
      await text('#cinema-main','回她一颗心');await press('#cinema-main');
      await checkClip('heart',34.32);
      await seek(25.6);
      await page.getByRole('button',{name:'当然满意！'}).waitFor();
      assert(await video.evaluate(v=>v.paused));
      assert(await get('#flying-heart').isVisible());
      await shot('heart');await press('#cinema-main');
      await seek(28);await get('#flying-heart').waitFor({state:'hidden'});
      await seek(33.9);
      await page.getByRole('button',{name:'回她一颗心'}).waitFor();
      assert(await get('#flying-heart').isVisible());
      await press('#cinema-main');await text('#cinema-line','回你一颗');
      await finish();
    }
    if(!mobile)await film();
    await press('[data-place=dining]');
    await page.waitForURL('**#story-dining');
    assert(!await get('#guest-recipes').isVisible());
    await shot('dining');
    const beforeReading=await page.evaluate(()=>localStorage.getItem('qizai.dream.v1'));
    await press('[data-place=recipes]');
    await press('#recipe-list button:last-child');
    await text('#recipe-pages article:visible','川式土豆泥');
    await page.keyboard.press('Escape');
    await get('#recipe-book').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>localStorage.getItem('qizai.dream.v1')),beforeReading);
    assert(page.url().endsWith('#story-dining'));
    await press('[data-place=coffee]');await text('#room-note','外卖买的咖啡豆');
    await press('[data-place=cake]');await text('#room-note','拿破仑');
    await get('#visitor img').waitFor();
    const type=selector=>get(selector).evaluate(el=>getComputedStyle(el).font);
    assert.equal(await type('#dream-text'),await type('#cinema-line'));
    assert.equal(await type('#dream-text'),await type('#dream-letter'));
    assert.equal(await type('#dream-heading'),await type('#cinema-title'));
    assert.equal(await type('#dream-voice'),await type('#cinema-speaker'));
    await press('#room-music');
    await page.waitForFunction(()=>!document.querySelector('#audio').paused);
    await clue();
    const msg=get('#meal-player audio');
    const playing=()=>page.waitForFunction(()=>{
      const a=document.querySelector('#meal-player audio');
      return a&&!a.paused&&a.currentTime>.08;
    });
    await playing();
    assert(await msg.evaluate(a=>Math.abs(a.duration-7)<.1));
    assert(await get('#audio').evaluate(a=>a.paused));
    await text('#dream-text','我希望自己可以三餐按时吃饭，照顾好自己。');
    await text('#dream-text','也希望大家在工作之余照顾好自己哦。');
    await shot('meal-note');await audit();
    await press('#meal-player');assert(await msg.evaluate(a=>a.paused));
    await press('#meal-player');await playing();
    await press('#dream-exit');assert.equal(await msg.count(),0);
    await next();await playing();
    await msg.evaluate(a=>{a.currentTime=6.85;});
    await get('#meal-player').filter({hasText:'再听一遍'}).waitFor();
    await press('#meal-player');await playing();
    await next();await text('#dream-text','这人怎么连我打算干什么都知道');
    assert.equal(await msg.count(),0);
    await page.waitForFunction(()=>!document.querySelector('#audio').paused);
    // 一打明信片 before dinner: flip through the pile, then eat.
    await next();await text('#dream-text','一摞明信片');
    await next();await text('#dream-voice','明信片　1 / 22');await text('#dream-text','七仔是谁');
    const ink=get('#rift-box .postcard-ink');
    for(const img of ['.postcard-paper','.postcard-ink'])
      assert(await get('#rift-box '+img).evaluate(async img=>{await img.decode();return img.naturalWidth>600;}),img);
    await page.waitForTimeout(450);
    assert.match(await ink.getAttribute('alt'),/偷偷地看着/);
    await text('#rift-box .postcard-page','01 / 22');
    await shot('postcard');await audit();
    await next();await text('#dream-voice','2 / 22');await text('#dream-text','小圆章');
    for(let n=2;n<22;n++)await next();
    await text('#dream-voice','22 / 22');await text('#dream-text','写的全是同一个名字');
    assert.equal(await get('#dream-actions button').count(),1);
    await text('#dream-actions','收好明信片');
    await next();await text('#dream-text','到底是谁');await next();await text('#dream-actions','坐下点菜');
    await next();
    await press('#table-recipes');
    await get('#recipe-book[open]').waitFor();
    await press('#recipe-book [data-close]');
    await get('#dishes button').nth(mobile?1:3).click();
    for(let i=0;i<3;i++){
      await press('#take-bite');
      if(!i){await text('#dream-text',mobile?'先咬一块酥肉':'第一筷子');await shot('meal');}
      if(i===1){
        await next();await text('#dream-text','半空');await next();
        await text('#dream-text','我在给谁留呀');await shot('share');await next();
        await text('#dream-text','两双筷子');
      }
      if(i<2){await finish();continue;}
      await text('#meal-finish',mobile?'最后一根面条也吃完啦':'只剩辣椒啦');
      await next();await text('#dream-text','那把椅子');await next();await next();await next();
      await text('#dream-text',mobile?'什么都没拍着的录像':'桌上多出来的那双筷子');
      await text('#dream-voice','三餐按时吃饭奖');await shot('meal-prize');
      await press('#dream-actions button:last-child');await playing();
      assert(await msg.evaluate(a=>Math.abs(a.duration-20)<.1));
      await text('#dream-text','我要给自己颁的奖项是');
      await msg.evaluate(a=>{a.currentTime=4.8;});
      await get('#dream-text').filter({hasText:'三餐按时吃饭奖'}).waitFor();
      await shot('meal-award');await audit();
      await msg.evaluate(a=>{a.currentTime=17;});
      await get('#dream-text').filter({hasText:'照顾好自己哦'}).waitFor();
      await next();assert.equal(await msg.count(),0);await next();
    }
    await press('#room-music');
    await text('#next-clue','回客厅');
    await clue();
    if(mobile)await film();
    await text('#memory-book','4 / 5');
    await clue();
    await text('#dream-actions','揉揉眼睛');await next();
    await text('#dream-text','靠窗的黑色沙发');await next();
    await text('#dream-letter','现在的我');
    await audit();await shot('letter');
    for(let n=0;n<6;n++)await next();
    await text('#dream-text','折');
    await next();
    await text('#dream-letter',name);await text('#dream-letter','某年 '+today);
    assert.equal(await get('#dream-letter b').count(),0);
    await text('.visitor-tag span',name);
    const lines=[];
    const textWhenReady=label=>get('#cinema-main').filter({hasText:label}).waitFor();
    for(let n=0;n<40;n++){
      if(await get('#cinema').isVisible()){
        await checkClip('ten-seconds',30.18);
        await seek(25.87);
        await textWhenReady('倒回去 10 秒');
        assert(await video.evaluate(v=>v.paused&&Math.abs(v.currentTime-25.77)<.04));
        await shot('rewind');await press('#cinema-main');
        assert(await video.evaluate(v=>v.currentTime>=15.7&&v.currentTime<17));
        await seek(25.85);await textWhenReady('从头看');
        await press('#cinema-main');assert(await video.evaluate(v=>v.currentTime<1));
        await next();continue;
      }
      if((await get('#dream-heading').textContent()).includes('· 完'))break;
      if(await get(cheer).isVisible() && (await get('#dream-text').textContent()).includes('小纸条')){
        await text('#dream-actions','递出应援棒');
      }
      if((await get('#dream-text').textContent())==='现在，你还喜欢她吗？'){
        await text('#dream-voice','以前的留言');
        assert(!await page.evaluate(()=>window.speechSynthesis?.speaking));
      }
      if((await get('#dream-text').textContent()).includes('每一张都写着')){
        assert(await get('#rift-box .postcard').isVisible());await shot('postcards-mine');
      }
      lines.push(await get('#dream-text').textContent());
      await next();
    }
    assert(lines.includes('现在，你还喜欢她吗？'));
    assert(lines.some(l=>l.includes('一直喜欢陈瑶')));
    assert(lines.some(l=>l.includes('隔世楼')));
    assert(lines.some(l=>l.includes('也是写给我的')));
    assert(!await get('#cinema video').count());
    for(const cue of ['秒针往回','下面的名字','敲门来应了','自己往回退了十秒'])
      assert(lines.some(line=>line.includes(cue)),cue);
    await text('#dream-heading','第一幕 · 完');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('qizai.act2.v1')).rewind),10);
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
    await text('#start-story','灯亮着');
    await press('#open-cinema');await get('#cinema-list').waitFor();
    await press('#cinema-list [data-clip=heart]');await checkClip('heart',34.32);
    await press('#cinema-exit');await press('#cinema-exit');
    await text('#start-story','灯亮着');
    await press('#start-story');
    await text('#dream-text','门在身后合上');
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
