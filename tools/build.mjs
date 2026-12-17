// Produce one movable, offline file. Binary data stays out of the application
// scripts and appears once per asset, including the 16k-wide stage panorama.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { extname, join, posix } from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const text = path => readFileSync(path,'utf8').replaceAll('\r\n','\n');
const types = {'.mp3':'audio/mpeg','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'};
const dataUri = path => 'data:'+types[extname(path)]+';base64,'+readFileSync(path,'base64');
const refs = new Map(), payload = {};
const manifest = JSON.parse(text('data/assets.json'));
payload['assets/room/xiaohu.m4a']=['audio/mp4',readFileSync('assets/room/xiaohu.m4a','base64')];
for(const name of readdirSync('assets/photos').filter(name=>/^award-.*\.webp$/.test(name))){
  const path='assets/photos/'+name;
  payload[path]=['image/webp',readFileSync(path,'base64')];
}
for(const name of readdirSync('assets/roles').filter(name=>name.endsWith('.webp'))){
  const path='assets/roles/'+name;
  payload[path]=['image/webp',readFileSync(path,'base64')];
}
// Base85 saves 1 byte per 12 video bytes vs base64 without re-encoding media.
// Leave HTML delimiters, backslashes and quotes out of the alphabet.
const alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&,_()[]{}@%$#';
function packVideo(path){
  const bytes=readFileSync(path);
  const out=Buffer.allocUnsafe(Math.ceil(bytes.length/4)*5);
  for(let i=0,j=0;i<bytes.length;i+=4,j+=5){
    let n=bytes[i]*16777216+(bytes[i+1]<<16)+(bytes[i+2]<<8)+(bytes[i+3]|0);
    for(let k=4;k>=0;k--){
      out[j+k]=alphabet.charCodeAt(n%85);
      n=Math.floor(n/85);
    }
  }
  return ['video/mp4',out.toString('ascii'),bytes.length];
}
// The standalone gallery shares the cover's full-resolution WebP.
const cover='assets/photos/forest-hd.webp';
payload[cover]=['image/webp',readFileSync(cover,'base64')];
for(const name of ['ai-ni','snow','heart','ten-seconds']){
  const path='assets/story/'+name+'.mp4';
  const source=name==='ai-ni'?'assets/offline/ai-ni.mp4':path;
  payload[path]=packVideo(source);
}
// Keep all ten performances playable offline within the single-file size limit.
for(let i=1;i<=10;i++){
  const name=String(i).padStart(2,'0')+'.mp4';
  payload['assets/stage/'+name]=packVideo('assets/offline/'+name);
}
for(const name of ['opening','meal-note','meal-award']){
  const path='assets/story/'+name+'.m4a';
  payload[path]=['audio/mp4',readFileSync(path,'base64')];
}
for(const name of ['table','crown','pig']){
  const path='assets/room/warm-'+name+'.mp4';
  payload[path]=packVideo(path);
}
for (const path of Object.keys(manifest)) {
  const bytes=readFileSync(path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest[path],path);
  // The standalone album and viewer share the larger WebP previews under the archive keys.
  if (path.startsWith('assets/posters/') && path.endsWith('.jpg')) continue;
  const key=path.startsWith('assets/posters/') ? path.replace(/\.webp$/,'.jpg') : path;
  payload[key]=[types[extname(path)],bytes.toString('base64')];
}

function unpack(data,properties,alphabet) {
  const values=new Uint8Array(128);
  for(let i=0;i<alphabet.length;i++) values[alphabet.charCodeAt(i)]=i;
  function videoBytes(encoded,size){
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
    // Decode on first use, in chunks so a full stage video need not
    // occupy a second large temporary string on a phone.
    const chunks=[];
    if(mime==='video/mp4') chunks.push(videoBytes(encoded,size));
    else for(let offset=0;offset<encoded.length;offset+=1048576){
      const raw=atob(encoded.slice(offset,offset+1048576));
      const bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
      chunks.push(bytes);
    }
    const url=URL.createObjectURL(new Blob(chunks,{type:mime}));
    urls.set(path,url);
    delete data[path];
    return url;
  };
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
const path=join('104光年.html');
writeFileSync(path,output);
console.log('Built '+path+' with '+Object.keys(payload).length+' embedded resources, '+Buffer.byteLength(output)+' bytes.');
