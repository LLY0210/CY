'use strict';
(() => {
  const { $, icon, pad, storage, modal, toast }=Site;
  const form=$('#letter-form'), editor=$('#letter-dialog'), reader=$('#read-dialog');
  const message=$('#letter-text'), author=$('#author'), warning=$('#letter-warning');
  const key='letters.v1';
  let editing=null;
  function readAll() {
    const data=storage.read(key,[]);
    if (!Array.isArray(data)) return [];
    return data.filter(it=>it && typeof it.id==='string' && ['text','author','date'].every(k=>typeof it[k]==='string'));
  }
  const textNode=(tag, value)=>{
    // Letters are the visitor's own words: the language switch never touches them.
    const el=document.createElement(tag);el.textContent=value;el.translate=false;return el;
  };
  function render() {
    const saved=readAll();
    $('#inbox').hidden=saved.length===0;
    const shelf=$('#saved-letters');
    shelf.replaceChildren();
    for(const it of saved) {
      const row=document.createElement('button');
      row.innerHTML=icon('letter');
      row.append(textNode('span',it.text),textNode('time',it.date));
      row.insertAdjacentHTML('beforeend',icon('out'));
      row.onclick=()=>openLetter(it);
      shelf.append(row);
    }
  }
  function updateCount() {
    $('#count').textContent=message.value.length+' / '+message.maxLength;
    warning.replaceChildren();
  }
  function compose(it=null) {
    const id=it?.id ?? null;
    if (editing!==id || it) {
      message.value=it?.text ?? '';
      author.value=it?.author ?? '';
    }
    editing=id;
    $('#letter-title').textContent=it?'编辑信笺':'写给陈瑶';
    updateCount();
    modal(editor);
    message.focus();
  }
  function download(it) {
    const contents=[it.text,'',it.author,it.date].join('\r\n');
    const url=URL.createObjectURL(new Blob(['\ufeff',contents],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;
    a.download='七仔来信-'+it.date+'.txt';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function openLetter(it) {
    reader.innerHTML='<button data-close aria-label="关闭" class="tool close" autofocus>'+icon('close')+'</button>'+
      '<div class="eyebrow">'+icon('letter')+'Letters to Sebrina</div><h2 id="read-title">致陈瑶</h2>'+
      '<div class="letter-copy"></div><div class="letter-signature"></div>'+
      '<div class="letter-actions"><button class="edit">编辑</button><button class="download">保存文本</button><button class="remove">删除</button></div>'+
      '<div class="confirm-remove" hidden><p>从这台设备删除这封信？删除后无法恢复。</p>'+
      '<button class="keep">保留</button><button class="remove-now">确认删除</button></div>';
    $('.letter-copy',reader).textContent=it.text;$('.letter-copy',reader).translate=false;
    $('.letter-signature',reader).append(textNode('strong',it.author),textNode('time',it.date));
    const confirm=$('.confirm-remove',reader);
    $('.edit',reader).onclick=()=>{reader.close();compose(it);};
    $('.download',reader).onclick=()=>download(it);
    $('.remove',reader).onclick=()=>{
      confirm.hidden=false;$('.keep',reader).focus();
      confirm.scrollIntoView({block:'nearest'});
    };
    $('.keep',reader).onclick=()=>{confirm.hidden=true;$('.remove',reader).focus();};
    $('.remove-now',reader).onclick=()=>{
      if (!storage.save(key,readAll().filter(item=>item.id!==it.id))) {
        $('p',confirm).textContent='浏览器未允许修改，信件没有删除。';
        return;
      }
      reader.close();render();toast('已从本机删除');
    };
    modal(reader);
  }
  message.addEventListener('input',updateCount);
  form.onsubmit=e=>{
    e.preventDefault();
    if (!message.value.trim()) {
      warning.textContent='先写下想说的话。';message.focus();return;
    }
    const now=new Date();
    const list=readAll();
    const original=list.find(item=>item.id===editing);
    const it={
      id:editing ?? (crypto.randomUUID?.() || String(Date.now())),
      date:original?.date ?? [now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())].join('.'),
      author:author.value.trim()||'七仔',text:message.value.trim()
    };
    const next=original?list.map(item=>item.id===it.id?it:item):[it,...list];
    if (!storage.save(key,next)) {
      warning.textContent='此浏览器未能保存，文字还在。';
      const fallback=textNode('button','另存为文本');
      fallback.type='button'; fallback.onclick=()=>download(it);
      warning.append(fallback);return;
    }
    editor.close(); form.reset(); editing=null;render();
    toast('已保存在这台设备的「我的信笺」里');
    $('#inbox').scrollIntoView({block:'nearest'});
  };
  $('#compose').onclick=()=>compose();
  $('.mail-scene').onclick=()=>compose();
  addEventListener('storage',e=>{ if(e.key==='qizai.'+key || e.key===null) render(); });
  render();
})();
