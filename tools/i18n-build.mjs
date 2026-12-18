// Merge the English translations in i18n/en/*.json into src/lang-en.js for src/i18n.js.
// Run tools/i18n-extract.mjs first when Chinese text changes; this reports strings still untranslated.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const han = /[㐀-鿿]/;
const order = ['site', 'act1', 'act2', 'data', 'fixes', 'generic'];
const strings = {}, patterns = [], titles = {}, from = {};
const conflicts = [];
const extracted = JSON.parse(readFileSync('i18n/strings.json', 'utf8'));
const glued = new Set(extracted.filter(it => it.concat).map(it => it.zh));

for (const part of order) {
  const file = 'i18n/en/' + part + '.json';
  if (!existsSync(file)) { console.warn('missing ' + file); continue; }
  const pack = JSON.parse(readFileSync(file, 'utf8'));
  // Later parts only fill gaps, except "fixes", which overrides on purpose.
  for (const [zh, en] of Object.entries(pack.strings || {})) {
    const key = zh.trim();
    if (typeof en !== 'string' || !en.trim()) continue;
    if (key in strings && strings[key] !== en && part !== 'fixes') {
      conflicts.push([key, from[key] + ': ' + strings[key], part + ': ' + en]);
      continue;
    }
    strings[key] = en; from[key] = part;
  }
  for (const p of pack.patterns || []) {
    new RegExp(p[0]);
    if (part === 'fixes') patterns.unshift(p); else patterns.push(p);
  }
  for (const [zh, en] of Object.entries(pack.titles || {})) {
    const bare = zh.replace(/^《|》$/g, '');
    (titles[bare] ??= new Set()).add(en);
    const marked = '《' + bare + '》';
    if (!(marked in strings)) { strings[marked] = en; from[marked] = part + ' title'; }
  }
}

// Work titles also appear without 《》 (cards, lists, the search index).
for (const [zh, en] of Object.entries({ ...strings })) {
  const bare = zh.match(/^《([^》]+)》$/)?.[1];
  if (bare && !(bare in strings)) { strings[bare] = en; from[bare] = 'bare ' + zh; }
}

// Endings kept with their leading comma (，当前线索) also stand alone once the comma is split off.
for (const [zh, en] of Object.entries({ ...strings })) {
  const bare = zh.replace(/^[，、：；·\s]+/, '').replace(/^（([^（）]+)）$/, '$1');
  if (bare !== zh && han.test(bare) && !(bare in strings)) { strings[bare] = en.replace(/^[\s,;:·]+/, '').replace(/^\((.+)\)$/, '$1'); from[bare] = 'ending ' + zh; }
  // archive.js shows titles with the outer 《 》 removed: 《星河回响演唱会》佛山站 -> 星河回响演唱会》佛山站.
  const shown = zh.replace(/^《|》$/g, '');
  if (shown !== zh && han.test(shown) && !(shown in strings)) { strings[shown] = en; from[shown] = 'shown ' + zh; }
}

// The pages often show the parts of "event · prize" strings on separate lines, and drop （提名）.
// When a translation has the same number of parts, each Chinese part gets its English part.
for (const [zh, en] of Object.entries({ ...strings })) {
  const zhParts = zh.split(/\s*·\s*/), enParts = en.split(/\s*·\s*/);
  if (zhParts.length < 2 || zhParts.length !== enParts.length) continue;
  zhParts.forEach((part, i) => {
    for (const [z, e] of [[part, enParts[i]], [part.replace(/（提名）$/, ''), enParts[i].replace(/\s*\(nominee\)$/i, '')]])
      if (han.test(z) && !(z in strings) && e.trim()) { strings[z] = e.trim(); from[z] = 'split of ' + zh; }
  });
}
// Proper names (i18n/names/*.json): a name with no official English stays in Chinese, everywhere;
// one with an official English name uses it. Our earlier English for it is replaced in every string.
const keep = [];
const decided = [];
const sourceText = extracted.map(it => it.zh).join('\n');
for (const part of ['works', 'shows', 'songs']) {
  const file = 'i18n/names/' + part + '.json';
  if (!existsSync(file)) continue;
  for (const it of JSON.parse(readFileSync(file, 'utf8'))) {
    // Placeholders such as 新剧（待官宣） in the works list are descriptions, not titles.
    if (it.kind === 'description' || (part === 'works' && !/^《[^》]+》$/.test(it.zh))) continue;
    const wrapped = /^《[^》]+》$/.test(it.zh);
    const zh = wrapped ? it.zh.slice(1, -1) : it.zh;
    const marked = '《' + zh + '》';
    // Every English the translators used for it: its own entries and the titles they reported.
    const olds = [...new Set([strings[marked], strings[zh], ...(titles[zh] || [])].filter(Boolean))];
    // 《》 only where the Chinese itself writes the name as a title (works, songs, shows); never brands or ceremonies.
    const titled = !/[《》]/.test(zh) && (wrapped || part === 'songs' || sourceText.includes(marked));
    // Only names the owner publishes count; a low-confidence find is treated as none. Songs keep curly quotes.
    const official = it.confidence === 'low' ? null : it.official;
    const to = official ? (part === 'songs' ? '“' + official + '”' : official) : (titled ? marked : zh);
    decided.push([zh, olds, to, titled]);
    if (!official) keep.push(zh);
  }
}
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Longest first, so "… Killer 2" is handled before "… Killer"; never inside a longer English title.
const swaps = [];
for (const [zh, olds, to, titled] of decided) {
  const marked = '《' + zh + '》';
  if (zh in strings || !titled) strings[zh] = titled ? to.replace(/^《|》$/g, '') : to;
  if (titled) strings[marked] = to;
  for (const old of olds) if (old !== to && !han.test(old)) swaps.push([old, to, [zh, marked]]);
}
swaps.sort((a, b) => b[0].replace(/[“”]/g, '').length - a[0].replace(/[“”]/g, '').length);
for (const [old, to, skip] of swaps) replaceName(old, to, skip);
// Short or variant forms of the same names (i18n/names/manual.json), in the order listed.
if (existsSync('i18n/names/manual.json'))
  for (const { old, to } of JSON.parse(readFileSync('i18n/names/manual.json', 'utf8'))) {
    replaceName(old, to, []);
    // The Chinese part of the new text is a kept name too ("12th 横店影视节文荣奖" keeps 横店影视节文荣奖).
    for (const [name] of to.matchAll(/[㐀-鿿]+/g)) if (!keep.includes(name)) keep.push(name);
  }
function replaceName(old, to, skip) {
  // English puts a sentence's full stop inside the quotes (“Love You.”): keep it after the new name.
  // A quoted song title must keep its opening quote, so “Love You” never matches inside “Say Love You”.
  const quoted = /^[“"]/.test(old);
  const bare = old.replace(/^[“"]|[”"]$/g, '');
  const re = new RegExp('[“"]' + (quoted ? '' : '?') + escapeRe(bare) + '([.,!?…]?)[”"]?(?![\\w])(?! \\d)', 'g');
  const put = (_, stop) => to + stop;
  for (const key of Object.keys(strings)) if (!skip.includes(key)) strings[key] = strings[key].replace(re, put);
  for (const p of patterns) p[1] = p[1].replace(re, put);
}
// Patterns that quote a captured title ("“$3”") use $t3: song titles arrive quoted already, or in 《》.
for (const p of patterns) p[1] = p[1].replace(/“\$(\d+)”/g, '$$t$1');
// Cut-off labels on the tapes (《九……》) follow the full title they hint at.
for (const key of Object.keys(strings)) {
  const cut = key.match(/^《(.+?)……》$/);
  const full = cut && keep.find(zh => zh.startsWith(cut[1]));
  if (full) strings[key] = key;
}
// Fragments are used only when a whole string has no entry: pieces glued together at runtime and
// work titles. Single characters and plain words such as lunar day names never act as fragments.
const fragments = Object.keys(strings).filter(k =>
  han.test(k) && ((glued.has(k) && k.length >= 3) || /^《[^》]+》$/.test(k)));

const missing = extracted.filter(it => !(it.zh in strings));
const keepRe = keep.length ? new RegExp(keep.map(escapeRe).sort((a, b) => b.length - a.length).join('|'), 'g') : /(?!)/g;
const leftover = Object.entries(strings).filter(([, en]) => han.test(en.replace(keepRe, '').replace(/@\S+/g, '')));
const mixedTitles = Object.entries(titles).filter(([, set]) => set.size > 1);

writeFileSync('src/lang-en.js', "'use strict';\n// Generated by tools/i18n-build.mjs from i18n/en/*.json. Do not edit by hand.\nwindow.I18N_EN=" +
  JSON.stringify({ strings, patterns, fragments, keep }) + ';\n');
writeFileSync('i18n/report.json', JSON.stringify({
  missing: missing.map(it => it.file + ': ' + it.zh),
  conflicts, leftover, titles: mixedTitles.map(([k, set]) => [k, ...set])
}, null, 1));
console.log(Object.keys(strings).length + ' strings, ' + patterns.length + ' patterns, ' + fragments.length + ' fragments');
console.log('missing ' + missing.length + ', conflicts ' + conflicts.length + ', Chinese left ' + leftover.length + ', titles with several versions ' + mixedTitles.length + ' (see i18n/report.json)');
