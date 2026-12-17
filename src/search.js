'use strict';
(() => {
  const { $, months, pad, icon, modal, openRecord, openDate } = Site;
  const dialog=$('#search-dialog'), query=$('#query'), results=$('#results');
  const kinds={works:'影视',bio:'人物',gala:'晚会',stage:'舞台',concert:'演唱会',quote:'语录',variety:'综艺',award:'奖项',endorse:'代言'};
  const tidy = value => String(value).normalize('NFKC').toLowerCase().replace(/[\s《》·，。/“”-]/g,'');
  const index=window.QIZAI.items.map(it=>({
    get workOrder(){return it.workOrder;},
    kind:kinds[it.sec],title:it.sec==='bio'?'关于陈瑶':it.title,
    meta:[it.date,it.sub].filter(Boolean).join('　·　'),
    keys:tidy([kinds[it.sec], it.title,it.date,it.sub,it.note,it.sec==='bio'?'Sebrina Chen 七仔':''].join(' ')),
    action:()=>openRecord(it)
  }));
  for (const month of months) month.days.forEach((day,i)=>{
    const date=pad(month.month)+'.'+pad(i+1);
    const cn=month.month+'月'+(i+1)+'日';
    const events=day[2].map(([,s])=>s).join('、');
    index.push({
      kind:'日历',title:cn+(events?'  ·  '+events:''),meta:'2026.'+date,
      keys:tidy([events,events.replace(/(乘风|浪姐)2026/g,'乘风'),'日历',cn,'2026.'+date,'2026-'+date.replace('.','-'),day[1]?day[0]:'',
        date==='10.31'?'陈瑶生日':''].join(' ')),
      action:()=>openDate(month.month,i+1)
    });
  });
  const hot=['岳绮罗','陈瑶生日','乘风','霍元甲','星河回响','九门'];
  for(const name of hot) {
    const button=document.createElement('button');
    button.textContent=name;
    button.onclick=()=>{query.value=name;search();query.focus();};
    $('#suggestions').append(button);
  }
  function search() {
    const term=tidy(query.value);
    const matches=term ? index.filter(it=>it.keys.includes(term)).sort((a,b)=>
      Number(tidy(b.title).startsWith(term))-Number(tidy(a.title).startsWith(term)) ||
      (a.workOrder ?? index.length)-(b.workOrder ?? index.length)) : [];
    $('#suggestions').hidden=!!term;
    $('#result-count').textContent=term ? (matches.length?'找到 '+matches.length+' 条记录':'没有找到相关记录，换个关键词试试。') : '';
    results.replaceChildren();
    for(const result of matches) {
      const row=document.createElement('button');
      row.innerHTML='<span></span><b></b><small></small>'+icon('out');
      $('span',row).textContent=result.kind;
      $('b',row).textContent=result.title;
      $('small',row).textContent=result.meta;
      row.onclick=()=>{ dialog.close();result.action(); };
      results.append(row);
    }
    results.scrollTop=0;
  }
  function openSearch() {
    query.value='';
    search();modal(dialog);query.focus();
  }
  $('#search-button').onclick=openSearch;
  query.oninput=search;
  dialog.onkeydown=event=>{
    if(event.isComposing) return;
    if(event.target===query && event.key==='Enter') {
      event.preventDefault();
      results.firstElementChild?.click();
      return;
    }
    if(event.key==='ArrowDown' || event.key==='ArrowUp') {
      event.preventDefault();
      const target=event.target;
      const next=event.key==='ArrowDown'?(target===query?results.firstElementChild:target.nextElementSibling):
        (target===query?results.lastElementChild:target.previousElementSibling);
      (next||query).focus();
    }
  };
  document.addEventListener('keydown',e=>{
    if (e.isComposing || $('dialog[open]') || e.target.closest('input,textarea,select,[contenteditable]')) return;
    if (((e.metaKey||e.ctrlKey) && e.key.toLowerCase()==='k') || e.key==='/') {
      e.preventDefault();openSearch();
    }
  });
})();
