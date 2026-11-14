// Klasy wbudowane: hierarchia wyjątków (w PHP), PDO / PDOStatement / mysqli (natywnie w JS).
import { PArr, PObj, PFloat, Cell, F, toInt, toBool } from './values.js';
import { SqlError, countPlaceholders } from './sql.js';

export const PRELUDE = `<?php
interface Traversable {}
interface Iterator extends Traversable {}
interface IteratorAggregate extends Traversable {}
interface ArrayAccess {}
interface Countable {}
interface Stringable {}
interface JsonSerializable {}
interface Throwable extends Stringable {}
class stdClass {}
final class Closure {}
class Exception implements Throwable {
    protected $message = '';
    protected $code = 0;
    protected string $file = '';
    protected int $line = 0;
    protected $previous = null;
    public function __construct($message = '', $code = 0, $previous = null) {
        $this->message = $message; $this->code = $code; $this->previous = $previous;
    }
    public function getMessage() { return $this->message; }
    public function getCode() { return $this->code; }
    public function getPrevious() { return $this->previous; }
    public function getFile() { return $this->file; }
    public function getLine() { return $this->line; }
    public function getTrace() { return []; }
    public function getTraceAsString() { return '#0 {main}'; }
    public function __toString() { return get_class($this) . ': ' . $this->message . ' in ' . $this->file . ':' . $this->line . "\\nStack trace:\\n#0 {main}"; }
}
class Error implements Throwable {
    protected $message = '';
    protected $code = 0;
    protected string $file = '';
    protected int $line = 0;
    protected $previous = null;
    public function __construct($message = '', $code = 0, $previous = null) {
        $this->message = $message; $this->code = $code; $this->previous = $previous;
    }
    public function getMessage() { return $this->message; }
    public function getCode() { return $this->code; }
    public function getPrevious() { return $this->previous; }
    public function getFile() { return $this->file; }
    public function getLine() { return $this->line; }
    public function getTrace() { return []; }
    public function getTraceAsString() { return '#0 {main}'; }
    public function __toString() { return get_class($this) . ': ' . $this->message . ' in ' . $this->file . ':' . $this->line . "\\nStack trace:\\n#0 {main}"; }
}
class ErrorException extends Exception {}
class TypeError extends Error {}
class ValueError extends Error {}
class ArithmeticError extends Error {}
class DivisionByZeroError extends ArithmeticError {}
class ArgumentCountError extends TypeError {}
class UnhandledMatchError extends Error {}
class LogicException extends Exception {}
class BadFunctionCallException extends LogicException {}
class BadMethodCallException extends BadFunctionCallException {}
class DomainException extends LogicException {}
class InvalidArgumentException extends LogicException {}
class LengthException extends LogicException {}
class OutOfRangeException extends LogicException {}
class RuntimeException extends Exception {}
class OutOfBoundsException extends RuntimeException {}
class OverflowException extends RuntimeException {}
class RangeException extends RuntimeException {}
class UnderflowException extends RuntimeException {}
class UnexpectedValueException extends RuntimeException {}
class JsonException extends Exception {}
class PDOException extends RuntimeException { public $errorInfo = null; }
class mysqli_sql_exception extends RuntimeException { protected $sqlstate = '00000'; public function getSqlState() { return $this->sqlstate; } }
class ArrayIterator implements Iterator, Countable {
    private $__a;
    private $__k = [];
    private $__i = 0;
    public function __construct($array = []) { $this->__a = $array; $this->__k = array_keys($array); }
    public function current(): mixed { return $this->__a[$this->__k[$this->__i]]; }
    public function key(): mixed { return $this->__k[$this->__i]; }
    public function next(): void { $this->__i++; }
    public function rewind(): void { $this->__i = 0; $this->__k = array_keys($this->__a); }
    public function valid(): bool { return $this->__i < count($this->__k); }
    public function count(): int { return count($this->__a); }
}
`;

const val = (a) => (a instanceof Cell ? a.v : a);

// PHP → wartość SQL
function toSql(v) {
  v = val(v);
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v instanceof PFloat) return v.v;
  if (typeof v === 'number' || typeof v === 'string') return v;
  return String(v);
}
// SQL → wartość PHP
function fromSql(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'object' && 'f' in v) return F(v.f);
  if (typeof v === 'number') return Number.isInteger(v) ? v : F(v);
  return v;
}

const FETCH = { LAZY: 1, ASSOC: 2, NUM: 3, BOTH: 4, OBJ: 5, BOUND: 6, COLUMN: 7, CLASS: 8, INTO: 9, FUNC: 10, GROUP: 65536, UNIQUE: 196608, KEY_PAIR: 12 };

export function installNativeClasses(I) {
  const define = (name, { parent, methods = {}, consts = {}, props = [], iterate, interfaces = [] }) => {
    const cls = {
      name, kind: 'class', decl: null, parent: parent ? I.getClass(parent) : null, abstract: false, final: false,
      interfaces: interfaces.map((i) => I.getClass(i, false)).filter(Boolean),
      consts: new Map(Object.entries(consts)), constExprs: new Map(), staticProps: new Map(),
      props: props.map((p) => ({ name: p, def: null, visibility: 'public', cls: null })), methods: new Map(), builtin: true, iterate,
    };
    for (const p of cls.props) p.cls = cls;
    for (const [mname, spec] of Object.entries(methods)) {
      const fn = typeof spec === 'function' ? spec : spec.fn;
      cls.methods.set(mname.toLowerCase(), {
        name: mname, params: (spec.params || []).map((p) => (typeof p === 'string' ? { name: p } : p)),
        native: (interp, self, args) => fn(self, args), static: !!spec.static, visibility: 'public', cls, statics: new Map(),
      });
    }
    I.classes.set(name.toLowerCase(), cls);
    return cls;
  };

  // ---------------- PDO ----------------
  const pdoThrow = (pdo, err) => {
    const mode = pdo.internal.attrs[3] ?? 2;
    pdo.internal.errorInfo = [err.sqlState || 'HY000', err.code || 0, err.rawMessage || err.message];
    if (mode === 2) {
      const ex = I.instantiate(I.getClass('PDOException'), [err.message]);
      ex.props.set('code', err.sqlState || 'HY000');
      ex.props.set('errorInfo', PArr.from(pdo.internal.errorInfo));
      I.throwObj(ex);
    }
    if (mode === 1) I.warn(`PDO::query(): ${err.message}`);
    return false;
  };

  const rowToPhp = (cols, row, mode, stmt) => {
    if (mode === FETCH.NUM) return PArr.from(row.map(fromSql));
    if (mode === FETCH.OBJ) {
      const o = new PObj(I.getClass('stdClass'));
      cols.forEach((c, i) => o.props.set(c, fromSql(row[i])));
      return o;
    }
    if (mode === FETCH.CLASS && stmt && stmt.internal.fetchClass) {
      const o = new PObj(stmt.internal.fetchClass);
      cols.forEach((c, i) => o.props.set(c, fromSql(row[i])));
      return o;
    }
    const a = new PArr();
    cols.forEach((c, i) => {
      a.set(c, fromSql(row[i]));
      if (mode === FETCH.BOTH) a.set(i, fromSql(row[i]));
    });
    return a;
  };

  const runStmt = (stmt, extra) => {
    const st = stmt.internal;
    const pdo = st.pdo;
    const list = [];
    const named = {};
    const merge = (k, v) => {
      if (typeof k === 'number') list[k - 1] = toSql(v);
      else named[String(k).replace(/^:/, '')] = toSql(v);
    };
    for (const [k, v] of st.bound) merge(k, v instanceof Cell ? v.v : v);
    if (extra instanceof PArr) {
      if (extra.isList()) extra.values().forEach((v, i) => { list[i] = toSql(v); });
      else for (const [k, v] of extra.m) merge(typeof k === 'number' ? k + 1 : k, v);
    }
    try {
      const ph = countPlaceholders(st.sql);
      if (ph.positional && (list.length !== ph.positional || list.includes(undefined))) {
        throw new SqlError('Invalid parameter number: number of bound variables does not match number of tokens', 'HY093', 0);
      }
      for (const n of ph.named) if (!(n in named)) throw new SqlError('Invalid parameter number: parameter was not defined', 'HY093', 0);
      const r = pdo.internal.db.exec(st.sql, { list, named });
      st.columns = r.columns || [];
      st.rows = r.rows || null;
      st.pos = 0;
      st.affected = r.rows ? r.rows.length : r.affected || 0;
      if (r.insertId) pdo.internal.lastId = r.insertId;
      pdo.internal.errorInfo = ['00000', null, null];
      return true;
    } catch (e) {
      if (e instanceof SqlError) return pdoThrow(pdo, e);
      throw e;
    }
  };

  const newStmt = (pdo, sql) => {
    const s = new PObj(I.getClass('PDOStatement'));
    s.props.set('queryString', sql);
    s.internal = { pdo, sql, rows: null, pos: 0, columns: [], bound: new Map(), affected: 0, mode: null, fetchClass: null };
    return s;
  };

  const defMode = (stmt, m) => {
    m = val(m);
    if (m !== undefined && m !== null) return toInt(m);
    return stmt.internal.mode ?? stmt.internal.pdo.internal.attrs[19] ?? FETCH.BOTH;
  };

  define('PDO', {
    consts: {
      FETCH_LAZY: 1, FETCH_ASSOC: 2, FETCH_NUM: 3, FETCH_BOTH: 4, FETCH_OBJ: 5, FETCH_BOUND: 6, FETCH_COLUMN: 7, FETCH_CLASS: 8,
      FETCH_KEY_PAIR: 12, FETCH_GROUP: 65536, FETCH_UNIQUE: 196608, FETCH_PROPS_LATE: 1048576,
      ATTR_ERRMODE: 3, ERRMODE_SILENT: 0, ERRMODE_WARNING: 1, ERRMODE_EXCEPTION: 2, ATTR_DEFAULT_FETCH_MODE: 19,
      ATTR_EMULATE_PREPARES: 20, ATTR_PERSISTENT: 12, ATTR_CASE: 8, ATTR_DRIVER_NAME: 16, ATTR_SERVER_VERSION: 4,
      PARAM_NULL: 0, PARAM_INT: 1, PARAM_STR: 2, PARAM_LOB: 3, PARAM_BOOL: 5, MYSQL_ATTR_INIT_COMMAND: 1002,
    },
    methods: {
      __construct: {
        params: ['dsn', 'username', 'password', 'options'],
        fn: (self, args) => {
          const dsn = I.toStr(val(args[0]) ?? '');
          const m = dsn.match(/^(mysql|sqlite|pgsql):/i);
          self.internal = { db: I.env.db, attrs: { 3: 2, 19: FETCH.BOTH }, lastId: 0, errorInfo: ['00000', null, null], tx: null, driver: m ? m[1].toLowerCase() : null };
          if (!m) {
            const ex = I.instantiate(I.getClass('PDOException'), [dsn.includes(':') ? 'could not find driver' : 'invalid data source name']);
            I.throwObj(ex);
          }
          const dbn = dsn.match(/dbname=([^;]+)/i);
          if (dbn && I.env.db && I.env.db.name && I.env.dbStrict && dbn[1] !== I.env.db.name) {
            const ex = I.instantiate(I.getClass('PDOException'), [`SQLSTATE[HY000] [1049] Unknown database '${dbn[1]}'`]);
            I.throwObj(ex);
          }
          const opts = val(args[3]);
          if (opts instanceof PArr) for (const [k, v] of opts.m) self.internal.attrs[k] = toInt(v);
        },
      },
      prepare: { params: ['query', 'options'], fn: (self, args) => newStmt(self, I.toStr(val(args[0]))) },
      query: {
        params: ['query', 'fetchMode'],
        fn: (self, args) => {
          const s = newStmt(self, I.toStr(val(args[0])));
          if (args[1] !== undefined) s.internal.mode = toInt(val(args[1]));
          return runStmt(s) === false ? false : s;
        },
      },
      exec: {
        params: ['statement'],
        fn: (self, args) => {
          const s = newStmt(self, I.toStr(val(args[0])));
          return runStmt(s) === false ? false : s.internal.affected;
        },
      },
      lastInsertId: (self) => String(self.internal.lastId),
      quote: (self, args) => `'${I.toStr(val(args[0])).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`,
      setAttribute: (self, args) => { self.internal.attrs[toInt(val(args[0]))] = toInt(val(args[1])); return true; },
      getAttribute: (self, args) => {
        const a = toInt(val(args[0]));
        if (a === 16) return self.internal.driver;
        if (a === 4) return '8.0.36';
        return self.internal.attrs[a] ?? null;
      },
      beginTransaction: (self) => {
        if (self.internal.tx) { const e = new SqlError('There is already an active transaction', 'HY000', 0); return pdoThrow(self, e); }
        self.internal.tx = self.internal.db.clone();
        return true;
      },
      commit: (self) => { self.internal.tx = null; return true; },
      rollBack: (self) => {
        if (!self.internal.tx) return pdoThrow(self, new SqlError('There is no active transaction', 'HY000', 0));
        const snap = self.internal.tx;
        self.internal.db.tables = snap.tables;
        self.internal.db.lastId = snap.lastId;
        self.internal.tx = null;
        return true;
      },
      inTransaction: (self) => !!self.internal.tx,
      errorInfo: (self) => PArr.from(self.internal.errorInfo),
      errorCode: (self) => self.internal.errorInfo[0],
    },
  });

  define('PDOStatement', {
    props: ['queryString'],
    interfaces: ['IteratorAggregate'],
    iterate: function* (self) {
      const st = self.internal;
      if (!st.rows) return;
      const mode = defMode(self);
      let i = 0;
      while (st.pos < st.rows.length) yield [i++, rowToPhp(st.columns, st.rows[st.pos++], mode, self)];
    },
    methods: {
      execute: { params: ['params'], fn: (self, args) => runStmt(self, val(args[0])) },
      bindValue: { params: ['param', 'value', 'type'], fn: (self, args) => { self.internal.bound.set(val(args[0]), val(args[1])); return true; } },
      bindParam: { params: ['param', { name: 'var', byRef: true }, 'type'], fn: (self, args) => { self.internal.bound.set(val(args[0]), args[1] instanceof Cell ? args[1] : new Cell(args[1])); return true; } },
      fetch: {
        params: ['mode'],
        fn: (self, args) => {
          const st = self.internal;
          if (!st.rows || st.pos >= st.rows.length) return false;
          return rowToPhp(st.columns, st.rows[st.pos++], defMode(self, args[0]), self);
        },
      },
      fetchAll: {
        params: ['mode', 'arg'],
        fn: (self, args) => {
          const st = self.internal;
          const out = new PArr();
          if (!st.rows) return out;
          const mode = defMode(self, args[0]);
          if (mode === FETCH.CLASS && args[1] !== undefined) st.fetchClass = I.getClass(I.toStr(val(args[1])));
          while (st.pos < st.rows.length) {
            const row = st.rows[st.pos++];
            if (mode === FETCH.COLUMN) out.push(fromSql(row[toInt(val(args[1]) ?? 0)]));
            else if (mode === FETCH.KEY_PAIR) out.set(fromSql(row[0]), fromSql(row[1]));
            else out.push(rowToPhp(st.columns, row, mode, self));
          }
          return out;
        },
      },
      fetchColumn: {
        params: ['column'],
        fn: (self, args) => {
          const st = self.internal;
          if (!st.rows || st.pos >= st.rows.length) return false;
          return fromSql(st.rows[st.pos++][toInt(val(args[0]) ?? 0)]);
        },
      },
      fetchObject: (self) => {
        const st = self.internal;
        if (!st.rows || st.pos >= st.rows.length) return false;
        return rowToPhp(st.columns, st.rows[st.pos++], FETCH.OBJ, self);
      },
      setFetchMode: (self, args) => {
        self.internal.mode = toInt(val(args[0]));
        if (self.internal.mode === FETCH.CLASS && args[1] !== undefined) self.internal.fetchClass = I.getClass(I.toStr(val(args[1])));
        return true;
      },
      rowCount: (self) => self.internal.affected,
      columnCount: (self) => self.internal.columns.length,
      closeCursor: (self) => { self.internal.rows = null; return true; },
      errorInfo: (self) => PArr.from(self.internal.pdo.internal.errorInfo),
      errorCode: (self) => self.internal.pdo.internal.errorInfo[0],
      debugDumpParams: (self) => { I.echo(`SQL: [${self.internal.sql.length}] ${self.internal.sql}\nParams:  ${self.internal.bound.size}\n`); return null; },
    },
  });

  // ---------------- mysqli (obiektowo i proceduralnie) ----------------
  const mysqliThrow = (conn, e) => {
    const m = (e.rawMessage || e.message).match(/(\d{4}) (.*)$/);
    const code = m ? Number(m[1]) : 1064;
    const msg = m ? m[2] : e.message;
    conn.internal.error = msg;
    conn.internal.errno = code;
    conn.props.set('error', msg);
    conn.props.set('errno', code);
    if (conn.internal.report) {
      const ex = I.instantiate(I.getClass('mysqli_sql_exception'), [msg, code]);
      I.throwObj(ex);
    }
    return false;
  };

  const newResult = (columns, rows) => {
    const r = new PObj(I.getClass('mysqli_result'));
    r.internal = { columns, rows, pos: 0 };
    r.props.set('num_rows', rows.length);
    r.props.set('field_count', columns.length);
    return r;
  };

  const mysqliQuery = (conn, sql, params) => {
    try {
      const r = conn.internal.db.exec(sql, params);
      conn.internal.error = '';
      conn.internal.errno = 0;
      conn.props.set('error', '');
      conn.props.set('errno', 0);
      if (r.rows) {
        conn.props.set('affected_rows', r.rows.length);
        return newResult(r.columns, r.rows);
      }
      conn.internal.affected = r.affected || 0;
      conn.props.set('affected_rows', r.affected || 0);
      if (r.insertId) { conn.internal.insertId = r.insertId; conn.props.set('insert_id', r.insertId); }
      return true;
    } catch (e) {
      if (e instanceof SqlError) return mysqliThrow(conn, e);
      throw e;
    }
  };

  const MYSQLI = { ASSOC: 1, NUM: 2, BOTH: 3 };
  const fetchRow = (res, mode) => {
    const st = res.internal;
    if (st.pos >= st.rows.length) return null;
    const row = st.rows[st.pos++];
    if (mode === 'obj') {
      const o = new PObj(I.getClass('stdClass'));
      st.columns.forEach((c, i) => o.props.set(c, fromSql(row[i])));
      return o;
    }
    const a = new PArr();
    st.columns.forEach((c, i) => {
      if (mode === MYSQLI.NUM) a.set(i, fromSql(row[i]));
      else {
        a.set(c, fromSql(row[i]));
        if (mode === MYSQLI.BOTH) a.set(i, fromSql(row[i]));
      }
    });
    if (mode === MYSQLI.NUM) return a;
    return a;
  };

  const escape = (s) => I.toStr(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\0/g, '\\0');

  const connect = (self, args) => {
    self.internal = { db: I.env.db, error: '', errno: 0, affected: 0, insertId: 0, report: true };
    self.props.set('connect_error', null);
    self.props.set('connect_errno', 0);
    self.props.set('error', '');
    self.props.set('errno', 0);
    self.props.set('affected_rows', 0);
    self.props.set('insert_id', 0);
    void args;
  };

  const stmtExecute = (stmt) => {
    const st = stmt.internal;
    const list = st.params.map((c) => toSql(c instanceof Cell ? c.v : c));
    const r = mysqliQuery(st.conn, st.sql, { list, named: {} });
    st.result = r instanceof PObj ? r : null;
    stmt.props.set('affected_rows', st.conn.internal.affected);
    stmt.props.set('insert_id', st.conn.internal.insertId);
    return r !== false;
  };

  define('mysqli', {
    props: ['connect_error', 'connect_errno', 'error', 'errno', 'affected_rows', 'insert_id'],
    methods: {
      __construct: { params: ['hostname', 'username', 'password', 'database', 'port'], fn: connect },
      query: { params: ['query'], fn: (self, args) => mysqliQuery(self, I.toStr(val(args[0]))) },
      prepare: {
        params: ['query'],
        fn: (self, args) => {
          const s = new PObj(I.getClass('mysqli_stmt'));
          s.internal = { conn: self, sql: I.toStr(val(args[0])), params: [], result: null };
          return s;
        },
      },
      real_escape_string: { params: ['string'], fn: (self, args) => escape(val(args[0])) },
      escape_string: { params: ['string'], fn: (self, args) => escape(val(args[0])) },
      set_charset: () => true,
      select_db: () => true,
      close: () => true,
    },
  });

  define('mysqli_stmt', {
    props: ['affected_rows', 'insert_id'],
    methods: {
      bind_param: {
        params: ['types', { name: 'vars', byRef: true, variadic: true }],
        fn: (self, args) => { self.internal.params = args.slice(1); return true; },
      },
      execute: { params: ['params'], fn: (self, args) => { if (val(args[0]) instanceof PArr) self.internal.params = val(args[0]).values(); return stmtExecute(self); } },
      get_result: (self) => self.internal.result || false,
      close: () => true,
    },
  });

  define('mysqli_result', {
    props: ['num_rows', 'field_count'],
    iterate: function* (self) {
      let i = 0;
      for (;;) {
        const r = fetchRow(self, MYSQLI.ASSOC);
        if (!r) return;
        yield [i++, r];
      }
    },
    methods: {
      fetch_assoc: (self) => fetchRow(self, MYSQLI.ASSOC),
      fetch_row: (self) => fetchRow(self, MYSQLI.NUM),
      fetch_array: { params: ['mode'], fn: (self, args) => fetchRow(self, toInt(val(args[0]) ?? 3)) },
      fetch_object: (self) => fetchRow(self, 'obj'),
      fetch_all: {
        params: ['mode'],
        fn: (self, args) => {
          const out = new PArr();
          const mode = toInt(val(args[0]) ?? 2);
          for (;;) { const r = fetchRow(self, mode); if (!r) break; out.push(r); }
          return out;
        },
      },
      free: () => null,
      close: () => null,
    },
  });

  // funkcje proceduralne mysqli_*
  const B = I.builtins;
  const reqConn = (c, fn) => {
    if (!(c instanceof PObj) || c.cls.name !== 'mysqli') I.throwError('TypeError', `${fn}(): Argument #1 ($mysql) must be of type mysqli, ${c === false ? 'bool' : c === null ? 'null' : typeof c} given`);
    return c;
  };
  const reqRes = (r, fn) => {
    if (!(r instanceof PObj) || r.cls.name !== 'mysqli_result') I.throwError('TypeError', `${fn}(): Argument #1 ($result) must be of type mysqli_result, ${r === true ? 'bool' : r === false ? 'bool' : r === null ? 'null' : 'mixed'} given`);
    return r;
  };
  B.mysqli_connect = (args) => {
    const c = new PObj(I.getClass('mysqli'));
    connect(c, args);
    return c;
  };
  B.mysqli_query = (args) => mysqliQuery(reqConn(args[0], 'mysqli_query'), I.toStr(args[1]));
  B.mysqli_fetch_assoc = (args) => fetchRow(reqRes(args[0], 'mysqli_fetch_assoc'), MYSQLI.ASSOC);
  B.mysqli_fetch_row = (args) => fetchRow(reqRes(args[0], 'mysqli_fetch_row'), MYSQLI.NUM);
  B.mysqli_fetch_array = (args) => fetchRow(reqRes(args[0], 'mysqli_fetch_array'), toInt(args[1] ?? 3));
  B.mysqli_fetch_object = (args) => fetchRow(reqRes(args[0], 'mysqli_fetch_object'), 'obj');
  B.mysqli_fetch_all = (args) => {
    const r = reqRes(args[0], 'mysqli_fetch_all');
    const out = new PArr();
    const mode = toInt(args[1] ?? 2);
    for (;;) { const x = fetchRow(r, mode); if (!x) break; out.push(x); }
    return out;
  };
  B.mysqli_num_rows = (args) => reqRes(args[0], 'mysqli_num_rows').internal.rows.length;
  B.mysqli_num_fields = (args) => reqRes(args[0], 'mysqli_num_fields').internal.columns.length;
  B.mysqli_affected_rows = (args) => reqConn(args[0], 'mysqli_affected_rows').internal.affected;
  B.mysqli_insert_id = (args) => reqConn(args[0], 'mysqli_insert_id').internal.insertId;
  B.mysqli_real_escape_string = (args) => escape(args[1]);
  B.mysqli_escape_string = B.mysqli_real_escape_string;
  B.mysqli_error = (args) => reqConn(args[0], 'mysqli_error').internal.error;
  B.mysqli_errno = (args) => reqConn(args[0], 'mysqli_errno').internal.errno;
  B.mysqli_connect_error = () => null;
  B.mysqli_connect_errno = () => 0;
  B.mysqli_close = () => true;
  B.mysqli_set_charset = () => true;
  B.mysqli_select_db = () => true;
  B.mysqli_free_result = () => null;
  B.mysqli_report = () => true;
  B.mysqli_prepare = (args) => {
    const s = new PObj(I.getClass('mysqli_stmt'));
    s.internal = { conn: reqConn(args[0], 'mysqli_prepare'), sql: I.toStr(args[1]), params: [], result: null };
    return s;
  };
  B.mysqli_stmt_bind_param = (args) => { args[0].internal.params = args.slice(2); return true; };
  B.mysqli_stmt_execute = (args) => stmtExecute(args[0]);
  B.mysqli_stmt_get_result = (args) => args[0].internal.result || false;
  B.mysqli_stmt_close = () => true;
  B.mysqli_stmt_affected_rows = (args) => args[0].internal.conn.internal.affected;

  // ArrayIterator — szybka iteracja
  const ai = I.classes.get('arrayiterator');
  if (ai) ai.iterate = function* (self) { const a = self.props.get('__a'); if (a instanceof PArr) yield* a.entries(); };
  void toBool;
}

class ThrowShim extends Error {
  constructor(obj) { super('PHP exception'); this.obj = obj; }
}
