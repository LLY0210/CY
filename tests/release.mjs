import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, readdirSync, copyFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import './data.mjs';
import '../tools/build.mjs';
import { runSite } from './site.mjs';
import { inspect,launch,helpers,shots } from './browser.mjs';
import { fullYear,beijingBoundary } from './calendar.mjs';
import { checkRoom } from './room.mjs';
import { checkStory } from './story.mjs';
import { checkRift } from './rift.mjs';

const file='104光年.html';
const directory=shots+'/standalone-104';
const single=directory+'/'+file;
mkdirSync(directory,{recursive:true});
copyFileSync(file,single);
assert.deepEqual(readdirSync(directory),[file]);
const html=readFileSync(single);
console.log('Standalone SHA-256 '+createHash('sha256').update(html).digest('hex'));
assert(html.equals(readFileSync(file)));
const manifest=JSON.parse(readFileSync('data/assets.json','utf8'));
for (const path of Object.keys(manifest)) {
  if (!path.startsWith('assets/posters/') || !path.endsWith('.webp')) continue;
  manifest[path.replace(/\.webp$/,'.jpg')]=manifest[path];
  delete manifest[path];
}
for(const name of readdirSync('assets/photos').filter(name=>/^award-.*\.webp$/.test(name))){
  const path='assets/photos/'+name;
  manifest[path]=createHash('sha256').update(readFileSync(path)).digest('hex');
}
for(const name of readdirSync('assets/roles').filter(name=>name.endsWith('.webp'))){
  const path='assets/roles/'+name;
  manifest[path]=createHash('sha256').update(readFileSync(path)).digest('hex');
}
const cover='assets/photos/forest-hd.webp';
manifest[cover]=createHash('sha256').update(readFileSync(cover)).digest('hex');
// The single file stays under GitHub's 100 MB a file: no game songs (assets/audio), and smaller copies
// from assets/offline for the stage strip and some story clips.
manifest['assets/photos/stage.jpg']=createHash('sha256').update(readFileSync('assets/offline/stage.jpg')).digest('hex');
for(const dir of ['assets/story','assets/room','assets/stage','assets/awards']){
  for(const name of readdirSync(dir).filter(name=>/\.(mp4|m4a)$/.test(name))){
    const path=dir+'/'+name;
    const source=dir==='assets/awards'?'assets/offline/award-'+name:
      dir==='assets/stage'||(dir==='assets/story'&&existsSync('assets/offline/'+name))?'assets/offline/'+name:path;
    manifest[path]=createHash('sha256').update(readFileSync(source)).digest('hex');
  }
}

async function validateBlobs(page) {
  // Read the same URLs as the images and audio element, after the packer has run.
  const actual=await page.evaluate(async keys=>{
    const checked={};
    for (const path of keys) {
      const url=window.offlineAsset(path);
      if (!url.startsWith('blob:') || window.offlineAsset(path)!==url) throw Error(path);
      const response=await fetch(url);
      const digest=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
      checked[path]=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    }
    return checked;
  },Object.keys(manifest));
  assert.deepEqual(actual,manifest);
  console.log('Re-read and matched the original SHA-256 for all '+Object.keys(manifest).length+' embedded media files.');
}

async function previews(page,profile) {
  const {click,decode}=helpers(page);
  await decode('img');
  const save=(name,fullPage=false)=>page.screenshot({path:shots+'/'+name+'.jpg',quality:94,fullPage});
  await save(profile);
  await save(profile+'-full',true);
  // Only test helpers and the local axe engine are injected into the offline browser.
  await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
  async function audit(mode) {
    const violations=await page.evaluate(async()=>{
      const report=await window.axe.run();
      return report.violations.map(rule=>[rule.id,rule.impact,
        rule.nodes.slice(0,4).map(n=>[n.target,n.failureSummary])]);
    });
    assert.deepEqual(violations,[],profile+' '+mode+' '+JSON.stringify(violations));
  }
  await audit('light');
  await click('#theme');
  await audit('dark');
  await click('#theme');
  if (profile==='desktop') {
    for(const id of ['about','works','awards','stage','brands','calendar','letters']) {
      await page.locator('#'+id).evaluate(el=>el.scrollIntoView({block:'start'}));
      await page.waitForSelector('#header.solid');
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await save('chapter-'+id);
    }
  }
  await click('#compose');
  await audit('letter-dialog');
  await page.keyboard.press('Escape');
  console.log('Captured '+profile+' previews and checked light, dark and letter dialog with axe-core.');
}

async function movement(page) {
  const {click,get,count,decode,escape}=helpers(page);
  await page.mouse.move(2,2);
  assert(await get('.droplet').first().evaluate(el=>el.getAnimations().length>0));
  const reel=get('#reel .strip');
  await reel.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.waitForFunction(()=>document.querySelector('#reel .strip').scrollLeft>12);
  await reel.hover();
  const left=()=>reel.evaluate(el=>el.scrollLeft);
  const old=await left();
  await page.waitForTimeout(140);
  assert.equal(await left(),old);
  const b=await reel.boundingBox();
  await page.mouse.down();
  await page.mouse.move(b.x+b.width/2-160,b.y+b.height/2,{steps:10});
  await page.mouse.up();
  assert((await left())-old>130);
  await click('#reel .toggle');
  assert.equal(await get('#reel .toggle').getAttribute('aria-pressed'),'false');
  // The old reel button sits over the next strip after scrolling. Leaving the
  // pointer there deliberately pauses that strip via pointerenter.
  await page.mouse.move(2,2);
  await get('#stages').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.waitForFunction(()=>document.querySelector('#stages .strip').scrollLeft>8);
  await get('#stages .strip').hover();
  const preview=get('.stage-preview video');
  for(const [target,title] of [
    [get('.stage-spot[data-stage="1"]').first(),'霍元甲'],
    [get('[data-track="9"]'),'想见你想见你想见你']
  ]){
    await target.hover();
    await page.waitForFunction(()=>document.querySelector('.stage-preview video')?.currentTime>.18);
    await count('.stage-preview',1);
    const before=await preview.evaluate(v=>v.muted&&v.loop&&!v.controls?v.currentTime:0);
    assert(before>0);
    await click('.stage-preview');
    await page.waitForFunction(()=>document.querySelector('#stage-detail video')?.currentTime>0);
    const expanded=get('#stage-detail video');
    assert(await expanded.evaluate((v,t)=>!v.paused&&!v.muted&&v.controls&&!v.loop&&v.currentTime>=t,before));
    assert.equal(await get('#performance-title').textContent(),title);
    await count('.stage-preview',0);
    await escape();
  }
  await get('[data-track="0"]').hover();
  await preview.waitFor();
  await page.mouse.move(2,2);
  await preview.waitFor({state:'detached'});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.querySelector('#stages .toggle').getAttribute('aria-pressed')==='false');
  assert.equal(await get('.droplet').first().evaluate(el=>el.getAnimations().length),0);
  console.log('Verified normal motion, both scrolling strips, mouse drag, hover highlights and live reduced-motion change.');
}

async function noStorage(page) {
  // Model the user explicitly disabling browser storage in this disposable tab.
  await page.evaluate(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied','SecurityError');}}));
  const {click,get,text,escape}=helpers(page);
  const content='星光与六月\n编辑中的信';
  await click('#compose');
  await get('#letter-text').fill(content);
  await click('#letter-form .primary');
  await text('#letter-warning','未能保存');
  assert.equal(await get('#letter-text').inputValue(),content);
  const saving=page.waitForEvent('download');
  await click('#letter-warning button');
  const download=await saving;
  assert.match(download.suggestedFilename(),/七仔来信.*\.txt/);
  assert(readFileSync(await download.path(),'utf8').includes(content));
  await escape();
}

async function gameMusic(page) {
  const {click,get,text}=helpers(page);
  const mobile=page.viewportSize().width<500;
  const press=async selector=>{const b=get(selector).first();if(mobile)await b.tap();else await b.click();};
  const playing=()=>page.waitForFunction(()=>{const a=document.querySelector('#audio');return !a.paused&&a.currentTime>.05;});
  const paused=()=>get('#audio').evaluate(a=>a.paused);
  const label=()=>get('#room-music').getAttribute('aria-label');
  // The door is quiet; walking in starts the game's song by itself.
  assert(await paused());
  await get('#visitor-name').fill('小星星');
  await press('#start-room');
  await page.waitForURL('**#room');
  await playing();
  assert.equal(await label(),'暂停《词不达意》');
  if(await get('#dream[open]').count())await press('#dream-exit');
  const time=()=>get('#audio').evaluate(a=>a.currentTime);
  // The door, a little game and the rooms all keep the same song going.
  await page.waitForFunction(()=>document.querySelector('#audio').currentTime>1.2);
  await page.evaluate(()=>{location.hash='welcome';});
  await page.evaluate(()=>{location.hash='games';});
  await page.evaluate(()=>{location.hash='dining';});
  assert(!await paused()&&await time()>1.2,'the song carries on through the door and the games');
  // On the sofa the TV plays 《爱你》 and the song waits; standing up, it carries on where it was.
  await page.evaluate(()=>{location.hash='couch';});
  await page.waitForFunction(()=>document.querySelector('#audio').paused);
  const waited=await time();
  await page.evaluate(()=>{location.hash='room';});
  await playing();
  assert(await time()>=waited-.3,'the song carries on after the TV');
  await page.evaluate(()=>{location.hash='dining';});
  // The website keeps 《爱你》 behind the earphone: leaving the game stops the song.
  await page.evaluate(()=>{location.hash='room';});
  await press('#leave-room');
  await page.waitForURL('**#home');
  const left=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('qizai.game-music.at')).time);
  assert(left>1.2);
  assert(await paused());
  assert.equal(await get('.record').getAttribute('aria-label'),'播放《爱你》');
  await click('.record');await playing();
  assert.equal(await get('.record').getAttribute('aria-label'),'暂停《爱你》');
  // Back in the game, its song takes over again from where it stopped, not from the top.
  await page.evaluate(()=>{location.hash='room';});
  await playing();
  assert(await time()>=left-.3,'the song resumes where it was');
  assert.equal(await label(),'暂停《词不达意》');
  await press('#room-music');
  assert(await paused());
  assert.equal(await page.evaluate(()=>localStorage.getItem('qizai.game-music.v1')),'false');
  await page.evaluate(()=>{location.hash='home';});
  await page.evaluate(()=>{location.hash='room';});
  await page.waitForTimeout(500);
  assert(await paused());
  await press('#room-music');await playing();
  assert.equal(await page.evaluate(()=>localStorage.getItem('qizai.game-music.v1')),'true');
  console.log('The game plays its own songs; the website keeps 《爱你》 for the earphone.');
}
await runSite('index.html');
await runSite(single);
const browser=await launch();
try {
  await checkRoom(browser,'index.html');
  await checkRoom(browser,single);
  await checkStory(browser,'index.html');
  await checkStory(browser,single);
await checkRift(browser,'index.html');
await checkRift(browser,single,true);
  const desktop={width:1440,height:900};
  const phone={width:390,height:844,mobile:true};
  await inspect(browser,single,{name:'integrity',...desktop},validateBlobs);
  await inspect(browser,single,{name:'year',width:1440,height:1000},fullYear);
  await inspect(browser,single,{name:'timezone',...desktop},beijingBoundary);
  await inspect(browser,single,{name:'motion',...desktop,reducedMotion:'no-preference'},movement);
  await inspect(browser,single,{name:'no-storage',...phone},noStorage);
  await inspect(browser,'index.html',{name:'game-music',...desktop,room:true,gameMusic:true},gameMusic);
  await inspect(browser,'index.html',{name:'game-music',...phone,room:true,gameMusic:true},gameMusic);
  // The single file leaves the game's songs out (GitHub's 100 MB a file): the rooms stay quiet and the
  // music buttons keep 《爱你》.
  await inspect(browser,single,{name:'quiet-game',...phone,room:true,gameMusic:true},async page=>{
    const {get}=helpers(page);
    await get('#visitor-name').fill('小星星');
    await get('#start-room').tap();
    await page.waitForURL('**#room');
    if(await get('#dream[open]').count())await get('#dream-exit').tap();
    await page.waitForTimeout(800);
    assert(await get('#audio').evaluate(a=>a.paused));
    assert.equal(await get('#room-music').getAttribute('aria-label'),'播放《爱你》');
    await get('#room-music').tap();
    await page.waitForFunction(()=>{const a=document.querySelector('#audio');return !a.paused&&a.currentTime>.05;});
  });
  assert(statSync(single).size<100*1024*1024,'GitHub refuses files over 100 MB');
  for(const [name,size,deviceScaleFactor] of [['desktop',desktop,1.25],['mobile',phone,2]]) {
    await inspect(browser,single,{name:'audit-'+name,...size,deviceScaleFactor},page=>previews(page,name));
  }
} finally { await browser.close(); }
console.log('Finished release checks. Preview images are in '+shots+'/');
