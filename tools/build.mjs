// Produce one movable, offline file. Binary data stays out of the application
// scripts and appears once per asset, including the 16k-wide stage panorama.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { extname, join, posix } from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const previewCat=process.argv.includes('--xiaohu');
const previewAct=previewCat||process.argv.includes('--act-one');
const previewLoft=process.argv.includes('--loft');
// --game: a trial folder for friends with only the game (door, rooms, both acts, little games), no website.
const gameOnly=process.argv.includes('--game');
const gameFolder=join('output','醒在104光年·试玩版');
const hdAwards=previewLoft||process.argv.includes('--hd-awards');
const text = path => readFileSync(path,'utf8').replaceAll('\r\n','\n');
const types = {'.mp4':'video/mp4','.m4a':'audio/mp4','.mp3':'audio/mpeg','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'};
const dataUri = path => 'data:'+types[extname(path)]+';base64,'+readFileSync(path,'base64');
const refs = new Map(), payload = {};
const manifest = JSON.parse(text('data/assets.json'));
// Base85 saves 1 byte per 12 bytes vs base64 without re-encoding media.
// Leave HTML delimiters, backslashes and quotes out of the alphabet.
const alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&,_()[]{}@%$#';
function pack(path,bytes=readFileSync(path)){
  const out=Buffer.allocUnsafe(Math.ceil(bytes.length/4)*5);
  for(let i=0,j=0;i<bytes.length;i+=4,j+=5){
    let n=bytes[i]*16777216+(bytes[i+1]<<16)+(bytes[i+2]<<8)+(bytes[i+3]|0);
    for(let k=4;k>=0;k--){
      out[j+k]=alphabet.charCodeAt(n%85);
      n=Math.floor(n/85);
    }
  }
  return [types[extname(path)],out.toString('ascii'),bytes.length];
}
payload['assets/room/xiaohu.m4a']=pack('assets/room/xiaohu.m4a');
// The game's songs (《大眠》, 《词不达意》), 128 kbps. The committed 104光年.html must stay under GitHub's
// 100 MB a file, so only the other builds carry them; the website and the online trial play them.
if(gameOnly||previewAct||hdAwards)
  for(const name of readdirSync('assets/audio').filter(name=>name.endsWith('.m4a')))
    payload['assets/audio/'+name]=pack('assets/audio/'+name);
for(const name of readdirSync('assets/photos').filter(name=>/^award-.*\.webp$/.test(name))){
  const path='assets/photos/'+name;
  payload[path]=pack(path);
}
for(const name of readdirSync('assets/roles').filter(name=>name.endsWith('.webp'))){
  const path='assets/roles/'+name;
  payload[path]=pack(path);
}
// The standalone gallery shares the cover's full-resolution WebP.
const cover='assets/photos/forest-hd.webp';
payload[cover]=pack(cover);
for(const name of ['ai-ni','snow','heart','ten-seconds']){
  const path='assets/story/'+name+'.mp4';
  // Smaller copies in assets/offline keep the single file under 100 MB; the website plays the originals.
  const source=existsSync('assets/offline/'+name+'.mp4')?'assets/offline/'+name+'.mp4':path;
  payload[path]=pack(source);
}
for(const name of readdirSync('assets/awards').filter(name=>name.endsWith('.mp4'))){
  const path='assets/awards/'+name;
  payload[path]=pack(hdAwards ? path : 'assets/offline/award-'+name);
}
// Keep all ten performances playable offline within the single-file size limit.
for(let i=1;i<=10;i++){
  const name=String(i).padStart(2,'0')+'.mp4';
  payload['assets/stage/'+name]=pack('assets/offline/'+name);
}
// 第二幕: the record labels and the photo in the frame jigsaw.
for(const name of readdirSync('assets/stage').filter(name=>/^label-\d+\.jpg$/.test(name)))
  payload['assets/stage/'+name]=pack('assets/stage/'+name);
payload['assets/story/frame-photo.jpg']=pack('assets/story/frame-photo.jpg');
// 一打明信片: one blank card and 22 handwriting images.
for(const name of readdirSync('assets/postcards').filter(name=>name.endsWith('.webp')))
  payload['assets/postcards/'+name]=pack('assets/postcards/'+name);
for(const name of ['opening','meal-note','meal-award']){
  const path='assets/story/'+name+'.m4a';
  payload[path]=pack(path);
}
for(const name of ['table','crown','pig']){
  const path='assets/room/warm-'+name+'.mp4';
  payload[path]=pack(path);
}
for (const path of Object.keys(manifest)) {
  const bytes=readFileSync(path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest[path],path);
  // The standalone album and viewer share the larger WebP previews under the archive keys.
  if (path.startsWith('assets/posters/') && path.endsWith('.jpg')) continue;
  const key=path.startsWith('assets/posters/') ? path.replace(/\.webp$/,'.jpg') : path;
  // The stage strip, re-saved at JPEG quality 92 (SSIM 0.988), keeps the file under 100 MB.
  payload[key]=path==='assets/photos/stage.jpg' ? pack('assets/offline/stage.jpg') : pack(path,bytes);
}

function unpack(data,properties,alphabet) {
  const values=new Uint8Array(128);
  for(let i=0;i<alphabet.length;i++) values[alphabet.charCodeAt(i)]=i;
  function unpackBytes(encoded,size){
    const bytes=new Uint8Array(encoded.length/5*4);
    const view=new DataView(bytes.buffer);
    for(let i=0,j=0;i<encoded.length;i+=5,j+=4){
      let n=0;
      for(let k=0;k<5;k++) n=n*85+values[encoded.charCodeAt(i+k)];
      view.setUint32(j,n);
    }
    return bytes.subarray(0,size);
  }
  const urls = new Map();
  window.offlineAsset = path => {
    if (urls.has(path)) return urls.get(path);
    if (!Object.hasOwn(data,path)) throw Error('Missing local asset '+path);
    const [mime,encoded,size]=data[path];
    // Decode on first use and release the packed string.
    const url=URL.createObjectURL(new Blob([unpackBytes(encoded,size)],{type:mime}));
    urls.set(path,url);
    delete data[path];
    return url;
  };
  window.offlineAsset.has = path => urls.has(path) || Object.hasOwn(data,path);
  for (const [path,property] of properties)
    document.documentElement.style.setProperty(property,'url("'+window.offlineAsset(path)+'")');
  for (const img of document.querySelectorAll('img[data-packed]'))
    img.src=window.offlineAsset(img.dataset.packed);
}

function cssFile(path) {
  // The file embeds the full room artwork, so no network fallback is needed.
  const css=text(path).replace(/^#lounge \{ --(?:door|room|dining|bedroom)-preview:url\(.+$/gm,'')
    .replace(/,\s*var\(--(?:door|room|dining|bedroom)-preview\)/g,'')
    .replace(/url\("(\.\.\/assets\/.+?)"\)/g,(_,src)=>{
    const resolved=posix.normalize(posix.join(posix.dirname(path),src));
    if (extname(resolved)==='.woff2' || resolved.startsWith('assets/room/')) return 'url("'+dataUri(resolved)+'")';
    assert(payload[resolved],'Not in manifest: '+resolved);
    if (!refs.has(resolved)) refs.set(resolved,'--local-'+refs.size);
    return 'var('+refs.get(resolved)+')';
  });
  assert(!css.includes('../assets/'), 'Unresolved path in '+path);
  return '<style>\n'+css+'</style>';
}

const scripts=[];
let output=text('index.html')
  .replace(/<link rel="icon" href="([^"]+)">/,(_,path)=>'<link rel="icon" href="'+dataUri(path)+'">')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,path)=>cssFile(path.split('?')[0]))
  .replace(/<script defer src="([^"]+)"><\/script>/g,(_,path)=>{
    const source=text(path.split('?')[0]);
    assert(!/<\/script\b/i.test(source), 'Unexpected end tag in '+path);
    for (const [,url] of source.matchAll(/<img\b[^>]*\bsrc="([^"]*)"/gi)) {
      assert.match(url, /^'\+asset\([\w.\[\]]+\)\+'$/, 'Dynamic image must resolve from the manifest in '+path);
    }
    scripts.push(source);
    return '';
  })
  .replace(/(<img\b[^>]*?)\bsrc="(assets\/[^"]+)"/g,(_,prefix,path)=>{
    if (extname(path)==='.svg'||path.startsWith('assets/room/')) return prefix+'src="'+dataUri(path)+'"';
    assert(Object.hasOwn(payload,path),path);
    return prefix+'data-packed="'+path+'"';
  });
// Check actual HTML attributes separately from the JS expressions that construct images.
assert(!/<(?:script|img|link|audio|source|video)\b[^>]+(?:src|href)="(?!data:)/i.test(output),'Non-embedded resource');
const loader='('+unpack.toString()+')('+JSON.stringify(payload)+','+JSON.stringify([...refs])+','+JSON.stringify(alphabet)+');';
const attribution='<!--\n'+text('assets/type/OFL.txt').replaceAll('--','‐‐')+'\n-->';
output=output.replace('</body>',()=>[attribution,loader,...scripts,'</body>'].map((src,i)=>
  i===0 || src==='</body>' ? src : '<script>\n'+src+'\n</script>').join('\n'));
assert(output.includes('window.offlineAsset = path =>') && output.includes('window.QIZAI = {'));
if(previewAct) output=output.replace('<body>','<body data-preview-act>');
if(previewCat) output=output.replace('<body data-preview-act>',"<body data-preview-act><script>if(!location.hash)history.replaceState(null,'','#bedroom');</script>");
if(hdAwards||previewAct) mkdirSync('output',{recursive:true});
if(previewLoft) output=output.replace('<body>','<body data-preview-loft>');
if(gameOnly){
  output=output.replace('<body>','<body data-game-only>').replace(/<title>[^<]*<\/title>/,'<title>醒在104光年</title>');
  mkdirSync(gameFolder,{recursive:true});
  writeFileSync(join(gameFolder,'怎么玩.txt'),'﻿'+text('tools/game-readme.txt').replaceAll('\n','\r\n'));
}
const path=gameOnly ? join(gameFolder,'醒在104光年.html') : previewAct ? join('output',previewCat?'小呼·本地试玩.html':'醒在104光年·第一幕.html') : hdAwards ? join('output',previewLoft?'104光年·3D小屋.html':'104光年·领奖高清版.html') : '104光年.html';
writeFileSync(path,output);
console.log('Built '+path+' with '+Object.keys(payload).length+' embedded resources, '+Buffer.byteLength(output)+' bytes.');
