// Lekser podzbioru PHP 8 — zamienia kod źródłowy na listę tokenów.

export class PhpParseError extends Error {
  constructor(msg, line) {
    super(msg);
    this.line = line;
  }
}

const PUNCT = [
  '<<=', '>>=', '**=', '...', '<=>', '===', '!==', '??=', '?->',
  '<<', '>>', '**', '++', '--', '->', '=>', '::', '==', '!=', '<>', '<=', '>=', '&&', '||', '??',
  '+=', '-=', '*=', '/=', '.=', '%=', '&=', '|=', '^=',
  '+', '-', '*', '/', '%', '=', '<', '>', '!', '.', ',', ';', '(', ')', '[', ']', '{', '}', '?', ':', '&', '|', '^', '~', '@', '$',
];

const CASTS = {
  int: 'int', integer: 'int', float: 'float', double: 'float', real: 'float', string: 'string',
  binary: 'string', bool: 'bool', boolean: 'bool', array: 'array', object: 'object',
};

const countNL = (s) => {
  let c = 0;
  for (let k = 0; k < s.length; k++) if (s.charCodeAt(k) === 10) c++;
  return c;
};

const isIdStart = (c) => /[A-Za-z_\u0080-￿\\]/.test(c);
const isIdChar = (c) => /[A-Za-z0-9_\u0080-￿\\]/.test(c);

const NUM_RE = /^(?:0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*)?\.\d[\d_]*(?:[eE][+-]?\d+)?|\d[\d_]*(?:\.(?![.\d]*\.)[\d_]*)?(?:[eE][+-]?\d+)?)/;

function parseNumber(raw) {
  const s = raw.replace(/_/g, '');
  if (/^0[xX]/.test(s)) return { v: parseInt(s.slice(2), 16), f: false };
  if (/^0[bB]/.test(s)) return { v: parseInt(s.slice(2), 2), f: false };
  if (/^0[oO]/.test(s)) return { v: parseInt(s.slice(2), 8), f: false };
  if (/[.eE]/.test(s)) return { v: parseFloat(s), f: true };
  if (/^0\d+$/.test(s)) return { v: parseInt(s, 8), f: false };
  const n = Number(s);
  return { v: n, f: !Number.isSafeInteger(n) };
}

// Rozbija treść łańcucha w cudzysłowie (lub heredoc) na części: tekst i fragmenty kodu do interpolacji.
export function parseInterpolated(raw, heredoc = false) {
  const parts = [];
  let buf = '';
  let i = 0;
  const n = raw.length;
  const flush = () => {
    if (buf) parts.push(buf);
    buf = '';
  };
  while (i < n) {
    const c = raw[i];
    if (c === '\\' && i + 1 < n) {
      const d = raw[i + 1];
      const map = { n: '\n', t: '\t', r: '\r', v: '\v', e: '\x1b', f: '\f', '\\': '\\', $: '$' };
      if (d === '"' && !heredoc) { buf += '"'; i += 2; continue; }
      if (d in map) { buf += map[d]; i += 2; continue; }
      if (/[0-7]/.test(d)) {
        const m = raw.slice(i + 1).match(/^[0-7]{1,3}/)[0];
        buf += String.fromCharCode(parseInt(m, 8) & 255);
        i += 1 + m.length;
        continue;
      }
      if (d === 'x' && /[0-9a-fA-F]/.test(raw[i + 2] || '')) {
        const m = raw.slice(i + 2).match(/^[0-9a-fA-F]{1,2}/)[0];
        buf += String.fromCharCode(parseInt(m, 16));
        i += 2 + m.length;
        continue;
      }
      if (d === 'u' && raw[i + 2] === '{') {
        const end = raw.indexOf('}', i + 3);
        if (end > 0) {
          buf += String.fromCodePoint(parseInt(raw.slice(i + 3, end), 16));
          i = end + 1;
          continue;
        }
      }
      buf += c + d;
      i += 2;
      continue;
    }
    if (c === '$' && i + 1 < n && /[A-Za-z_\u0080-￿]/.test(raw[i + 1])) {
      // prosta interpolacja: $zmienna, $tab[0], $tab[klucz], $tab[$i], $obj->pole
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_\u0080-￿]/.test(raw[j])) j++;
      let src = raw.slice(i, j);
      if (raw[j] === '[') {
        const end = raw.indexOf(']', j);
        if (end > 0) {
          let inner = raw.slice(j + 1, end);
          if (/^-?\d+$/.test(inner) || inner.startsWith('$') || /^'.*'$/.test(inner)) src += `[${inner}]`;
          else src += `['${inner}']`;
          j = end + 1;
        }
      } else if (raw[j] === '-' && raw[j + 1] === '>' && /[A-Za-z_]/.test(raw[j + 2] || '')) {
        let k = j + 2;
        while (k < n && /[A-Za-z0-9_]/.test(raw[k])) k++;
        src += raw.slice(j, k);
        j = k;
      }
      flush();
      parts.push({ src });
      i = j;
      continue;
    }
    if (c === '{' && raw[i + 1] === '$') {
      // złożona interpolacja {$wyrazenie}
      let depth = 0;
      let j = i;
      for (; j < n; j++) {
        if (raw[j] === '{') depth++;
        else if (raw[j] === '}') {
          depth--;
          if (depth === 0) break;
        } else if (raw[j] === "'") {
          const e = raw.indexOf("'", j + 1);
          if (e > 0) j = e;
        }
      }
      flush();
      parts.push({ src: raw.slice(i + 1, j) });
      i = j + 1;
      continue;
    }
    if (c === '$' && raw[i + 1] === '{') {
      const end = raw.indexOf('}', i);
      if (end > 0) {
        flush();
        const inner = raw.slice(i + 2, end);
        parts.push({ src: /^[A-Za-z_]\w*$/.test(inner) ? '$' + inner : '${' + inner + '}' });
        i = end + 1;
        continue;
      }
    }
    buf += c;
    i++;
  }
  flush();
  return parts;
}

export function tokenize(src) {
  const toks = [];
  let i = 0;
  let line = 1;
  const n = src.length;
  const push = (t, v, extra) => toks.push({ t, v, line, ...extra });

  outer: while (i < n) {
    // ---- tryb HTML ----
    let idx = src.indexOf('<?', i);
    while (idx !== -1) {
      if (src.startsWith('<?=', idx)) break;
      if (src.slice(idx, idx + 5).toLowerCase() === '<?php' && (idx + 5 >= n || /\s/.test(src[idx + 5]))) break;
      idx = src.indexOf('<?', idx + 2);
    }
    if (idx === -1) {
      const h = src.slice(i);
      if (h) push('html', h);
      break;
    }
    if (idx > i) {
      push('html', src.slice(i, idx));
      line += countNL(src.slice(i, idx));
    }
    if (src.startsWith('<?=', idx)) {
      i = idx + 3;
      push('id', 'echo');
    } else {
      i = idx + 5;
    }

    // ---- tryb PHP ----
    while (i < n) {
      const c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (c === '?' && src[i + 1] === '>') {
        push('op', ';', { close: true });
        i += 2;
        if (src[i] === '\n') { i++; line++; } else if (src[i] === '\r' && src[i + 1] === '\n') { i += 2; line++; }
        continue outer;
      }
      // komentarze
      if (c === '#' && src[i + 1] === '[') {
        let depth = 0;
        for (; i < n; i++) {
          if (src[i] === '[') depth++;
          else if (src[i] === ']') { depth--; if (depth === 0) { i++; break; } }
          else if (src[i] === '\n') line++;
        }
        continue;
      }
      if ((c === '/' && src[i + 1] === '/') || c === '#') {
        while (i < n && src[i] !== '\n' && !(src[i] === '?' && src[i + 1] === '>')) i++;
        continue;
      }
      if (c === '/' && src[i + 1] === '*') {
        const e = src.indexOf('*/', i + 2);
        const end = e === -1 ? n : e + 2;
        line += countNL(src.slice(i, end));
        i = end;
        continue;
      }
      // zmienne
      if (c === '$' && i + 1 < n && /[A-Za-z_\u0080-￿]/.test(src[i + 1])) {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_\u0080-￿]/.test(src[j])) j++;
        push('var', src.slice(i + 1, j));
        i = j;
        continue;
      }
      // liczby
      if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] || ''))) {
        const m = src.slice(i, i + 64).match(NUM_RE);
        if (m) {
          const { v, f } = parseNumber(m[0]);
          push('num', v, { f });
          i += m[0].length;
          continue;
        }
      }
      // łańcuchy w apostrofach
      if (c === "'") {
        let j = i + 1;
        let s = '';
        while (j < n && src[j] !== "'") {
          if (src[j] === '\\' && (src[j + 1] === "'" || src[j + 1] === '\\')) { s += src[j + 1]; j += 2; continue; }
          s += src[j];
          j++;
        }
        if (j >= n) throw new PhpParseError('syntax error, unexpected end of file (niezamknięty łańcuch znaków)', line);
        push('str', s);
        line += countNL(s);
        i = j + 1;
        continue;
      }
      // łańcuchy w cudzysłowie
      if (c === '"') {
        let j = i + 1;
        while (j < n && src[j] !== '"') {
          if (src[j] === '\\') j++;
          j++;
        }
        if (j >= n) throw new PhpParseError('syntax error, unexpected end of file (niezamknięty łańcuch znaków)', line);
        const raw = src.slice(i + 1, j);
        const parts = parseInterpolated(raw);
        push('tpl', parts);
        line += countNL(raw);
        i = j + 1;
        continue;
      }
      // heredoc / nowdoc
      if (src.startsWith('<<<', i)) {
        const m = src.slice(i).match(/^<<<[ \t]*(["']?)([A-Za-z_]\w*)\1\r?\n/);
        if (m) {
          const label = m[2];
          const nowdoc = m[1] === "'";
          const bodyStart = i + m[0].length;
          const labelRe = new RegExp(`^([ \\t]*)${label}\\b`);
          let pos = bodyStart;
          let found = -1;
          let indent = '';
          while (pos <= n) {
            const eol = src.indexOf('\n', pos);
            const lineEnd = eol === -1 ? n : eol;
            const mm = src.slice(pos, lineEnd).match(labelRe);
            if (mm) { found = pos; indent = mm[1]; break; }
            if (eol === -1) break;
            pos = eol + 1;
          }
          if (found < 0) throw new PhpParseError(`syntax error, unexpected end of file (brak zamknięcia heredoc ${label})`, line);
          let body = src.slice(bodyStart, Math.max(bodyStart, found - 1)).replace(/\r$/, '');
          if (indent) body = body.split('\n').map((l) => (l.startsWith(indent) ? l.slice(indent.length) : l.trimStart())).join('\n');
          if (nowdoc) push('str', body);
          else push('tpl', parseInterpolated(body, true));
          const endPos = found + indent.length + label.length;
          line += countNL(src.slice(i, endPos));
          i = endPos;
          continue;
        }
      }
      // rzutowania (int) (string) ...
      if (c === '(') {
        const m = src.slice(i, i + 20).match(/^\(\s*([A-Za-z]+)\s*\)/);
        if (m && CASTS[m[1].toLowerCase()]) {
          push('cast', CASTS[m[1].toLowerCase()]);
          i += m[0].length;
          continue;
        }
      }
      // identyfikatory / słowa kluczowe
      if (isIdStart(c)) {
        let j = i + 1;
        while (j < n && isIdChar(src[j])) j++;
        let name = src.slice(i, j);
        if (name.includes('\\')) {
          name = name.replace(/^\\+/, '');
          if (!name) { i = j; continue; }
        }
        push('id', name);
        i = j;
        continue;
      }
      // operatory
      let matched = null;
      for (const p of PUNCT) {
        if (src.startsWith(p, i)) { matched = p; break; }
      }
      if (matched) {
        push('op', matched);
        i += matched.length;
        continue;
      }
      throw new PhpParseError(`syntax error, unexpected character "${c}"`, line);
    }
  }
  push('eof', null);
  return toks;
}
