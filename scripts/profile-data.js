// Restricted data-only frontmatter reader for Profile. No tags, aliases or executable expressions.
// JSON (also valid YAML) and the indentation/flow subset used by the shipped profile examples.
const forbidden = k => ['__proto__', 'constructor', 'prototype'].includes(k);
function splitFlow(s, separator = ',') {
  const out = []; let quote = '', depth = 0, start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === '\\' && quote === '"') i++; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if ('[{'.includes(c)) depth++;
    else if (']}'.includes(c)) depth--;
    else if (c === separator && depth === 0) { out.push(s.slice(start, i).trim()); start = i + 1; }
  }
  if (quote || depth !== 0) throw Error('invalid-flow');
  out.push(s.slice(start).trim()); return out;
}
function assign(obj, key, value) {
  if (!key || forbidden(key) || Object.hasOwn(obj, key)) throw Error('duplicate-or-unsafe-key');
  obj[key] = value;
}
function pair(s) {
  const parts = splitFlow(s, ':');
  if (parts.length < 2) throw Error('expected-key-value');
  let key = parts.shift();
  if (key.startsWith('"')) key = JSON.parse(key);
  else if (key.startsWith("'")) key = key.slice(1, -1);
  return [key, parts.join(':').trim()];
}
function scalar(s) {
  if (!s) return null;
  if (/^[!&*|>]/.test(s)) throw Error('unsupported-yaml');
  if (s[0] === '[') { if (!s.endsWith(']')) throw Error('invalid-flow'); return s === '[]' ? [] : splitFlow(s.slice(1, -1)).map(scalar); }
  if (s[0] === '{') {
    if (!s.endsWith('}')) throw Error('invalid-flow');
    const obj = {};
    if (s !== '{}') for (const item of splitFlow(s.slice(1, -1))) { const [k, v] = pair(item); assign(obj, k, scalar(v)); }
    return obj;
  }
  if (s[0] === '"') return JSON.parse(s);
  if (s[0] === "'") { if (!s.endsWith("'")) throw Error('invalid-string'); return s.slice(1, -1).replace(/''/g, "'"); }
  if (/^(null|~)$/.test(s)) return null;
  if (/^(true|false)$/.test(s)) return s === 'true';
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return s;
}
function stripComment(line) {
  let quote = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) { if (c === '\\' && quote === '"') i++; else if (c === quote) quote = ''; }
    else if (c === '"' || c === "'") quote = c;
    else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i).trimEnd();
  }
  return line.trimEnd();
}
function parseData(source) {
  // Single-line JSON uses the same flow parser, retaining duplicate-key detection.
  const src = source.trim();
  if (src.startsWith('{')) return scalar(src.replace(/\r?\n/g, ' '));
  const lines = src.split(/\r?\n/).map(stripComment).filter(x => x.trim()).map(line => {
    if (/\t/.test(line)) throw Error('tabs-not-supported');
    return { indent: line.length - line.trimStart().length, text: line.trimStart() };
  });
  let pos = 0;
  function block(indent) {
    const array = lines[pos].text.startsWith('- '); const out = array ? [] : {};
    while (pos < lines.length && lines[pos].indent === indent) {
      const text = lines[pos++].text;
      if (array) {
        if (!text.startsWith('- ')) throw Error('mixed-block');
        const item = text.slice(2);
        if (/^[\w.-]+:\s/.test(item)) {
          const [key, value] = pair(item); const obj = {}; assign(obj, key, scalar(value));
          if (pos < lines.length && lines[pos].indent > indent) {
            const tail = block(lines[pos].indent);
            if (Array.isArray(tail)) throw Error('invalid-list-object');
            for (const [k, v] of Object.entries(tail)) assign(obj, k, v);
          }
          out.push(obj);
        } else out.push(scalar(item));
      } else {
        const [key, value] = pair(text);
        assign(out, key, value ? scalar(value) : pos < lines.length && lines[pos].indent > indent ? block(lines[pos].indent) : null);
      }
    }
    return out;
  }
  if (!lines.length) throw Error('empty-data');
  const result = block(lines[0].indent);
  if (pos !== lines.length) throw Error('invalid-indentation');
  return result;
}
function parseProfile(text) {
  const m = String(text).match(/^(?:\s|<!--[\s\S]*?-->)*---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) throw Error('missing-frontmatter');
  const data = parseData(m[1]);
  if (!data || Array.isArray(data) || typeof data !== 'object') throw Error('invalid-profile');
  return data;
}
module.exports = { parseProfile, parseData };
