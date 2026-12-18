// Collect every Chinese display string in the site so it can be translated.
// Writes i18n/strings.json: one entry per unique trimmed string, with the file it
// first appears in and whether it is glued to other text with + or ${} at runtime.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const han = /[㐀-鿿]/;
const found = new Map();
function add(text, file, concat) {
  text = String(text);
  // Markup: take readable attribute values, then the text between (possibly partial) tags.
  if (/[<>]|="/.test(text)) {
    for (const m of text.matchAll(/\b(?:aria-label|title|alt|placeholder|data-label)="([^"]*)"/g)) add(m[1], file, false);
    // Attribute values cut by + : the open end after =" and the closing part before ".
    const head = text.match(/="([^"]*)$/), tail = text.match(/^([^"<>]*)"/);
    if (head) add(head[1], file, true);
    if (tail) add(tail[1], file, true);
    if (head || tail) text = text.replace(/="[^"]*$/, '=""').replace(/^[^"<>]*"/, '"');
    const bits = text.replace(/^[^<]*>/, m => m.includes('="') ? '' : m).replace(/<[^>]*$/, '').split(/<[^>]*>/);
    if (bits.length > 1 || bits[0] !== text) { bits.forEach(b => add(b, file, true)); return; }
  }
  const key = text.trim();
  if (!han.test(key)) return;
  const seen = found.get(key);
  if (seen) { seen.concat ||= concat; return; }
  found.set(key, { zh: key, file, concat });
}

// String literals in a script, including the static parts of template literals.
function scanScript(source, file) {
  const unescape = s => s.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S])/g, (_, c) => {
    if (c[0] === 'u') return String.fromCodePoint(parseInt(c.replace(/[u{}]/g, ''), 16));
    if (c[0] === 'x' && c.length === 3) return String.fromCharCode(parseInt(c.slice(1), 16));
    return { n: '\n', t: '\t', r: '\r', '\n': '' }[c] ?? c;
  });
  const glued = (i, j) => /\+\s*$/.test(source.slice(Math.max(0, i - 4), i)) || /^\s*\+/.test(source.slice(j, j + 4));
  let i = 0, last = '';
  const regexAllowed = () => /[(,=:[!&|?{};+\-*%<>~^]$|^$|\breturn$|\btypeof$/.test(last);
  while (i < source.length) {
    const c = source[i];
    if (c === '/' && source[i + 1] === '/') { i = source.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && source[i + 1] === '*') { i = source.indexOf('*/', i + 2) + 2; continue; }
    if (c === '/' && regexAllowed()) {
      let j = i + 1, cls = false;
      while (j < source.length && (source[j] !== '/' || cls)) {
        if (source[j] === '\\') j++;
        else if (source[j] === '[') cls = true;
        else if (source[j] === ']') cls = false;
        j++;
      }
      i = j + 1; last = 'x'; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < source.length && source[j] !== c) { if (source[j] === '\\') j++; j++; }
      add(unescape(source.slice(i + 1, j)), file, glued(i, j + 1));
      i = j + 1; last = 'x'; continue;
    }
    if (c === '`') {
      let j = i + 1, part = '', parts = [];
      while (j < source.length && source[j] !== '`') {
        if (source[j] === '\\') { part += source.slice(j, j + 2); j += 2; continue; }
        if (source[j] === '$' && source[j + 1] === '{') {
          parts.push(part); part = '';
          let depth = 1; j += 2;
          const start = j;
          while (j < source.length && depth) {
            if (source[j] === '{') depth++;
            else if (source[j] === '}') depth--;
            else if (source[j] === '`') { // nested template
              j++; while (j < source.length && source[j] !== '`') { if (source[j] === '\\') j++; j++; }
            } else if (source[j] === "'" || source[j] === '"') {
              const q = source[j]; j++; while (j < source.length && source[j] !== q) { if (source[j] === '\\') j++; j++; }
            }
            j++;
          }
          scanScript(source.slice(start, j - 1), file);
          continue;
        }
        part += source[j]; j++;
      }
      parts.push(part);
      const multi = parts.length > 1;
      // Markup inside templates: take its text between tags.
      for (const p of parts) add(unescape(p), file, multi);
      i = j + 1; last = 'x'; continue;
    }
    if (!/\s/.test(c)) last = /[A-Za-z0-9_$]/.test(c) ? (/[A-Za-z]/.test(last.slice(-1)) ? last + c : c) : c;
    i++;
  }
}

// Text nodes and readable attributes of the page itself.
function scanHtml(html, file) {
  html = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  for (const m of html.matchAll(/\b(?:aria-label|title|alt|placeholder|content|data-label|aria-roledescription)="([^"]*)"/g)) add(m[1], file, false);
  for (const m of html.matchAll(/>([^<]+)</g)) add(m[1].replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'), file, false);
}

// Every Chinese string value in the generated archive data.
function scanData(source, file) {
  const data = JSON.parse(source.slice(source.indexOf('{'), source.lastIndexOf('}') + 1));
  const walk = v => {
    if (typeof v === 'string') add(v, file, false);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(data);
}

scanHtml(readFileSync('index.html', 'utf8'), 'index.html');
for (const name of readdirSync('src').filter(n => n.endsWith('.js') && !['i18n.js', 'lang-en.js'].includes(n)).sort())
  scanScript(readFileSync('src/' + name, 'utf8'), 'src/' + name);
scanData(readFileSync('data/archive.js', 'utf8'), 'data/archive.js');

mkdirSync('i18n', { recursive: true });
const list = [...found.values()];
writeFileSync('i18n/strings.json', JSON.stringify(list, null, 1));
const byFile = {};
for (const it of list) { byFile[it.file] ??= [0, 0]; byFile[it.file][0]++; byFile[it.file][1] += it.zh.length; }
console.log(list.length + ' strings');
for (const [f, [n, chars]] of Object.entries(byFile)) console.log(f.padEnd(22), String(n).padStart(5), String(chars).padStart(7));
