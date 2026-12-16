import {createServer} from 'node:http';
import {createReadStream, statSync} from 'node:fs';
import {extname} from 'node:path';

const types = {
  '.png':'image/png', '.mp4':'video/mp4', '.m4a':'audio/mp4',
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.mp3':'audio/mpeg'
};
const port=Number(process.env.PORT || 4173);
const host='127.0.0.1';
createServer((req,res)=>{
  function end(code){
    if(code!==404){res.writeHead(code);res.end();return;}
    res.writeHead(404,{'content-type':types['.html'],'cache-control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream('404.html').on('error',()=>res.end()).pipe(res);
  }
  if (!['GET','HEAD'].includes(req.method)) return end(405);
  const target=req.url.split('?')[0];
  const file=target==='/'?'index.html':target.slice(1);
  // Only serve the public site, never the source export or project state.
  if (!/^((?:index|404)\.html|data\/archive\.js|src\/[a-z-]+\.(js|css)|assets\/[a-z]+\/[a-z0-9-]+\.(jpg|png|webp|svg|mp3|mp4|m4a|woff2))$/.test(file))
    return end(404);
  const stat=statSync(file,{throwIfNoEntry:false});
  if (!stat?.isFile()) return end(404);
  res.setHeader('content-type',types[extname(file)]);
  res.setHeader('cache-control','no-store');
  res.setHeader('accept-ranges','bytes');
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  let start=0, stop=stat.size-1;
  if (range) {
    start=Number(range[1]); if (range[2]) stop=Math.min(stop,Number(range[2]));
    if(start>stop) return end(416);
    res.setHeader('content-range','bytes '+start+'-'+stop+'/'+stat.size);
  }
  res.writeHead(range?206:200,{'content-length':stop-start+1});
  if (req.method==='HEAD') return res.end();
  const stream=createReadStream(file,{start,end:stop});
  stream.on('error',()=>res.destroy());
  stream.pipe(res);
}).listen(port,host,()=>console.log('Preview: http://'+host+':'+port+'/'));
