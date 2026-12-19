'use strict';
// The little games' leaderboard, kept in Supabase (set up with tools/leaderboard.sql).
// A visitor's door nickname goes on the board the first time they choose to join; after that
// nobody else can register it. The browser keeps the name and its recovery code in board.v1.
const Board=(()=>{
  // Fill in the Supabase project URL and its public key (anon or publishable). Empty: no leaderboard.
  const config=window.BOARD_CONFIG||{url:'',key:''};
  const {$,$$,storage}=Site;
  const enabled=!!(config.url&&config.key);
  const view=$('#board'),list=$('#board-list'),mine=$('#board-me');
  const result=$('#board-result'),status=$('#board-status'),join=$('#board-join'),joinName=$('#board-name');
  const recover=$('#board-recover form'),doorNote=$('#name-note');
  const units={dabao:'分',mole:'颗爱心'};
  let me=storage.read('board.v1',null),game='dabao',pending=null;
  if(!me||typeof me.name!=='string'||typeof me.code!=='string')me=null;
  $('#board-open').hidden=!enabled;

  const key=name=>String(name||'').replace(/\s/g,'').toLowerCase();
  const keep=name=>{window.I18N?.keep(name);return name;};
  const say=(node,words)=>{node.textContent=window.I18N?I18N.t(words):words;};
  function newCode(){
    const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return [...crypto.getRandomValues(new Uint8Array(10))].map(n=>letters[n%32]).join('');
  }
  const pretty=code=>code.slice(0,5)+'-'+code.slice(5);
  async function call(path,body,wait=8000){
    const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),wait);
    const headers={apikey:config.key,'Content-Type':'application/json'};
    // A legacy anon key is a JWT and goes in Authorization too; a publishable key does not.
    if(config.key.startsWith('eyJ'))headers.Authorization='Bearer '+config.key;
    try{
      const response=await fetch(config.url.replace(/\/+$/,'')+'/rest/v1/'+path,
        {method:body?'POST':'GET',headers,body:body&&JSON.stringify(body),signal:stop.signal,cache:'no-store'});
      if(!response.ok)throw new Error('Leaderboard '+response.status);
      return await response.json();
    }finally{clearTimeout(timer);}
  }
  const offline='排行榜暂时连不上，稍后再试。';
  function problem(state,name){
    if(state==='taken')return '「'+keep(name)+'」已经有七仔登记了，换一个吧。';
    if(state==='default')return '「小七仔」是大家的默认昵称，取一个自己的名字再上榜吧。';
    if(state==='reserved')return '这个名字留给瑶瑶和官方，换一个吧。';
    if(state==='length')return '名字要 1–12 个字。';
    return offline;
  }
  // The door nickname follows the board name, so the visitor is called the same everywhere.
  function rename(name){
    const input=$('#visitor-name');
    input.value=name;input.dispatchEvent(new Event('input'));
    storage.save('visitor.v1',{...storage.read('visitor.v1',{}),name});
  }
  function remember(name,code){
    me={name:keep(name),code};storage.save('board.v1',me);rename(name);
  }
  async function claim(name,code=newCode()){
    const answer=await call('rpc/claim_name',{p_name:name,p_code:code});
    if(answer?.status==='ok')remember(answer.name,code);
    return answer?.status||'error';
  }
  async function submit(kind,score){
    const answer=await call('rpc/submit_score',{p_name:me.name,p_code:me.code,p_game:kind,p_score:score});
    if(answer?.status==='denied'){me=null;storage.save('board.v1',null);}
    return answer;
  }
  function placed(kind,answer){
    return '已上榜：第 '+answer.rank+' 名，最高 '+answer.best+' '+units[kind];
  }

  // After a scored round: send the score, or offer to join with the door nickname.
  async function finish(kind,score){
    pending={kind,score};
    if(!enabled||!(kind in units)||score<=0){result.hidden=true;return;}
    result.hidden=false;join.hidden=true;
    if(me){
      say(status,'正在连接排行榜…');
      try{
        const answer=await submit(kind,score);
        if(pending?.kind!==kind||pending.score!==score)return;
        if(answer?.status==='ok'){say(status,placed(kind,answer));return;}
      }catch{say(status,offline);return;}
    }
    const nickname=$('#visitor-name').value.trim();
    joinName.value=key(nickname)===key('小七仔')?'':nickname;
    say(status,'把这局的成绩登上排行榜吗？名字登记后，别的七仔就不能用了。');
    join.hidden=false;
  }
  join.onsubmit=async e=>{
    e.preventDefault();
    const name=joinName.value.trim(),round=pending;
    if(!round||join.inert)return;
    join.inert=true;say(status,'正在连接排行榜…');
    try{
      const state=await claim(name);
      if(state!=='ok'){say(status,problem(state,name));joinName.focus();return;}
      const answer=await submit(round.kind,round.score);
      join.hidden=true;
      say(status,'登记成功！你的找回码是 '+pretty(me.code)+'，换手机时用它找回「'+me.name+'」。'+
        (answer?.status==='ok'?'\n'+placed(round.kind,answer):''));
    }catch{say(status,offline);}
    finally{join.inert=false;}
  };
  $('#board-more').onclick=()=>{game=pending?.kind in units?pending.kind:game;$('#board-open').click();};

  async function render(){
    for(const tab of $$('[data-board]',view))tab.setAttribute('aria-selected',String(tab.dataset.board===game));
    list.replaceChildren();say(mine,'正在连接排行榜…');
    try{
      const rows=await call('scores?select=name,score&game=eq.'+game+'&order=score.desc,updated_at.asc&limit=20');
      if(view.hidden)return;
      list.replaceChildren(...rows.map((row,i)=>{
        const item=document.createElement('li'),name=document.createElement('span'),score=document.createElement('b');
        name.textContent=keep(row.name);score.textContent=row.score;
        item.append(name,score);item.dataset.rank=i+1;
        if(me&&key(row.name)===key(me.name))item.classList.add('mine');
        return item;
      }));
      if(!rows.length)say(mine,'还没有人上榜，快来当第一名！');
      else if(me)say(mine,'你的上榜名：'+me.name+'　找回码 '+pretty(me.code));
      else say(mine,'玩一局，结束时就能用你的昵称上榜。');
    }catch{say(mine,offline);}
  }
  for(const tab of $$('[data-board]',view))tab.onclick=()=>{game=tab.dataset.board;render();};
  recover.onsubmit=async e=>{
    e.preventDefault();
    const name=recover.elements.name.value.trim(),code=recover.elements.code.value.replace(/[\s-]/g,'').toUpperCase();
    const note=$('p',recover);
    try{
      const answer=await call('rpc/claim_name',{p_name:name,p_code:code});
      if(answer?.status==='ok'&&code.length>=8){
        remember(answer.name,code);recover.reset();
        say(note,'找回成功，欢迎回来，'+me.name+'！');render();
      }else say(note,'名字或找回码不对。');
    }catch{say(note,offline);}
  };

  // The door: a nickname someone else registered cannot be used. Unreachable board: let them in.
  async function door(name){
    doorNote.hidden=true;
    if(!enabled||key(name)===key('小七仔')||me&&key(me.name)===key(name))return true;
    try{
      if(!await call('rpc/name_taken',{p_name:name},2500))return true;
    }catch{return true;}
    say(doorNote,'「'+keep(name)+'」已经有七仔登记了。换一个吧；如果是你自己的，进屋后在小游戏排行榜里用找回码找回。');
    doorNote.hidden=false;$('#visitor-name').focus();
    return false;
  }
  $('#visitor-name').addEventListener('input',()=>{doorNote.hidden=true;});

  return {
    enabled,finish,door,
    show(kind){if(kind in units)game=kind;view.hidden=false;render();},
    leave(){view.hidden=result.hidden=true;pending=null;},
    hideResult(){result.hidden=true;pending=null;}
  };
})();
