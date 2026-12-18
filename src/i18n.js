'use strict';
// Language switch. Chinese is the source language: the pages and scripts are written in it.
// English mode translates every text node and readable attribute through the dictionary in
// lang-en.js (built from i18n/en/*.json by tools/i18n-build.mjs), including text added later.
// "audit" keeps Chinese on screen and records what English would miss; the tests use it.
window.I18N=(()=>{
  const KEY='qizai.lang.v1';
  const han=/[㐀-鿿]/;
  const browserLang=()=>/^zh\b/i.test(navigator.language||'zh')?'zh':'en';
  let lang;
  try{
    const saved=JSON.parse(localStorage.getItem(KEY));
    lang=['zh','en','audit'].includes(saved)?saved:browserLang();
  }catch{lang=browserLang();}

  const pack=window.I18N_EN||{strings:{},patterns:[],fragments:[],keep:[]};
  // Names with no official English stay in Chinese on purpose.
  const keptNames=(pack.keep||[]).slice().sort((a,b)=>b.length-a.length);
  const withoutNames=s=>keptNames.reduce((out,name)=>out.split(name).join(''),s);
  const foreign=s=>han.test(withoutNames(s));
  const strings=new Map(Object.entries(pack.strings));
  const patterns=pack.patterns.map(([source,to])=>[new RegExp(source),to]);
  const escapeRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const fragments=pack.fragments.filter(k=>strings.has(k)).sort((a,b)=>b.length-a.length);
  const fragmentRe=fragments.length?new RegExp(fragments.map(escapeRe).join('|'),'g'):null;
  const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const punctuation={'，':', ','。':'. ','！':'! ','？':'? ','：':': ','；':'; ','、':', ','（':' (','）':') ',
    '「':'“','」':'”','『':'‘','』':'’','《':'','》':'','【':'[','】':']','　':' ','～':'~'};

  // Player-written words (nicknames) pass through untouched.
  const kept=new Set();
  const cache=new Map(),missing=new Set(),fuzzy=new Set(),made=new Set();

  function dates(s){
    return s.replace(/(\d{4}) ?年 ?(\d{1,2}) ?月 ?(\d{1,2}) ?日/g,(_,y,m,d)=>monthNames[m-1]+' '+(+d)+', '+y)
      .replace(/(\d{1,2}) ?月 ?(\d{1,2}) ?日/g,(_,m,d)=>monthNames[m-1]+' '+(+d))
      .replace(/(\d{4}) ?年 ?(\d{1,2}) ?月/g,(_,y,m)=>monthNames[m-1]+' '+y)
      .replace(/(^|[^\d])(\d{1,2}) ?月(?![㐀-鿿])/g,(_,b,m)=>b+monthNames[m-1])
      .replace(/(\d{4}) ?年(?![㐀-鿿])/g,'$1');
  }
  function finish(s){
    return s.replace(/[，。！？：；、（）「」『』《》【】　～]/g,c=>punctuation[c])
      .replace(/ +([,.!?:;)”’])/g,'$1').replace(/([(“‘]) +/g,'$1').replace(/ {2,}/g,' ').trim();
  }
  function translate(s){
    if(!han.test(s))return s;
    if(strings.has(s))return strings.get(s);
    for(const [re,to] of patterns){
      const m=s.match(re);
      // $3 inserts a translated part; $t3 a title, put in 《》 when it stays Chinese.
      if(m)return to.replace(/\$(t?)(\d+)/g,(_,title,n)=>{
        const part=translate(m[n]||'');
        if(!title||/^[《“]/.test(part))return part;
        // Chinese titles keep 《》; titles that were English to begin with (Hey Girl) get quotes.
        return han.test(part)?'《'+part+'》':'“'+part+'”';
      });
    }
    if(s.includes('\n')){
      const lines=s.split('\n').map(line=>line.trim()?translate(line.trim()):line);
      return lines.join('\n');
    }
    // Lists joined with 、 or wide spaces (calendar labels, chapter rows): translate each item.
    for(const [split,join] of [['、',', '],[/　+/,'   ']]){
      const items=s.split(split);
      if(items.length<2)continue;
      const done=items.map(item=>translate(item.trim()));
      if(done.every(item=>!foreign(item)))return done.join(join);
    }
    let out=dates(s);
    if(!han.test(out))return finish(out);
    if(han.test(out)&&fragmentRe)out=out.replace(fragmentRe,k=>' '+strings.get(k)+' ');
    out=finish(out);
    fuzzy.add(s);
    return out;
  }
  function t(raw){
    if(raw==null)return raw;
    raw=String(raw);
    // Text that is already English apart from names kept in Chinese needs nothing.
    if(lang==='zh'||!han.test(raw))return raw;
    // Our own output, seen again by the observer, is final: translating it twice could grow it forever.
    if(made.has(raw))return raw;
    // Labels made only of kept names (《星河回响……》　10.17) still take their entry, or a pattern for the wide joiners.
    if(!foreign(raw)&&!strings.has(raw.trim())&&!/[　，。：；、（）]/.test(raw))
      return lang==='en'?raw.replace(/　+/g,' '):raw;
    const lead=raw.match(/^\s*/)[0],trail=raw.match(/\s*$/)[0];
    let s=raw.trim();
    // Hide nicknames behind tokens so neither lookups nor fragments touch them.
    const tokens=[];
    for(const word of kept)if(word&&s.includes(word)){s=s.split(word).join('\u0001'+tokens.length+'\u0001');tokens.push(word);}
    let out=cache.get(s);
    if(out===undefined){
      // Wide punctuation left between translated parts reads oddly in English.
      out=translate(s).replace(/？/g,'?').replace(/！/g,'!').replace(/：/g,': ').replace(/，/g,', ').replace(/（/g,' (').replace(/）/g,')').replace(/　+/g,' ').replace(/ {2,}(?=\S)/g,m=>m.length>2?m:'  ');
      cache.set(s,out);
    }
    // Handles in credits (@…) stay as their owners wrote them.
    if(han.test(withoutNames(out.replace(/\u0001\d+\u0001/g,'').replace(/@\S+/g,''))))missing.add(s);
    out=out.replace(/\u0001(\d+)\u0001/g,(_,i)=>tokens[i]);
    // Audit mode only records; the page stays in Chinese.
    if(lang!=='en')return raw;
    out=lead+out+trail;
    if(out!==raw)made.add(out);
    return out;
  }

  const ATTRS=['aria-label','title','alt','placeholder','aria-roledescription','aria-description'];
  const blocked=el=>!el||!!el.closest('[translate="no"],script,style,textarea');
  function fixText(node){
    const value=node.nodeValue;
    if(!value||!han.test(value)||blocked(node.parentElement))return;
    const out=t(value);
    if(lang==='en'&&out!==value)node.nodeValue=out;
  }
  function fixAttrs(el){
    if(blocked(el))return;
    for(const name of ATTRS){
      const value=el.getAttribute(name);
      if(!value||!han.test(value))continue;
      const out=t(value);
      if(lang==='en'&&out!==value)el.setAttribute(name,out);
    }
  }
  function walk(root){
    if(root.nodeType===3){fixText(root);return;}
    if(root.nodeType!==1)return;
    fixAttrs(root);
    const it=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
    for(let n=it.nextNode();n;n=it.nextNode())n.nodeType===3?fixText(n):fixAttrs(n);
  }

  function set(next){
    try{localStorage.setItem(KEY,JSON.stringify(next));}catch{}
    location.reload();
  }
  // Short English labels where the full translation would not fit (the header nav).
  if(lang==='en')for(const el of document.querySelectorAll('[data-en]'))el.textContent=el.dataset.en;
  if(lang!=='zh'){
    walk(document.documentElement);
    new MutationObserver(list=>{
      for(const m of list){
        if(m.type==='characterData')fixText(m.target);
        else if(m.type==='attributes')fixAttrs(m.target);
        else m.addedNodes.forEach(walk);
      }
    }).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  }
  const shown=lang==='en'?'en':'zh';
  document.documentElement.lang=shown==='en'?'en':'zh-CN';
  document.documentElement.dataset.lang=shown;
  // Switch buttons show the language you would switch to.
  for(const button of document.querySelectorAll('[data-lang-switch]')){
    button.translate=false;
    button.textContent=shown==='en'?'中文':'EN';
    // The visible label is the name; the tooltip explains it.
    button.lang=shown==='en'?'zh-CN':'en';
    button.title=shown==='en'?'切换到中文':'Switch to English';
    button.onclick=()=>set(shown==='en'?'zh':'en');
  }
  document.documentElement.classList.remove('i18n-wait');
  return {
    get lang(){return shown;},
    t,set,
    keep(word){if(word&&han.test(word))kept.add(String(word));},
    report:()=>({missing:[...missing],fuzzy:[...fuzzy]})
  };
})();
