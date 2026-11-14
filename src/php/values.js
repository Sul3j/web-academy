// Reprezentacja wartości PHP w JavaScript.
// int → number (całkowity), float → PFloat, string → string, bool → boolean, null → null,
// array → PArr (uporządkowana mapa), object → PObj, resource → PRes.

export class PFloat {
  constructor(v) { this.v = v; }
}
export const F = (v) => new PFloat(v);

export class Cell {
  constructor(v = null) { this.v = v; }
  get() { return this.v; }
  set(x) { this.v = x; }
}

export class PArr {
  constructor() {
    this.m = new Map();
    this.next = 0;
  }
  static from(list) {
    const a = new PArr();
    for (const v of list) a.push(v);
    return a;
  }
  static fromObj(obj) {
    const a = new PArr();
    for (const [k, v] of Object.entries(obj)) a.set(k, v);
    return a;
  }
  get size() { return this.m.size; }
  has(k) { return this.m.has(normKey(k)); }
  get(k) { return this.m.get(normKey(k)); }
  set(k, v) {
    k = normKey(k);
    this.m.set(k, v);
    if (typeof k === 'number' && k >= this.next) this.next = k + 1;
  }
  push(v) {
    const k = this.next;
    this.m.set(k, v);
    this.next = k + 1;
    return k;
  }
  delete(k) { this.m.delete(normKey(k)); }
  keys() { return [...this.m.keys()]; }
  values() { return [...this.m.values()]; }
  entries() { return [...this.m.entries()]; }
  clone() {
    const a = new PArr();
    for (const [k, v] of this.m) a.m.set(k, v instanceof PArr ? v.clone() : v);
    a.next = this.next;
    return a;
  }
  isList() {
    let i = 0;
    for (const k of this.m.keys()) { if (k !== i) return false; i++; }
    return true;
  }
  reindex() {
    const a = new PArr();
    for (const [k, v] of this.m) { if (typeof k === 'number') a.push(v); else a.m.set(k, v); }
    return a;
  }
}

let objIds = 0;
export class PObj {
  constructor(cls) {
    this.cls = cls;
    this.props = new Map();
    this.id = ++objIds;
    this.internal = null;
  }
}

let resIds = 3;
export class PRes {
  constructor(kind, data) {
    this.kind = kind;
    this.data = data;
    this.id = ++resIds;
    this.closed = false;
  }
}

export function normKey(k) {
  if (typeof k === 'number') return Number.isInteger(k) ? k : Math.trunc(k);
  if (k instanceof PFloat) return Math.trunc(k.v);
  if (typeof k === 'string') {
    if (/^(0|-?[1-9]\d*)$/.test(k) && Number.isSafeInteger(Number(k))) return Number(k);
    return k;
  }
  if (k === true) return 1;
  if (k === false) return 0;
  if (k === null || k === undefined) return '';
  return k;
}

export const isFloat = (v) => v instanceof PFloat;
export const isInt = (v) => typeof v === 'number';

export function typeName(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return 'int';
  if (v instanceof PFloat) return 'float';
  if (typeof v === 'string') return 'string';
  if (v instanceof PArr) return 'array';
  if (v instanceof PObj) return v.cls.name;
  if (v instanceof PRes) return 'resource';
  return 'unknown';
}

export function gettype(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return 'boolean';
  if (typeof v === 'number') return 'integer';
  if (v instanceof PFloat) return 'double';
  if (typeof v === 'string') return 'string';
  if (v instanceof PArr) return 'array';
  if (v instanceof PObj) return 'object';
  if (v instanceof PRes) return v.closed ? 'resource (closed)' : 'resource';
  return 'unknown type';
}

export function floatToStr(n, precision = 14) {
  if (Number.isNaN(n)) return 'NAN';
  if (n === Infinity) return 'INF';
  if (n === -Infinity) return '-INF';
  if (n === 0) return Object.is(n, -0) ? '-0' : '0';
  let s = n.toPrecision(precision);
  if (s.includes('e')) {
    let [m, e] = s.split('e');
    if (m.includes('.')) m = m.replace(/0+$/, '').replace(/\.$/, '.0');
    else m += '.0';
    const ex = parseInt(e, 10);
    return `${m}E${ex < 0 ? '-' : '+'}${Math.abs(ex)}`;
  }
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s;
}

// zapis "najkrótszy dokładny" (serialize_precision = -1) — var_dump, json_encode, var_export
export function floatRepr(n) {
  if (Number.isNaN(n)) return 'NAN';
  if (!Number.isFinite(n)) return n > 0 ? 'INF' : '-INF';
  let s = String(n);
  if (s.includes('e')) {
    let [m, e] = s.split('e');
    if (!m.includes('.')) m += '.0';
    const ex = parseInt(e, 10);
    return `${m}E${ex < 0 ? '-' : '+'}${Math.abs(ex)}`;
  }
  return s;
}

const NUMERIC_RE = /^[ \t\n\r\v\f]*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?[ \t\n\r\v\f]*$/;
const LEADING_RE = /^[ \t\n\r\v\f]*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?/;

export const isNumericStr = (s) => NUMERIC_RE.test(s);

// zamienia string na liczbę PHP (int lub PFloat); zwraca {n, ok, leading}
export function strToNum(s) {
  if (NUMERIC_RE.test(s)) {
    const t = s.trim();
    if (/^[+-]?\d+$/.test(t)) {
      const n = Number(t);
      return { n: Number.isSafeInteger(n) ? n : F(n), ok: true };
    }
    return { n: F(parseFloat(t)), ok: true };
  }
  const m = s.match(LEADING_RE);
  if (m) {
    const t = m[0].trim();
    if (/^[+-]?\d+$/.test(t)) return { n: Number(t), ok: false, leading: true };
    return { n: F(parseFloat(t)), ok: false, leading: true };
  }
  return { n: 0, ok: false, leading: false };
}

export function toBool(v) {
  if (v === null || v === undefined) return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (v instanceof PFloat) return v.v !== 0;
  if (typeof v === 'string') return v !== '' && v !== '0';
  if (v instanceof PArr) return v.size > 0;
  return true;
}

// liczba JS (bez ostrzeżeń)
export function toJsNum(v) {
  if (typeof v === 'number') return v;
  if (v instanceof PFloat) return v.v;
  if (v === null || v === undefined || v === false) return 0;
  if (v === true) return 1;
  if (typeof v === 'string') {
    const r = strToNum(v).n;
    return r instanceof PFloat ? r.v : r;
  }
  if (v instanceof PArr) return v.size ? 1 : 0;
  return 1;
}

export function toInt(v) {
  if (typeof v === 'number') return v;
  if (v instanceof PFloat) return Number.isFinite(v.v) ? Math.trunc(v.v) : 0;
  const n = toJsNum(v);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

export function toFloat(v) {
  return toJsNum(v);
}

export function looseEq(a, b) {
  if (a === undefined) a = null;
  if (b === undefined) b = null;
  if (a === null && b === null) return true;
  if (typeof a === 'boolean' || typeof b === 'boolean') return toBool(a) === toBool(b);
  if (a === null) {
    if (typeof b === 'string') return b === '';
    if (b instanceof PObj) return false;
    return !toBool(b);
  }
  if (b === null) return looseEq(b, a);
  const aNum = typeof a === 'number' || a instanceof PFloat;
  const bNum = typeof b === 'number' || b instanceof PFloat;
  if (aNum && bNum) return toJsNum(a) === toJsNum(b);
  if (typeof a === 'string' && typeof b === 'string') {
    if (isNumericStr(a) && isNumericStr(b)) return toJsNum(a) === toJsNum(b);
    return a === b;
  }
  if (aNum && typeof b === 'string') {
    if (isNumericStr(b)) return toJsNum(a) === toJsNum(b);
    return numToStr(a) === b;
  }
  if (bNum && typeof a === 'string') return looseEq(b, a);
  if (a instanceof PArr && b instanceof PArr) {
    if (a.size !== b.size) return false;
    for (const [k, v] of a.m) {
      if (!b.m.has(k) || !looseEq(v, b.m.get(k))) return false;
    }
    return true;
  }
  if (a instanceof PObj && b instanceof PObj) {
    if (a === b) return true;
    if (a.cls !== b.cls) return false;
    for (const [k, v] of a.props) if (!looseEq(v, b.props.get(k))) return false;
    return true;
  }
  return false;
}

export function strictEq(a, b) {
  if (a === undefined) a = null;
  if (b === undefined) b = null;
  if (a instanceof PFloat && b instanceof PFloat) return a.v === b.v;
  if (a instanceof PFloat || b instanceof PFloat) return false;
  if (a instanceof PArr && b instanceof PArr) {
    if (a.size !== b.size) return false;
    const ea = a.entries();
    const eb = b.entries();
    for (let i = 0; i < ea.length; i++) {
      if (ea[i][0] !== eb[i][0] || !strictEq(ea[i][1], eb[i][1])) return false;
    }
    return true;
  }
  return a === b;
}

const numToStr = (v) => (v instanceof PFloat ? floatToStr(v.v) : String(v));

// porównanie <=> ; zwraca -1, 0, 1
export function compare(a, b) {
  if (a === undefined) a = null;
  if (b === undefined) b = null;
  const sign = (x) => (x < 0 ? -1 : x > 0 ? 1 : 0);
  if (typeof a === 'boolean' || typeof b === 'boolean' || a === null || b === null) {
    if (typeof a === 'string' && b === null) return a === '' ? 0 : 1;
    if (typeof b === 'string' && a === null) return b === '' ? 0 : -1;
    return sign(Number(toBool(a)) - Number(toBool(b)));
  }
  const aNum = typeof a === 'number' || a instanceof PFloat;
  const bNum = typeof b === 'number' || b instanceof PFloat;
  if (aNum && bNum) return sign(toJsNum(a) - toJsNum(b));
  if (typeof a === 'string' && typeof b === 'string') {
    if (isNumericStr(a) && isNumericStr(b)) return sign(toJsNum(a) - toJsNum(b));
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (aNum && typeof b === 'string') {
    if (isNumericStr(b)) return sign(toJsNum(a) - toJsNum(b));
    const s = numToStr(a);
    return s < b ? -1 : s > b ? 1 : 0;
  }
  if (bNum && typeof a === 'string') return -compare(b, a);
  if (a instanceof PArr && b instanceof PArr) {
    if (a.size !== b.size) return sign(a.size - b.size);
    for (const [k, v] of a.m) {
      if (!b.m.has(k)) return 1;
      const c = compare(v, b.m.get(k));
      if (c) return c;
    }
    return 0;
  }
  if (a instanceof PArr) return 1;
  if (b instanceof PArr) return -1;
  return 0;
}

export function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
