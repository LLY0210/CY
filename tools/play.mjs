// Make the online trial for friends: a folder with only the game (door, rooms, both acts, little games),
// served from its own GitHub repository (LLY0210/cy-) with GitHub Pages.
// node tools/play.mjs [target]   (default ../cy-play, next to this project; its .git is kept)
import { readFileSync, writeFileSync, readdirSync, rmSync, cpSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const target=resolve(process.argv[2]||join('..','cy-play'));
assert(!target.startsWith(resolve('.')+'\\')&&!target.startsWith(resolve('.')+'/'),'Keep the trial outside this project');
mkdirSync(target,{recursive:true});
for(const name of readdirSync(target))if(name!=='.git')rmSync(join(target,name),{recursive:true,force:true});

// The page is the website's own, opened in game-only mode: no way into the website.
const page=readFileSync('index.html','utf8');
assert(page.includes('<body>'));
writeFileSync(join(target,'index.html'),page.replace('<body>','<body data-game-only>').replace(/<title>[^<]*<\/title>/,'<title>醒在104光年</title>'));
cpSync('src',join(target,'src'),{recursive:true});
cpSync('data',join(target,'data'),{recursive:true});
// assets/offline only feeds the single-file build.
cpSync('assets',join(target,'assets'),{recursive:true,filter:path=>!/(?:^|[\\/])assets[\\/]offline(?:[\\/]|$)/.test(path)});
writeFileSync(join(target,'.nojekyll'),'');
// The repository's page: the "how to play" part of tools/game-readme.txt, as Markdown.
const guide=readFileSync('tools/game-readme.txt','utf8').replaceAll('\r\n','\n');
const play=guide.slice(guide.indexOf('怎么玩\n')+4).trim()
  .replace(/\n {2}/g,'')                 // join wrapped lines
  .replace(/^· /gm,'- ');
writeFileSync(join(target,'README.md'),'# 醒在104光年 · 试玩版\n\n在线试玩：https://lly0210.github.io/cy-/\n\n'+
  '用电脑或手机浏览器打开上面的链接就能玩，第一次加载要等一会儿。\n\n## 怎么玩\n\n'+play+'\n');

let size=0,count=0,biggest=0;
(function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){
  if(e.name==='.git')continue;
  const p=join(dir,e.name);
  if(e.isDirectory())walk(p);
  else{const n=readFileSync(p).length;size+=n;count++;biggest=Math.max(biggest,n);}
}})(target);
assert(biggest<100*1024*1024,'GitHub refuses files over 100 MB');
console.log('Wrote '+target+': '+count+' files, '+(size/1048576).toFixed(1)+' MB, largest '+(biggest/1048576).toFixed(1)+' MB.');
