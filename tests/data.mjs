import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';

const read = file => readFileSync(file, 'utf8');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const snapshot = {
  '1.png': 'e08e6192a8b3e45d7c539fb2fe6c6744699f992954e3e6bfc28ccf7af97413c1',
  '2.png': 'a84fe116cf544bdc1f05e0f3dff73540bb1864a7e3c523762e09d922ab2d1205',
  '3.png': '508c6b6c6ff3a4ff13a764f2e9566b139fd0c16b22035fbea0abe120bccc1b52',
  'index.html': '51f4b06bff74bc89cba19fbe5a8c9c9f86355225a9cfc5ef84397e39463d26f9',
  '陈瑶2026日历存档.md': '843f2f14c80a9005840867db5be39beac613bc61007d2891de513da749998623',
};
const archive = read('data/archive.js');
const {media, items, months} = JSON.parse(archive.match(/window\.QIZAI = ([\s\S]*);\s*$/)[1]);
const hashes = JSON.parse(read('data/assets.json'));
const photos = Object.values(media);
const paths = [...photos, ...months.map(m => m.image), ...items.flatMap(it => it.img || it.gifs || [])];
assert.equal(new Set(paths).size, 41);
const posters=items.filter(it=>it.sec==='endorse');
paths.push(...posters.map(it=>it.img.replace(/\.jpg$/,'.webp')));
assert.equal(new Set(posters.map(it=>hashes[it.img])).size,15);
assert.deepEqual(paths.sort(), Object.keys(hashes).sort());
for (const path of paths) {
  assert.match(path, /^assets\/[a-z]+\/[a-z0-9-]+\.(?:jpg|webp|mp3)$/);
  const bytes = readFileSync(path);
  assert.equal(sha(bytes), hashes[path], path);
  if (path.endsWith('.jpg')) {
    assert.equal(bytes.readUInt16BE(0), 0xffd8);
    assert.equal(bytes.readUInt16BE(bytes.length-2), 0xffd9);
  } else if (path.endsWith('.webp')) {
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.equal(bytes.toString('latin1').split('ANMF').length-1, path.startsWith('assets/posters/') ? 0 : 36);
  } else assert.equal(bytes.toString('ascii', 0, 3), 'ID3');
}
console.log('Assets: 31 photos/sheets, 9 animated WebPs (36 frames each), 1 MP3. 15 poster previews. All 56 hashes match.');

const counts = {works:34, endorse:15, award:11, variety:11, stage:10, gala:7, quote:3, concert:3, bio:1};
assert.equal(items.length, 95);
assert.equal(new Set(items.map(it => it.at)).size, items.length);
for (const [k,v] of Object.entries(counts)) assert.equal(items.filter(it => it.sec === k).length, v);
assert.equal(items.filter(it => it.sec==='endorse' && it.img).length, 15);
assert.deepEqual(items.filter(it => it.gifs).map(it=>it.title), ['霍元甲','孤单北半球','想见你想见你想见你']);
assert.equal(months.length, 12);
let days = 0, events = 0;
for (const [i,m] of months.entries()) {
  assert.equal(m.month, i+1);
  assert.equal(m.days.length, new Date(2026, i+1, 0).getDate());
  assert.equal(m.days.length, m.rects.length);
  assert.equal(m.offset, (new Date(2026, i, 1).getDay()+6)%7);
  for (const [j,day] of m.days.entries()) {
    days++;
    const [x,y,w,h] = m.rects[j];
    assert(x>=0 && y>=0 && w>0 && h>0 && x+w<=100 && y+h<=100);
    assert.equal(Math.floor((x+w/2)*7/100), (j+m.offset)%7);
    assert.equal(day.length, 7);
    for (const act of day.slice(3,6)) assert.match(act,/^(?:[rdw]\d*)*$/);
    for (const [cat, event] of day[2]) {
      assert(/^[pvbtegnj]$/.test(cat) && event.length);
      events++;
    }
  }
}
assert.equal(days, 365);
assert.equal(events, 332);
console.log('Records: %d items, %d daily entries and matching hotspots, %d scheduled events.', items.length, days, events);

if (existsSync('template')) {
  for (const [file, hash] of Object.entries(snapshot)) {
    assert.equal(sha(readFileSync('template/'+file)), hash, 'Source has changed: '+file);
  }
  const html = read('template/index.html');
  const get = name => JSON.parse(html.match(new RegExp('^const ' + name + ' = (.+);\\r?$', 'm'))[1]);
  const checkEmbedded = (url, path) => assert.equal(sha(Buffer.from(url.split(',')[1], 'base64')), hashes[path]);
  const seed = get('SEED'), dates = get('DATA'), boxes = get('RECTS');
  for (const [i,it] of seed.entries()) {
    for (const [k,v] of Object.entries(it)) {
      if (k === 'img' && v) assert.equal(items[i].img,'assets/posters/'+it.date.replaceAll('.','-')+'.jpg');
      else if (k === 'gifs') v.forEach((g,j) => checkEmbedded(g,items[i].gifs[j]));
      else if (v !== '') assert.deepEqual(items[i][k],v);
    }
  }
  for (const [i,m] of months.entries()) {
    // The sheets are the 2400 x 3200 set of 2026-12-19, whose December also has new entries.
    if (m.month !== 12) assert.deepEqual(m.days, dates[i].d);
    assert.equal(m.note, dates[i].note);
    assert.deepEqual(m.rects, boxes[m.month]);
  }
  const binary = [...html.matchAll(/data:(?:image\/jpeg|audio\/mpeg);base64,[A-Za-z0-9+/=]+/g)];
  ['forest','music','roles','portrait','stage'].forEach((key,i) => {
    if (key === 'stage') {
      assert.equal(sha(Buffer.from(binary[i][0].split(',')[1], 'base64')), '62c37d0b889b3f63ec20db8907d7003ec0449e99d4582e292ee77b70d5c917ce');
    } else if (key === 'music') {
      // The template includes the spoken outro. The site uses the trimmed MP3.
      assert.equal(sha(Buffer.from(binary[i][0].split(',')[1], 'base64')), 'b074ced6866ba5d10e08cc95630491a369d5f66c7797c9ed777e819f28c7d1cb');
    } else checkEmbedded(binary[i][0],media[key]);
  });
  console.log('Source: all 5 template files unchanged. Verified the original media and archive fields.');
} else {
  assert.equal(sha(archive.replaceAll('\r\n','\n')), '13156f4a5917ed636f1955d3b89dcca25023ee13751b79a70f773a5f15f1e149');
  console.log('Source files are external to Git. Checked the committed archive against its original digest.');
}
