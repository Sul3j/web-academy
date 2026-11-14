// Miniaturowy silnik SQL (dialekt zbliżony do MySQL) działający w pamięci.
// Obsługuje: CREATE/DROP/TRUNCATE TABLE, INSERT, SELECT (WHERE, JOIN, GROUP BY, HAVING,
// ORDER BY, LIMIT, agregaty), UPDATE, DELETE, SHOW TABLES, DESCRIBE oraz parametry ? i :nazwa.

export class SqlError extends Error {
  constructor(msg, state = '42000', code = 1064) {
    super(`SQLSTATE[${state}]: ${msg}`);
    this.sqlState = state;
    this.code = code;
    this.rawMessage = msg;
  }
}

const syntaxErr = (near) =>
  new SqlError(`Syntax error or access violation: 1064 You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${String(near ?? '').slice(0, 40)}'`, '42000', 1064);

function lex(sql) {
  const toks = [];
  let i = 0;
  let pIdx = 0;
  const n = sql.length;
  while (i < n) {
    const c = sql[i];
    if (/\s/.test(c)) { i++; continue; }
    if ((c === '-' && sql[i + 1] === '-') || c === '#') { while (i < n && sql[i] !== '\n') i++; continue; }
    if (c === '/' && sql[i + 1] === '*') { const e = sql.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    const start = i;
    if (c === "'" || c === '"') {
      let s = '';
      i++;
      for (;;) {
        if (i >= n) throw syntaxErr(sql.slice(start));
        if (sql[i] === '\\' && i + 1 < n) {
          const d = sql[i + 1];
          s += d === 'n' ? '\n' : d === 't' ? '\t' : d === '0' ? '\0' : d;
          i += 2;
          continue;
        }
        if (sql[i] === c) {
          if (sql[i + 1] === c) { s += c; i += 2; continue; }
          i++;
          break;
        }
        s += sql[i++];
      }
      toks.push({ t: 'str', v: s, pos: start, end: i });
      continue;
    }
    if (c === '`') {
      const e = sql.indexOf('`', i + 1);
      if (e < 0) throw syntaxErr(sql.slice(i));
      toks.push({ t: 'id', v: sql.slice(i + 1, e), quoted: true, pos: start, end: e + 1 });
      i = e + 1;
      continue;
    }
    if (/\d/.test(c) || (c === '.' && /\d/.test(sql[i + 1] || ''))) {
      const m = sql.slice(i).match(/^\d*\.?\d+(?:[eE][+-]?\d+)?/);
      toks.push({ t: 'num', v: Number(m[0]), pos: start, end: i + m[0].length });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_\u0080-￿]/.test(c)) {
      const m = sql.slice(i).match(/^[A-Za-z_\u0080-￿][\w\u0080-￿$]*/);
      toks.push({ t: 'id', v: m[0], pos: start, end: i + m[0].length });
      i += m[0].length;
      continue;
    }
    if (c === '?') { toks.push({ t: 'param', idx: pIdx++, pos: start, end: i + 1 }); i++; continue; }
    if (c === ':' && /[A-Za-z_]/.test(sql[i + 1] || '')) {
      const m = sql.slice(i + 1).match(/^\w+/);
      toks.push({ t: 'param', name: m[0], pos: start, end: i + 1 + m[0].length });
      i += 1 + m[0].length;
      continue;
    }
    const two = sql.slice(i, i + 2);
    if (['<=', '>=', '<>', '!=', '||', '&&'].includes(two)) { toks.push({ t: 'op', v: two, pos: start, end: i + 2 }); i += 2; continue; }
    if ('=<>(),.*+-/%;'.includes(c)) { toks.push({ t: 'op', v: c, pos: start, end: i + 1 }); i++; continue; }
    throw syntaxErr(sql.slice(i));
  }
  toks.push({ t: 'eof', pos: n, end: n });
  return toks;
}

export function countPlaceholders(sql) {
  const toks = lex(sql);
  const pos = toks.filter((t) => t.t === 'param' && t.name === undefined).length;
  const named = [...new Set(toks.filter((t) => t.t === 'param' && t.name).map((t) => t.name))];
  return { positional: pos, named };
}

const AGG = new Set(['count', 'sum', 'avg', 'min', 'max', 'group_concat']);

const pad = (x) => String(x).padStart(2, '0');
const nowStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

function likeToRegex(p) {
  let r = '^';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '\\' && i + 1 < p.length) { r += p[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); continue; }
    if (c === '%') r += '[\\s\\S]*';
    else if (c === '_') r += '[\\s\\S]';
    else r += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(r + '$', 'i');
}

const num = (v) => (v && typeof v === 'object' && 'f' in v ? v.f : typeof v === 'string' ? (parseFloat(v) || 0) : Number(v) || 0);
const plain = (v) => (v && typeof v === 'object' && 'f' in v ? v.f : v);

function cmp(a, b) {
  a = plain(a);
  b = plain(b);
  if (a === null || b === null) return null;
  if (typeof a === 'number' || typeof b === 'number') {
    const x = Number(a);
    const y = Number(b);
    if (!Number.isNaN(x) && !Number.isNaN(y)) return x < y ? -1 : x > y ? 1 : 0;
  }
  const x = String(a).toLowerCase();
  const y = String(b).toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
}

class SqlParser {
  constructor(sql, params) {
    this.sql = sql;
    this.toks = lex(sql);
    this.p = 0;
    this.params = params || { list: [], named: {} };
  }
  peek(o = 0) { return this.toks[Math.min(this.p + o, this.toks.length - 1)]; }
  next() { return this.toks[this.p++]; }
  isKw(k, o = 0) { const t = this.peek(o); return t.t === 'id' && !t.quoted && t.v.toLowerCase() === k; }
  acceptKw(...ks) {
    for (let j = 0; j < ks.length; j++) if (!this.isKw(ks[j], j)) return false;
    this.p += ks.length;
    return true;
  }
  expectKw(k) { if (!this.acceptKw(k)) throw syntaxErr(this.sql.slice(this.peek().pos)); }
  isOp(v) { const t = this.peek(); return t.t === 'op' && t.v === v; }
  acceptOp(v) { if (this.isOp(v)) { this.p++; return true; } return false; }
  expectOp(v) { if (!this.acceptOp(v)) throw syntaxErr(this.sql.slice(this.peek().pos)); }
  ident() {
    const t = this.next();
    if (t.t !== 'id') throw syntaxErr(this.sql.slice(t.pos));
    return t.v;
  }
  done() {
    this.acceptOp(';');
    if (this.peek().t !== 'eof') throw syntaxErr(this.sql.slice(this.peek().pos));
  }

  expr() { return this.orExpr(); }
  orExpr() {
    let l = this.andExpr();
    while (this.acceptKw('or') || this.acceptOp('||')) l = { k: 'or', l, r: this.andExpr() };
    return l;
  }
  andExpr() {
    let l = this.notExpr();
    while (this.acceptKw('and') || this.acceptOp('&&')) l = { k: 'and', l, r: this.notExpr() };
    return l;
  }
  notExpr() {
    if (this.acceptKw('not')) return { k: 'not', e: this.notExpr() };
    return this.cmpExpr();
  }
  cmpExpr() {
    const l = this.addExpr();
    const t = this.peek();
    if (t.t === 'op' && ['=', '<', '>', '<=', '>=', '<>', '!='].includes(t.v)) {
      this.p++;
      return { k: 'cmp', op: t.v, l, r: this.addExpr() };
    }
    if (this.acceptKw('is')) {
      const neg = this.acceptKw('not');
      this.expectKw('null');
      return { k: 'isnull', e: l, neg };
    }
    let neg = false;
    if (this.isKw('not') && (this.isKw('like', 1) || this.isKw('in', 1) || this.isKw('between', 1))) { this.p++; neg = true; }
    if (this.acceptKw('like')) return { k: 'like', l, r: this.addExpr(), neg };
    if (this.acceptKw('in')) {
      this.expectOp('(');
      if (this.isKw('select')) {
        const sub = this.selectStmt();
        this.expectOp(')');
        return { k: 'insub', e: l, sub, neg };
      }
      const list = [this.expr()];
      while (this.acceptOp(',')) list.push(this.expr());
      this.expectOp(')');
      return { k: 'in', e: l, list, neg };
    }
    if (this.acceptKw('between')) {
      const lo = this.addExpr();
      this.expectKw('and');
      return { k: 'between', e: l, lo, hi: this.addExpr(), neg };
    }
    return l;
  }
  addExpr() {
    let l = this.mulExpr();
    for (;;) {
      if (this.isOp('+') || this.isOp('-')) { const op = this.next().v; l = { k: 'arith', op, l, r: this.mulExpr() }; } else break;
    }
    return l;
  }
  mulExpr() {
    let l = this.unary();
    for (;;) {
      if (this.isOp('*') || this.isOp('/') || this.isOp('%')) { const op = this.next().v; l = { k: 'arith', op, l, r: this.unary() }; }
      else if (this.isKw('div') || this.isKw('mod')) { const op = this.next().v.toLowerCase() === 'div' ? 'div' : '%'; l = { k: 'arith', op, l, r: this.unary() }; }
      else break;
    }
    return l;
  }
  unary() {
    if (this.acceptOp('-')) return { k: 'neg', e: this.unary() };
    if (this.acceptOp('+')) return this.unary();
    return this.primary();
  }
  primary() {
    const t = this.next();
    if (t.t === 'num') return { k: 'lit', v: t.v };
    if (t.t === 'str') return { k: 'lit', v: t.v };
    if (t.t === 'param') {
      if (t.name !== undefined) {
        if (!(t.name in this.params.named)) throw new SqlError('Invalid parameter number: parameter was not defined', 'HY093', 0);
        return { k: 'lit', v: this.params.named[t.name] };
      }
      if (t.idx >= this.params.list.length) throw new SqlError('Invalid parameter number: number of bound variables does not match number of tokens', 'HY093', 0);
      return { k: 'lit', v: this.params.list[t.idx] };
    }
    if (t.t === 'op' && t.v === '(') {
      if (this.isKw('select')) {
        const sub = this.selectStmt();
        this.expectOp(')');
        return { k: 'subq', sub };
      }
      const e = this.expr();
      this.expectOp(')');
      return e;
    }
    if (t.t === 'op' && t.v === '*') return { k: 'star' };
    if (t.t === 'id') {
      const low = t.v.toLowerCase();
      if (!t.quoted) {
        if (low === 'null') return { k: 'lit', v: null };
        if (low === 'true') return { k: 'lit', v: 1 };
        if (low === 'false') return { k: 'lit', v: 0 };
        if (low === 'case') {
          const whens = [];
          let base = null;
          if (!this.isKw('when')) base = this.expr();
          while (this.acceptKw('when')) {
            const c = this.expr();
            this.expectKw('then');
            whens.push({ c, v: this.expr() });
          }
          let els = null;
          if (this.acceptKw('else')) els = this.expr();
          this.expectKw('end');
          return { k: 'case', base, whens, els };
        }
      }
      if (this.isOp('(') && !t.quoted) {
        this.p++;
        const args = [];
        let distinct = false;
        if (this.acceptKw('distinct')) distinct = true;
        if (!this.isOp(')')) {
          args.push(this.expr());
          while (this.acceptOp(',')) args.push(this.expr());
        }
        this.expectOp(')');
        return { k: 'fn', name: low, args, distinct, agg: AGG.has(low) };
      }
      if (this.isOp('.')) {
        this.p++;
        if (this.acceptOp('*')) return { k: 'star', table: t.v };
        const col = this.ident();
        return { k: 'col', table: t.v, name: col };
      }
      return { k: 'col', name: t.v };
    }
    throw syntaxErr(this.sql.slice(t.pos));
  }

  selectStmt() {
    this.expectKw('select');
    const distinct = this.acceptKw('distinct');
    const items = [];
    do {
      const start = this.peek().pos;
      const e = this.expr();
      let alias = null;
      if (this.acceptKw('as')) alias = this.next().v;
      else if (this.peek().t === 'id' && !['from', 'where', 'group', 'order', 'limit', 'having', 'union'].includes(this.peek().v.toLowerCase())) alias = this.next().v;
      else if (this.peek().t === 'str') alias = this.next().v;
      const text = this.sql.slice(start, this.toks[this.p - 1].end).trim();
      items.push({ e, alias, text: e.k === 'col' ? e.name : text });
    } while (this.acceptOp(','));
    const q = { k: 'select', distinct, items, from: null, joins: [], where: null, group: [], having: null, order: [], limit: null, offset: 0 };
    if (this.acceptKw('from')) {
      q.from = this.tableRef();
      for (;;) {
        let type = null;
        if (this.acceptKw('inner', 'join') || this.acceptKw('join')) type = 'inner';
        else if (this.acceptKw('left', 'outer', 'join') || this.acceptKw('left', 'join')) type = 'left';
        else if (this.acceptKw('right', 'outer', 'join') || this.acceptKw('right', 'join')) type = 'right';
        else if (this.acceptKw('cross', 'join')) type = 'cross';
        else if (this.acceptOp(',')) type = 'cross';
        else break;
        const tr = this.tableRef();
        let on = null;
        if (type !== 'cross' && this.acceptKw('on')) on = this.expr();
        q.joins.push({ type, ...tr, on });
      }
    }
    if (this.acceptKw('where')) q.where = this.expr();
    if (this.acceptKw('group', 'by')) { do q.group.push(this.expr()); while (this.acceptOp(',')); }
    if (this.acceptKw('having')) q.having = this.expr();
    if (this.acceptKw('order', 'by')) {
      do {
        const e = this.expr();
        let dir = 1;
        if (this.acceptKw('desc')) dir = -1;
        else this.acceptKw('asc');
        q.order.push({ e, dir });
      } while (this.acceptOp(','));
    }
    if (this.acceptKw('limit')) {
      const a = this.expr();
      if (this.acceptOp(',')) { q.offset = a; q.limit = this.expr(); }
      else { q.limit = a; if (this.acceptKw('offset')) q.offset = this.expr(); }
    }
    return q;
  }
  tableRef() {
    const name = this.ident();
    let alias = name;
    if (this.acceptKw('as')) alias = this.ident();
    else if (this.peek().t === 'id' && !['where', 'join', 'inner', 'left', 'right', 'cross', 'on', 'group', 'order', 'limit', 'having', 'set'].includes(this.peek().v.toLowerCase())) alias = this.ident();
    return { name, alias };
  }
}

export class Database {
  constructor(name = 'szkola') {
    this.name = name;
    this.tables = {};
    this.lastId = 0;
  }
  static fromJSON(o) {
    const db = new Database(o?.name);
    if (o?.tables) db.tables = JSON.parse(JSON.stringify(o.tables));
    db.lastId = o?.lastId || 0;
    return db;
  }
  toJSON() { return { name: this.name, tables: this.tables, lastId: this.lastId }; }
  clone() { return Database.fromJSON(this.toJSON()); }

  table(name) {
    const key = Object.keys(this.tables).find((k) => k.toLowerCase() === String(name).toLowerCase());
    if (!key) throw new SqlError(`Base table or view not found: 1146 Table '${this.name}.${name}' doesn't exist`, '42S02', 1146);
    return this.tables[key];
  }

  runScript(sql) {
    for (const stmt of splitStatements(sql)) this.exec(stmt);
  }

  exec(sql, params) {
    const ps = new SqlParser(sql, normParams(params));
    const first = ps.peek();
    if (first.t !== 'id') throw syntaxErr(sql);
    const kw = first.v.toLowerCase();
    switch (kw) {
      case 'select': {
        const q = ps.selectStmt();
        ps.done();
        return this.select(q);
      }
      case 'create': return this.create(ps);
      case 'drop': {
        ps.p++;
        if (ps.acceptKw('database')) return { affected: 0 };
        ps.expectKw('table');
        const ifExists = ps.acceptKw('if', 'exists');
        const name = ps.ident();
        ps.done();
        const key = Object.keys(this.tables).find((k) => k.toLowerCase() === name.toLowerCase());
        if (!key) { if (ifExists) return { affected: 0 }; throw new SqlError(`Base table or view not found: 1051 Unknown table '${this.name}.${name}'`, '42S02', 1051); }
        delete this.tables[key];
        return { affected: 0 };
      }
      case 'truncate': {
        ps.p++;
        ps.acceptKw('table');
        const t = this.table(ps.ident());
        t.rows = [];
        t.ai = 1;
        return { affected: 0 };
      }
      case 'insert':
      case 'replace': return this.insert(ps);
      case 'update': return this.update(ps);
      case 'delete': return this.del(ps);
      case 'show': {
        ps.p++;
        ps.expectKw('tables');
        const col = `Tables_in_${this.name}`;
        return { columns: [col], rows: Object.keys(this.tables).map((t) => [t]) };
      }
      case 'describe':
      case 'desc': {
        ps.p++;
        const t = this.table(ps.ident());
        return {
          columns: ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'],
          rows: t.cols.map((c) => [c.name, c.type, c.notNull ? 'NO' : 'YES', c.pk ? 'PRI' : c.unique ? 'UNI' : '', c.def ?? null, c.ai ? 'auto_increment' : '']),
        };
      }
      case 'use':
      case 'set':
      case 'start':
      case 'begin':
      case 'commit':
      case 'rollback':
        return { affected: 0 };
      default:
        throw syntaxErr(sql);
    }
  }

  create(ps) {
    ps.p++;
    if (ps.acceptKw('database') || ps.acceptKw('schema')) return { affected: 1 };
    ps.expectKw('table');
    const ifNot = ps.acceptKw('if', 'not', 'exists');
    const name = ps.ident();
    if (Object.keys(this.tables).some((k) => k.toLowerCase() === name.toLowerCase())) {
      if (ifNot) return { affected: 0 };
      throw new SqlError(`Base table or view already exists: 1050 Table '${name}' already exists`, '42S01', 1050);
    }
    ps.expectOp('(');
    const cols = [];
    const skipToComma = () => {
      let depth = 0;
      while (ps.peek().t !== 'eof') {
        if (ps.isOp('(')) depth++;
        else if (ps.isOp(')')) { if (depth === 0) return; depth--; }
        else if (ps.isOp(',') && depth === 0) return;
        ps.p++;
      }
    };
    do {
      if (ps.isKw('primary')) {
        ps.p += 2;
        ps.expectOp('(');
        const pkCols = [ps.ident()];
        while (ps.acceptOp(',')) pkCols.push(ps.ident());
        ps.expectOp(')');
        for (const c of cols) if (pkCols.some((p) => p.toLowerCase() === c.name.toLowerCase())) { c.pk = true; c.notNull = true; }
        continue;
      }
      if (ps.isKw('unique') && (ps.isKw('key', 1) || ps.isKw('index', 1) || ps.peek(1).v === '(')) {
        ps.p++;
        if (ps.isKw('key') || ps.isKw('index')) ps.p++;
        if (ps.peek().t === 'id') ps.p++;
        ps.expectOp('(');
        const u = [ps.ident()];
        while (ps.acceptOp(',')) u.push(ps.ident());
        ps.expectOp(')');
        if (u.length === 1) for (const c of cols) if (c.name.toLowerCase() === u[0].toLowerCase()) c.unique = true;
        continue;
      }
      if (ps.isKw('foreign') || ps.isKw('key') || ps.isKw('index') || ps.isKw('constraint') || ps.isKw('check')) { skipToComma(); continue; }
      const col = { name: ps.ident(), type: '', pk: false, ai: false, notNull: false, unique: false, def: undefined };
      let type = ps.ident().toUpperCase();
      if (ps.acceptOp('(')) {
        const args = [];
        while (!ps.isOp(')')) { const t = ps.next(); if (t.t !== 'op') args.push(t.v); }
        ps.p++;
        type += `(${args.join(',')})`;
      }
      while (ps.isKw('unsigned') || ps.isKw('signed') || ps.isKw('zerofill')) { type += ' ' + ps.next().v.toUpperCase(); }
      col.type = type;
      for (;;) {
        if (ps.acceptKw('not', 'null')) col.notNull = true;
        else if (ps.acceptKw('null')) col.notNull = false;
        else if (ps.acceptKw('primary', 'key')) { col.pk = true; col.notNull = true; }
        else if (ps.acceptKw('auto_increment') || ps.acceptKw('autoincrement')) col.ai = true;
        else if (ps.acceptKw('unique')) { col.unique = true; ps.acceptKw('key'); }
        else if (ps.acceptKw('default')) {
          const t = ps.peek();
          if (t.t === 'id' && ['current_timestamp', 'now'].includes(t.v.toLowerCase())) { ps.p++; if (ps.acceptOp('(')) ps.expectOp(')'); col.def = { now: true }; }
          else { const e = ps.primary(); col.def = e.k === 'neg' ? -e.e.v : e.v; }
        }
        else if (ps.acceptKw('on', 'update')) { ps.p++; if (ps.acceptOp('(')) ps.expectOp(')'); }
        else if (ps.acceptKw('comment')) ps.p++;
        else if (ps.acceptKw('references')) { ps.ident(); if (ps.acceptOp('(')) { while (!ps.acceptOp(')')) ps.p++; } while (ps.acceptKw('on')) { ps.p++; ps.p++; if (ps.isKw('null') || ps.isKw('action')) ps.p++; } }
        else if (ps.acceptKw('character', 'set') || ps.acceptKw('collate')) ps.p++;
        else break;
      }
      cols.push(col);
    } while (ps.acceptOp(','));
    ps.expectOp(')');
    while (ps.peek().t !== 'eof' && !ps.isOp(';')) ps.p++;
    this.tables[name] = { name, cols, rows: [], ai: 1 };
    return { affected: 0 };
  }

  coerce(col, v) {
    v = plain(v);
    if (v === null || v === undefined) return null;
    if (typeof v === 'boolean') v = v ? 1 : 0;
    const t = col.type.toUpperCase();
    if (/INT|BOOL|BIT/.test(t)) {
      if (typeof v === 'number') return Math.trunc(v);
      const s = String(v).trim();
      if (/^[+-]?\d+(\.\d+)?$/.test(s)) return Math.trunc(Number(s));
      throw new SqlError(`General error: 1366 Incorrect integer value: '${v}' for column '${col.name}' at row 1`, 'HY000', 1366);
    }
    if (/DECIMAL|NUMERIC|FLOAT|DOUBLE|REAL/.test(t)) {
      const n = Number(v);
      if (Number.isNaN(n)) throw new SqlError(`General error: 1366 Incorrect decimal value: '${v}' for column '${col.name}' at row 1`, 'HY000', 1366);
      return n;
    }
    const s = String(v);
    const m = t.match(/CHAR\((\d+)\)/);
    if (m && [...s].length > Number(m[1])) throw new SqlError(`String data, right truncated: 1406 Data too long for column '${col.name}' at row 1`, '22001', 1406);
    return s;
  }

  outVal(col, v) {
    if (v === null || v === undefined) return null;
    const t = col ? col.type.toUpperCase() : '';
    const dec = t.match(/(?:DECIMAL|NUMERIC)(?:\((\d+),(\d+)\))?/);
    if (dec) return Number(v).toFixed(dec[2] ? Number(dec[2]) : 0);
    if (/FLOAT|DOUBLE|REAL/.test(t)) return { f: Number(v) };
    return v;
  }

  checkUnique(t, row, skipRow) {
    for (const c of t.cols) {
      if (!(c.pk || c.unique) || row[c.name] === null) continue;
      for (const r of t.rows) {
        if (r === skipRow) continue;
        if (cmp(r[c.name], row[c.name]) === 0) {
          throw new SqlError(`Integrity constraint violation: 1062 Duplicate entry '${row[c.name]}' for key '${c.pk ? 'PRIMARY' : c.name}'`, '23000', 1062);
        }
      }
    }
  }

  insert(ps) {
    const replace = ps.next().v.toLowerCase() === 'replace';
    const ignore = ps.acceptKw('ignore');
    ps.acceptKw('into');
    const t = this.table(ps.ident());
    let colNames = null;
    const valueRows = [];
    if (ps.acceptKw('set')) {
      colNames = [];
      const vals = [];
      do {
        colNames.push(ps.ident());
        ps.expectOp('=');
        vals.push(ps.expr());
      } while (ps.acceptOp(','));
      valueRows.push(vals);
    } else {
      if (ps.acceptOp('(')) {
        colNames = [ps.ident()];
        while (ps.acceptOp(',')) colNames.push(ps.ident());
        ps.expectOp(')');
      }
      if (!ps.acceptKw('values')) ps.expectKw('value');
      do {
        ps.expectOp('(');
        const vals = [ps.expr()];
        while (ps.acceptOp(',')) vals.push(ps.expr());
        ps.expectOp(')');
        valueRows.push(vals);
      } while (ps.acceptOp(','));
    }
    ps.done();
    colNames = colNames || t.cols.map((c) => c.name);
    const cols = colNames.map((cn) => {
      const c = t.cols.find((x) => x.name.toLowerCase() === cn.toLowerCase());
      if (!c) throw new SqlError(`Column not found: 1054 Unknown column '${cn}' in 'field list'`, '42S22', 1054);
      return c;
    });
    let affected = 0;
    for (const vals of valueRows) {
      if (vals.length !== cols.length) throw new SqlError(`Insert value list does not match column list: 1136 Column count doesn't match value count at row 1`, '21S01', 1136);
      const row = {};
      for (const c of t.cols) row[c.name] = undefined;
      cols.forEach((c, i) => { row[c.name] = this.coerce(c, this.evalExpr(vals[i], null)); });
      for (const c of t.cols) {
        if (c.ai && (row[c.name] === undefined || row[c.name] === null || row[c.name] === 0)) {
          row[c.name] = t.ai;
        }
        if (row[c.name] === undefined) {
          if (c.def !== undefined) row[c.name] = c.def && c.def.now ? nowStr() : this.coerce(c, c.def);
          else if (c.notNull) throw new SqlError(`General error: 1364 Field '${c.name}' doesn't have a default value`, 'HY000', 1364);
          else row[c.name] = null;
        }
        if (row[c.name] === null && c.notNull) throw new SqlError(`Integrity constraint violation: 1048 Column '${c.name}' cannot be null`, '23000', 1048);
      }
      try {
        this.checkUnique(t, row);
      } catch (e) {
        if (ignore) continue;
        if (replace) {
          const pk = t.cols.find((c) => c.pk);
          t.rows = t.rows.filter((r) => !pk || cmp(r[pk.name], row[pk.name]) !== 0);
        } else throw e;
      }
      for (const c of t.cols) if (c.ai && typeof row[c.name] === 'number' && row[c.name] >= t.ai) t.ai = row[c.name] + 1;
      const aiCol = t.cols.find((c) => c.ai);
      if (aiCol) this.lastId = row[aiCol.name];
      t.rows.push(row);
      affected++;
    }
    return { affected, insertId: this.lastId };
  }

  update(ps) {
    ps.p++;
    const t = this.table(ps.ident());
    ps.expectKw('set');
    const sets = [];
    do {
      let cn = ps.ident();
      if (ps.acceptOp('.')) cn = ps.ident();
      ps.expectOp('=');
      const c = t.cols.find((x) => x.name.toLowerCase() === cn.toLowerCase());
      if (!c) throw new SqlError(`Column not found: 1054 Unknown column '${cn}' in 'field list'`, '42S22', 1054);
      sets.push({ c, e: ps.expr() });
    } while (ps.acceptOp(','));
    let where = null;
    if (ps.acceptKw('where')) where = ps.expr();
    let limit = Infinity;
    if (ps.acceptKw('limit')) limit = ps.next().v;
    ps.done();
    let affected = 0;
    for (const r of t.rows) {
      if (affected >= limit) break;
      const ctx = this.rowCtx(t, r, t.name);
      if (where && !truthy(this.evalExpr(where, ctx, 'where clause'))) continue;
      const nr = { ...r };
      for (const s of sets) nr[s.c.name] = this.coerce(s.c, this.evalExpr(s.e, ctx, 'field list'));
      for (const c of t.cols) if (nr[c.name] === null && c.notNull) throw new SqlError(`Integrity constraint violation: 1048 Column '${c.name}' cannot be null`, '23000', 1048);
      this.checkUnique(t, nr, r);
      const changed = t.cols.some((c) => nr[c.name] !== r[c.name]);
      Object.assign(r, nr);
      if (changed) affected++;
    }
    return { affected };
  }

  del(ps) {
    ps.p++;
    ps.expectKw('from');
    const t = this.table(ps.ident());
    let where = null;
    if (ps.acceptKw('where')) where = ps.expr();
    let limit = Infinity;
    if (ps.acceptKw('limit')) limit = ps.next().v;
    ps.done();
    const keep = [];
    let affected = 0;
    for (const r of t.rows) {
      if (affected < limit && (!where || truthy(this.evalExpr(where, this.rowCtx(t, r, t.name), 'where clause')))) affected++;
      else keep.push(r);
    }
    t.rows = keep;
    return { affected };
  }

  rowCtx(t, r, alias) {
    return { srcs: [{ alias, table: t, row: r }] };
  }

  lookup(ctx, e, clause) {
    if (ctx) {
      if (ctx.aliases && !e.table && ctx.aliases.has(e.name.toLowerCase())) return ctx.aliases.get(e.name.toLowerCase());
      for (const s of ctx.srcs) {
        if (e.table && s.alias.toLowerCase() !== e.table.toLowerCase() && s.table.name.toLowerCase() !== e.table.toLowerCase()) continue;
        const c = s.table.cols.find((x) => x.name.toLowerCase() === e.name.toLowerCase());
        if (c) return s.row ? this.outVal(c, s.row[c.name]) : null;
      }
    }
    const full = e.table ? `${e.table}.${e.name}` : e.name;
    throw new SqlError(`Column not found: 1054 Unknown column '${full}' in '${clause || 'field list'}'`, '42S22', 1054);
  }

  evalExpr(e, ctx, clause, group) {
    const ev = (x) => this.evalExpr(x, ctx, clause, group);
    switch (e.k) {
      case 'lit': return e.v;
      case 'col': return this.lookup(ctx, e, clause);
      case 'star': return 1;
      case 'neg': { const v = ev(e.e); return v === null ? null : -num(v); }
      case 'arith': {
        const a = ev(e.l);
        const b = ev(e.r);
        if (a === null || b === null) return null;
        const x = num(a);
        const y = num(b);
        switch (e.op) {
          case '+': return x + y;
          case '-': return x - y;
          case '*': return x * y;
          case '/': return y === 0 ? null : x / y;
          case 'div': return y === 0 ? null : Math.trunc(x / y);
          case '%': return y === 0 ? null : x % y;
        }
        return null;
      }
      case 'cmp': {
        const c = cmp(ev(e.l), ev(e.r));
        if (c === null) return null;
        switch (e.op) {
          case '=': return c === 0 ? 1 : 0;
          case '<>': case '!=': return c !== 0 ? 1 : 0;
          case '<': return c < 0 ? 1 : 0;
          case '>': return c > 0 ? 1 : 0;
          case '<=': return c <= 0 ? 1 : 0;
          case '>=': return c >= 0 ? 1 : 0;
        }
        return null;
      }
      case 'and': { const a = ev(e.l); if (a !== null && !truthy(a)) return 0; const b = ev(e.r); if (b !== null && !truthy(b)) return 0; return a === null || b === null ? null : 1; }
      case 'or': { const a = ev(e.l); if (truthy(a)) return 1; const b = ev(e.r); if (truthy(b)) return 1; return a === null || b === null ? null : 0; }
      case 'not': { const v = ev(e.e); return v === null ? null : truthy(v) ? 0 : 1; }
      case 'isnull': { const v = plain(ev(e.e)); return (v === null) !== e.neg ? 1 : 0; }
      case 'like': {
        const v = ev(e.l);
        const p = ev(e.r);
        if (v === null || p === null) return null;
        return likeToRegex(String(plain(p))).test(String(plain(v))) !== e.neg ? 1 : 0;
      }
      case 'in': {
        const v = ev(e.e);
        if (v === null) return null;
        const hit = e.list.some((x) => cmp(v, ev(x)) === 0);
        return hit !== e.neg ? 1 : 0;
      }
      case 'insub': {
        const v = ev(e.e);
        const r = this.select(e.sub, ctx);
        const hit = r.rows.some((row) => cmp(v, row[0]) === 0);
        return hit !== e.neg ? 1 : 0;
      }
      case 'subq': { const r = this.select(e.sub, ctx); return r.rows.length ? r.rows[0][0] : null; }
      case 'between': {
        const v = ev(e.e);
        const r = cmp(v, ev(e.lo)) >= 0 && cmp(v, ev(e.hi)) <= 0;
        return r !== e.neg ? 1 : 0;
      }
      case 'case': {
        const base = e.base ? ev(e.base) : undefined;
        for (const w of e.whens) {
          if (e.base ? cmp(base, ev(w.c)) === 0 : truthy(ev(w.c))) return ev(w.v);
        }
        return e.els ? ev(e.els) : null;
      }
      case 'fn': return this.callFn(e, ctx, clause, group);
    }
    throw syntaxErr('');
  }

  callFn(e, ctx, clause, group) {
    if (e.agg) {
      if (!group) throw new SqlError('General error: 1111 Invalid use of group function', 'HY000', 1111);
      const vals = [];
      for (const g of group) {
        if (e.args[0]?.k === 'star') { vals.push(1); continue; }
        const v = plain(this.evalExpr(e.args[0], g, clause));
        if (v !== null) vals.push(v);
      }
      let list = vals;
      if (e.distinct) list = [...new Map(vals.map((v) => [String(v).toLowerCase(), v])).values()];
      switch (e.name) {
        case 'count': return list.length;
        case 'sum': return list.length ? list.reduce((a, b) => a + num(b), 0) : null;
        case 'avg': return list.length ? { f: list.reduce((a, b) => a + num(b), 0) / list.length } : null;
        case 'min': return list.length ? list.reduce((a, b) => (cmp(a, b) <= 0 ? a : b)) : null;
        case 'max': return list.length ? list.reduce((a, b) => (cmp(a, b) >= 0 ? a : b)) : null;
        case 'group_concat': return list.length ? list.join(',') : null;
      }
    }
    const a = e.args.map((x) => plain(this.evalExpr(x, ctx, clause, group)));
    const d = new Date();
    switch (e.name) {
      case 'upper': case 'ucase': return a[0] === null ? null : String(a[0]).toUpperCase();
      case 'lower': case 'lcase': return a[0] === null ? null : String(a[0]).toLowerCase();
      case 'length': return a[0] === null ? null : new TextEncoder().encode(String(a[0])).length;
      case 'char_length': return a[0] === null ? null : [...String(a[0])].length;
      case 'concat': return a.some((x) => x === null) ? null : a.join('');
      case 'concat_ws': return a.slice(1).filter((x) => x !== null).join(a[0]);
      case 'round': return a[0] === null ? null : Number(Number(a[0]).toFixed(a[1] || 0));
      case 'floor': return Math.floor(a[0]);
      case 'ceil': case 'ceiling': return Math.ceil(a[0]);
      case 'abs': return Math.abs(a[0]);
      case 'rand': return { f: Math.random() };
      case 'coalesce': return a.find((x) => x !== null) ?? null;
      case 'ifnull': return a[0] ?? a[1];
      case 'if': return truthy(a[0]) ? a[1] : a[2];
      case 'now': case 'current_timestamp': case 'sysdate': return nowStr();
      case 'curdate': case 'current_date': return nowStr().slice(0, 10);
      case 'year': return a[0] === null ? null : parseInt(String(a[0]).slice(0, 4), 10);
      case 'month': return a[0] === null ? null : parseInt(String(a[0]).slice(5, 7), 10);
      case 'day': return a[0] === null ? null : parseInt(String(a[0]).slice(8, 10), 10);
      case 'substring': case 'substr': { const s = String(a[0]); const st = a[1] > 0 ? a[1] - 1 : s.length + a[1]; return a.length > 2 ? s.substr(st, a[2]) : s.substr(st); }
      case 'trim': return String(a[0]).trim();
      case 'last_insert_id': return this.lastId;
      case 'database': return this.name;
      case 'version': return '8.0.36-symulator';
      case 'md5': case 'sha1': case 'sha2': return 'hash(' + a[0] + ')';
      default:
        void d;
        throw new SqlError(`Syntax error or access violation: 1305 FUNCTION ${this.name}.${e.name} does not exist`, '42000', 1305);
    }
  }

  select(q, outer) {
    // 1. źródła danych
    let ctxs;
    if (!q.from) ctxs = [{ srcs: [] }];
    else {
      const t = this.table(q.from.name);
      ctxs = t.rows.map((r) => ({ srcs: [{ alias: q.from.alias, table: t, row: r }] }));
      for (const j of q.joins) {
        const jt = this.table(j.name);
        const out = [];
        if (j.type === 'right') {
          for (const r of jt.rows) {
            let hit = false;
            for (const c of ctxs) {
              const nc = { srcs: [...c.srcs, { alias: j.alias, table: jt, row: r }] };
              if (!j.on || truthy(this.evalExpr(j.on, nc, 'on clause'))) { out.push(nc); hit = true; }
            }
            if (!hit) out.push({ srcs: [...ctxs[0]?.srcs.map((s) => ({ ...s, row: null })) || [], { alias: j.alias, table: jt, row: r }] });
          }
        } else {
          for (const c of ctxs) {
            let hit = false;
            for (const r of jt.rows) {
              const nc = { srcs: [...c.srcs, { alias: j.alias, table: jt, row: r }] };
              if (!j.on || truthy(this.evalExpr(j.on, nc, 'on clause'))) { out.push(nc); hit = true; }
            }
            if (!hit && j.type === 'left') out.push({ srcs: [...c.srcs, { alias: j.alias, table: jt, row: null }] });
          }
        }
        ctxs = out;
      }
    }
    if (outer) for (const c of ctxs) c.srcs.push(...outer.srcs);
    // 2. WHERE
    if (q.where) ctxs = ctxs.filter((c) => truthy(this.evalExpr(q.where, c, 'where clause')));
    // 3. kolumny wynikowe
    const columns = [];
    const colExprs = [];
    for (const it of q.items) {
      if (it.e.k === 'star') {
        const srcs = q.from ? [{ alias: q.from.alias, name: q.from.name }, ...q.joins.map((j) => ({ alias: j.alias, name: j.name }))] : [];
        for (const s of srcs) {
          if (it.e.table && s.alias.toLowerCase() !== it.e.table.toLowerCase()) continue;
          const t = this.table(s.name);
          for (const c of t.cols) { columns.push(c.name); colExprs.push({ k: 'col', table: s.alias, name: c.name }); }
        }
        if (!srcs.length) throw new SqlError('General error: 1096 No tables used', 'HY000', 1096);
      } else {
        columns.push(it.alias || it.text);
        colExprs.push(it.e);
      }
    }
    const hasAgg = (e) => e && (e.k === 'fn' && e.agg ? true : Object.values(e).some((v) => (v && typeof v === 'object' ? (Array.isArray(v) ? v.some(hasAgg) : hasAgg(v)) : false)));
    const grouped = q.group.length > 0 || colExprs.some(hasAgg) || (q.having && hasAgg(q.having));
    let units;
    if (grouped) {
      const groups = new Map();
      for (const c of ctxs) {
        const key = JSON.stringify(q.group.map((g) => plain(this.evalExpr(g, c, 'group statement'))));
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(c);
      }
      if (!groups.size && !q.group.length) groups.set('[]', []);
      units = [...groups.values()].map((g) => ({ ctx: g[0] || { srcs: [] }, group: g }));
    } else units = ctxs.map((c) => ({ ctx: c, group: null }));
    let rows = units.map((u) => {
      const vals = colExprs.map((e) => this.evalExpr(e, u.ctx, 'field list', u.group));
      return { vals, u };
    });
    const aliasCtx = (r) => {
      const m = new Map();
      columns.forEach((c, i) => m.set(c.toLowerCase(), r.vals[i]));
      return { ...r.u.ctx, aliases: m };
    };
    if (q.having) rows = rows.filter((r) => truthy(this.evalExpr(q.having, aliasCtx(r), 'having clause', r.u.group)));
    if (q.distinct) {
      const seen = new Set();
      rows = rows.filter((r) => { const k = JSON.stringify(r.vals); if (seen.has(k)) return false; seen.add(k); return true; });
    }
    if (q.order.length) {
      const keyed = rows.map((r) => ({
        r,
        keys: q.order.map((o) => (o.e.k === 'lit' && typeof o.e.v === 'number' ? r.vals[o.e.v - 1] : this.evalExpr(o.e, aliasCtx(r), 'order clause', r.u.group))),
      }));
      keyed.sort((a, b) => {
        for (let i = 0; i < q.order.length; i++) {
          const x = plain(a.keys[i]);
          const y = plain(b.keys[i]);
          let c;
          if (x === null && y === null) c = 0;
          else if (x === null) c = -1;
          else if (y === null) c = 1;
          else c = cmp(x, y);
          if (c) return c * q.order[i].dir;
        }
        return 0;
      });
      rows = keyed.map((k) => k.r);
    }
    if (q.limit !== null) {
      const off = num(this.evalExpr(q.offset || { k: 'lit', v: 0 }, null));
      const lim = num(this.evalExpr(q.limit, null));
      rows = rows.slice(off, off + lim);
    }
    return { columns, rows: rows.map((r) => r.vals) };
  }
}

function truthy(v) {
  v = plain(v);
  if (v === null || v === undefined) return false;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return parseFloat(v) !== 0 && !Number.isNaN(parseFloat(v)) ? true : false;
  return !!v;
}

function normParams(p) {
  if (!p) return { list: [], named: {} };
  return { list: p.list || [], named: p.named || {} };
}

export function splitStatements(sql) {
  const out = [];
  let cur = '';
  let q = null;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i];
    if (q) {
      cur += c;
      if (c === '\\') { cur += sql[++i] || ''; continue; }
      if (c === q) q = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { q = c; cur += c; continue; }
    if (c === '-' && sql[i + 1] === '-') { while (i < sql.length && sql[i] !== '\n') i++; continue; }
    if (c === ';') { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
