import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { helpers } from './browser.mjs';

const { months } = JSON.parse(readFileSync('data/archive.js','utf8').match(/window\.QIZAI = ([\s\S]*);\s*$/)[1]);

export async function fullYear(page) {
  const { click,decode }=helpers(page);
  let entries=0, events=0;
  const posts=[0,0,0], accounts=['陈瑶','工作室','瑶可摘星辰'];
  const pad=value=>String(value).padStart(2,'0');
  for(const mo of months) {
    await click('[data-month="'+mo.month+'"]');
    await decode('#month-image');
    const printed=await page.evaluate(async()=>{
      const $=sel=>document.querySelector(sel);
      const all=sel=>[...document.querySelectorAll(sel)];
      const result=[];
      const sheet=$('#month-image');
      if(sheet.naturalWidth!==1350 || sheet.naturalHeight!==1800) throw Error('Calendar resolution');
      sheet.scrollIntoView({block:'center'});
      for (const button of all('#dates button')) {
        const {x,y,width,height}=button.getBoundingClientRect();
        const hit=document.elementFromPoint(x+width/2,y+height/2);
        if (!button.contains(hit)) throw Error('Occluded day '+button.ariaLabel);
        button.click();
        result.push({
          date:$('#date-label').textContent.trim().replace('✦',''),
          weekday:$('#date-meta').textContent,
          selected:all('#dates button[aria-pressed=true]').map(b=>b.dataset.date),
          events:all('#events .event').map(e=>[e.dataset.category,e.lastChild.textContent]),
          posts:all('#updates .account').map(row=>[row.querySelector('strong').textContent,
            [...row.querySelectorAll('span')].map(s=>s.textContent)]),
          empty:$('#updates .quiet')?.textContent,
        });
      }
      $('#switch-month-view').click();
      const bounds=$('.calendar-art').getBoundingClientRect();
      for(const button of all('#dates button')) {
        const b=button.getBoundingClientRect();
        if(b.width<36 || b.height<38 || b.top<bounds.y || b.bottom>bounds.bottom+1 ||
          !button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
          throw Error('Overlapping large date '+button.ariaLabel);
      }
      $('#switch-month-view').click();
      return result;
    });
    assert.equal(printed.length,mo.days.length);
    for(const [i,record] of printed.entries()) {
      const expected=mo.days[i];
      const label=pad(mo.month)+' / '+pad(i+1);
      assert.equal(record.date,label);
      assert.deepEqual(record.selected,[String(i+1)]);
      assert(record.weekday.includes('星期'+'日一二三四五六'[new Date(2026,mo.month-1,i+1).getDay()]));
      assert(record.weekday.includes(expected[0]));
      assert.deepEqual(record.events,expected[2],label);
      const updates=[];
      for(let j=0;j<3;j++) {
        const counts=new Map();
        for(const str of expected[j+3].match(/[rdw]\d*/g)||[]) {
          const key={w:'微博',r:'小红书',d:'抖音'}[str[0]];
          const n=str.length>1 ? Number(str.slice(1)) : 1;
          counts.set(key,(counts.get(key) || 0)+n);
          posts[j]+=n;
        }
        if(counts.size) updates.push([accounts[j],[...counts].map(([key,n])=>key+' '+n+' 条')]);
      }
      assert.deepEqual(record.posts,updates,label);
      if(!updates.length) assert.equal(record.empty,mo.month===12?'12 月的平台动态还未收录。':'当天暂无更新记录。');
      entries++;
      events+=record.events.length;
    }
  }
  assert.equal(entries,365);
  assert.equal(events,324);
  assert.deepEqual(posts,[467,443,26]);
  console.log('Verified 12 full-resolution calendar sheets and both views, all 365 dates, 324 events, and every account count.');
}

// Browser is in Europe/Berlin. The calendar follows midnight in Shanghai.
export async function beijingBoundary(page) {
  const { click,text,get }=helpers(page);
  await page.clock.setFixedTime(new Date('2026-10-30T16:01:00Z'));
  await page.reload();
  await click('[data-month="6"]');
  await click('.today-link');
  await text('#date-label','10 / 31');
  await text('#date-meta','今天');
  const titles=()=>get('.role-title b').allTextContents();
  const filter=name=>click('#status-filter [data-group="'+name+'"]');
  await page.clock.setFixedTime(new Date('2026-12-16T09:59:00Z'));
  await filter('待播');
  assert.deepEqual((await titles()).slice(0,2),['新聊斋','心诉']);
  await page.clock.setFixedTime(new Date('2026-12-16T10:00:00Z'));
  await filter('已播');
  assert.deepEqual((await titles()).slice(0,2),['新聊斋','九门']);
  await page.clock.setFixedTime(new Date('2026-12-18T11:29:59Z'));
  await filter('全部');
  await text('.role-card[aria-current=true]','心诉');
  await text('.role-card[aria-current=true]','2026.12.18待播');
  await page.clock.setFixedTime(new Date('2026-12-18T11:30:00Z'));
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  assert.equal((await titles()).indexOf('心诉'),4);
  await filter('已播');
  assert.deepEqual((await titles()).slice(0,3),['心诉','新聊斋','九门']);
  await text('.role-card[aria-current=true]','2026.12.18已播');
  await filter('待播');
  assert.equal((await titles()).length,4);
  await page.clock.setFixedTime(new Date('2026-12-19T15:59:00Z'));
  await click('[data-group="拍摄中"]');
  await text('.role-card','待开机');
  await page.clock.setFixedTime(new Date('2026-12-19T16:01:00Z'));
  await click('[data-group="拍摄中"]');
  await text('.role-card','拍摄中');
  await page.clock.setFixedTime(new Date('2026-12-31T16:01:00Z'));
  await page.reload();
  await text('.today-link','2026 年历');
  assert(await get('#today').isHidden());
  await click('[data-month="12"]');
  await click('[data-date="31"]');
  await text('#date-label','12 / 31');
  await text('#date-meta','星期四');
}
