import assert from 'node:assert/strict';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

if (existsSync('output/browsers')) process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('output/browsers');
const { chromium, firefox, webkit } = await import('playwright');
export const shots='output/playwright';
mkdirSync(shots,{recursive:true});

export async function launch(engine='chrome') {
  if(engine==='chrome') {
    try { return await chromium.launch({channel:'chrome'}); }
    catch (error) {
      if (!existsSync(chromium.executablePath())) throw error;
      return chromium.launch();
    }
  }
  if(engine==='edge') return chromium.launch({channel:'msedge'});
  return ({webkit,firefox,chromium})[engine].launch();
}

export async function inspect(browser, file, profile, check) {
  const {name, width, height, mobile=false, reducedMotion='reduce', room=false, gameMusic=false, ...options}=profile;
  const context=await browser.newContext({
    viewport:{width,height}, hasTouch:mobile, isMobile:mobile && browser.browserType().name()!=='firefox',
    reducedMotion, locale:'zh-CN',timezoneId:'Europe/Berlin',offline:true,...options
  });
  const errors=[], requests=[];
  const page=await context.newPage();
  const url=pathToFileURL(resolve(file)).href;
  page.setDefaultTimeout(6500);
  page.on('pageerror',error=>errors.push(String(error)));
  page.on('console',msg=>{ if(msg.type()==='error') errors.push(msg.text().slice(0,200)); });
  page.on('requestfailed',req=>{
    // Chromium cancels the previous local byte range when seeking or
    // closing a video, including the living-room TV. Room and story checks also verify decoding and playback.
    if(req.resourceType()==='media'&&req.failure()?.errorText==='net::ERR_ABORTED'&&
       req.headers().range&&(/^file:.*\/assets\/(?:(?:story|stage|awards|tv)\/[^/]+\.mp4|audio\/[^/]+\.(?:m4a|mp3))$/.test(req.url())||
       (!file.endsWith('index.html')&&req.url().startsWith('blob:null/'))))return;
    errors.push('failed: '+req.url().slice(0,120)+' '+req.failure()?.errorText);
  });
  page.on('request',req=>{
    if (/^https?:/.test(req.url()) || (!file.endsWith('index.html') && req.url().startsWith('file:') && req.url()!==url))
      requests.push(req.url().slice(0,120));
  });
  if (process.env.TOUR) await tour(page, process.env.TOUR+'/'+name+'-'+width);
  // I18N_AUDIT=1 replays the Chinese checks while recording every string the English dictionary misses.
  if (process.env.I18N_AUDIT) await page.addInitScript(()=>localStorage.setItem('qizai.lang.v1','"audit"'));
  // The game's songs start by themselves in the rooms. The checks control the music themselves, so the songs
  // stay off unless a check asks for them (gameMusic:true).
  if (!gameMusic) await page.addInitScript(()=>localStorage.setItem('qizai.game-music.v1','false'));
  try {
    await page.goto(url);
    if (!room) await page.locator('#skip-room').click();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForSelector('#dates .day');
    await check(page,context);
    if (process.env.I18N_AUDIT) await audit(page);
    assert.deepEqual(errors, [], 'Browser errors: '+errors.join('\n'));
    assert.deepEqual(requests, [], 'Unexpected requests: '+requests.join('\n'));
    console.log('PASS '+name+' '+width+'x'+height+' ('+file+'), offline, no script or request errors.');
  } catch (error) {
    await page.screenshot({path:shots+'/failed-'+name+'.jpg',quality:90}).catch(()=>{});
    console.error(name, errors, requests);
    throw error;
  } finally { await context.close(); }
}

// TOUR=<folder> saves a screenshot whenever the story text, scene or puzzle changes, for reviewing every screen.
async function tour(page, prefix) {
  mkdirSync(prefix.slice(0, prefix.lastIndexOf('/')), {recursive:true});
  let n=0, last='';
  await page.exposeFunction('tourShot', async key=>{
    if (key===last) return;
    last=key;
    const index=String(++n).padStart(3,'0');
    await new Promise(r=>setTimeout(r,60));
    await page.screenshot({path:prefix+'-'+index+'.jpg',quality:70}).catch(()=>{});
  });
  await page.addInitScript(()=>{
    addEventListener('DOMContentLoaded',()=>{
      const key=()=>{
        const d=document.querySelector('#dream'), r=document.querySelector('#rift-box');
        return [location.hash,d?.open,d?.dataset.scene,document.querySelector('#dream-heading')?.textContent,
          document.querySelector('#dream-text')?.textContent,r&&!r.hidden?r.className+r.textContent.length:''].join('|');
      };
      let sent='';
      new MutationObserver(()=>{ const k=key(); if(k!==sent){ sent=k; window.tourShot?.(k); } })
        .observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['open','data-scene','hidden','data-area']});
    });
  });
}

export function helpers(page) {
  const get=selector=>page.locator(selector);
  const click=selector=>get(selector).click();
  const label=selector=>get(selector).textContent();
  const count=async(selector,n)=>assert.equal(await get(selector).count(),n,selector);
  const text=async(selector,content)=>assert((await label(selector)).includes(content),selector+' missing '+content);
  const escape=async()=>{
    await page.keyboard.press('Escape');
    await count('dialog[open]',0);
  };
  const decode=async selector=>{
    const images=get(selector);
    assert(await images.count(),selector+' images missing');
    const decoded=await images.evaluateAll(nodes=>Promise.all(nodes.map(async img=>{
      img.loading='eager';
      // The gallery may swap a preview for the original during decode.
      const source=img.src;
      try { await img.decode(); }
      catch(error){
        if(img.src===source) throw error;
        await img.decode();
      }
      return img.naturalWidth>0 && img.naturalHeight>0;
    })));
    assert(decoded.every(Boolean),selector+' image decode');
  };
  return {get,click,label,count,text,escape,decode};
}

// Collect what English mode would leave in Chinese, across every test run, in output/i18n-audit.json.
async function audit(page) {
  const report=await page.evaluate(()=>window.I18N?.report()).catch(()=>null);
  if(!report) return;
  const file='output/i18n-audit.json';
  const all=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{missing:[],fuzzy:[]};
  for(const key of ['missing','fuzzy']) all[key]=[...new Set([...all[key],...report[key]])];
  writeFileSync(file,JSON.stringify(all,null,1));
}
