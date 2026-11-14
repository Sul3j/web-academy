// Funkcje wbudowane PHP zaimplementowane w JavaScript.
import {
  PArr, PObj, PFloat, PRes, Cell, F, toBool, toJsNum, toInt, looseEq, strictEq, compare, floatToStr, floatRepr,
  gettype, typeName, isNumericStr, strToNum, normKey,
} from './values.js';
import { md5, sha1, sha256 } from './hash.js';

// parametry przekazywane przez referencję (indeksy argumentów)
export const BY_REF = {
  sort: [0], rsort: [0], usort: [0], uasort: [0], uksort: [0], asort: [0], arsort: [0], ksort: [0], krsort: [0],
  natsort: [0], natcasesort: [0], shuffle: [0], array_multisort: [0],
  array_push: [0], array_pop: [0], array_shift: [0], array_unshift: [0], array_splice: [0], array_walk: [0],
  end: [0], reset: [0], next: [0], prev: [0], current: [0], key: [0], each: [0],
  preg_match: [2], preg_match_all: [2], settype: [0], parse_str: [1], str_replace: [3], str_ireplace: [3],
  preg_replace: [4], similar_text: [2], mysqli_stmt_bind_param: [2, 3, 4, 5, 6, 7, 8, 9], sscanf: [],
};

const utf8 = new TextEncoder();
const byteLen = (s) => utf8.encode(s).length;
const pad2 = (n) => String(n).padStart(2, '0');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function formatDate(fmt, ts) {
  const d = new Date(ts * 1000);
  const Y = d.getFullYear();
  const m = d.getMonth();
  const day = d.getDate();
  const H = d.getHours();
  const w = d.getDay();
  const start = new Date(Y, 0, 1);
  const doy = Math.round((new Date(Y, m, day) - start) / 864e5);
  const leap = (Y % 4 === 0 && Y % 100 !== 0) || Y % 400 === 0;
  const off = -d.getTimezoneOffset();
  const offStr = (sep) => `${off >= 0 ? '+' : '-'}${pad2(Math.floor(Math.abs(off) / 60))}${sep}${pad2(Math.abs(off) % 60)}`;
  const isoWeek = () => {
    const t = new Date(Date.UTC(Y, m, day));
    const dn = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - dn);
    const ys = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil(((t - ys) / 864e5 + 1) / 7);
  };
  let out = '';
  for (let i = 0; i < fmt.length; i++) {
    const c = fmt[i];
    switch (c) {
      case 'd': out += pad2(day); break;
      case 'D': out += DAYS[w].slice(0, 3); break;
      case 'j': out += day; break;
      case 'l': out += DAYS[w]; break;
      case 'N': out += w || 7; break;
      case 'S': out += day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th'; break;
      case 'w': out += w; break;
      case 'z': out += doy; break;
      case 'W': out += pad2(isoWeek()); break;
      case 'F': out += MONTHS[m]; break;
      case 'M': out += MONTHS[m].slice(0, 3); break;
      case 'm': out += pad2(m + 1); break;
      case 'n': out += m + 1; break;
      case 't': out += new Date(Y, m + 1, 0).getDate(); break;
      case 'L': out += leap ? 1 : 0; break;
      case 'Y': case 'o': out += Y; break;
      case 'y': out += String(Y).slice(-2); break;
      case 'a': out += H < 12 ? 'am' : 'pm'; break;
      case 'A': out += H < 12 ? 'AM' : 'PM'; break;
      case 'g': out += H % 12 || 12; break;
      case 'G': out += H; break;
      case 'h': out += pad2(H % 12 || 12); break;
      case 'H': out += pad2(H); break;
      case 'i': out += pad2(d.getMinutes()); break;
      case 's': out += pad2(d.getSeconds()); break;
      case 'u': out += '000000'; break;
      case 'v': out += String(d.getMilliseconds()).padStart(3, '0'); break;
      case 'e': out += 'Europe/Warsaw'; break;
      case 'T': out += off === 120 ? 'CEST' : off === 60 ? 'CET' : 'UTC'; break;
      case 'P': out += offStr(':'); break;
      case 'O': out += offStr(''); break;
      case 'Z': out += off * 60; break;
      case 'U': out += Math.floor(ts); break;
      case 'I': out += off === 120 ? 1 : 0; break;
      case 'c': out += formatDate('Y-m-d\\TH:i:sP', ts); break;
      case 'r': out += formatDate('D, d M Y H:i:s O', ts); break;
      case '\\': i++; if (i < fmt.length) out += fmt[i]; break;
      default: out += c;
    }
  }
  return out;
}

export function strtotime(str, base) {
  let s = String(str).trim().toLowerCase();
  let d = new Date(base * 1000);
  if (s === '' ) return false;
  if (s === 'now') return Math.floor(d / 1000);
  if (s === 'today' || s === 'midnight') { d.setHours(0, 0, 0, 0); return Math.floor(d / 1000); }
  if (s === 'tomorrow') { d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1); return Math.floor(d / 1000); }
  if (s === 'yesterday') { d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 1); return Math.floor(d / 1000); }
  if (/^@-?\d+$/.test(s)) return Number(s.slice(1));
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ t](\d{1,2}):(\d{2})(?::(\d{2}))?)?(.*)$/);
  if (m) {
    d = new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    s = m[7].trim();
    if (!s) return Math.floor(d / 1000);
  }
  m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(.*)$/);
  if (m) { d = new Date(+m[3], +m[2] - 1, +m[1]); s = m[4].trim(); if (!s) return Math.floor(d / 1000); }
  const re = /([+-]?\s*\d+)\s*(sec|second|min|minute|hour|day|week|fortnight|month|year)s?(\s+ago)?/g;
  let any = false;
  let mm;
  while ((mm = re.exec(s))) {
    any = true;
    let n = parseInt(mm[1].replace(/\s/g, ''), 10);
    if (mm[3]) n = -n;
    switch (mm[2]) {
      case 'sec': case 'second': d.setSeconds(d.getSeconds() + n); break;
      case 'min': case 'minute': d.setMinutes(d.getMinutes() + n); break;
      case 'hour': d.setHours(d.getHours() + n); break;
      case 'day': d.setDate(d.getDate() + n); break;
      case 'week': d.setDate(d.getDate() + 7 * n); break;
      case 'fortnight': d.setDate(d.getDate() + 14 * n); break;
      case 'month': d.setMonth(d.getMonth() + n); break;
      case 'year': d.setFullYear(d.getFullYear() + n); break;
    }
  }
  if (/next (monday|tuesday|wednesday|thursday|friday|saturday|sunday)/.test(s)) {
    const target = DAYS.map((x) => x.toLowerCase()).indexOf(s.match(/next (\w+)/)[1]);
    d.setHours(0, 0, 0, 0);
    do d.setDate(d.getDate() + 1); while (d.getDay() !== target);
    any = true;
  }
  if (/next (day|week|month|year)/.test(s) || /last (day|week|month|year)/.test(s)) {
    const [, dir, unit] = s.match(/(next|last) (day|week|month|year)/);
    const n = dir === 'next' ? 1 : -1;
    if (unit === 'day') d.setDate(d.getDate() + n);
    if (unit === 'week') d.setDate(d.getDate() + 7 * n);
    if (unit === 'month') d.setMonth(d.getMonth() + n);
    if (unit === 'year') d.setFullYear(d.getFullYear() + n);
    any = true;
  }
  if (!any && !m) return false;
  return Math.floor(d / 1000);
}

// ---------- sprintf ----------
export function sprintf(I, fmt, args) {
  let ai = 0;
  return fmt.replace(/%(?:(\d+)\$)?([-+ 0]|'.)*(\d+)?(?:\.(\d+))?([bcdeEfFgGosuxX%])/g, (all, argnum, _f, width, prec, spec) => {
    if (spec === '%') return '%';
    const flagStr = all.slice(1).replace(/^\d+\$/, '').match(/^([-+ 0]|'.)*/)[0];
    let left = false;
    let plus = false;
    let padChar = ' ';
    for (let i = 0; i < flagStr.length; i++) {
      const c = flagStr[i];
      if (c === '-') left = true;
      else if (c === '+') plus = true;
      else if (c === '0') padChar = '0';
      else if (c === ' ') padChar = ' ';
      else if (c === "'") { padChar = flagStr[i + 1]; i++; }
    }
    const idx = argnum ? Number(argnum) - 1 : ai++;
    if (idx >= args.length) I.throwError('ArgumentCountError', `${args.length + 1} arguments are required, ${idx + 2} given`);
    const v = args[idx];
    let s;
    switch (spec) {
      case 'd': { const n = toInt(v); s = String(Math.abs(n)); if (n < 0) s = '-' + s; else if (plus) s = '+' + s; break; }
      case 'u': s = String(toInt(v) >>> 0); break;
      case 'f': case 'F': { const n = toJsNum(v); s = n.toFixed(prec !== undefined ? Number(prec) : 6); if (plus && n >= 0) s = '+' + s; break; }
      case 'e': case 'E': { const n = toJsNum(v); s = n.toExponential(prec !== undefined ? Number(prec) : 6).replace(/e([+-])(\d)$/, 'e$1$2'); if (spec === 'E') s = s.toUpperCase(); break; }
      case 'g': case 'G': s = String(toJsNum(v)); break;
      case 's': { s = I.toStr(v); if (prec !== undefined) s = s.slice(0, Number(prec)); break; }
      case 'x': s = (toInt(v) >>> 0).toString(16); break;
      case 'X': s = (toInt(v) >>> 0).toString(16).toUpperCase(); break;
      case 'o': s = (toInt(v) >>> 0).toString(8); break;
      case 'b': s = (toInt(v) >>> 0).toString(2); break;
      case 'c': s = String.fromCharCode(toInt(v)); break;
      default: s = '';
    }
    if (width && s.length < Number(width)) {
      const w = Number(width);
      if (left) s = s.padEnd(w, padChar === '0' ? ' ' : padChar);
      else if (padChar === '0' && /^[+-]/.test(s) && 'dfFeE'.includes(spec)) s = s[0] + s.slice(1).padStart(w - 1, '0');
      else s = s.padStart(w, padChar);
    }
    return s;
  });
}

function phpRound(n, p = 0) {
  const f = 10 ** p;
  const x = Math.abs(n) * f;
  let r = Math.round(x);
  if (Math.abs(x - Math.trunc(x) - 0.5) < 1e-9) r = Math.trunc(x) + 1;
  return (Math.sign(n) * r) / f;
}

export function numberFormat(n, dec = 0, dp = '.', ts = ',') {
  const r = phpRound(n, dec);
  const neg = r < 0;
  let [i, f] = Math.abs(r).toFixed(dec).split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ts);
  return (neg ? '-' : '') + i + (dec > 0 ? dp + f : '');
}

function htmlspecialchars(s, flags = 3) {
  let r = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (flags & 2) r = r.replace(/"/g, '&quot;');
  if ((flags & 3) === 3) r = r.replace(/'/g, '&#039;');
  return r;
}

// ---------- PCRE → RegExp ----------
function toRegex(I, pattern, extraFlags = '') {
  const p = I.toStr(pattern);
  const delim = p[0];
  const closeMap = { '(': ')', '{': '}', '[': ']', '<': '>' };
  const close = closeMap[delim] || delim;
  const end = p.lastIndexOf(close);
  if (!p.length || /[A-Za-z0-9\\\s]/.test(delim) || end <= 0) {
    I.warn(`preg_match(): ${!p.length ? 'Empty regular expression' : `No ending delimiter '${delim}' found`}`);
    return null;
  }
  let body = p.slice(1, end);
  const mods = p.slice(end + 1);
  let flags = extraFlags;
  for (const m of mods) {
    if (m === 'i' && !flags.includes('i')) flags += 'i';
    else if (m === 'm') flags += 'm';
    else if (m === 's') flags += 's';
    else if (m === 'u') flags += 'u';
    else if (m === 'x') body = body.replace(/\\#/g, '\u0000').replace(/#.*$/gm, '').replace(/\s+/g, '').replace(/\u0000/g, '\\#');
  }
  body = body.replace(/\(\?P</g, '(?<').replace(/\(\?P=(\w+)\)/g, '\\k<$1>').replace(/\\A/g, '^').replace(/\\[zZ]/g, '$').replace(/\[\[:alpha:\]\]/g, '[A-Za-z]').replace(/\[:digit:\]/g, '\\d').replace(/\[:alnum:\]/g, 'A-Za-z0-9').replace(/\[:space:\]/g, '\\s').replace(/\\h/g, '[ \\t]');
  if (!flags.includes('u') && /\\p\{/.test(body)) flags += 'u';
  try {
    return new RegExp(body, flags);
  } catch (e) {
    I.warn(`preg_match(): Compilation failed: ${e.message}`);
    return null;
  }
}

const matchToArr = (m, withOffsets) => {
  const a = new PArr();
  for (let i = 0; i < m.length; i++) a.set(i, withOffsets ? PArr.from([m[i] ?? '', -1]) : m[i] ?? '');
  if (m.groups) {
    const out = new PArr();
    const names = Object.keys(m.groups);
    // grupy nazwane: nazwa przed numerem
    let gi = 1;
    out.set(0, m[0]);
    for (let i = 1; i < m.length; i++) {
      const name = names.find((n, idx) => idx === gi - 1 && m.groups[n] === m[i]);
      if (name) { out.set(name, m[i] ?? ''); gi++; }
      out.set(i, m[i] ?? '');
    }
    return out;
  }
  // PHP obcina końcowe niedopasowane grupy
  while (a.size > 1 && m[a.size - 1] === undefined) a.delete(a.size - 1);
  return a;
};

// ---------- formatowanie wartości ----------
export function makeFormatters(I) {
  const visTag = (o, k) => {
    const meta = I.propMeta(o.cls, k);
    if (!meta || meta.visibility === 'public') return '';
    if (meta.visibility === 'protected') return ':protected';
    return `:${meta.cls.name}:private`;
  };
  const printR = (v, ind = 0, seen = new Set()) => {
    if (v instanceof PArr || v instanceof PObj) {
      const isObj = v instanceof PObj;
      if (isObj && seen.has(v)) return `${v.cls.name} Object\n *RECURSION*`;
      const sp = ' '.repeat(ind);
      let s = isObj ? `${v.cls.name} Object\n${sp}(\n` : `Array\n${sp}(\n`;
      const entries = isObj ? [...v.props.entries()].filter(([, x]) => x !== undefined) : v.entries();
      if (isObj) seen.add(v);
      for (const [k, x] of entries) {
        const tag = isObj ? visTag(v, k).replace(/^:(.*):private$/, ':$1:private') : '';
        s += `${sp}    [${k}${tag}] => ${printR(x, ind + 8, seen)}\n`;
      }
      if (isObj) seen.delete(v);
      return s + `${sp})\n`;
    }
    if (v instanceof PObj && v.internal?.fn) return 'Closure Object\n(\n)\n';
    return I.toStr(v);
  };
  const varDump = (v, ind = 0) => {
    const sp = ' '.repeat(ind);
    if (v === null || v === undefined) return `${sp}NULL\n`;
    if (typeof v === 'boolean') return `${sp}bool(${v})\n`;
    if (typeof v === 'number') return `${sp}int(${v})\n`;
    if (v instanceof PFloat) return `${sp}float(${floatRepr(v.v)})\n`;
    if (typeof v === 'string') return `${sp}string(${byteLen(v)}) "${v}"\n`;
    if (v instanceof PRes) return `${sp}resource(${v.id}) of type (${v.closed ? 'Unknown' : v.kind})\n`;
    if (v instanceof PArr) {
      let s = `${sp}array(${v.size}) {\n`;
      for (const [k, x] of v.m) s += `${sp}  [${typeof k === 'number' ? k : `"${k}"`}]=>\n${varDump(x, ind + 2)}`;
      return s + `${sp}}\n`;
    }
    if (v instanceof PObj) {
      if (v.internal?.fn) return `${sp}object(Closure)#${v.id} (0) {\n${sp}}\n`;
      let s = `${sp}object(${v.cls.name})#${v.id} (${v.props.size}) {\n`;
      for (const [k, x] of v.props) {
        const tag = visTag(v, k).replace(/^:(.*):private$/, ':"$1":private');
        s += `${sp}  ["${k}"${tag}]=>\n`;
        s += x === undefined ? `${sp}  uninitialized(mixed)\n` : varDump(x, ind + 2);
      }
      return s + `${sp}}\n`;
    }
    return `${sp}NULL\n`;
  };
  const varExport = (v, ind = 0) => {
    const sp = ' '.repeat(ind);
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number') return String(v);
    if (v instanceof PFloat) { const r = floatRepr(v.v); return /[.EN]/.test(r) ? r : r + '.0'; }
    if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
    if (v instanceof PArr) {
      let s = 'array (\n';
      for (const [k, x] of v.m) {
        const val = varExport(x, ind + 2);
        s += `${sp}  ${typeof k === 'number' ? k : varExport(k)} => ${x instanceof PArr || x instanceof PObj ? '\n' + sp + '  ' : ''}${val},\n`;
      }
      return s + `${sp})`;
    }
    if (v instanceof PObj) {
      let s = `\\${v.cls.name}::__set_state(array(\n`;
      for (const [k, x] of v.props) s += `${sp}   '${k}' => ${varExport(x, ind + 2)},\n`;
      return s + `${sp}))`;
    }
    return 'NULL';
  };
  const jsonStr = (s, flags) => {
    let r = '';
    for (const ch of s) {
      const c = ch.codePointAt(0);
      if (ch === '"') r += '\\"';
      else if (ch === '\\') r += '\\\\';
      else if (ch === '/') r += flags & 64 ? '/' : '\\/';
      else if (ch === '\n') r += '\\n';
      else if (ch === '\r') r += '\\r';
      else if (ch === '\t') r += '\\t';
      else if (c < 0x20) r += '\\u' + c.toString(16).padStart(4, '0');
      else if (c > 0x7e && !(flags & 256)) {
        if (c > 0xffff) {
          const h = Math.floor((c - 0x10000) / 0x400) + 0xd800;
          const l = ((c - 0x10000) % 0x400) + 0xdc00;
          r += '\\u' + h.toString(16) + '\\u' + l.toString(16);
        } else r += '\\u' + c.toString(16).padStart(4, '0');
      } else r += ch;
    }
    return `"${r}"`;
  };
  const jsonEncode = (v, flags = 0, ind = 0) => {
    const pretty = flags & 128;
    const nl = pretty ? '\n' : '';
    const sp = pretty ? '    '.repeat(ind + 1) : '';
    const spEnd = pretty ? '    '.repeat(ind) : '';
    const colon = pretty ? ': ' : ':';
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number') return String(v);
    if (v instanceof PFloat) { const r = floatRepr(v.v); return Number.isInteger(v.v) && !r.includes('E') ? r + '.0' : r; }
    if (typeof v === 'string') {
      if (flags & 32 && isNumericStr(v)) return jsonEncode(strToNum(v).n, flags, ind);
      return jsonStr(v, flags);
    }
    if (v instanceof PArr) {
      if (v.isList() && !(flags & 16)) {
        if (!v.size) return '[]';
        return `[${nl}${v.values().map((x) => sp + jsonEncode(x, flags, ind + 1)).join(',' + nl)}${nl}${spEnd}]`;
      }
      if (!v.size) return '{}';
      return `{${nl}${v.entries().map(([k, x]) => `${sp}${jsonStr(String(k), flags)}${colon}${jsonEncode(x, flags, ind + 1)}`).join(',' + nl)}${nl}${spEnd}}`;
    }
    if (v instanceof PObj) {
      if (I.findMethod(v.cls, 'jsonserialize')) return jsonEncode(I.callMethod(v, 'jsonSerialize', []), flags, ind);
      const ent = [...v.props.entries()].filter(([k, x]) => x !== undefined && I.propAccessible(v.cls, k, null));
      if (!ent.length) return '{}';
      return `{${nl}${ent.map(([k, x]) => `${sp}${jsonStr(k, flags)}${colon}${jsonEncode(x, flags, ind + 1)}`).join(',' + nl)}${nl}${spEnd}}`;
    }
    return 'null';
  };
  const fromJson = (x, assoc) => {
    if (x === null) return null;
    if (typeof x === 'number') return Number.isInteger(x) ? x : F(x);
    if (typeof x === 'string' || typeof x === 'boolean') return x;
    if (Array.isArray(x)) return PArr.from(x.map((y) => fromJson(y, assoc)));
    if (assoc) {
      const a = new PArr();
      for (const [k, y] of Object.entries(x)) a.set(k, fromJson(y, assoc));
      return a;
    }
    const o = new PObj(I.getClass('stdClass'));
    for (const [k, y] of Object.entries(x)) o.props.set(k, fromJson(y, assoc));
    return o;
  };
  return { printR, varDump, varExport, jsonEncode, fromJson };
}

export function createBuiltins(I) {
  const B = {};
  const fmt = makeFormatters(I);
  I.fmt = fmt;
  let cur = '';
  const def = (names, fn, params) => {
    for (const n of names.split(',')) {
      const name = n.trim();
      const w = (args, sc) => { cur = name; return fn(args, sc); };
      if (params) w.params = params;
      B[name] = w;
    }
  };
  // argument typu string (z ostrzeżeniami jak w PHP 8)
  const S = (v, pos = 1, pname = 'string') => {
    if (typeof v === 'string') return v;
    if (v === null || v === undefined) {
      if (v === null) I.notice('Deprecated', `${cur}(): Passing null to parameter #${pos} ($${pname}) of type string is deprecated`);
      return '';
    }
    if (v instanceof PArr) I.throwError('TypeError', `${cur}(): Argument #${pos} ($${pname}) must be of type string, array given`);
    return I.toStr(v);
  };
  const A = (v, pos = 1, pname = 'array') => {
    if (v instanceof PArr) return v;
    I.throwError('TypeError', `${cur}(): Argument #${pos} ($${pname}) must be of type array, ${typeName(v)} given`);
    return null;
  };
  const N = (v, pos = 1, pname = 'num') => {
    if (typeof v === 'number' || v instanceof PFloat) return v;
    if (typeof v === 'string') {
      if (isNumericStr(v)) return strToNum(v).n;
      I.throwError('TypeError', `${cur}(): Argument #${pos} ($${pname}) must be of type int|float, string given`);
    }
    if (v instanceof PArr) I.throwError('TypeError', `${cur}(): Argument #${pos} ($${pname}) must be of type int|float, array given`);
    return toInt(v);
  };
  const ref = (c) => (c instanceof Cell ? c : new Cell(c));
  const call = (f, args) => I.callValue(f, args);
  const now = () => (I.env.now ? I.env.now() : Date.now()) / 1000;
  const sortWith = (cell, cmpFn, keepKeys, byKey) => {
    const arr = cell.v;
    if (!(arr instanceof PArr)) I.throwError('TypeError', `${cur}(): Argument #1 ($array) must be of type array, ${typeName(arr)} given`);
    const ent = arr.entries();
    ent.sort((a, b) => cmpFn(byKey ? a[0] : a[1], byKey ? b[0] : b[1]));
    const out = new PArr();
    for (const [k, v] of ent) { if (keepKeys) out.set(k, v); else out.push(v); }
    cell.v = out;
    return true;
  };
  const flagCmp = (flags) => {
    flags = toInt(flags ?? 0);
    const base = flags & ~8;
    if (base === 2) return flags & 8 ? (a, b) => { const x = I.toStr(a).toLowerCase(); const y = I.toStr(b).toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; } : (a, b) => { const x = I.toStr(a); const y = I.toStr(b); return x < y ? -1 : x > y ? 1 : 0; };
    if (base === 1) return (a, b) => toJsNum(a) - toJsNum(b);
    if (base === 6) return (a, b) => natCmp(I.toStr(a), I.toStr(b), flags & 8);
    return compare;
  };
  const userCmp = (f) => (a, b) => toInt(call(f, [a, b]));

  // ======================= wyjście / debug =======================
  def('print_r', ([v, ret]) => {
    const s = fmt.printR(v);
    if (toBool(ret)) return s;
    I.echo(s);
    return true;
  });
  def('var_dump', (args) => { for (const v of args) I.echo(fmt.varDump(v)); return null; });
  def('var_export', ([v, ret]) => {
    const s = fmt.varExport(v);
    if (toBool(ret)) return s;
    I.echo(s);
    return null;
  });
  def('printf', ([f, ...rest]) => { const s = sprintf(I, S(f), rest); I.echo(s); return byteLen(s); });
  def('sprintf', ([f, ...rest]) => sprintf(I, S(f), rest));
  def('vsprintf', ([f, a]) => sprintf(I, S(f), A(a, 2).values()));
  def('vprintf', ([f, a]) => { const s = sprintf(I, S(f), A(a, 2).values()); I.echo(s); return byteLen(s); });
  def('fprintf', ([h, f, ...rest]) => { const s = sprintf(I, S(f, 2), rest); B.fwrite([h, s]); return byteLen(s); });
  def('number_format', ([n, d, dp, ts]) => numberFormat(toJsNum(N(n)), toInt(d ?? 0), dp === undefined ? '.' : S(dp), ts === undefined ? ',' : S(ts)), ['num', 'decimals', 'decimal_separator', 'thousands_separator']);
  def('debug_zval_refcount,debug_print_backtrace', () => { I.echo('#0 {main}\n'); return null; });
  def('error_log', ([m]) => { I.diag.push({ level: 'error_log', msg: S(m), line: I.line, file: I.file }); return true; });
  def('error_reporting', ([lvl]) => { const old = I.errorLevel; if (lvl !== undefined && lvl !== null) I.errorLevel = toInt(lvl); return old; });
  def('ini_set', ([k, v]) => { if (S(k) === 'display_errors') I.errorLevel = toBool(v) && S(v) !== 'off' ? 32767 : 0; return false; });
  def('ini_get', ([k]) => ({ display_errors: '1', 'session.name': 'PHPSESSID', max_execution_time: '30', memory_limit: '128M', upload_max_filesize: '2M', post_max_size: '8M' })[S(k)] ?? false);
  def('set_error_handler', ([f]) => { const old = I.errorHandler || null; I.errorHandler = f; return old; });
  def('restore_error_handler', () => { I.errorHandler = null; return true; });
  def('set_exception_handler', ([f]) => { const old = I.exceptionHandler || null; I.exceptionHandler = f; return old; });
  def('trigger_error,user_error', ([m, lvl]) => {
    const l = toInt(lvl ?? 1024);
    const name = l === 256 ? 'Fatal error' : l === 512 ? 'Warning' : l === 16384 ? 'Deprecated' : 'Notice';
    if (l === 256) I.fatal(S(m));
    I.notice(name, S(m));
    return true;
  });
  def('assert', ([v]) => { if (!toBool(v)) I.throwError('Error', 'assert(false)'); return true; });
  def('memory_get_usage,memory_get_peak_usage', () => 2 * 1024 * 1024 + I.steps * 8);
  def('gc_collect_cycles', () => 0);
  def('php_sapi_name', () => 'apache2handler');
  def('phpversion', () => '8.3.0');
  def('php_uname', () => 'Linux symulator 6.1.0 x86_64');
  def('phpinfo', () => { I.echo('<h1>PHP Version 8.3.0 (symulator w przeglądarce)</h1><p>Ten symulator implementuje podzbiór języka PHP w JavaScript.</p>'); return true; });
  def('getenv', ([k]) => (k === undefined ? new PArr() : ({ PATH: '/usr/local/bin:/usr/bin', HOME: '/var/www' })[S(k)] ?? false));
  def('sys_get_temp_dir', () => '/tmp');
  def('sleep,usleep,time_nanosleep', () => 0);
  def('set_time_limit,ignore_user_abort,flush,ob_implicit_flush,clearstatcache,date_default_timezone_set,setlocale,mb_internal_encoding,spl_autoload_register,header_register_callback', () => true);
  def('date_default_timezone_get', () => 'Europe/Warsaw');
  def('register_shutdown_function', ([f, ...rest]) => { I.shutdown.push({ fn: f, args: rest }); return null; });
  def('func_get_args', (a, sc) => PArr.from(sc.args || []));
  def('func_num_args', (a, sc) => (sc.args || []).length);
  def('get_defined_vars', (a, sc) => { const r = new PArr(); for (const [k, c] of sc.vars) r.set(k, c.v); return r; });

  // ======================= typy =======================
  def('gettype', ([v]) => gettype(v));
  def('get_debug_type', ([v]) => typeName(v));
  def('settype', ([c, t]) => {
    const cell = ref(c);
    const map = { integer: 'int', int: 'int', float: 'float', double: 'float', string: 'string', boolean: 'bool', bool: 'bool', array: 'array', null: 'null' };
    const ty = map[S(t, 2).toLowerCase()];
    if (!ty) I.throwError('ValueError', 'settype(): Argument #2 ($type) must be a valid type');
    cell.v = I.cast(ty, cell.v);
    return true;
  });
  def('intval', ([v, base]) => {
    if (typeof v === 'string' && base !== undefined && toInt(base) !== 10) {
      const b = toInt(base) || (v.startsWith('0x') ? 16 : v.startsWith('0') ? 8 : 10);
      const n = parseInt(v.replace(/^0[xob]/i, ''), b);
      return Number.isNaN(n) ? 0 : n;
    }
    return I.cast('int', v);
  });
  def('floatval,doubleval', ([v]) => I.cast('float', v));
  def('strval', ([v]) => I.toStr(v));
  def('boolval', ([v]) => toBool(v));
  def('is_int,is_integer,is_long', ([v]) => typeof v === 'number');
  def('is_float,is_double', ([v]) => v instanceof PFloat);
  def('is_string', ([v]) => typeof v === 'string');
  def('is_bool', ([v]) => typeof v === 'boolean');
  def('is_array', ([v]) => v instanceof PArr);
  def('is_object', ([v]) => v instanceof PObj);
  def('is_null', ([v]) => v === null || v === undefined);
  def('is_resource', ([v]) => v instanceof PRes && !v.closed);
  def('is_numeric', ([v]) => typeof v === 'number' || v instanceof PFloat || (typeof v === 'string' && isNumericStr(v) && !/\s$/.test(v) === true) || (typeof v === 'string' && isNumericStr(v)));
  def('is_scalar', ([v]) => typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' || v instanceof PFloat);
  def('is_iterable', ([v]) => v instanceof PArr || (v instanceof PObj && I.isSubclass(v.cls, I.classes.get('traversable'))));
  def('is_countable', ([v]) => v instanceof PArr || (v instanceof PObj && I.isSubclass(v.cls, I.classes.get('countable'))));
  def('is_callable', ([v]) => I.isCallable(v));
  def('is_nan', ([v]) => Number.isNaN(toJsNum(v)));
  def('is_finite', ([v]) => Number.isFinite(toJsNum(v)));
  def('is_infinite', ([v]) => !Number.isFinite(toJsNum(v)) && !Number.isNaN(toJsNum(v)));

  // ======================= klasy i obiekty =======================
  def('get_class', ([o], sc) => {
    if (o === undefined) return sc.cls ? sc.cls.name : false;
    if (!(o instanceof PObj)) I.throwError('TypeError', `get_class(): Argument #1 ($object) must be of type object, ${typeName(o)} given`);
    return o.cls.name;
  });
  def('get_parent_class', ([o], sc) => {
    const c = o === undefined ? sc.cls : o instanceof PObj ? o.cls : I.getClass(S(o), false);
    return c && c.parent ? c.parent.name : false;
  });
  def('get_object_vars', ([o], sc) => {
    const a = new PArr();
    if (o instanceof PObj) for (const [k, v] of o.props) if (v !== undefined && I.propAccessible(o.cls, k, sc)) a.set(k, v);
    return a;
  });
  def('get_class_vars', ([c]) => { const cls = I.getClass(S(c)); const a = new PArr(); for (let x = cls; x; x = x.parent) for (const p of x.props) if (!a.has(p.name)) a.set(p.name, null); return a; });
  def('get_class_methods', ([o]) => {
    const cls = o instanceof PObj ? o.cls : I.getClass(S(o));
    const a = new PArr();
    const seen = new Set();
    for (let c = cls; c; c = c.parent) for (const m of c.methods.values()) if (!seen.has(m.name.toLowerCase())) { seen.add(m.name.toLowerCase()); a.push(m.name); }
    return a;
  });
  def('method_exists', ([o, m]) => {
    const cls = o instanceof PObj ? o.cls : I.getClass(S(o), false);
    return !!cls && !!I.findMethod(cls, S(m, 2).toLowerCase());
  });
  def('property_exists', ([o, p]) => {
    const cls = o instanceof PObj ? o.cls : I.getClass(S(o), false);
    if (!cls) return false;
    if (o instanceof PObj && o.props.has(S(p, 2))) return true;
    return !!I.propMeta(cls, S(p, 2));
  });
  def('class_exists,enum_exists', ([c]) => { const k = I.classes.get(S(c).toLowerCase()); return !!k && k.kind === 'class'; });
  def('interface_exists', ([c]) => { const k = I.classes.get(S(c).toLowerCase()); return !!k && k.kind === 'interface'; });
  def('trait_exists', ([c]) => { const k = I.classes.get(S(c).toLowerCase()); return !!k && k.kind === 'trait'; });
  def('function_exists', ([f]) => { const l = S(f).toLowerCase(); return I.functions.has(l) || !!B[l]; });
  def('is_a', ([o, c, allowStr]) => {
    const cls = o instanceof PObj ? o.cls : toBool(allowStr) ? I.getClass(S(o), false) : null;
    const t = I.classes.get(S(c, 2).toLowerCase());
    return !!cls && !!t && I.isSubclass(cls, t);
  });
  def('is_subclass_of', ([o, c]) => {
    const cls = o instanceof PObj ? o.cls : I.getClass(S(o), false);
    const t = I.classes.get(S(c, 2).toLowerCase());
    return !!cls && !!t && cls !== t && I.isSubclass(cls, t);
  });
  def('class_implements', ([o]) => {
    const cls = o instanceof PObj ? o.cls : I.getClass(S(o));
    const a = new PArr();
    const walk = (c) => { for (const i of c.interfaces) { a.set(i.name, i.name); walk(i); } if (c.parent) walk(c.parent); };
    walk(cls);
    return a;
  });
  def('spl_object_id', ([o]) => o.id);
  def('spl_object_hash', ([o]) => o.id.toString(16).padStart(32, '0'));
  def('iterator_to_array', ([o, keys]) => {
    const a = new PArr();
    const preserve = keys === undefined || toBool(keys);
    if (o instanceof PArr) return preserve ? o.clone() : PArr.from(o.values());
    const items = [];
    if (o.cls.iterate) for (const [k, v] of o.cls.iterate(o)) items.push([k, v]);
    else if (I.findMethod(o.cls, 'valid')) {
      I.callMethod(o, 'rewind', []);
      while (toBool(I.callMethod(o, 'valid', []))) { items.push([I.callMethod(o, 'key', []), I.callMethod(o, 'current', [])]); I.callMethod(o, 'next', []); }
    }
    for (const [k, v] of items) { if (preserve) a.set(k, v); else a.push(v); }
    return a;
  });
  def('call_user_func', ([f, ...rest]) => call(f, rest));
  def('call_user_func_array', ([f, a]) => {
    const arr = A(a, 2);
    if (arr.isList()) return call(f, arr.values());
    return call(f, arr.values());
  });
  def('iterator_count', ([o]) => { let n = 0; if (o.cls.iterate) for (const x of o.cls.iterate(o)) { void x; n++; } return n; });

  // ======================= stałe =======================
  def('define', ([n, v]) => {
    const name = S(n);
    if (I.constants.has(name)) { I.warn(`Constant ${name} already defined`); return false; }
    I.constants.set(name, v);
    return true;
  });
  def('defined', ([n]) => I.constants.has(S(n)));
  def('constant', ([n]) => {
    const name = S(n);
    if (name.includes('::')) { const [c, k] = name.split('::'); return I.classConst(I.getClass(c), k); }
    return I.getConst(name);
  });

  // ======================= łańcuchy znaków =======================
  def('strlen', ([s]) => byteLen(S(s)));
  def('mb_strlen,iconv_strlen', ([s]) => [...S(s)].length);
  def('strtoupper', ([s]) => S(s).replace(/[a-z]+/g, (x) => x.toUpperCase()));
  def('strtolower', ([s]) => S(s).replace(/[A-Z]+/g, (x) => x.toLowerCase()));
  def('mb_strtoupper', ([s]) => S(s).toUpperCase());
  def('mb_strtolower', ([s]) => S(s).toLowerCase());
  def('mb_convert_case', ([s, mode]) => {
    const m = toInt(mode);
    const str = S(s);
    if (m === 0) return str.toUpperCase();
    if (m === 1) return str.toLowerCase();
    return str.toLowerCase().replace(/(^|[\s\-])(\S)/gu, (a, b, c) => b + c.toUpperCase());
  });
  def('ucfirst', ([s]) => { const x = S(s); return x.charAt(0).replace(/[a-z]/, (c) => c.toUpperCase()) + x.slice(1); });
  def('lcfirst', ([s]) => { const x = S(s); return x.charAt(0).replace(/[A-Z]/, (c) => c.toLowerCase()) + x.slice(1); });
  def('ucwords', ([s, delims]) => {
    const d = delims === undefined ? ' \t\r\n\f\v' : S(delims, 2);
    let prev = true;
    let out = '';
    for (const ch of S(s)) {
      out += prev && /[a-z]/.test(ch) ? ch.toUpperCase() : ch;
      prev = d.includes(ch);
    }
    return out;
  });
  const trimChars = (chars) => {
    if (chars === undefined) return ' \t\n\r\0\x0B';
    let c = S(chars, 2);
    c = c.replace(/(.)\.\.(.)/g, (m, a, b) => { let r = ''; for (let i = a.charCodeAt(0); i <= b.charCodeAt(0); i++) r += String.fromCharCode(i); return r; });
    return c;
  };
  const ltrimS = (s, c) => { let i = 0; while (i < s.length && c.includes(s[i])) i++; return s.slice(i); };
  const rtrimS = (s, c) => { let i = s.length; while (i > 0 && c.includes(s[i - 1])) i--; return s.slice(0, i); };
  def('trim', ([s, c]) => { const ch = trimChars(c); return rtrimS(ltrimS(S(s), ch), ch); });
  def('ltrim', ([s, c]) => ltrimS(S(s), trimChars(c)));
  def('rtrim,chop', ([s, c]) => rtrimS(S(s), trimChars(c)));
  def('mb_trim', ([s]) => S(s).trim());
  def('str_repeat', ([s, n]) => {
    const t = toInt(n);
    if (t < 0) I.throwError('ValueError', 'str_repeat(): Argument #2 ($times) must be greater than or equal to 0');
    return S(s).repeat(t);
  });
  def('str_pad,mb_str_pad', ([s, len, p, type]) => {
    const str = S(s);
    const L = toInt(len);
    const pad = p === undefined ? ' ' : S(p, 3);
    const t = type === undefined ? 1 : toInt(type);
    const cur2 = [...str].length;
    if (L <= cur2 || !pad) return str;
    const total = L - cur2;
    const mk = (n) => pad.repeat(Math.ceil(n / pad.length)).slice(0, n);
    if (t === 0) return mk(total) + str;
    if (t === 2) { const l = Math.floor(total / 2); return mk(l) + str + mk(total - l); }
    return str + mk(total);
  });
  def('strrev', ([s]) => [...S(s)].reverse().join(''));
  def('substr,mb_substr', ([s, st, len]) => {
    const str = S(s);
    const chars = cur === 'mb_substr' ? [...str] : str.split('');
    let start = toInt(st);
    const n = chars.length;
    if (start < 0) start = Math.max(0, n + start);
    if (start > n) return '';
    let end = n;
    if (len !== undefined && len !== null) {
      const l = toInt(len);
      end = l < 0 ? n + l : start + l;
    }
    if (end < start) return '';
    return chars.slice(start, end).join('');
  });
  def('substr_replace', ([s, rep, st, len]) => {
    const str = S(s);
    let start = toInt(st);
    if (start < 0) start = Math.max(0, str.length + start);
    let l = len === undefined || len === null ? str.length : toInt(len);
    if (l < 0) l = Math.max(0, str.length - start + l);
    return str.slice(0, start) + S(rep, 2) + str.slice(start + l);
  });
  const posFn = (ci, rev, mb) => ([h, n, off]) => {
    let hay = S(h, 1, 'haystack');
    let nee = S(n, 2, 'needle');
    if (ci) { hay = hay.toLowerCase(); nee = nee.toLowerCase(); }
    let o = toInt(off ?? 0);
    if (o < 0) o += hay.length;
    if (o > hay.length || o < 0) I.throwError('ValueError', `${cur}(): Argument #3 ($offset) must be contained in argument #1 ($haystack)`);
    const r = rev ? hay.lastIndexOf(nee) : hay.indexOf(nee, o);
    if (r < 0 || (rev && r < o)) return false;
    return mb ? [...hay.slice(0, r)].length : byteLen(hay.slice(0, r));
  };
  def('strpos', posFn(false, false, false));
  def('stripos', posFn(true, false, false));
  def('strrpos', posFn(false, true, false));
  def('strripos', posFn(true, true, false));
  def('mb_strpos', posFn(false, false, true));
  def('mb_stripos', posFn(true, false, true));
  def('mb_strrpos', posFn(false, true, true));
  def('str_contains', ([h, n]) => S(h, 1, 'haystack').includes(S(n, 2, 'needle')));
  def('str_starts_with', ([h, n]) => S(h, 1, 'haystack').startsWith(S(n, 2, 'needle')));
  def('str_ends_with', ([h, n]) => S(h, 1, 'haystack').endsWith(S(n, 2, 'needle')));
  def('strstr,strchr', ([h, n, before]) => { const s = S(h); const i = s.indexOf(S(n, 2)); if (i < 0) return false; return toBool(before) ? s.slice(0, i) : s.slice(i); });
  def('stristr', ([h, n, before]) => { const s = S(h); const i = s.toLowerCase().indexOf(S(n, 2).toLowerCase()); if (i < 0) return false; return toBool(before) ? s.slice(0, i) : s.slice(i); });
  def('strrchr', ([h, n]) => { const s = S(h); const i = s.lastIndexOf(S(n, 2)[0]); return i < 0 ? false : s.slice(i); });
  def('substr_count,mb_substr_count', ([h, n]) => { const s = S(h); const nn = S(n, 2); if (!nn) I.throwError('ValueError', 'substr_count(): Argument #2 ($needle) cannot be empty'); return s.split(nn).length - 1; });
  const replaceImpl = (ci) => ([search, replace, subject, countCell]) => {
    let count = 0;
    const doOne = (str) => {
      const searches = search instanceof PArr ? search.values().map((x) => I.toStr(x)) : [S(search)];
      const reps = replace instanceof PArr ? replace.values().map((x) => I.toStr(x)) : null;
      searches.forEach((s, i) => {
        if (s === '') return;
        const r = reps ? reps[i] ?? '' : I.toStr(replace);
        const re = new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), ci ? 'gi' : 'g');
        str = str.replace(re, () => { count++; return r; });
      });
      return str;
    };
    let result;
    if (subject instanceof PArr) {
      result = new PArr();
      for (const [k, v] of subject.m) result.set(k, doOne(I.toStr(v)));
    } else result = doOne(S(subject, 3, 'subject'));
    if (countCell instanceof Cell) countCell.v = count;
    return result;
  };
  def('str_replace', replaceImpl(false));
  def('str_ireplace', replaceImpl(true));
  def('strtr', ([s, a, b]) => {
    const str = S(s);
    if (a instanceof PArr) {
      const pairs = a.entries().map(([k, v]) => [String(k), I.toStr(v)]).filter(([k]) => k !== '').sort((x, y) => y[0].length - x[0].length);
      let out = '';
      let i = 0;
      outer: while (i < str.length) {
        for (const [k, v] of pairs) if (str.startsWith(k, i)) { out += v; i += k.length; continue outer; }
        out += str[i++];
      }
      return out;
    }
    const from = S(a, 2);
    const to = S(b, 3);
    const n = Math.min(from.length, to.length);
    let out = '';
    for (const ch of str) { const i = from.slice(0, n).indexOf(ch); out += i >= 0 ? to[i] : ch; }
    return out;
  });
  def('explode', ([d, s, lim]) => {
    const delim = S(d, 1, 'separator');
    if (delim === '') I.throwError('ValueError', 'explode(): Argument #1 ($separator) cannot be empty');
    let parts = S(s, 2).split(delim);
    if (lim !== undefined) {
      const l = toInt(lim);
      if (l > 0 && parts.length > l) parts = [...parts.slice(0, l - 1), parts.slice(l - 1).join(delim)];
      else if (l < 0) parts = parts.slice(0, l);
      else if (l === 0 && parts.length > 1) parts = [parts.join(delim)];
    }
    return PArr.from(parts);
  });
  def('implode,join', ([a, b]) => {
    let glue;
    let arr;
    if (a instanceof PArr) { arr = a; glue = b === undefined ? '' : S(b); } else { glue = S(a); arr = A(b, 2); }
    return arr.values().map((v) => I.toStr(v)).join(glue);
  });
  def('str_split,mb_str_split', ([s, n]) => {
    const len = toInt(n ?? 1);
    if (len < 1) I.throwError('ValueError', `${cur}(): Argument #2 ($length) must be greater than 0`);
    const chars = cur === 'mb_str_split' ? [...S(s)] : S(s).split('');
    const out = new PArr();
    for (let i = 0; i < chars.length; i += len) out.push(chars.slice(i, i + len).join(''));
    if (!chars.length) out.push('');
    return out;
  });
  def('str_word_count', ([s, f]) => {
    const words = S(s).match(/[A-Za-z\u00C0-\u024F'-]+/g) || [];
    if (!f || toInt(f) === 0) return words.length;
    return PArr.from(words);
  });
  def('wordwrap', ([s, w, br, cut]) => {
    const width = toInt(w ?? 75);
    const brk = br === undefined ? '\n' : S(br, 3);
    const words = S(s).split(' ');
    const lines = [];
    let line = '';
    for (let word of words) {
      while (toBool(cut) && word.length > width) {
        if (line) { lines.push(line); line = ''; }
        lines.push(word.slice(0, width));
        word = word.slice(width);
      }
      if (!line) line = word;
      else if ((line + ' ' + word).length <= width) line += ' ' + word;
      else { lines.push(line); line = word; }
    }
    lines.push(line);
    return lines.join(brk);
  });
  def('nl2br', ([s]) => S(s).replace(/(\r\n|\n\r|\n|\r)/g, '<br />$1'));
  def('htmlspecialchars,htmlentities', ([s, f]) => htmlspecialchars(S(s), f === undefined ? 3 : toInt(f)));
  def('htmlspecialchars_decode,html_entity_decode', ([s]) => S(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&apos;/g, "'").replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&'));
  def('strip_tags', ([s, allowed]) => {
    let str = S(s);
    const allow = allowed instanceof PArr ? allowed.values().map((x) => I.toStr(x).toLowerCase()) : allowed ? (S(allowed, 2).match(/<(\w+)>/g) || []).map((x) => x.slice(1, -1).toLowerCase()) : [];
    str = str.replace(/<!--[\s\S]*?-->/g, '');
    return str.replace(/<\/?([a-zA-Z][\w-]*)\b[^>]*>/g, (m, tag) => (allow.includes(tag.toLowerCase()) ? m : '')).replace(/<\?[\s\S]*?\?>/g, '');
  });
  def('addslashes', ([s]) => S(s).replace(/([\\'"])/g, '\\$1').replace(/\0/g, '\\0'));
  def('stripslashes', ([s]) => S(s).replace(/\\(.?)/g, (m, c) => (c === '0' ? '\0' : c)));
  def('quotemeta', ([s]) => S(s).replace(/([.\\+*?[^\]$()])/g, '\\$1'));
  def('strcmp', ([a, b]) => { const x = S(a); const y = S(b, 2); return x < y ? -1 : x > y ? 1 : 0; });
  def('strcasecmp', ([a, b]) => { const x = S(a).toLowerCase(); const y = S(b, 2).toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; });
  def('strncmp', ([a, b, n]) => { const x = S(a).slice(0, toInt(n)); const y = S(b, 2).slice(0, toInt(n)); return x < y ? -1 : x > y ? 1 : 0; });
  def('strncasecmp', ([a, b, n]) => { const x = S(a).slice(0, toInt(n)).toLowerCase(); const y = S(b, 2).slice(0, toInt(n)).toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; });
  def('strnatcmp', ([a, b]) => natCmp(S(a), S(b, 2), false));
  def('strnatcasecmp', ([a, b]) => natCmp(S(a), S(b, 2), true));
  def('levenshtein', ([a, b]) => {
    const s = S(a);
    const t = S(b, 2);
    const d = Array.from({ length: s.length + 1 }, (_, i) => [i, ...Array(t.length).fill(0)]);
    for (let j = 1; j <= t.length; j++) d[0][j] = j;
    for (let i = 1; i <= s.length; i++) for (let j = 1; j <= t.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
    return d[s.length][t.length];
  });
  def('similar_text', ([a, b, pc]) => {
    const sim = (s1, s2) => {
      if (!s1.length || !s2.length) return 0;
      let max = 0; let p1 = 0; let p2 = 0;
      for (let i = 0; i < s1.length; i++) for (let j = 0; j < s2.length; j++) {
        let k = 0;
        while (i + k < s1.length && j + k < s2.length && s1[i + k] === s2[j + k]) k++;
        if (k > max) { max = k; p1 = i; p2 = j; }
      }
      if (!max) return 0;
      return max + sim(s1.slice(0, p1), s2.slice(0, p2)) + sim(s1.slice(p1 + max), s2.slice(p2 + max));
    };
    const x = S(a); const y = S(b, 2);
    const r = sim(x, y);
    if (pc instanceof Cell) pc.v = F(x.length + y.length ? (r * 2 * 100) / (x.length + y.length) : 0);
    return r;
  });
  def('soundex', ([s]) => {
    const str = S(s).toUpperCase().replace(/[^A-Z]/g, '');
    if (!str) return '';
    const codes = { B: 1, F: 1, P: 1, V: 1, C: 2, G: 2, J: 2, K: 2, Q: 2, S: 2, X: 2, Z: 2, D: 3, T: 3, L: 4, M: 5, N: 5, R: 6 };
    let r = str[0];
    let last = codes[str[0]] || 0;
    for (let i = 1; i < str.length && r.length < 4; i++) {
      const c = codes[str[i]] || 0;
      if (c && c !== last) r += c;
      if (str[i] !== 'H' && str[i] !== 'W') last = c;
    }
    return r.padEnd(4, '0');
  });
  def('chr', ([n]) => String.fromCharCode(((toInt(n) % 256) + 256) % 256));
  def('ord', ([s]) => { const b = utf8.encode(S(s)); return b.length ? b[0] : 0; });
  def('mb_chr', ([n]) => String.fromCodePoint(toInt(n)));
  def('mb_ord', ([s]) => S(s).codePointAt(0) ?? false);
  def('lcg_value', () => F(Math.random()));
  def('uniqid', ([prefix, more]) => (prefix ? S(prefix) : '') + Math.floor(now()).toString(16) + Math.floor(Math.random() * 0xfffff).toString(16).padStart(5, '0') + (toBool(more) ? '.' + Math.floor(Math.random() * 1e8) : ''));
  def('md5', ([s]) => md5(S(s)));
  def('sha1', ([s]) => sha1(S(s)));
  def('crc32', ([s]) => {
    let c;
    let crc = 0xffffffff;
    for (const b of utf8.encode(S(s))) {
      c = (crc ^ b) & 0xff;
      for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
      crc = (crc >>> 8) ^ c;
    }
    return (crc ^ 0xffffffff) >>> 0;
  });
  def('hash', ([alg, s]) => {
    const a = S(alg).toLowerCase();
    if (a === 'md5') return md5(S(s, 2));
    if (a === 'sha1') return sha1(S(s, 2));
    if (a === 'sha256') return sha256(S(s, 2));
    if (a === 'crc32b') return B.crc32([s]).toString(16).padStart(8, '0');
    I.throwError('ValueError', `hash(): Argument #1 ($algo) must be a valid hashing algorithm`);
    return null;
  });
  def('hash_algos', () => PArr.from(['md5', 'sha1', 'sha256', 'crc32b']));
  def('password_hash', ([p, algo]) => {
    void algo;
    const salt = Array.from({ length: 22 }, () => './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 64)]).join('');
    const h = sha256(salt + S(p)).slice(0, 31);
    return `$2y$10$${salt}${toB64ish(h)}`;
  });
  def('password_verify', ([p, hash]) => {
    const hs = S(hash, 2);
    const m = hs.match(/^\$2y\$10\$(.{22})(.{31})$/);
    if (!m) return false;
    return toB64ish(sha256(m[1] + S(p)).slice(0, 31)) === m[2];
  });
  def('password_needs_rehash', () => false);
  def('password_get_info', ([h]) => PArr.fromObj({ algo: S(h).startsWith('$2y$') ? '2y' : null, algoName: S(h).startsWith('$2y$') ? 'bcrypt' : 'unknown', options: PArr.fromObj({ cost: 10 }) }));
  def('random_bytes', ([n]) => Array.from({ length: toInt(n) }, () => String.fromCharCode(Math.floor(Math.random() * 256))).join(''));
  def('bin2hex', ([s]) => [...S(s)].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join(''));
  def('hex2bin', ([s]) => S(s).replace(/../g, (h) => String.fromCharCode(parseInt(h, 16))));
  def('base64_encode', ([s]) => { const b = utf8.encode(S(s)); let bin = ''; for (const x of b) bin += String.fromCharCode(x); return btoa(bin); });
  def('base64_decode', ([s]) => {
    try {
      const bin = atob(S(s).replace(/[^A-Za-z0-9+/=]/g, ''));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return new TextDecoder().decode(bytes);
    } catch { return false; }
  });
  def('urlencode', ([s]) => encodeURIComponent(S(s)).replace(/%20/g, '+').replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()));
  def('rawurlencode', ([s]) => encodeURIComponent(S(s)).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()));
  def('urldecode', ([s]) => { try { return decodeURIComponent(S(s).replace(/\+/g, ' ')); } catch { return S(s); } });
  def('rawurldecode', ([s]) => { try { return decodeURIComponent(S(s)); } catch { return S(s); } });
  def('http_build_query', ([a]) => {
    const parts = [];
    const walk = (arr, prefix) => {
      for (const [k, v] of arr.m) {
        const key = prefix ? `${prefix}[${k}]` : String(k);
        if (v instanceof PArr) walk(v, key);
        else if (v !== null) parts.push(`${B.urlencode([key])}=${B.urlencode([I.toStr(v === true ? 1 : v === false ? 0 : v)])}`);
      }
    };
    walk(A(a), '');
    return parts.join('&');
  });
  def('parse_str', ([s, out]) => { (out instanceof Cell ? out : new Cell()).v = parseQuery(S(s)); return null; });
  def('parse_url', ([u, comp]) => {
    const str = S(u);
    const m = str.match(/^(?:([a-z][a-z0-9+.-]*):)?(?:\/\/(?:([^:@/]*)(?::([^@/]*))?@)?([^:/?#]*)(?::(\d+))?)?([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/i);
    if (!m) return false;
    const a = new PArr();
    const keys = ['scheme', 'user', 'pass', 'host', 'port', 'path', 'query', 'fragment'];
    keys.forEach((k, i) => { if (m[i + 1] !== undefined && m[i + 1] !== '') a.set(k, k === 'port' ? Number(m[i + 1]) : m[i + 1]); });
    if (comp !== undefined) {
      const idx = toInt(comp);
      const name = ['scheme', 'host', 'port', 'user', 'pass', 'path', 'query', 'fragment'][idx];
      return a.get(name) ?? null;
    }
    return a;
  });
  def('ctype_digit', ([s]) => typeof s === 'string' && /^\d+$/.test(s));
  def('ctype_alpha', ([s]) => typeof s === 'string' && /^[A-Za-z]+$/.test(s));
  def('ctype_alnum', ([s]) => typeof s === 'string' && /^[A-Za-z0-9]+$/.test(s));
  def('ctype_upper', ([s]) => typeof s === 'string' && /^[A-Z]+$/.test(s));
  def('ctype_lower', ([s]) => typeof s === 'string' && /^[a-z]+$/.test(s));
  def('ctype_space', ([s]) => typeof s === 'string' && /^\s+$/.test(s));
  def('ctype_punct', ([s]) => typeof s === 'string' && /^[!-/:-@[-`{-~]+$/.test(s));
  def('ctype_xdigit', ([s]) => typeof s === 'string' && /^[0-9a-fA-F]+$/.test(s));
  def('nl_langinfo,money_format', () => false);
  def('str_word_count_pl', ([s]) => (S(s).match(/\S+/g) || []).length);
  def('sscanf', ([s, f]) => {
    const re = new RegExp('^' + S(f, 2).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%d/g, '(-?\\d+)').replace(/%s/g, '(\\S+)').replace(/%f/g, '(-?[\\d.]+)'));
    const m = S(s).match(re);
    if (!m) return null;
    return PArr.from(m.slice(1).map((x) => (isNumericStr(x) ? strToNum(x).n : x)));
  });

  // ======================= wyrażenia regularne =======================
  def('preg_match', ([p, s, mc, flags, off]) => {
    const re = toRegex(I, p);
    if (!re) return false;
    const str = S(s, 2, 'subject').slice(toInt(off ?? 0));
    const m = str.match(re);
    if (mc instanceof Cell) mc.v = m ? matchToArr(m, toInt(flags ?? 0) & 256) : new PArr();
    return m ? 1 : 0;
  });
  def('preg_match_all', ([p, s, mc, flags]) => {
    const re = toRegex(I, p, 'g');
    if (!re) return false;
    const all = [...S(s, 2, 'subject').matchAll(re)];
    if (mc instanceof Cell) {
      const setOrder = toInt(flags ?? 1) & 2;
      if (setOrder) mc.v = PArr.from(all.map((m) => matchToArr(m)));
      else {
        const groups = all.length ? all[0].length : (new RegExp(re.source + '|').exec('') || ['']).length;
        const out = new PArr();
        for (let g = 0; g < groups; g++) out.set(g, PArr.from(all.map((m) => m[g] ?? '')));
        if (all[0]?.groups) for (const name of Object.keys(all[0].groups)) out.set(name, PArr.from(all.map((m) => m.groups[name] ?? '')));
        mc.v = out;
      }
    }
    return all.length;
  });
  const pregRepl = (r) => r.replace(/\$(\d+)|\\(\d+)|\$\{(\d+)\}/g, (m, a, b, c) => '$' + (a || b || c));
  def('preg_replace', ([p, r, s, lim, cnt]) => {
    const pats = p instanceof PArr ? p.values() : [p];
    const reps = r instanceof PArr ? r.values() : null;
    let count = 0;
    const one = (str) => {
      pats.forEach((pat, i) => {
        const re = toRegex(I, pat, 'g');
        if (!re) return;
        const rep = pregRepl(reps ? I.toStr(reps[i] ?? '') : I.toStr(r));
        str = str.replace(re, (...m) => { count++; return rep.replace(/\$(\d+)/g, (x, n) => m[Number(n)] ?? ''); });
      });
      return str;
    };
    void lim;
    let res;
    if (s instanceof PArr) { res = new PArr(); for (const [k, v] of s.m) res.set(k, one(I.toStr(v))); } else res = one(S(s, 3, 'subject'));
    if (cnt instanceof Cell) cnt.v = count;
    return res;
  });
  def('preg_replace_callback', ([p, f, s]) => {
    const re = toRegex(I, p, 'g');
    if (!re) return null;
    return S(s, 3, 'subject').replace(re, (...m) => {
      const groups = typeof m[m.length - 1] === 'object' ? m.pop() : null;
      m.pop(); m.pop();
      const arr = PArr.from(m.map((x) => x ?? ''));
      if (groups) for (const [k, v] of Object.entries(groups)) arr.set(k, v ?? '');
      return I.toStr(call(f, [arr]));
    });
  });
  def('preg_split', ([p, s, lim, flags]) => {
    const re = toRegex(I, p, 'g');
    if (!re) return false;
    let parts = S(s, 2, 'subject').split(re).filter((x) => x !== undefined);
    if (toInt(flags ?? 0) & 1) parts = parts.filter((x) => x !== '');
    const l = toInt(lim ?? -1);
    if (l > 0 && parts.length > l) parts = [...parts.slice(0, l - 1), parts.slice(l - 1).join('')];
    return PArr.from(parts);
  });
  def('preg_quote', ([s, d]) => S(s).replace(/[.\\+*?[^\]$(){}=!<>|:\-#/]/g, (c) => (c === '/' && !d ? c : '\\' + c)));
  def('preg_grep', ([p, a]) => { const re = toRegex(I, p); const out = new PArr(); if (re) for (const [k, v] of A(a, 2).m) if (re.test(I.toStr(v))) out.set(k, v); return out; });
  def('preg_last_error', () => 0);
  def('preg_last_error_msg', () => 'No error');

  // ======================= matematyka =======================
  def('abs', ([v]) => { const n = N(v); return n instanceof PFloat ? F(Math.abs(n.v)) : Math.abs(n); });
  def('ceil', ([v]) => F(Math.ceil(toJsNum(N(v)))));
  def('floor', ([v]) => F(Math.floor(toJsNum(N(v)))));
  def('round', ([v, p]) => F(phpRound(toJsNum(N(v)), toInt(p ?? 0))));
  def('sqrt', ([v]) => F(Math.sqrt(toJsNum(N(v)))));
  def('pow', ([a, b]) => I.arith('**', N(a), N(b, 2)));
  def('intdiv', ([a, b]) => {
    if (toInt(b) === 0) I.throwError('DivisionByZeroError', 'Division by zero');
    return Math.trunc(toInt(a) / toInt(b));
  });
  def('fmod', ([a, b]) => F(toJsNum(a) % toJsNum(b)));
  def('fdiv', ([a, b]) => F(toJsNum(a) / toJsNum(b)));
  def('exp', ([v]) => F(Math.exp(toJsNum(v))));
  def('log', ([v, base]) => F(base === undefined ? Math.log(toJsNum(v)) : Math.log(toJsNum(v)) / Math.log(toJsNum(base))));
  def('log10', ([v]) => F(Math.log10(toJsNum(v))));
  def('log2', ([v]) => F(Math.log2(toJsNum(v))));
  for (const f of ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh']) def(f, ([v]) => F(Math[f](toJsNum(v))));
  def('atan2', ([a, b]) => F(Math.atan2(toJsNum(a), toJsNum(b))));
  def('hypot', ([a, b]) => F(Math.hypot(toJsNum(a), toJsNum(b))));
  def('pi', () => F(Math.PI));
  def('deg2rad', ([v]) => F((toJsNum(v) * Math.PI) / 180));
  def('rad2deg', ([v]) => F((toJsNum(v) * 180) / Math.PI));
  let seed = null;
  const rnd = () => {
    if (seed === null) return Math.random();
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  def('rand,mt_rand', ([a, b]) => {
    if (a === undefined) return Math.floor(rnd() * 2147483647);
    const lo = toInt(a);
    const hi = toInt(b);
    if (hi < lo && cur === 'mt_rand') I.throwError('ValueError', 'mt_rand(): Argument #2 ($max) must be greater than or equal to argument #1 ($min)');
    return lo + Math.floor(rnd() * (hi - lo + 1));
  });
  def('random_int', ([a, b]) => {
    const lo = toInt(a);
    const hi = toInt(b);
    if (lo > hi) I.throwError('ValueError', 'random_int(): Argument #1 ($min) must be less than or equal to argument #2 ($max)');
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  });
  def('mt_srand,srand', ([s]) => { seed = s === undefined ? null : Math.abs(toInt(s)) % 2147483648; return null; });
  def('mt_getrandmax,getrandmax', () => 2147483647);
  def('max,min', (args) => {
    let list = args;
    if (args.length === 1) {
      if (!(args[0] instanceof PArr)) I.throwError('TypeError', `${cur}(): Argument #1 ($value) must be of type array, ${typeName(args[0])} given`);
      list = args[0].values();
      if (!list.length) I.throwError('ValueError', `${cur}(): Argument #1 ($value) must contain at least one element`);
    }
    let best = list[0];
    for (const v of list.slice(1)) {
      const c = compare(v, best);
      if (cur === 'max' ? c > 0 : c < 0) best = v;
    }
    return best;
  });
  def('base_convert', ([n, from, to]) => parseInt(S(n).toLowerCase(), toInt(from)).toString(toInt(to)));
  def('bindec', ([s]) => parseInt(S(s), 2) || 0);
  def('decbin', ([n]) => (toInt(n) >>> 0).toString(2));
  def('hexdec', ([s]) => parseInt(S(s), 16) || 0);
  def('dechex', ([n]) => (toInt(n) >>> 0).toString(16));
  def('octdec', ([s]) => parseInt(S(s), 8) || 0);
  def('decoct', ([n]) => (toInt(n) >>> 0).toString(8));

  // ======================= tablice =======================
  def('count,sizeof', ([a, mode]) => {
    if (a instanceof PObj && I.findMethod(a.cls, 'count')) return toInt(I.callMethod(a, 'count', []));
    if (!(a instanceof PArr)) I.throwError('TypeError', `${cur}(): Argument #1 ($value) must be of type Countable|array, ${typeName(a)} given`);
    if (toInt(mode ?? 0) === 1) {
      const rec = (x) => { let n = 0; for (const v of x.m.values()) { n++; if (v instanceof PArr) n += rec(v); } return n; };
      return rec(a);
    }
    return a.size;
  });
  const cellArr = (c) => {
    if (!(c instanceof Cell)) return null;
    if (!(c.v instanceof PArr)) I.throwError('TypeError', `${cur}(): Argument #1 ($array) must be of type array, ${typeName(c.v)} given`);
    return c.v;
  };
  def('array_push', ([c, ...vals]) => { const a = cellArr(c); for (const v of vals) a.push(v instanceof PArr ? v.clone() : v); return a.size; });
  def('array_pop', ([c]) => {
    const a = cellArr(c);
    if (!a.size) return null;
    const keys = a.keys();
    const k = keys[keys.length - 1];
    const v = a.get(k);
    a.delete(k);
    a.next = 0;
    for (const kk of a.keys()) if (typeof kk === 'number' && kk >= a.next) a.next = kk + 1;
    return v;
  });
  def('array_shift', ([c]) => {
    const a = cellArr(c);
    if (!a.size) return null;
    const [k, v] = a.entries()[0];
    a.delete(k);
    c.v = a.reindex();
    return v;
  });
  def('array_unshift', ([c, ...vals]) => {
    const a = cellArr(c);
    const n = PArr.from(vals);
    for (const [k, v] of a.m) { if (typeof k === 'number') n.push(v); else n.set(k, v); }
    c.v = n;
    return n.size;
  });
  def('array_splice', ([c, off, len, rep]) => {
    const a = cellArr(c);
    const ent = a.entries();
    let o = toInt(off);
    if (o < 0) o = Math.max(0, ent.length + o);
    let l = len === undefined || len === null ? ent.length - o : toInt(len);
    if (l < 0) l = Math.max(0, ent.length - o + l);
    const removed = ent.splice(o, l, ...(rep === undefined ? [] : rep instanceof PArr ? rep.values() : [rep]).map((v) => [0, v]));
    const n = new PArr();
    for (const [k, v] of ent) { if (typeof k === 'number') n.push(v); else n.set(k, v); }
    c.v = n;
    return PArr.from(removed.map((x) => x[1]));
  });
  def('array_merge', (args) => {
    const out = new PArr();
    args.forEach((a, i) => {
      A(a, i + 1);
      for (const [k, v] of a.m) { if (typeof k === 'number') out.push(v); else out.set(k, v); }
    });
    return out;
  });
  def('array_merge_recursive', (args) => {
    const merge = (out, a) => {
      for (const [k, v] of a.m) {
        if (typeof k === 'number') out.push(v);
        else if (out.has(k) && out.get(k) instanceof PArr && v instanceof PArr) merge(out.get(k), v);
        else if (out.has(k)) { const ex = out.get(k); const n = ex instanceof PArr ? ex : PArr.from([ex]); n.push(v); out.set(k, n); }
        else out.set(k, v instanceof PArr ? v.clone() : v);
      }
      return out;
    };
    return args.reduce((o, a) => merge(o, A(a)), new PArr());
  });
  def('array_replace', (args) => { const out = A(args[0]).clone(); for (const a of args.slice(1)) for (const [k, v] of A(a).m) out.set(k, v); return out; });
  def('array_combine', ([k, v]) => {
    const ks = A(k).values();
    const vs = A(v, 2).values();
    if (ks.length !== vs.length) I.throwError('ValueError', 'array_combine(): Argument #1 ($keys) and argument #2 ($values) must have the same number of elements');
    const out = new PArr();
    ks.forEach((x, i) => out.set(I.arrKey(typeof x === 'string' || typeof x === 'number' ? x : I.toStr(x)), vs[i]));
    return out;
  });
  def('array_keys', ([a, search, strict]) => {
    const arr = A(a);
    if (search === undefined) return PArr.from(arr.keys());
    return PArr.from(arr.entries().filter(([, v]) => (toBool(strict) ? strictEq(v, search) : looseEq(v, search))).map(([k]) => k));
  });
  def('array_values', ([a]) => PArr.from(A(a).values()));
  def('array_flip', ([a]) => { const out = new PArr(); for (const [k, v] of A(a).m) { if (typeof v === 'string' || typeof v === 'number') out.set(v, k); else I.warn('array_flip(): Can only flip string and integer values, entry skipped'); } return out; });
  def('array_reverse', ([a, pk]) => {
    const out = new PArr();
    for (const [k, v] of A(a).entries().reverse()) { if (typeof k === 'number' && !toBool(pk)) out.push(v); else out.set(k, v); }
    return out;
  });
  def('array_slice', ([a, off, len, pk]) => {
    const ent = A(a).entries();
    let o = toInt(off);
    if (o < 0) o = Math.max(0, ent.length + o);
    let end = ent.length;
    if (len !== undefined && len !== null) { const l = toInt(len); end = l < 0 ? ent.length + l : o + l; }
    const out = new PArr();
    for (const [k, v] of ent.slice(o, end)) { if (typeof k === 'number' && !toBool(pk)) out.push(v); else out.set(k, v); }
    return out;
  });
  def('array_map', ([f, ...arrs]) => {
    arrs.forEach((a, i) => A(a, i + 2));
    if (arrs.length === 1) {
      const out = new PArr();
      const src = arrs[0];
      if (f === null) return src.clone();
      for (const [k, v] of src.m) out.set(k, call(f, [v]));
      if (src.isList()) return out;
      return out;
    }
    const len = Math.max(...arrs.map((a) => a.size));
    const lists = arrs.map((a) => a.values());
    const out = new PArr();
    for (let i = 0; i < len; i++) {
      const args = lists.map((l) => l[i] ?? null);
      out.push(f === null ? PArr.from(args) : call(f, args));
    }
    return out;
  });
  def('array_filter', ([a, f, mode]) => {
    const out = new PArr();
    const m = toInt(mode ?? 0);
    for (const [k, v] of A(a).m) {
      let keep;
      if (f === undefined || f === null) keep = toBool(v);
      else if (m === 2) keep = toBool(call(f, [k]));
      else if (m === 1) keep = toBool(call(f, [v, k]));
      else keep = toBool(call(f, [v]));
      if (keep) out.set(k, v);
    }
    return out;
  });
  def('array_reduce', ([a, f, init]) => { let acc = init === undefined ? null : init; for (const v of A(a).values()) acc = call(f, [acc, v]); return acc; });
  def('array_walk', ([c, f, extra]) => {
    const a = cellArr(c);
    for (const k of a.keys()) {
      const cell = new Cell(a.get(k));
      call(f, extra === undefined ? [cell, k] : [cell, k, extra]);
      a.set(k, cell.v);
    }
    return true;
  });
  def('array_sum', ([a]) => A(a).values().reduce((s, v) => I.arith('+', s, typeof v === 'string' && !isNumericStr(v) ? 0 : v), 0));
  def('array_product', ([a]) => A(a).values().reduce((s, v) => I.arith('*', s, v), 1));
  def('array_unique', ([a]) => {
    const out = new PArr();
    const seen = [];
    for (const [k, v] of A(a).m) {
      const sv = I.toStr(v);
      if (!seen.includes(sv)) { seen.push(sv); out.set(k, v); }
    }
    return out;
  });
  def('array_count_values', ([a]) => { const out = new PArr(); for (const v of A(a).values()) out.set(v, (out.get(v) || 0) + 1); return out; });
  def('array_fill', ([st, n, v]) => { const out = new PArr(); const s = toInt(st); for (let i = 0; i < toInt(n); i++) out.set(s + i, v instanceof PArr ? v.clone() : v); return out; });
  def('array_fill_keys', ([k, v]) => { const out = new PArr(); for (const x of A(k).values()) out.set(x, v); return out; });
  def('array_pad', ([a, n, v]) => {
    const arr = A(a);
    const size = toInt(n);
    const vals = arr.values();
    if (Math.abs(size) <= vals.length) return arr.clone();
    const extra = Array(Math.abs(size) - vals.length).fill(v);
    return size > 0 ? PArr.from([...vals, ...extra]) : PArr.from([...extra, ...vals]);
  });
  def('array_chunk', ([a, n, pk]) => {
    const size = toInt(n);
    if (size < 1) I.throwError('ValueError', 'array_chunk(): Argument #2 ($length) must be greater than 0');
    const out = new PArr();
    let chunk = null;
    for (const [k, v] of A(a).m) {
      if (!chunk || chunk.size >= size) { chunk = new PArr(); out.push(chunk); }
      if (toBool(pk)) chunk.set(k, v); else chunk.push(v);
    }
    return out;
  });
  def('array_column', ([a, col, idx]) => {
    const out = new PArr();
    for (const row of A(a).values()) {
      const get = (key) => (row instanceof PArr ? row.get(key) : row instanceof PObj ? row.props.get(I.toStr(key)) : undefined);
      const v = col === null ? row : get(col);
      if (v === undefined) continue;
      if (idx !== undefined && idx !== null && get(idx) !== undefined) out.set(get(idx), v); else out.push(v);
    }
    return out;
  });
  const setOp = (byKey, assoc, keep) => (args) => {
    const [first, ...rest] = args.map((a, i) => A(a, i + 1));
    const out = new PArr();
    for (const [k, v] of first.m) {
      const inOthers = rest.map((r) => (byKey ? r.has(k) : assoc ? r.has(k) && I.toStr(r.get(k)) === I.toStr(v) : r.values().some((x) => I.toStr(x) === I.toStr(v))));
      const ok = keep ? inOthers.every(Boolean) : !inOthers.some(Boolean);
      if (ok) out.set(k, v);
    }
    return out;
  };
  def('array_diff', setOp(false, false, false));
  def('array_diff_key', setOp(true, false, false));
  def('array_diff_assoc', setOp(false, true, false));
  def('array_intersect', setOp(false, false, true));
  def('array_intersect_key', setOp(true, false, true));
  def('array_intersect_assoc', setOp(false, true, true));
  def('array_key_exists,key_exists', ([k, a]) => {
    if (a instanceof PObj) return a.props.has(I.toStr(k));
    return A(a, 2).has(k === null ? '' : k);
  });
  def('array_key_first', ([a]) => { const k = A(a).keys(); return k.length ? k[0] : null; });
  def('array_key_last', ([a]) => { const k = A(a).keys(); return k.length ? k[k.length - 1] : null; });
  def('array_search', ([n, a, strict]) => {
    for (const [k, v] of A(a, 2).m) if (toBool(strict) ? strictEq(v, n) : looseEq(v, n)) return k;
    return false;
  });
  def('in_array', ([n, a, strict]) => A(a, 2).values().some((v) => (toBool(strict) ? strictEq(v, n) : looseEq(v, n))));
  def('array_is_list', ([a]) => A(a).isList());
  def('array_rand', ([a, n]) => {
    const keys = A(a).keys();
    if (!keys.length) I.throwError('ValueError', 'array_rand(): Argument #1 ($array) cannot be empty');
    const cnt = toInt(n ?? 1);
    if (cnt === 1) return keys[Math.floor(rnd() * keys.length)];
    const pick = [...keys].sort(() => rnd() - 0.5).slice(0, cnt);
    return PArr.from(keys.filter((k) => pick.includes(k)));
  });
  def('shuffle', ([c]) => {
    const vals = cellArr(c).values();
    for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [vals[i], vals[j]] = [vals[j], vals[i]]; }
    c.v = PArr.from(vals);
    return true;
  });
  def('range', ([a, b, st]) => {
    const step = Math.abs(toJsNum(st ?? 1)) || 1;
    if (typeof a === 'string' && typeof b === 'string' && a.length === 1 && b.length === 1 && !/\d/.test(a + b)) {
      const out = new PArr();
      const x = a.charCodeAt(0);
      const y = b.charCodeAt(0);
      if (x <= y) for (let i = x; i <= y; i += step) out.push(String.fromCharCode(i));
      else for (let i = x; i >= y; i -= step) out.push(String.fromCharCode(i));
      return out;
    }
    const x = toJsNum(a);
    const y = toJsNum(b);
    const isF = a instanceof PFloat || b instanceof PFloat || st instanceof PFloat || !Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(step);
    const out = new PArr();
    const mk = (v) => (isF ? F(v) : v);
    if (x <= y) for (let i = 0, v = x; v <= y + 1e-9 && i < 1e6; i++, v = x + i * step) out.push(mk(v));
    else for (let i = 0, v = x; v >= y - 1e-9 && i < 1e6; i++, v = x - i * step) out.push(mk(v));
    return out;
  });
  def('compact', (args, sc) => {
    const out = new PArr();
    const add = (n) => {
      if (n instanceof PArr) { for (const x of n.values()) add(x); return; }
      const name = I.toStr(n);
      const cell = sc.vars.get(name);
      if (cell) out.set(name, cell.v instanceof PArr ? cell.v.clone() : cell.v);
      else I.warn(`compact(): Undefined variable $${name}`);
    };
    args.forEach(add);
    return out;
  });
  def('extract', ([a], sc) => { let n = 0; for (const [k, v] of A(a).m) if (typeof k === 'string' && /^[A-Za-z_]\w*$/.test(k)) { I.setVar(sc, k, v); n++; } return n; });
  def('sort', ([c, f]) => sortWith(ref(c), flagCmp(f), false));
  def('rsort', ([c, f]) => { const cmp = flagCmp(f); return sortWith(ref(c), (a, b) => cmp(b, a), false); });
  def('usort', ([c, f]) => sortWith(ref(c), userCmp(f), false));
  def('uasort', ([c, f]) => sortWith(ref(c), userCmp(f), true));
  def('uksort', ([c, f]) => sortWith(ref(c), userCmp(f), true, true));
  def('asort', ([c, f]) => sortWith(ref(c), flagCmp(f), true));
  def('arsort', ([c, f]) => { const cmp = flagCmp(f); return sortWith(ref(c), (a, b) => cmp(b, a), true); });
  def('ksort', ([c, f]) => sortWith(ref(c), flagCmp(f), true, true));
  def('krsort', ([c, f]) => { const cmp = flagCmp(f); return sortWith(ref(c), (a, b) => cmp(b, a), true, true); });
  def('natsort', ([c]) => sortWith(ref(c), (a, b) => natCmp(I.toStr(a), I.toStr(b), false), true));
  def('natcasesort', ([c]) => sortWith(ref(c), (a, b) => natCmp(I.toStr(a), I.toStr(b), true), true));
  // wewnętrzny wskaźnik tablicy
  const ptr = (a) => a.ptr || 0;
  def('reset', ([c]) => { const a = cellArr(c); a.ptr = 0; return a.size ? a.values()[0] : false; });
  def('end', ([c]) => { const a = cellArr(c); a.ptr = Math.max(0, a.size - 1); return a.size ? a.values()[a.size - 1] : false; });
  def('current,pos', ([c]) => { const a = c instanceof Cell ? c.v : c; if (!(a instanceof PArr)) return false; const v = a.values()[ptr(a)]; return v === undefined ? false : v; });
  def('key', ([c]) => { const a = c instanceof Cell ? c.v : c; if (!(a instanceof PArr)) return null; const k = a.keys()[ptr(a)]; return k === undefined ? null : k; });
  def('next', ([c]) => { const a = cellArr(c); a.ptr = ptr(a) + 1; const v = a.values()[a.ptr]; return v === undefined ? false : v; });
  def('prev', ([c]) => { const a = cellArr(c); a.ptr = ptr(a) - 1; const v = a.values()[a.ptr]; return v === undefined ? false : v; });

  // ======================= JSON / serializacja =======================
  def('json_encode', ([v, flags]) => fmt.jsonEncode(v, toInt(flags ?? 0)));
  def('json_decode', ([s, assoc, depth, flags]) => {
    void depth;
    try {
      I.jsonError = 0;
      return fmt.fromJson(JSON.parse(S(s)), toBool(assoc) || (toInt(flags ?? 0) & 1) === 1);
    } catch {
      I.jsonError = 4;
      if (toInt(flags ?? 0) & 4194304) I.throwObj(I.instantiate(I.getClass('JsonException'), ['Syntax error', 4]));
      return null;
    }
  });
  def('json_last_error', () => I.jsonError || 0);
  def('json_last_error_msg', () => (I.jsonError ? 'Syntax error' : 'No error'));
  def('json_validate', ([s]) => { try { JSON.parse(S(s)); return true; } catch { return false; } });
  def('serialize', ([v]) => {
    const ser = (x) => {
      if (x === null || x === undefined) return 'N;';
      if (typeof x === 'boolean') return `b:${x ? 1 : 0};`;
      if (typeof x === 'number') return `i:${x};`;
      if (x instanceof PFloat) return `d:${floatRepr(x.v)};`;
      if (typeof x === 'string') return `s:${byteLen(x)}:"${x}";`;
      if (x instanceof PArr) return `a:${x.size}:{${x.entries().map(([k, y]) => ser(k) + ser(y)).join('')}}`;
      if (x instanceof PObj) return `O:${x.cls.name.length}:"${x.cls.name}":${x.props.size}:{${[...x.props.entries()].map(([k, y]) => ser(k) + ser(y)).join('')}}`;
      return 'N;';
    };
    return ser(v);
  });
  def('unserialize', ([s]) => {
    const str = S(s);
    let i = 0;
    const rd = () => {
      const t = str[i];
      if (t === 'N') { i += 2; return null; }
      const colon = str.indexOf(':', i);
      if (t === 'b' || t === 'i' || t === 'd') {
        const end = str.indexOf(';', colon);
        const raw = str.slice(colon + 1, end);
        i = end + 1;
        return t === 'b' ? raw === '1' : t === 'i' ? Number(raw) : F(Number(raw));
      }
      if (t === 's') {
        const c2 = str.indexOf(':', colon + 1);
        const len = Number(str.slice(colon + 1, c2));
        let j = c2 + 2;
        let bytes = 0;
        let out = '';
        while (bytes < len) { const ch = str[j]; out += ch; bytes += byteLen(ch); j++; }
        i = j + 2;
        return out;
      }
      if (t === 'a') {
        const c2 = str.indexOf(':', colon + 1);
        const n = Number(str.slice(colon + 1, c2));
        i = c2 + 2;
        const a = new PArr();
        for (let k = 0; k < n; k++) { const key = rd(); a.set(key, rd()); }
        i++;
        return a;
      }
      if (t === 'O') {
        const q1 = str.indexOf('"', i);
        const q2 = str.indexOf('"', q1 + 1);
        const cname = str.slice(q1 + 1, q2);
        const c3 = str.indexOf(':', q2 + 2);
        const n = Number(str.slice(q2 + 2, c3));
        i = c3 + 2;
        const o = new PObj(I.getClass(cname));
        for (let k = 0; k < n; k++) { const key = rd(); o.props.set(I.toStr(key), rd()); }
        i++;
        return o;
      }
      throw new Error('bad');
    };
    try { return rd(); } catch { I.notice('Notice', 'unserialize(): Error at offset 0'); return false; }
  });

  // ======================= data i czas =======================
  def('time', () => Math.floor(now()));
  def('microtime', ([f]) => (toBool(f) ? F(now()) : `${(now() % 1).toFixed(8)} ${Math.floor(now())}`));
  def('hrtime', ([f]) => (toBool(f) ? Math.floor(performance.now() * 1e6) : PArr.from([Math.floor(performance.now() / 1000), Math.floor((performance.now() % 1000) * 1e6)])));
  def('date', ([f, ts]) => formatDate(S(f), ts === undefined || ts === null ? Math.floor(now()) : toInt(ts)));
  def('gmdate', ([f, ts]) => formatDate(S(f), ts === undefined || ts === null ? Math.floor(now()) : toInt(ts)));
  def('mktime', ([h, i, s, m, d, y]) => {
    const n = new Date(now() * 1000);
    const dt = new Date(
      y === undefined ? n.getFullYear() : toInt(y), m === undefined ? n.getMonth() : toInt(m) - 1, d === undefined ? n.getDate() : toInt(d),
      h === undefined ? n.getHours() : toInt(h), i === undefined ? n.getMinutes() : toInt(i), s === undefined ? n.getSeconds() : toInt(s),
    );
    return Math.floor(dt / 1000);
  });
  def('strtotime', ([s, base]) => strtotime(S(s), base === undefined ? Math.floor(now()) : toInt(base)));
  def('checkdate', ([m, d, y]) => {
    const mm = toInt(m); const dd = toInt(d); const yy = toInt(y);
    if (mm < 1 || mm > 12 || dd < 1) return false;
    return dd <= new Date(yy, mm, 0).getDate();
  });
  def('cal_days_in_month', ([, m, y]) => new Date(toInt(y), toInt(m), 0).getDate());
  def('getdate', ([ts]) => {
    const t = ts === undefined ? Math.floor(now()) : toInt(ts);
    const d = new Date(t * 1000);
    return PArr.fromObj({ seconds: d.getSeconds(), minutes: d.getMinutes(), hours: d.getHours(), mday: d.getDate(), wday: d.getDay(), mon: d.getMonth() + 1, year: d.getFullYear(), yday: Number(formatDate('z', t)), weekday: DAYS[d.getDay()], month: MONTHS[d.getMonth()], 0: t });
  });
  def('__date_diff', ([a, b]) => {
    const d1 = new Date(toInt(a) * 1000);
    const d2 = new Date(toInt(b) * 1000);
    const invert = d2 < d1;
    const [x, y] = invert ? [d2, d1] : [d1, d2];
    let years = y.getFullYear() - x.getFullYear();
    let months = y.getMonth() - x.getMonth();
    let days = y.getDate() - x.getDate();
    let secs = (y.getHours() * 3600 + y.getMinutes() * 60 + y.getSeconds()) - (x.getHours() * 3600 + x.getMinutes() * 60 + x.getSeconds());
    if (secs < 0) { secs += 86400; days--; }
    if (days < 0) { days += new Date(y.getFullYear(), y.getMonth(), 0).getDate(); months--; }
    if (months < 0) { months += 12; years--; }
    return PArr.fromObj({ y: years, m: months, d: days, h: Math.floor(secs / 3600), i: Math.floor((secs % 3600) / 60), s: secs % 60, days: Math.floor(Math.abs(d2 - d1) / 864e5), invert: invert ? 1 : 0 });
  });

  // ======================= bufor wyjścia =======================
  def('ob_start', () => { I.obStack.push([]); return true; });
  def('ob_get_clean', () => { if (!I.obStack.length) return false; return I.obStack.pop().join(''); });
  def('ob_get_contents', () => (I.obStack.length ? I.obStack[I.obStack.length - 1].join('') : false));
  def('ob_end_clean', () => { if (!I.obStack.length) return false; I.obStack.pop(); return true; });
  def('ob_end_flush,ob_get_flush', () => { if (!I.obStack.length) return false; const s = I.obStack.pop().join(''); I.echo(s); return cur === 'ob_get_flush' ? s : true; });
  def('ob_get_level', () => I.obStack.length);
  def('ob_get_length', () => (I.obStack.length ? byteLen(I.obStack[I.obStack.length - 1].join('')) : false));

  // ======================= HTTP: nagłówki, cookies, sesje =======================
  const REASONS = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 304: 'Not Modified', 307: 'Temporary Redirect', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 418: "I'm a teapot", 422: 'Unprocessable Content', 500: 'Internal Server Error', 503: 'Service Unavailable' };
  I.reasons = REASONS;
  def('header', ([h, replace, code]) => {
    const str = S(h).trim();
    const sm = str.match(/^HTTP\/[\d.]+\s+(\d{3})/i);
    if (sm) { I.status = Number(sm[1]); return null; }
    const i = str.indexOf(':');
    if (i < 0) return null;
    const name = str.slice(0, i).trim();
    const value = str.slice(i + 1).trim();
    if (replace === undefined || toBool(replace)) I.headers = I.headers.filter(([n]) => n.toLowerCase() !== name.toLowerCase() || n.toLowerCase() === 'set-cookie');
    I.headers.push([name, value]);
    if (code !== undefined) I.status = toInt(code);
    else if (name.toLowerCase() === 'location' && (I.status < 300 || I.status >= 400)) I.status = 302;
    return null;
  });
  def('header_remove', ([n]) => { I.headers = n === undefined ? [] : I.headers.filter(([x]) => x.toLowerCase() !== S(n).toLowerCase()); return null; });
  def('headers_sent', () => false);
  def('headers_list', () => PArr.from(I.headers.map(([n, v]) => `${n}: ${v}`)));
  def('http_response_code', ([c]) => { const old = I.status; if (c !== undefined) I.status = toInt(c); return old; });
  const cookieDate = (ts) => {
    const d = new Date(ts * 1000);
    return `${DAYS[d.getUTCDay()].slice(0, 3)}, ${pad2(d.getUTCDate())} ${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())} GMT`;
  };
  def('setcookie,setrawcookie', ([n, v, exp, path, domain, secure, httponly]) => {
    const name = S(n);
    if (!name || /[=,; \t\r\n]/.test(name)) I.throwError('ValueError', `${cur}(): Argument #1 ($name) cannot be empty or contain "=", ",", ";", " ", "\\t", "\\r", "\\n"`);
    let value = v === undefined || v === null ? '' : I.toStr(v);
    let expires = 0;
    let p = path === undefined ? '' : I.toStr(path);
    let http = toBool(httponly);
    let samesite = '';
    if (exp instanceof PArr) {
      expires = toInt(exp.get('expires') ?? 0);
      p = exp.has('path') ? I.toStr(exp.get('path')) : p;
      http = toBool(exp.get('httponly') ?? false);
      samesite = exp.has('samesite') ? I.toStr(exp.get('samesite')) : '';
    } else expires = toInt(exp ?? 0);
    void domain; void secure;
    const t = Math.floor(now());
    const del = value === '' || (expires !== 0 && expires < t);
    let hdr;
    if (value === '') hdr = `${name}=deleted; expires=Thu, 01 Jan 1970 00:00:01 GMT; Max-Age=0`;
    else {
      hdr = `${name}=${cur === 'setrawcookie' ? value : B.rawurlencode([value])}`;
      if (expires) hdr += `; expires=${cookieDate(expires)}; Max-Age=${Math.max(0, expires - t)}`;
    }
    if (p) hdr += `; path=${p}`;
    if (http) hdr += '; HttpOnly';
    if (samesite) hdr += `; SameSite=${samesite}`;
    I.headers.push(['Set-Cookie', hdr]);
    I.cookieUpdates.push({ name, value, expires, delete: del });
    return true;
  });
  const genSid = () => Array.from({ length: 26 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
  def('session_start', () => {
    if (I.session.active) { I.notice('Notice', 'session_start(): Ignoring session_start() because a session is already active'); return true; }
    const cookies = I.env.cookies || {};
    let sid = cookies.PHPSESSID?.value;
    if (!sid || !I.env.sessions[sid]) {
      if (!sid) {
        sid = genSid();
        I.headers.push(['Set-Cookie', `PHPSESSID=${sid}; path=/`]);
        I.cookieUpdates.push({ name: 'PHPSESSID', value: sid, expires: 0, delete: false });
      }
      I.env.sessions[sid] = I.env.sessions[sid] || new PArr();
    }
    I.session = { active: true, id: sid, destroyed: false };
    I.globals.vars.set('_SESSION', new Cell(I.env.sessions[sid].clone()));
    if (!I.headers.some(([n]) => n === 'Cache-Control')) {
      I.headers.push(['Expires', 'Thu, 19 Nov 1981 08:52:00 GMT']);
      I.headers.push(['Cache-Control', 'no-store, no-cache, must-revalidate']);
    }
    return true;
  });
  def('session_destroy', () => {
    if (!I.session.active) { I.warn('session_destroy(): Trying to destroy uninitialized session'); return false; }
    delete I.env.sessions[I.session.id];
    I.session = { active: false, id: I.session.id, destroyed: true };
    return true;
  });
  def('session_unset', () => { if (!I.session.active) return false; I.globals.vars.set('_SESSION', new Cell(new PArr())); return true; });
  def('session_id', ([id]) => { const old = I.session.active || I.session.id ? I.session.id || '' : ''; if (id !== undefined) I.session.id = S(id); return old; });
  def('session_name', () => 'PHPSESSID');
  def('session_status', () => (I.session.active ? 2 : 1));
  def('session_regenerate_id', ([del]) => {
    if (!I.session.active) { I.warn('session_regenerate_id(): Session ID cannot be regenerated when there is no active session'); return false; }
    const old = I.session.id;
    const sid = genSid();
    I.env.sessions[sid] = I.env.sessions[old] || new PArr();
    if (toBool(del)) delete I.env.sessions[old];
    I.session.id = sid;
    I.headers.push(['Set-Cookie', `PHPSESSID=${sid}; path=/`]);
    I.cookieUpdates.push({ name: 'PHPSESSID', value: sid, expires: 0, delete: false });
    return true;
  });
  def('session_write_close,session_commit', () => {
    if (!I.session.active) return false;
    const s = I.globals.vars.get('_SESSION');
    I.env.sessions[I.session.id] = s && s.v instanceof PArr ? s.v.clone() : new PArr();
    I.session = { ...I.session, active: false, destroyed: true };
    return true;
  });
  def('session_get_cookie_params', () => PArr.fromObj({ lifetime: 0, path: '/', domain: '', secure: false, httponly: false, samesite: '' }));
  def('session_set_cookie_params', () => true);
  def('mail', ([to, subj, msg, headers]) => {
    I.env.mails.push({ to: S(to), subject: S(subj, 2), message: S(msg, 3), headers: headers instanceof PArr ? headers.entries().map(([k, v]) => `${k}: ${I.toStr(v)}`).join('\n') : headers === undefined ? '' : I.toStr(headers), date: formatDate('Y-m-d H:i:s', Math.floor(now())) });
    return true;
  });

  // ======================= filtry i walidacja =======================
  const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
  const filterVar = (v, filter, opts) => {
    const f = toInt(filter ?? 516);
    let flags = 0;
    let options = null;
    if (opts instanceof PArr) {
      flags = toInt(opts.get('flags') ?? 0);
      options = opts.get('options') instanceof PArr ? opts.get('options') : null;
    } else if (opts !== undefined) flags = toInt(opts);
    const fail = () => (flags & 134217728 ? null : options?.has('default') ? options.get('default') : false);
    if (v instanceof PArr) return fail();
    const s = I.toStr(v).trim();
    switch (f) {
      case 257: {
        if (!/^[+-]?\d+$/.test(s)) return fail();
        const n = Number(s);
        if (options?.has('min_range') && n < toJsNum(options.get('min_range'))) return fail();
        if (options?.has('max_range') && n > toJsNum(options.get('max_range'))) return fail();
        return n;
      }
      case 259: return /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(s) ? F(Number(s)) : fail();
      case 258: {
        const l = s.toLowerCase();
        if (['1', 'true', 'on', 'yes'].includes(l)) return true;
        if (['0', 'false', 'off', 'no', ''].includes(l)) return false;
        return flags & 134217728 ? null : false;
      }
      case 274: return EMAIL_RE.test(s) && s.length <= 254 ? s : fail();
      case 273: return /^[a-z][a-z0-9+.-]*:\/\/[^\s/?#]+[^\s]*$/i.test(s) ? s : fail();
      case 275: return /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(s) ? s : fail();
      case 272: {
        const re = options?.get('regexp');
        const rx = re ? toRegex(I, re) : null;
        return rx && rx.test(I.toStr(v)) ? I.toStr(v) : fail();
      }
      case 515: case 522: return htmlspecialchars(I.toStr(v), 3);
      case 517: return I.toStr(v).replace(/[^A-Za-z0-9.!#$%&'*+/=?^_`{|}~@[\]-]/g, '');
      case 519: return I.toStr(v).replace(/[^0-9+-]/g, '');
      case 513: return I.toStr(v).replace(/<[^>]*>?/g, '').replace(/["']/g, (c) => (c === '"' ? '&#34;' : '&#39;'));
      default: return typeof v === 'string' ? v : I.toStr(v);
    }
  };
  def('filter_var', ([v, f, o]) => filterVar(v, f, o));
  def('filter_input', ([type, name, f, o]) => {
    const src = { 0: '_POST', 1: '_GET', 2: '_COOKIE', 5: '_SERVER' }[toInt(type)];
    const arr = I.globals.vars.get(src)?.v;
    if (!(arr instanceof PArr) || !arr.has(S(name, 2))) return null;
    return filterVar(arr.get(S(name, 2)), f, o);
  });
  def('filter_has_var', ([type, name]) => {
    const src = { 0: '_POST', 1: '_GET', 2: '_COOKIE', 5: '_SERVER' }[toInt(type)];
    const arr = I.globals.vars.get(src)?.v;
    return arr instanceof PArr && arr.has(S(name, 2));
  });

  // ======================= system plików (wirtualny) =======================
  const fs = I.env.vfs;
  const dirs = I.env.dirs || (I.env.dirs = new Set());
  const mtimes = I.env.mtimes || (I.env.mtimes = {});
  const P = (p) => I.normPath(S(p, 1, 'filename'));
  const touchF = (p) => { mtimes[p] = Math.floor(now()); };
  const isDir = (p) => p === '' || dirs.has(p) || [...fs.keys()].some((k) => k.startsWith(p + '/'));
  const noNet = (p) => {
    if (/^https?:\/\//i.test(p)) {
      I.warn(`file_get_contents(${p}): Failed to open stream: symulator działa offline (brak dostępu do sieci)`);
      return true;
    }
    return false;
  };
  def('file_put_contents', ([p, data, flags]) => {
    const path = P(p);
    if (isDir(path) && path) { I.warn(`file_put_contents(${path}): Failed to open stream: Is a directory`); return false; }
    const parent = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
    if (parent && !isDir(parent)) { I.warn(`file_put_contents(${path}): Failed to open stream: No such file or directory`); return false; }
    const str = data instanceof PArr ? data.values().map((x) => I.toStr(x)).join('') : I.toStr(data);
    const append = toInt(flags ?? 0) & 8;
    fs.set(path, append && fs.has(path) ? fs.get(path) + str : str);
    touchF(path);
    return byteLen(str);
  });
  def('file_get_contents', ([p]) => {
    const raw = S(p, 1, 'filename');
    if (raw === 'php://input') return I.env.request?.rawBody || '';
    if (noNet(raw)) return false;
    const path = P(p);
    if (!fs.has(path)) { I.warn(`file_get_contents(${raw}): Failed to open stream: No such file or directory`); return false; }
    return fs.get(path);
  });
  def('readfile', ([p]) => { const c = B.file_get_contents([p]); if (c === false) return false; I.echo(c); return byteLen(c); });
  def('file', ([p, flags]) => {
    const c = B.file_get_contents([p]);
    if (c === false) return false;
    const f = toInt(flags ?? 0);
    let lines = c.split(/(?<=\n)/);
    if (lines.length && lines[lines.length - 1] === '') lines.pop();
    if (f & 2) lines = lines.map((l) => l.replace(/\r?\n$/, ''));
    if (f & 4) lines = lines.filter((l) => l.replace(/\r?\n$/, '') !== '');
    return PArr.from(lines);
  });
  def('file_exists', ([p]) => { const path = P(p); return fs.has(path) || isDir(path); });
  def('is_file', ([p]) => fs.has(P(p)));
  def('is_dir', ([p]) => isDir(P(p)));
  def('is_readable,is_writable,is_writeable', ([p]) => { const path = P(p); return fs.has(path) || isDir(path); });
  def('filesize', ([p]) => { const path = P(p); if (!fs.has(path)) { I.warn(`filesize(): stat failed for ${path}`); return false; } return byteLen(fs.get(path)); });
  def('filemtime,filectime,fileatime', ([p]) => { const path = P(p); if (!fs.has(path)) return false; return mtimes[path] || Math.floor(now()) - 3600; });
  def('touch', ([p]) => { const path = P(p); if (!fs.has(path)) fs.set(path, ''); touchF(path); return true; });
  def('unlink', ([p]) => { const path = P(p); if (!fs.has(path)) { I.warn(`unlink(${path}): No such file or directory`); return false; } fs.delete(path); return true; });
  def('rename', ([a, b]) => { const x = P(a); const y = P(b); if (!fs.has(x)) { I.warn(`rename(${x},${y}): No such file or directory`); return false; } fs.set(y, fs.get(x)); fs.delete(x); return true; });
  def('copy', ([a, b]) => { const x = P(a); if (!fs.has(x)) { I.warn(`copy(${x}): Failed to open stream: No such file or directory`); return false; } fs.set(P(b), fs.get(x)); return true; });
  def('mkdir', ([p, , rec]) => {
    const path = P(p);
    if (isDir(path)) { I.warn('mkdir(): File exists'); return false; }
    const parent = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
    if (parent && !isDir(parent) && !toBool(rec)) { I.warn('mkdir(): No such file or directory'); return false; }
    let acc = '';
    for (const seg of path.split('/')) { acc = acc ? acc + '/' + seg : seg; dirs.add(acc); }
    return true;
  });
  def('rmdir', ([p]) => { const path = P(p); if ([...fs.keys()].some((k) => k.startsWith(path + '/'))) { I.warn(`rmdir(${path}): Directory not empty`); return false; } dirs.delete(path); return true; });
  def('scandir', ([p]) => {
    const path = P(p);
    if (!isDir(path)) { I.warn(`scandir(${path}): Failed to open directory: No such file or directory`); return false; }
    const prefix = path ? path + '/' : '';
    const names = new Set();
    for (const k of [...fs.keys(), ...dirs]) if (k.startsWith(prefix) && k !== path) names.add(k.slice(prefix.length).split('/')[0]);
    return PArr.from(['.', '..', ...[...names].sort()]);
  });
  def('glob', ([pat]) => {
    const pattern = P(pat);
    const re = new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$');
    return PArr.from([...fs.keys(), ...dirs].filter((k) => re.test(k)).sort());
  });
  def('basename', ([p, suf]) => { let b = S(p).replace(/\/+$/, '').split('/').pop(); if (suf !== undefined && b.endsWith(S(suf, 2))) b = b.slice(0, -S(suf, 2).length); return b; });
  def('dirname', ([p]) => { const s = S(p).replace(/\/+$/, ''); const i = s.lastIndexOf('/'); return i < 0 ? '.' : i === 0 ? '/' : s.slice(0, i); });
  def('pathinfo', ([p, opt]) => {
    const s = S(p);
    const i = s.lastIndexOf('/');
    const base = s.slice(i + 1);
    const dot = base.lastIndexOf('.');
    const a = new PArr();
    a.set('dirname', i < 0 ? '.' : s.slice(0, i) || '/');
    a.set('basename', base);
    if (dot >= 0) a.set('extension', base.slice(dot + 1));
    a.set('filename', dot >= 0 ? base.slice(0, dot) : base);
    if (opt !== undefined) return a.get({ 1: 'dirname', 2: 'basename', 4: 'extension', 8: 'filename' }[toInt(opt)]) ?? '';
    return a;
  });
  def('realpath', ([p]) => { const path = P(p); return fs.has(path) || isDir(path) ? `/var/www/html${path ? '/' + path : ''}` : false; });
  def('is_uploaded_file,move_uploaded_file', () => false);
  def('disk_free_space,disk_total_space', () => F(1e10));
  // strumienie
  def('fopen', ([p, mode]) => {
    const raw = S(p, 1, 'filename');
    const m = S(mode, 2, 'mode').replace('b', '').replace('t', '');
    if (raw === 'php://output') return new PRes('stream', { path: null, output: true, pos: 0, mode: 'w' });
    if (raw === 'php://memory' || raw === 'php://temp') return new PRes('stream', { path: null, mem: '', pos: 0, mode: 'w+' });
    if (raw === 'php://stdin' || raw === 'php://input') return new PRes('stream', { path: null, mem: I.env.request?.rawBody || '', pos: 0, mode: 'r' });
    if (/^https?:/.test(raw)) { noNet(raw); return false; }
    const path = P(p);
    const exists = fs.has(path);
    if ((m[0] === 'r') && !exists) { I.warn(`fopen(${raw}): Failed to open stream: No such file or directory`); return false; }
    if (m[0] === 'x' && exists) { I.warn(`fopen(${raw}): Failed to open stream: File exists`); return false; }
    const parent = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
    if (parent && !isDir(parent)) { I.warn(`fopen(${raw}): Failed to open stream: No such file or directory`); return false; }
    if (m[0] === 'w' || m[0] === 'x' || (!exists && (m[0] === 'a' || m[0] === 'c'))) { fs.set(path, ''); touchF(path); }
    const pos = m[0] === 'a' ? byteLen(fs.get(path)) : 0;
    return new PRes('stream', { path, pos, mode: m });
  });
  const stream = (h) => {
    if (!(h instanceof PRes)) I.throwError('TypeError', `${cur}(): Argument #1 ($stream) must be of type resource, ${typeName(h)} given`);
    if (h.closed) I.throwError('TypeError', `${cur}(): supplied resource is not a valid stream resource`);
    return h.data;
  };
  const content = (d) => (d.path ? fs.get(d.path) ?? '' : d.mem ?? '');
  const setContent = (d, s) => { if (d.path) { fs.set(d.path, s); touchF(d.path); } else d.mem = s; };
  def('fclose', ([h]) => { stream(h); h.closed = true; return true; });
  def('fwrite,fputs', ([h, s, len]) => {
    const d = stream(h);
    let str = S(s, 2, 'data');
    if (len !== undefined && len !== null) str = str.slice(0, toInt(len));
    if (d.output) { I.echo(str); return byteLen(str); }
    if (d.mode === 'r') { I.notice('Notice', 'fwrite(): Write of ' + byteLen(str) + ' bytes failed with errno=9 Bad file descriptor'); return false; }
    const c = content(d);
    const pos = d.mode[0] === 'a' ? c.length : d.pos;
    setContent(d, c.slice(0, pos) + str + c.slice(pos + str.length));
    d.pos = pos + str.length;
    return byteLen(str);
  });
  def('fread', ([h, len]) => { const d = stream(h); const c = content(d); const s = c.slice(d.pos, d.pos + toInt(len)); d.pos += s.length; return s; });
  def('fgets', ([h]) => {
    const d = stream(h);
    const c = content(d);
    if (d.pos >= c.length) return false;
    const nl = c.indexOf('\n', d.pos);
    const end = nl < 0 ? c.length : nl + 1;
    const s = c.slice(d.pos, end);
    d.pos = end;
    return s;
  });
  def('fgetc', ([h]) => { const d = stream(h); const c = content(d); if (d.pos >= c.length) return false; return c[d.pos++]; });
  def('feof', ([h]) => { const d = stream(h); return d.pos >= content(d).length; });
  def('ftell', ([h]) => stream(h).pos);
  def('fseek', ([h, off, wh]) => { const d = stream(h); const w = toInt(wh ?? 0); d.pos = w === 0 ? toInt(off) : w === 1 ? d.pos + toInt(off) : content(d).length + toInt(off); return 0; });
  def('rewind', ([h]) => { stream(h).pos = 0; return true; });
  def('ftruncate', ([h, size]) => { const d = stream(h); setContent(d, content(d).slice(0, toInt(size))); return true; });
  def('fflush,flock', () => true);
  def('stream_get_contents', ([h]) => { const d = stream(h); const s = content(d).slice(d.pos); d.pos += s.length; return s; });
  def('fpassthru', ([h]) => { const d = stream(h); const s = content(d).slice(d.pos); d.pos += s.length; I.echo(s); return byteLen(s); });
  const csvLine = (vals, sep = ',', enc = '"') => vals.map((v) => {
    const s = I.toStr(v);
    return /[\s",;\n]/.test(s) || s.includes(sep) ? enc + s.replace(new RegExp(enc, 'g'), enc + enc) + enc : s;
  }).join(sep) + '\n';
  def('fputcsv', ([h, a, sep, enc]) => B.fwrite([h, csvLine(A(a, 2).values(), sep === undefined ? ',' : S(sep, 3), enc === undefined ? '"' : S(enc, 4))]));
  const parseCsv = (line, sep = ',', enc = '"') => {
    const out = [];
    let cur2 = '';
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) {
        if (c === enc && line[i + 1] === enc) { cur2 += enc; i++; }
        else if (c === enc) q = false;
        else cur2 += c;
      } else if (c === enc) q = true;
      else if (c === sep) { out.push(cur2); cur2 = ''; }
      else if (c !== '\n' && c !== '\r') cur2 += c;
    }
    out.push(cur2);
    return out;
  };
  def('fgetcsv', ([h, , sep, enc]) => {
    const line = B.fgets([h]);
    if (line === false) return false;
    if (line.trim() === '') return PArr.from([null]);
    return PArr.from(parseCsv(line, sep === undefined ? ',' : S(sep, 3), enc === undefined ? '"' : S(enc, 4)));
  });
  def('str_getcsv', ([s, sep, enc]) => PArr.from(parseCsv(S(s), sep === undefined ? ',' : S(sep, 2), enc === undefined ? '"' : S(enc, 3))));

  return B;
}

function toB64ish(hex) {
  const alpha = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < hex.length; i++) out += alpha[(parseInt(hex[i], 16) * 4 + i) % 64];
  return out;
}

export function natCmp(a, b, ci) {
  if (ci) { a = a.toLowerCase(); b = b.toLowerCase(); }
  const re = /(\d+|\D+)/g;
  const x = a.match(re) || [];
  const y = b.match(re) || [];
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const p = x[i];
    const q = y[i];
    if (p === q) continue;
    if (/^\d/.test(p) && /^\d/.test(q)) return Math.sign(Number(p) - Number(q));
    return p < q ? -1 : 1;
  }
  return Math.sign(x.length - y.length);
}

export function parseQuery(qs) {
  const out = new PArr();
  if (!qs) return out;
  for (const part of qs.replace(/^\?/, '').split('&')) {
    if (!part) continue;
    const i = part.indexOf('=');
    const dec = (s) => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } };
    const k = dec(i < 0 ? part : part.slice(0, i));
    const v = i < 0 ? '' : dec(part.slice(i + 1));
    setNested(out, k, v);
  }
  return out;
}

// obsługa nazw typu tab[] i tab[klucz] w formularzach
export function setNested(arr, key, value) {
  const m = key.match(/^([^[]+)((?:\[[^\]]*\])+)$/);
  if (!m) { arr.set(key, value); return; }
  const path = [m[1], ...[...m[2].matchAll(/\[([^\]]*)\]/g)].map((x) => x[1])];
  let cur = arr;
  for (let i = 0; i < path.length; i++) {
    const seg = path[i];
    const last = i === path.length - 1;
    if (last) {
      if (seg === '') cur.push(value); else cur.set(seg, value);
    } else {
      let next = seg === '' ? null : cur.get(seg);
      if (!(next instanceof PArr)) {
        next = new PArr();
        if (seg === '') cur.push(next); else cur.set(seg, next);
      }
      cur = next;
    }
  }
}

void normKey; void floatToStr;
