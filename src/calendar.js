'use strict';
(() => {
  const { $, $$, asset, escape:esc, months, pad, gallery, reduced } = Site;
  const weekday = '日一二三四五六';
  const weekdaysEn = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const monthNames = '一 二 三 四 五 六 七 八 九 十 十一 十二'.split(' ');
  const categories = {p:'课程排练',v:'录制拍戏',b:'拍摄商务',t:'出行',e:'演出活动',g:'品牌官宣',n:'综艺节目',j:'剧集播出'};
  const platforms = {w:'微博',r:'小红书',d:'抖音'};
  const accounts = ['陈瑶','工作室','瑶可摘星辰'];
  const pictures = months.map(m=>({src:m.image,title:'瑶七日历 · 2026 年 '+m.month+' 月',note:m.note}));
  const dates = $('#dates');
  let month=0, day=0, simple=false;
  let previousImage=0;
  function today() {
    const values=Site.beijingDate();
    return values.year===2026?[values.month,values.day]:null;
  }
  function renderMonth() {
    const mo=months[month-1];
    if(previousImage!==month) {
      $('#month-image').src=asset(mo.image);
      $('#month-image').alt=pictures[month-1].title;
      previousImage=month;
    }
    const active=mo.days.filter(d=>d.slice(2,6).some(v=>v.length)).length;
    $('#simple-month').textContent='2026 年 '+month+' 月';
    $('#month-summary').textContent=month+' 月 · 有记录 '+active+' 天'+(mo.note?'　'+mo.note:'');
    for (const btn of $$('#month-nav button')) btn.setAttribute('aria-pressed',String(+btn.dataset.month===month));
    dates.innerHTML=mo.rects.map(([x,y,w,h],i)=>{
      const entries=mo.days[i][2].map(([,event])=>event).join('、');
      const short=mo.days[i][0];
      const flag=mo.days[i][6]?'special':entries?'planned':'';
      const place=i===0?'grid-column-start:'+(mo.offset+1)+';':'';
      return '<button class="day '+flag+'" data-date="'+(i+1)+'" style="'+place+'left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+
        '%" aria-label="'+month+'月'+(i+1)+'日'+(entries?'，'+esc(entries):'')+'"><span>'+(i+1)+'</span><small>'+esc(short)+'</small></button>';
    }).join('');
  }
  function social(d) {
    // w14d means fourteen Weibo posts and one Douyin post for the same account.
    const lists=d.slice(3,6).map((token,i)=>{
      if (!token) return '';
      const totals={};
      for (const [,key,n] of token.matchAll(/([wrd])(\d*)/g)) totals[key]=(totals[key]||0)+(Number(n)||1);
      const unit=n=>window.I18N?.lang==='en'?(n===1?'post':'posts'):'条';
      const posts=Object.entries(totals).map(([k,n])=>'<span>'+platforms[k]+' <b>'+n+'</b> '+unit(n)+'</span>').join('');
      return '<div class="account"><strong>'+accounts[i]+'</strong><div>'+posts+'</div></div>';
    }).join('');
    return lists || '<p class="quiet">'+(month===12?'12 月的平台动态还未收录。':'当天暂无更新记录。')+'</p>';
  }
  function renderDay() {
    const d=months[month-1].days[day-1];
    const current=today();
    const isToday=current && current[0]===month && current[1]===day;
    for (const button of $$('.day',dates)) {
      const chosen=+button.dataset.date===day;
      button.setAttribute('aria-pressed',String(chosen));
      button.tabIndex=chosen?0:-1;
    }
    $('#date-label').innerHTML=pad(month)+'<i> / </i>'+pad(day)+(d[6]?'<span aria-label="特别日">✦</span>':'');
    const lunar=(d[1]===0?'农历':'')+d[0];
    const wd=new Date(2026,month-1,day).getDay();
    if(window.I18N?.lang==='en'){
      // English: weekday, then the lunar date or the festival in words (cells show the short form).
      const name=I18N.t(d[0]), lunarDay=name.match(/^L(\d+)$/);
      $('#date-meta').textContent=(isToday?'Today · ':'')+weekdaysEn[wd]+' · '+(lunarDay?'lunar day '+lunarDay[1]:name);
    } else $('#date-meta').textContent=(isToday?'今天 · ':'')+'星期'+weekday[wd]+'　'+lunar;
    $('#prev-day').disabled=month===1 && day===1;
    $('#next-day').disabled=month===12 && day===31;
    $('#events').innerHTML=d[2].length ? d[2].map(([cat,event])=>
      '<p class="event" data-category="'+cat+'"><span>'+categories[cat]+'</span>'+esc(event)+'</p>').join('') :
      '<p class="quiet">当天没有收录行程。</p>';
    $('#updates').innerHTML=social(d);
    for(const button of $$('#bookmarks button')) button.setAttribute('aria-pressed',String(button.dataset.day===month+'-'+day));
  }
  function go(m,d) {
    if (!months[m-1]?.days[d-1]) return;
    const change=month!==m;
    month=m;day=d;
    if (change) renderMonth();
    renderDay();
  }
  function showAgenda() {
    if (matchMedia('(max-width:825px)').matches) {
      const panel=$('.agenda');
      if (panel.getBoundingClientRect().top + 290 > window.innerHeight)
        panel.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    }
  }
  function step(delta) {
    const date=new Date(2026,month-1,day+delta);
    if(date.getFullYear()===2026) go(date.getMonth()+1,date.getDate());
  }
  // 二月 is also a lunar month name in the day cells, so English month buttons are written here.
  const monthsEn='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  $('#month-nav').innerHTML=monthNames.map((name,i)=>'<button data-month="'+(i+1)+'">'+(window.I18N?.lang==='en'?monthsEn[i]:name+'月')+'</button>').join('');
  $('#month-nav').onclick=e=>{
    const button=e.target.closest('button');
    if (!button) return;
    const m=+button.dataset.month;
    if (month!==m) go(m,1);
  };
  dates.onclick=e=>{
    const button=e.target.closest('.day');
    if (button) { go(month,+button.dataset.date);showAgenda(); }
  };
  dates.onkeydown=e=>{
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
    if (!delta) return;
    e.preventDefault();
    step(delta);
    $('.day[aria-pressed="true"]',dates).focus({preventScroll:true});
  };
  $('#prev-day').onclick=()=>step(-1);
  $('#next-day').onclick=()=>step(1);
  $('#bookmarks').onclick=e=>{
    const button=e.target.closest('button');
    if (button) {
      go(...button.dataset.day.split('-').map(Number));
      $('.agenda').scrollIntoView({block:'nearest'});
    }
  };
  $('#enlarge-month').onclick=()=>{
    const [x,y,w,h]=months[month-1].rects[day-1];
    gallery(pictures.map((photo,i)=>i===month-1 ?
      {...photo,focus:[(x+w/2)/100,(y+h/2)/100]} : photo),month-1);
  };
  $('#switch-month-view').onclick=e=>{
    simple=!simple;
    $('.calendar-art').classList.toggle('simple',simple);
    e.currentTarget.setAttribute('aria-pressed',String(simple));
    e.currentTarget.textContent=simple?'回到月历':'大字日期';
    $('#simple-header').hidden=$('#month-legend').hidden=!simple;
    $('#month-image').hidden=simple;
  };
  for (const link of $$('[data-today]')) {
    const current=today();
    link.setAttribute('aria-label',current?'今日行程（北京时间）':'2026 年历');
    if (!current) {
      if (link.id==='today') link.hidden=true;
      else $('span',link).textContent='2026 年历';
    }
    link.title=current?'今日行程（北京时间）':'2026 年历';
    link.onclick=e=>{
      e.preventDefault();
      const date=today();
      if (date) go(...date);
      const anchor=matchMedia('(max-width:825px)').matches ? $('.agenda') : $('#calendar');
      anchor.scrollIntoView({block:'start'});
    };
  }
  Site.openDate=(m,d)=>{
    go(m,d);
    const anchor=matchMedia('(max-width:825px)').matches ? $('.agenda') : $('#calendar');
    anchor.scrollIntoView({block:'start'});
  };
  go(10,31);
})();
