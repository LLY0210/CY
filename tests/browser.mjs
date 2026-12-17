import assert from 'node:assert/strict';
import { mkdirSync, existsSync } from 'node:fs';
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
  const {name, width, height, mobile=false, reducedMotion='reduce', room=false, ...options}=profile;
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
       req.headers().range&&(/^file:.*\/assets\/(?:story|stage|awards)\/[^/]+\.mp4$/.test(req.url())||
       (file!=='index.html'&&req.url().startsWith('blob:null/'))))return;
    errors.push('failed: '+req.url().slice(0,120)+' '+req.failure()?.errorText);
  });
  page.on('request',req=>{
    if (/^https?:/.test(req.url()) || (file!=='index.html' && req.url().startsWith('file:') && req.url()!==url))
      requests.push(req.url().slice(0,120));
  });
  try {
    await page.goto(url);
    if (!room) await page.locator('#skip-room').click();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForSelector('#dates .day');
    await check(page,context);
    assert.deepEqual(errors, [], 'Browser errors: '+errors.join('\n'));
    assert.deepEqual(requests, [], 'Unexpected requests: '+requests.join('\n'));
    console.log('PASS '+name+' '+width+'x'+height+' ('+file+'), offline, no script or request errors.');
  } catch (error) {
    await page.screenshot({path:shots+'/failed-'+name+'.jpg',quality:90}).catch(()=>{});
    console.error(name, errors, requests);
    throw error;
  } finally { await context.close(); }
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
