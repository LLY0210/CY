import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {launch, inspect, helpers, shots} from './browser.mjs';

// Plays the whole second act from a finished first act.
export async function checkRift(browser,file,mobile=false){
  await inspect(browser,file,{name:'rift',width:mobile?390:1280,height:mobile?844:800,mobile,room:true},async page=>{
    const {get,text}=helpers(page);
    const press=async selector=>{
      const target=get(selector).first();
      if(mobile)await target.tap();else await target.click();
    };
    const shot=name=>page.screenshot({path:shots+'/rift-'+name+(mobile?'-mobile':'')+'.jpg',quality:90});
    const action=label=>page.locator('#dream-actions button',{hasText:label}).first();
    const next=()=>press('#dream-actions button');
    const words=()=>get('#dream-text').textContent();
    async function until(fragment,limit=30){
      for(let n=0;n<limit;n++){
        if((await words()).includes(fragment))return;
        await next();
      }
      assert.fail('Never reached '+fragment+', stopped at '+await words());
    }
    async function choose(label){
      const button=action(label);
      await button.waitFor();
      if(mobile)await button.tap();else await button.click();
    }
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('qizai.rift.v1')||'null'));
    await page.evaluate(()=>{
      localStorage.setItem('qizai.visitor.v1',JSON.stringify({name:'小星星',avatar:1,visited:[]}));
      localStorage.setItem('qizai.dream.v1',JSON.stringify({awake:true,rabbit:true,first:true,music:true,film:true,dinner:true,identity:true,finished:true,date:'12 月 18 日'}));
      localStorage.setItem('qizai.act2.v1',JSON.stringify({ready:true,date:'12 月 18 日',scene:'clock',rewind:10}));
    });
    await page.reload();
    await text('#start-story','灯亮着');
    await press('#start-story');
    await page.waitForURL('**#story');
    await text('#dream-text','门在身后合上');
    await text('#dream-heading','不是梦');
    await until('抽屉一闪一闪');
    await shot('prologue');
    await text('#dream-actions','去看看书架');
    await next();
    // Walking to the bookshelf opens its drawer, like the first act's clues.
    await text('#memory-book','紊乱点 0 / 6');
    // Between the acts the TV shows static, until the tapes are fixed.
    assert(await get('#home-tv').evaluate(v=>v.classList.contains('snow')&&!v.hidden));
    assert(await get('[data-place=works]').evaluate(b=>b.classList.contains('rift-snow')));
    assert(!await get('[data-place=top]').evaluate(b=>b.classList.contains('rift-snow')));

    async function lock(code){
      for(const [i,digit] of [...code].entries())await get('.rift-wheel input').nth(i).fill(digit);
      await choose('开锁');
    }
    // 1 · 书架抽屉, with three wrong tries for the rabbit.
    await text('#dream-text','书脊上一个字都没有');
    await until('用你记得的事出题');
    await next();
    await get('.rift-lock').waitFor();
    for(let n=0;n<3;n++){await lock('1999');await text('#dream-text','好像不对');}
    await choose('问问白兔');
    await text('#dream-heading','白兔的小提示　1 / 3');
    await text('#dream-text','被大家记住');
    await choose('回到谜题');
    await shot('lock');
    await lock('2015');
    await text('#dream-text','抽屉里躺着一本《影视集》');
    await until('一页一页看');
    await next();
    await text('#dream-heading','紊乱点 1 / 6');
    await next();
    assert(!await get('[data-place=works]').evaluate(b=>b.classList.contains('rift-snow')));
    assert(await get('[data-place=stage]').evaluate(b=>b.classList.contains('rift-snow')));
    assert(await get('[data-place=tv]').isVisible());
    await shot('room');
    await press('[data-place=works]');
    await text('#dream-text','这里已经不闪了');
    await choose('翻开影视集');
    assert.equal(await get('.rift-reader .rift-book:not(.sealed)').count(),27);
    assert.equal(await get('.rift-reader .rift-book.sealed').count(),7);
    await shot('works');
    await choose('合上影视集');
    // The top shelf waits for the other five.
    await press('[data-place=top]');
    await text('#dream-text','玻璃门上一层雾');
    await next();

    // 2 · 钢琴琴凳. Leave halfway and come back.
    const titles=await page.evaluate(()=>QIZAI.items.filter(it=>it.sec==='stage').map(it=>it.title));
    async function place(limit){
      for(let n=0;n<limit;n++){
        const discs=get('.rift-tray button');
        if(!await discs.count())return;
        const name=await discs.first().textContent();
        await discs.first().click();
        await get('.rift-slots button[data-slot="'+(titles.indexOf(name)+1)+'"]').click();
      }
    }
    await press('[data-place=stage]');
    await text('#dream-text','一盒黑胶唱片');
    await until('盒子里还夹着票根');
    await next();
    // Stubs carry the song names only, in show order.
    assert.equal((await get('#dream-letter').textContent()).trim(),titles.map(t=>'《'+t+'》').join('\n'));
    await shot('stubs');
    await choose('按顺序放回唱片');
    await get('.rift-tray button').first().click();
    await get('.rift-slots button[data-slot="2"]').click();
    await text('#dream-text','好像不对');
    // A record that goes back in its place plays its stage clip; tapping a placed record plays it again.
    await page.evaluate(()=>{
      window.playedClips=[];
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        if(/assets\/stage\/|^data:video|^blob:/.test(this.src)){playedClips.push(this.src.slice(0,60));return Promise.resolve();}
        return play.call(this);
      };
    });
    await place(3);
    assert.equal(await page.evaluate(()=>playedClips.length),3,'each placed record plays');
    await get('.rift-slots button[data-slot="1"]').click();
    assert.equal(await page.evaluate(()=>playedClips.length),4,'a placed record plays again');
    assert.equal(await get('.rift-slots button[data-slot="1"]').getAttribute('aria-label').then(s=>s.includes('点一下听')),true);
    assert.equal(await get('.rift-slots button.filled').count(),5);
    assert.equal(await get('.rift-slots button.filled .rift-label').count(),5);
    assert.deepEqual(await get('.rift-slots .rift-round').allTextContents(),['初舞台','一公','二公','三公团秀','三公帮唱','四公','五公团秀','五公双人','总决赛','总决赛双人']);
    await shot('records');
    await page.reload();
    await get('#dream[open]').waitFor({state:'hidden'});
    await press('[data-place=stage]');
    await until('盒子里还夹着票根');await next();await choose('按顺序放回唱片');
    assert.equal(await get('.rift-slots button.filled').count(),5);
    await place(8);
    await text('#dream-text','唱针落下');
    await until('好像也有一张黑色沙发');
    await next();
    await text('#dream-heading','紊乱点 2 / 6');
    await next();

    // 3 · 电视柜: check each date on the calendar first.
    await press('[data-place=tv]');
    await text('#dream-text','电视上只有雪花');
    await until('对一对就知道了');
    await next();
    for(const [date,answer,entry] of [['04.02','《乘风2026》','初见面直播'],['07.30','《九门》','《九门》开播'],['10.17','《星河回响演唱会》绍兴站','《星河回响演唱会》绍兴站']]){
      await get('.rift-choices.tapes button',{hasText:date}).filter({hasText:date}).click();
      await choose('去看挂历');
      await text('#dream-letter',entry);
      await choose('回到录像带');
      await get('.rift-choices button').filter({hasText:answer}).click();
      if(date!=='10.17'){await text('#dream-text','是这个');await choose('看下一盘');}
    }
    await text('#dream-text','三盘都对上了');
    await until('别说出来');
    await shot('sofa');
    await until('别把东西弄乱了');
    await next();
    await text('#dream-heading','紊乱点 3 / 6');
    await next();
    assert(await get('#home-tv').evaluate(v=>!v.classList.contains('snow')&&!v.hidden));

    // 4 · 电子相框
    await press('[data-place=brands]');
    await text('#dream-text','碎成了九块');
    await next();await next();
    await get('.rift-jigsaw').waitFor();
    await shot('jigsaw');
    for(let n=0;n<12;n++){
      const order=(await saved()).progress.frame;
      const from=order.findIndex((tile,i)=>tile!==i);
      if(from<0)break;
      const to=order.indexOf(from);
      await get('.rift-jigsaw button').nth(from).click();
      await get('.rift-jigsaw button').nth(to).click();
      if(order.filter((t,i)=>t!==i).length<=2)break;
    }
    await text('#dream-text','最后一块拼上');
    // The finished jigsaw is her birthday photo shoot; it stays up while they talk about it.
    await page.waitForFunction(()=>document.querySelector('.rift-poster.wide img')?.complete);
    await shot('photo-frame');
    await next();await text('#dream-text','生日写真');
    assert.equal(await get('.rift-poster:not(.wide)').count(),0,'no poster after the photo');
    assert(!(await get('#dream-text').textContent()).includes('冬天'));
    // Jujubes on the little round table, then the endorsement album under the bag.
    await until('红红的大枣');
    await get('.rift-jujube svg').waitFor();
    await text('#dream-actions','尝一颗');
    await shot('jujube');
    await next();
    await text('#dream-text','真好吃');
    await until('都是她拍过的代言照片');
    const posterCount=await page.evaluate(()=>QIZAI.items.filter(it=>it.sec==='endorse').length);
    assert.equal(await get('.rift-album-pages img').count(),posterCount);
    const albumScroll=await get('.rift-album-pages').evaluate(n=>[n.scrollHeight,n.clientHeight]);
    assert(albumScroll[0]>albumScroll[1]+50,'the album scrolls: '+albumScroll);
    await page.waitForFunction(()=>[...document.querySelectorAll('.rift-album-pages img')].every(i=>i.complete&&i.naturalWidth));
    await page.evaluate(()=>Promise.all([...document.querySelectorAll('.rift-album-pages img')].map(i=>i.decode().catch(()=>{}))));
    await shot('album');
    await until('一张一张慢慢换');
    await next();
    await text('#dream-heading','紊乱点 4 / 6');
    await text('#dream-text','小呼跑到玄关');
    await next();
    await text('#next-clue','小呼');

    // 插曲 · 小呼
    await press('[data-place=door]');
    await text('#dream-text','一直盯着门');
    await get('#hu-entry canvas[data-pose=wait]').waitFor();
    await until('我们是来做客的');
    await text('#dream-actions','摸摸小呼');
    await next();await next();

    // 5 · 挂历
    await press('[data-place=calendar]');
    await text('#dream-text','直接就是 11 月 1 日');
    await until('我怎么会不记得');
    await next();
    await get('.rift-month').waitFor();
    for(const key of ['2','9','写上'])await get('.rift-pad button').filter({hasText:new RegExp('^'+key+'$')}).click();
    await text('#dream-text','好像不对');
    for(const key of ['3','1'])await get('.rift-pad button').filter({hasText:new RegExp('^'+key+'$')}).click();
    await shot('calendar');
    await get('.rift-pad button').filter({hasText:'写上'}).click();
    await text('#dream-text','写下「31」');
    // The whole 2026 瑶七日历 comes back, twelve pages to scroll through.
    await until('整本 2026 都回来了');
    assert.equal(await get('.rift-year-pages img').count(),12);
    // The sheets load as they are scrolled to.
    for(let i=0;i<12;i++){
      await get('.rift-year-pages img').nth(i).scrollIntoViewIfNeeded();
      await page.waitForFunction(i=>{const img=document.querySelectorAll('.rift-year-pages img')[i];return img.complete&&img.naturalWidth===2400;},i);
    }
    await page.evaluate(()=>Promise.all([...document.querySelectorAll('.rift-year-pages img')].map(i=>i.decode().catch(()=>{}))));
    await get('.rift-year-pages').evaluate(n=>{n.scrollTop=n.scrollHeight*0.75;});
    await page.waitForFunction(()=>{const n=document.querySelector('.rift-year-pages');return n.scrollTop>0;});
    await shot('year');
    await until('真的好忙啊');
    await until('好好休息');
    await until('门口，小呼的耳朵竖了起来');
    await until('最高的那扇门');
    await next();
    await text('#dream-heading','紊乱点 5 / 6');
    await text('#dream-text','亮起了一扇玻璃门');
    await next();
    assert(await get('[data-place=top]').evaluate(b=>b.classList.contains('rift-snow')));

    // 6 · 书架顶层, then the ending.
    await press('[data-place=top]');
    await text('#dream-text','玻璃门');
    await next();
    await lock('1031');
    await text('#dream-text','一〇三一');
    await next();
    await get('.rift-cabinet').waitFor();
    assert.equal(await get('.rift-cabinet button').count(),9);
    assert.equal(await get('.rift-cabinet button.lit').textContent(),'年度闪耀演员');
    assert.equal(await get('.rift-cabinet .empty').count(),3);
    await shot('cabinet');
    await until('大家也送了她一份礼物');
    await choose('看看那天');
    await get('#archive-detail[open]').waitFor();
    await page.keyboard.press('Escape');
    await get('#archive-detail').waitFor({state:'hidden'});
    await text('#dream-text','她是这样过的');
    await until('留给以后');
    await next();
    await text('#dream-heading','紊乱点 6 / 6');
    await next();
    await text('#dream-heading','我想起来了');
    await next();
    await get('#cheer-prop').waitFor();
    await shot('photo');
    await until('12 月 18 日');
    await until('里面一定也有一个七仔');
    await next();
    await text('#dream-text','嘀、嘀、嘀、嘀');
    await until('我们该走啦');
    await text('#dream-actions','收拾一下');
    await until('你一直夹在相册里');
    await next();
    await choose('读一读');
    await text('#dream-letter','攀枝花');
    await shot('sheet');
    await choose('读完了');
    await until('一行一行');
    await until('灯留着');
    await until('空无一人的客厅');
    assert(!await get('#visitor').isVisible());
    await until('每一个她都还在');
    await next();
    await text('#dream-heading','另一边');
    await until('你也是七仔吗');
    await until('是呀');
    await next();
    await text('#dream-heading','第二幕 · 完');
    await text('#act-credits','第二幕');
    assert.equal((await saved()).finished,true);
    await shot('end');
    await text('#dream-actions','从头再玩一遍');

    // The visitor's view swaps the speakers.
    await choose('换到来客视角');
    await text('#dream-heading','我想起来了');
    const speakers=new Set();
    for(let n=0;n<16;n++){speakers.add(await get('#dream-voice span').textContent());await next();}
    assert(speakers.has('七仔'));
    await press('#dream-exit');
    await choose('先自由玩');
    await page.waitForURL('**#room');
    assert(!await get('[data-place=tv]').isVisible());

    // After the ending, the room stays calm and the story entry replays act one.
    await page.evaluate(()=>{location.hash='story';});
    await page.waitForURL('**#story');
    await text('#memory-book','已完成');
    assert.equal(await get('.place.rift-snow').count(),0);
    await press('[data-place=stage]');
    await choose('打开唱片盒');
    assert.equal(await get('.rift-book.rift-sleeve').count(),10);
    assert.equal(await get('.rift-stub').count(),3);
    await text('#rift-box','见面会');
    await choose('盖上琴凳');

    // Replaying only the second act: its pieces scramble again, act one stays finished.
    const finishedSave=await saved();
    await press('#story-menu');
    await choose('重玩第二幕');
    await text('#dream-text','第一幕的进度');
    await choose('先不了');
    await text('#dream-actions','重温第一幕');
    await choose('重玩第二幕');
    await choose('重新开始第二幕');
    await text('#dream-heading','不是梦');
    await text('#dream-text','往回走了十秒');
    const replayed=await saved();
    assert.equal(replayed.finished,undefined);assert.deepEqual(replayed.points,{});
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('qizai.dream.v1')).finished),true,'act one stays finished');
    await until('都浮起一层细细的雪花');
    await press('#dream-exit');
    await choose('先自由玩');
    await page.evaluate(()=>{location.hash='story';});
    await page.waitForURL('**#story');
    await text('#memory-book','0 / 6');
    assert(await get('.place.rift-snow').count()>=5,'the pieces flicker again');
    // Put the finished save back for the start-over check below.
    await page.evaluate(s=>localStorage.setItem('qizai.rift.v1',JSON.stringify(s)),finishedSave);
    await page.reload();
    await get('#dream[open]').waitFor({state:'hidden'}).catch(()=>{});
    await page.evaluate(()=>{location.hash='story';});
    await text('#memory-book','已完成');

    // Starting over clears both acts after a confirmation; the nickname stays.
    await press('#story-menu');
    await choose('从头再玩一遍');
    await text('#dream-text','谜题也会重新出现');
    await shot('start-over');
    await choose('先不了');
    await text('#dream-actions','重温第一幕');
    await choose('从头再玩一遍');
    await choose('从头开始');
    await text('#dream-text','黑色沙发');
    await text('.visitor-tag span','？？？');
    assert.equal(await page.evaluate(()=>localStorage.getItem('qizai.act2.v1')),'null');
    assert.deepEqual(await saved(),{points:{},progress:{},hints:{}});
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('qizai.visitor.v1')).name),'小星星');
  });
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const browser=await launch();
  try{
    const files=process.argv.slice(2);
    for(const file of files.length?files:['index.html'])await checkRift(browser,file,file!=='index.html');
  }finally{await browser.close();}
}
