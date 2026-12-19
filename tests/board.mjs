// The little games' leaderboard (src/board.js) against a stand-in for the Supabase REST API that
// follows tools/leaderboard.sql: unique names, recovery codes, best score per player and game.
// node tests/board.mjs [index.html|104光年.html]
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, helpers, shots } from './browser.mjs';

const file=process.argv[2]||'index.html';
const url=pathToFileURL(resolve(file)).href;
const key=name=>String(name||'').replace(/\s/g,'').toLowerCase();
const db={players:new Map([[key('桃子汽水'),{name:'桃子汽水',code:'AAAAAAAAAA'}]]),
  scores:[{game:'dabao',name:'桃子汽水',score:120,at:1}]};
function check(name){
  const k=key(name),length=[...String(name||'').trim()].length;
  if(length<1||length>12)return 'length';
  if(k==='小七仔')return 'default';
  if(['瑶瑶','七仔'].includes(k)||/(陈瑶|sebrina|chenyao|管理员|官方|admin)/.test(k))return 'reserved';
  return 'ok';
}
const api={
  name_taken:({p_name})=>db.players.has(key(p_name)),
  claim_name({p_name,p_code}){
    if(String(p_code||'').length<8)return {status:'code'};
    const player=db.players.get(key(p_name));
    if(player)return player.code===p_code?{status:'ok',name:player.name}:{status:'taken'};
    const state=check(p_name);
    if(state!=='ok')return {status:state};
    db.players.set(key(p_name),{name:p_name.trim(),code:p_code});
    return {status:'ok',name:p_name.trim()};
  },
  submit_score({p_name,p_code,p_game,p_score}){
    const player=db.players.get(key(p_name));
    if(!player||player.code!==p_code)return {status:'denied'};
    if(!['dabao','mole'].includes(p_game)||!(p_score>=0))return {status:'invalid'};
    let row=db.scores.find(r=>r.game===p_game&&r.name===player.name);
    if(!row)db.scores.push(row={game:p_game,name:player.name,score:p_score,at:Date.now()});
    else if(p_score>row.score)Object.assign(row,{score:p_score,at:Date.now()});
    return {status:'ok',best:row.score,rank:db.scores.filter(r=>r.game===p_game&&r.score>row.score).length+1};
  }
};
const calls=[];
async function serve(route){
  const request=route.request(),address=new URL(request.url());
  if(address.host!=='board.test')return route.abort();
  assert.equal(request.headers().apikey,'sb_publishable_test');
  const path=address.pathname.replace('/rest/v1/','');
  calls.push(path);
  let body;
  if(path.startsWith('rpc/'))body=api[path.slice(4)](request.postDataJSON());
  else{
    const game=address.searchParams.get('game').replace('eq.','');
    body=db.scores.filter(r=>r.game===game).sort((a,b)=>b.score-a.score||a.at-b.at).slice(0,20).map(({name,score})=>({name,score}));
  }
  await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)});
}

async function visit(browser,run){
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    reducedMotion:'reduce',locale:'zh-CN'});
  const errors=[];
  await context.route(/^https?:/,serve);
  await context.addInitScript(()=>{
    window.BOARD_CONFIG={url:'https://board.test/',key:'sb_publishable_test'};
    localStorage.setItem('qizai.game-music.v1','false');
  });
  const page=await context.newPage();
  page.setDefaultTimeout(6500);
  page.on('pageerror',error=>errors.push(String(error)));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,200));});
  try{
    await page.goto(url);
    const value=await run(page,helpers(page));
    assert.deepEqual(errors,[],'Browser errors: '+errors.join('\n'));
    return value;
  }catch(error){
    await page.screenshot({path:shots+'/failed-board.jpg',quality:90}).catch(()=>{});
    throw error;
  }finally{await context.close();}
}
const enter=async(page,{get},name)=>{
  await get('#visitor-name').fill(name);
  await get('#start-room').tap();
};
const openRound=async(page,{get},game)=>{
  await page.evaluate(id=>{location.hash=id;},game);
  await get('#game-round').waitFor();
};

const browser=await launch();
try{
  // A visitor whose nickname is taken stays at the door; a free one walks in and joins the board.
  const code=await visit(browser,async(page,h)=>{
    const {get,text}=h;
    await enter(page,h,'桃子汽水 ');
    await get('#name-note').waitFor();
    await text('#name-note','已经有七仔登记了');
    assert.match(page.url(),/#welcome|\.html$/);
    await enter(page,h,'小星星');
    await page.waitForURL('**#room');
    await openRound(page,h,'mole');
    await page.evaluate(()=>Board.finish('mole',7));
    await get('#board-join').waitFor();
    assert.equal(await get('#board-name').inputValue(),'小星星');
    await get('#board-join button').tap();
    await page.waitForFunction(()=>document.querySelector('#board-status').textContent.includes('已上榜'));
    await text('#board-status','登记成功');await text('#board-status','第 1 名');
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('qizai.board.v1')));
    assert.equal(saved.name,'小星星');assert.equal(saved.code.length,10);
    await page.screenshot({path:shots+'/board-join.jpg',quality:90});
    // A lower score keeps the best one.
    await page.evaluate(()=>Board.finish('mole',3));
    await page.waitForFunction(()=>/最高 7/.test(document.querySelector('#board-status').textContent));
    // The leaderboard, opened from the round: this game's tab, with the visitor highlighted.
    await get('#board-more').tap();
    await get('#board-list li.mine').waitFor();
    await text('#arcade-title','排行榜');
    assert.equal(await get('[data-board=mole]').getAttribute('aria-selected'),'true');
    await text('#board-me','小星星');
    await page.screenshot({path:shots+'/board-list.jpg',quality:90});
    await get('[data-board=dabao]').tap();
    await page.waitForFunction(()=>document.querySelector('#board-list li span')?.textContent==='桃子汽水');
    assert.equal(await get('#board-list li.mine').count(),0);
    await get('#to-games').tap();
    assert(await get('#game-list').isVisible()&&!await get('#board').isVisible());
    return saved.code;
  });
  assert.equal(db.scores.find(r=>r.name==='小星星').score,7);

  // A new device: the name is blocked at the door until it is recovered with the code.
  await visit(browser,async(page,h)=>{
    const {get,text}=h;
    await enter(page,h,'小星星');
    await get('#name-note').waitFor();
    await enter(page,h,'');
    await page.waitForURL('**#room');
    await openRound(page,h,'dabao');
    await page.evaluate(()=>Board.finish('dabao',40));
    await get('#board-join').waitFor();
    assert.equal(await get('#board-name').inputValue(),'','the shared default name is not offered');
    await get('#board-name').fill('陈瑶');await get('#board-join button').tap();
    await page.waitForFunction(()=>document.querySelector('#board-status').textContent.includes('留给瑶瑶'));
    await get('#board-name').fill('小星星');await get('#board-join button').tap();
    await page.waitForFunction(()=>document.querySelector('#board-status').textContent.includes('已经有七仔登记'));
    await get('#board-more').tap();
    await get('#board-recover summary').tap();
    await get('#board-recover [name=name]').fill('小星星');
    await get('#board-recover [name=code]').fill('WRONGCODE1');
    await get('#board-recover button').tap();
    await page.waitForFunction(()=>document.querySelector('#board-recover p').textContent.includes('不对'));
    await get('#board-recover [name=name]').fill('小星星');
    await get('#board-recover [name=code]').fill(code.slice(0,5).toLowerCase()+'-'+code.slice(5));
    await get('#board-recover button').tap();
    await page.waitForFunction(()=>document.querySelector('#board-recover p').textContent.includes('找回成功'));
    assert.equal(await get('#visitor-name').inputValue(),'小星星');
    await text('.visitor-tag span','小星星');
  });
  assert(calls.includes('rpc/name_taken')&&calls.includes('rpc/submit_score'));
  console.log('PASS board 390x844 ('+file+'): unique names, recovery codes, best scores.');
}finally{await browser.close();}
