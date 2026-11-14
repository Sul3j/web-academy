// Interpreter podzbioru PHP 8 działający w przeglądarce.
import { parse } from './parser.js';
import { PhpParseError } from './lexer.js';
import {
  PArr, PObj, PFloat, PRes, Cell, F, toBool, toJsNum, toInt, strToNum, looseEq, strictEq, compare,
  floatToStr, typeName, normKey, isNumericStr,
} from './values.js';
import { createBuiltins, BY_REF } from './builtins.js';
import { PRELUDE, installNativeClasses } from './classes.js';

export const DOC_ROOT = '/var/www/html';
const STEP_LIMIT = 3_000_000;
const MAX_DEPTH = 400;

export class PhpThrow extends Error {
  constructor(obj) {
    super('PHP exception');
    this.obj = obj;
  }
}
class PhpFatal extends Error {
  constructor(msg, line, kind = 'Fatal error') {
    super(msg);
    this.line = line;
    this.kind = kind;
  }
}
class ExitSignal extends Error {}

class Scope {
  constructor(parent = null) {
    this.vars = new Map();
    this.thisObj = null;
    this.cls = null;
    this.staticCls = null;
    this.fn = null;
    this.fnName = '';
    this.parent = parent;
  }
}

const LVAL_KINDS = new Set(['var', 'varvar', 'idx', 'prop', 'sprop']);

let parseCache = new Map();
function cachedParse(src) {
  let ast = parseCache.get(src);
  if (!ast) {
    ast = parse(src);
    if (parseCache.size > 200) parseCache = new Map();
    parseCache.set(src, ast);
  }
  return ast;
}

export class Interpreter {
  constructor(env) {
    this.env = env; // { vfs, request, cookies, sessions, db, mails, now }
    this.out = [];
    this.obStack = [];
    this.headers = [];
    this.status = 200;
    this.diag = [];
    this.functions = new Map();
    this.classes = new Map();
    this.constants = new Map();
    this.steps = 0;
    this.depth = 0;
    this.line = 0;
    this.file = 'index.php';
    this.silence = 0;
    this.errorLevel = 32767;
    this.included = new Set();
    this.cookieUpdates = [];
    this.session = { active: false, id: null, destroyed: false };
    this.shutdown = [];
    this.globals = new Scope();
    this.builtins = createBuiltins(this);
    this.loadPrelude();
    installNativeClasses(this);
  }

  loadPrelude() {
    const ast = cachedParse(PRELUDE);
    for (const s of ast) if (s.k === 'class') this.declareClass(s, true);
  }

  // ---------- wyjście i komunikaty ----------
  echo(s) {
    if (this.obStack.length) this.obStack[this.obStack.length - 1].push(s);
    else this.out.push(s);
  }
  displayPath() { return `${DOC_ROOT}/${this.file}`; }
  notice(level, msg) {
    this.diag.push({ level, msg, line: this.line, file: this.file });
    if (this.silence > 0 || this.errorLevel === 0) return;
    if (level === 'Deprecated' && !(this.errorLevel & 8192)) return;
    if (level === 'Warning' && !(this.errorLevel & 2)) return;
    if (level === 'Notice' && !(this.errorLevel & 8)) return;
    this.echo(`<br />\n<b>${level}</b>:  ${msg} in <b>${this.displayPath()}</b> on line <b>${this.line}</b><br />\n`);
  }
  warn(msg) { this.notice('Warning', msg); }
  fatal(msg) { throw new PhpFatal(msg, this.line); }

  throwObj(obj) {
    throw new PhpThrow(obj);
  }

  throwError(cls, msg) {
    const obj = this.instantiate(this.getClass(cls), [msg]);
    throw new PhpThrow(obj);
  }

  tick() {
    if (++this.steps > STEP_LIMIT) this.fatal('Maximum execution time of 30 seconds exceeded (prawdopodobnie nieskończona pętla)');
  }

  // ---------- uruchomienie skryptu ----------
  run(path) {
    this.file = path;
    const src = this.env.vfs.get(path);
    let exitCode = 0;
    try {
      if (src === undefined) {
        this.status = 404;
        this.echo(`<!doctype html><title>404 Not Found</title><h1>Not Found</h1><p>The requested URL /${path} was not found on this server.</p><hr><address>Apache/2.4 (Symulator PHP) Server at localhost Port 80</address>`);
        return this.finish();
      }
      const ast = cachedParse(src);
      this.hoist(ast);
      const r = this.execBlock(ast, this.globals);
      void r;
    } catch (e) {
      exitCode = this.handleTopError(e);
    }
    try {
      for (const cb of this.shutdown) this.callValue(cb.fn, cb.args);
    } catch (e) {
      this.handleTopError(e);
    }
    return this.finish(exitCode);
  }

  handleTopError(e) {
    if (e instanceof ExitSignal) return 0;
    if (e instanceof PhpParseError) {
      this.status = 500;
      this.diag.push({ level: 'Parse error', msg: e.message, line: e.line, file: this.file });
      this.echo(`<br />\n<b>Parse error</b>:  ${e.message} in <b>${this.displayPath()}</b> on line <b>${e.line}</b><br />\n`);
      return 255;
    }
    if (e instanceof PhpFatal) {
      this.status = 500;
      this.diag.push({ level: e.kind, msg: e.message, line: e.line, file: this.file });
      this.echo(`<br />\n<b>${e.kind}</b>:  ${e.message} in <b>${this.displayPath()}</b> on line <b>${e.line}</b><br />\n`);
      return 255;
    }
    if (e instanceof PhpThrow) {
      this.status = 500;
      const o = e.obj;
      const msg = this.toStr(o.props.get('message') ?? '');
      const line = o.props.get('line') ?? this.line;
      const text = `Uncaught ${o.cls.name}: ${msg} in ${this.displayPath()}:${line}\nStack trace:\n#0 {main}\n  thrown`;
      this.diag.push({ level: 'Fatal error', msg: `Uncaught ${o.cls.name}: ${msg}`, line, file: this.file });
      this.echo(`<br />\n<b>Fatal error</b>:  ${text} in <b>${this.displayPath()}</b> on line <b>${line}</b><br />\n`);
      return 255;
    }
    if (e instanceof RangeError) {
      this.status = 500;
      this.diag.push({ level: 'Fatal error', msg: 'Allowed memory size exhausted (zbyt głęboka rekurencja?)', line: this.line, file: this.file });
      this.echo(`<br />\n<b>Fatal error</b>:  Allowed memory size of 134217728 bytes exhausted (zbyt głęboka rekurencja?) in <b>${this.displayPath()}</b> on line <b>${this.line}</b><br />\n`);
      return 255;
    }
    throw e;
  }

  finish(exitCode = 0) {
    while (this.obStack.length) this.out.push(...this.obStack.pop());
    if (this.session.active && !this.session.destroyed) {
      const s = this.globals.vars.get('_SESSION');
      this.env.sessions[this.session.id] = s && s.v instanceof PArr ? s.v.clone() : new PArr();
    }
    return {
      output: this.out.join(''),
      status: this.status,
      headers: this.headers,
      diag: this.diag,
      cookieUpdates: this.cookieUpdates,
      exitCode,
    };
  }

  hoist(stmts) {
    const classes = [];
    for (const s of stmts) {
      if (s.k === 'func') this.declareFunction(s);
      else if (s.k === 'class') classes.push(s);
    }
    // klasy deklarujemy w kolejności zależności
    let pending = classes;
    let guard = 0;
    while (pending.length && guard++ < 50) {
      const rest = [];
      for (const c of pending) {
        const deps = [c.parent, ...c.interfaces, ...c.traits].filter(Boolean);
        if (deps.every((d) => this.classes.has(d.toLowerCase()) || !pending.some((p) => p.name.toLowerCase() === d.toLowerCase()))) {
          if (!deps.length || deps.every((d) => this.classes.has(d.toLowerCase()))) { this.declareClass(c); c.hoisted = true; } else rest.push(c);
        } else rest.push(c);
      }
      if (rest.length === pending.length) break;
      pending = rest;
    }
  }

  // ---------- deklaracje ----------
  declareFunction(s) {
    const key = s.name.toLowerCase();
    if (this.functions.has(key)) {
      if (this.functions.get(key).decl === s) return;
      this.fatal(`Cannot redeclare function ${s.name}() (previously declared)`);
    }
    if (this.builtins[key]) this.fatal(`Cannot redeclare function ${s.name}()`);
    this.functions.set(key, { name: s.name, params: s.params, body: s.body, decl: s, statics: new Map() });
  }

  getClass(name, autoload = true) {
    const key = String(name).toLowerCase();
    const c = this.classes.get(key);
    if (!c) {
      if (autoload) this.throwError('Error', `Class "${name}" not found`);
      return null;
    }
    return c;
  }

  declareClass(s, builtin = false) {
    const key = s.name.toLowerCase();
    if (this.classes.has(key)) {
      if (this.classes.get(key).decl === s) return;
      this.fatal(`Cannot declare class ${s.name}, because the name is already in use`);
    }
    const parent = s.parent ? this.getClass(s.parent) : null;
    if (parent && parent.final) this.fatal(`Class ${s.name} cannot extend final class ${parent.name}`);
    if (parent && parent.kind === 'interface') this.fatal(`Class ${s.name} cannot extend interface ${parent.name}`);
    const cls = {
      name: s.name,
      kind: s.kind,
      decl: s,
      parent,
      abstract: s.abstract || s.kind === 'interface',
      final: s.final,
      interfaces: s.interfaces.map((i) => this.getClass(i)),
      consts: new Map(),
      constExprs: new Map(),
      staticProps: new Map(),
      props: [],
      methods: new Map(),
      builtin,
    };
    for (const tn of s.traits || []) {
      const tr = this.getClass(tn);
      for (const [k, m] of tr.methods) cls.methods.set(k, { ...m, cls });
      for (const p of tr.props) cls.props.push({ ...p, cls });
      for (const [k, v] of tr.staticProps) cls.staticProps.set(k, new Cell(v.v));
    }
    for (const c of s.consts) cls.constExprs.set(c.name, c.e);
    for (const p of s.props) {
      if (p.static) cls.staticProps.set(p.name, { lazy: p.def, cell: null, visibility: p.visibility, cls });
      else cls.props.push({ name: p.name, def: p.def, visibility: p.visibility, readonly: p.readonly, typed: !!p.type, cls });
    }
    for (const m of s.methods) {
      if (m.name.toLowerCase() === '__construct') {
        for (const p of m.params) {
          if (p.promote) cls.props.push({ name: p.name, def: null, visibility: p.promote, readonly: p.readonly || s.readonly, typed: true, cls });
        }
      }
      cls.methods.set(m.name.toLowerCase(), {
        name: m.name, params: m.params, body: m.body, static: m.static, visibility: m.visibility,
        abstract: m.abstract || s.kind === 'interface', cls, statics: new Map(), decl: m,
      });
    }
    // klasa nieabstrakcyjna musi zaimplementować metody abstrakcyjne
    if (!cls.abstract && s.kind === 'class') {
      const need = new Map();
      const collect = (c) => {
        if (!c) return;
        collect(c.parent);
        for (const i of c.interfaces) collectIface(i);
        for (const [k, m] of c.methods) { if (m.abstract) need.set(k, m); else need.delete(k); }
      };
      const collectIface = (i) => {
        for (const ii of i.interfaces) collectIface(ii);
        for (const [k, m] of i.methods) if (!need.has(k)) need.set(k, m);
      };
      collect(cls);
      for (const [k, m] of need) {
        if (!this.findMethod(cls, k) || this.findMethod(cls, k).abstract) {
          this.line = s.line;
          this.fatal(`Class ${s.name} contains 1 abstract method and must therefore be declared abstract or implement the remaining methods (${m.cls.name}::${m.name})`);
        }
      }
    }
    this.classes.set(key, cls);
    return cls;
  }

  findMethod(cls, lname) {
    for (let c = cls; c; c = c.parent) {
      const m = c.methods.get(lname);
      if (m && !m.abstract) return m;
    }
    for (let c = cls; c; c = c.parent) {
      const m = c.methods.get(lname);
      if (m) return m;
    }
    return null;
  }

  isSubclass(cls, target) {
    if (!cls || !target) return false;
    for (let c = cls; c; c = c.parent) {
      if (c === target) return true;
      for (const i of c.interfaces) if (this.isSubclass(i, target)) return true;
    }
    return false;
  }

  classConst(cls, name) {
    for (let c = cls; c; c = c.parent) {
      if (c.consts.has(name)) return c.consts.get(name);
      if (c.constExprs.has(name)) {
        const sc = new Scope();
        sc.cls = c;
        sc.staticCls = c;
        const v = this.eval(c.constExprs.get(name), sc);
        c.consts.set(name, v);
        return v;
      }
      for (const i of c.interfaces) {
        try { return this.classConst(i, name); } catch (e) { if (!(e instanceof PhpThrow)) throw e; }
      }
    }
    this.throwError('Error', `Undefined constant ${cls.name}::${name}`);
  }

  staticCell(cls, name, sc) {
    for (let c = cls; c; c = c.parent) {
      const sp = c.staticProps.get(name);
      if (sp) {
        if (sp instanceof Cell) return sp;
        if (sp.visibility === 'private' && sc && sc.cls !== c) this.throwError('Error', `Cannot access private property ${cls.name}::$${name}`);
        if (!sp.cell) {
          const s2 = new Scope();
          s2.cls = c;
          s2.staticCls = c;
          sp.cell = new Cell(sp.lazy ? this.eval(sp.lazy, s2) : null);
        }
        return sp.cell;
      }
    }
    this.throwError('Error', `Access to undeclared static property ${cls.name}::$${name}`);
  }

  instantiate(cls, args, argNodes, sc) {
    if (cls.abstract) this.throwError('Error', `Cannot instantiate ${cls.kind === 'interface' ? 'interface' : 'abstract class'} ${cls.name}`);
    const obj = new PObj(cls);
    // domyślne wartości właściwości (od rodzica do dziecka)
    const chain = [];
    for (let c = cls; c; c = c.parent) chain.unshift(c);
    for (const c of chain) {
      for (const p of c.props) {
        const s2 = new Scope();
        s2.cls = c;
        s2.staticCls = cls;
        let v = p.def ? this.eval(p.def, s2) : p.typed ? undefined : null;
        if (v instanceof PArr) v = v.clone();
        if (v === undefined) obj.props.set(p.name, undefined);
        else obj.props.set(p.name, v);
      }
    }
    if (this.isSubclass(cls, this.classes.get('throwable'))) {
      obj.props.set('file', this.displayPath());
      obj.props.set('line', this.line);
    }
    if (cls.nativeInit) cls.nativeInit(obj);
    const ctor = this.findMethod(cls, '__construct');
    if (ctor) {
      if (ctor.visibility === 'private' && (!sc || sc.cls !== ctor.cls)) this.throwError('Error', `Call to private ${cls.name}::__construct() from global scope`);
      if (argNodes) args = this.evalArgs(argNodes, sc, ctor);
      this.callFunction(ctor, args, obj, ctor.cls, cls);
    } else if (cls.native && cls.native.__construct) {
      if (argNodes) args = this.evalArgs(argNodes, sc, null);
      cls.native.__construct(obj, args.map((a) => (a instanceof Cell ? a.v : a)));
    }
    return obj;
  }

  // ---------- wykonywanie instrukcji ----------
  execBlock(stmts, sc) {
    for (let i = 0; i < stmts.length; i++) {
      const r = this.exec(stmts[i], sc);
      if (r) return r;
    }
    return null;
  }

  loopSignal(r) {
    // zwraca: 'break' | 'continue' | sygnał do przekazania wyżej
    if (r.t === 'b') return r.n > 1 ? { t: 'b', n: r.n - 1 } : 'break';
    if (r.t === 'c') return r.n > 1 ? { t: 'c', n: r.n - 1 } : 'continue';
    return r;
  }

  exec(s, sc) {
    this.tick();
    this.line = s.line;
    switch (s.k) {
      case 'html': this.echo(s.v); return null;
      case 'echo': for (const a of s.args) this.echo(this.toStr(this.eval(a, sc))); return null;
      case 'expr': this.eval(s.e, sc); return null;
      case 'nop': return null;
      case 'block': return this.execBlock(s.body, sc);
      case 'if': {
        if (toBool(this.eval(s.cond, sc))) return this.execBlock(s.then, sc);
        for (const ei of s.elifs) {
          this.line = s.line;
          if (toBool(this.eval(ei.cond, sc))) return this.execBlock(ei.body, sc);
        }
        if (s.els) return this.execBlock(s.els, sc);
        return null;
      }
      case 'while': {
        while (toBool(this.eval(s.cond, sc))) {
          this.tick();
          const r = this.execBlock(s.body, sc);
          if (r) { const x = this.loopSignal(r); if (x === 'break') break; if (x === 'continue') continue; return x; }
        }
        return null;
      }
      case 'dowhile': {
        do {
          this.tick();
          const r = this.execBlock(s.body, sc);
          if (r) { const x = this.loopSignal(r); if (x === 'break') break; if (x === 'continue') continue; return x; }
        } while (toBool(this.eval(s.cond, sc)));
        return null;
      }
      case 'for': {
        for (const e of s.init) this.eval(e, sc);
        for (;;) {
          this.tick();
          let ok = true;
          for (const e of s.cond) ok = toBool(this.eval(e, sc));
          if (!ok) break;
          const r = this.execBlock(s.body, sc);
          if (r) { const x = this.loopSignal(r); if (x === 'break') break; if (x !== 'continue') return x; }
          for (const e of s.step) this.eval(e, sc);
        }
        return null;
      }
      case 'foreach': return this.execForeach(s, sc);
      case 'switch': {
        const v = this.eval(s.subject, sc);
        let start = -1;
        for (let i = 0; i < s.cases.length; i++) {
          const c = s.cases[i];
          if (c.test && looseEq(v, this.eval(c.test, sc))) { start = i; break; }
        }
        if (start < 0) start = s.cases.findIndex((c) => !c.test);
        if (start < 0) return null;
        for (let i = start; i < s.cases.length; i++) {
          const r = this.execBlock(s.cases[i].body, sc);
          if (r) {
            if (r.t === 'b') return r.n > 1 ? { t: 'b', n: r.n - 1 } : null;
            if (r.t === 'c') return r.n > 1 ? { t: 'c', n: r.n - 1 } : null;
            return r;
          }
        }
        return null;
      }
      case 'break': return { t: 'b', n: s.n };
      case 'continue': return { t: 'c', n: s.n };
      case 'return': {
        let v = s.e ? this.eval(s.e, sc) : null;
        if (v instanceof PArr && s.e && LVAL_KINDS.has(s.e.k)) v = v.clone();
        return { t: 'r', v };
      }
      case 'func': this.declareFunction(s); return null;
      case 'class': if (!s.hoisted) this.declareClass(s); return null;
      case 'global':
        for (const n of s.names) {
          let cell = this.globals.vars.get(n);
          if (!cell) { cell = new Cell(null); this.globals.vars.set(n, cell); }
          sc.vars.set(n, cell);
        }
        return null;
      case 'static': {
        const store = sc.fn ? sc.fn.statics : this.globals.staticStore || (this.globals.staticStore = new Map());
        for (const v of s.vars) {
          if (!store.has(v.name)) store.set(v.name, new Cell(v.init ? this.eval(v.init, sc) : null));
          sc.vars.set(v.name, store.get(v.name));
        }
        return null;
      }
      case 'unset': for (const a of s.args) this.unset(a, sc); return null;
      case 'const':
        for (const it of s.items) {
          if (this.constants.has(it.name)) this.warn(`Constant ${it.name} already defined`);
          else this.constants.set(it.name, this.eval(it.e, sc));
        }
        return null;
      case 'throw': this.doThrow(this.eval(s.e, sc)); return null;
      case 'try': return this.execTry(s, sc);
      default:
        this.fatal(`Nieobsługiwana instrukcja: ${s.k}`);
    }
    return null;
  }

  doThrow(v) {
    if (!(v instanceof PObj) || !this.isSubclass(v.cls, this.classes.get('throwable'))) this.throwError('Error', 'Can only throw objects');
    throw new PhpThrow(v);
  }

  execTry(s, sc) {
    let result = null;
    let pending = null;
    try {
      result = this.execBlock(s.body, sc);
    } catch (e) {
      if (!(e instanceof PhpThrow)) throw e;
      const handler = s.catches.find((c) => c.types.some((t) => {
        const tc = this.classes.get(t.toLowerCase());
        return tc && this.isSubclass(e.obj.cls, tc);
      }));
      if (!handler) pending = e;
      else {
        if (handler.v) this.setVar(sc, handler.v, e.obj);
        try {
          result = this.execBlock(handler.body, sc);
        } catch (e2) {
          if (!s.fin) throw e2;
          pending = e2;
        }
      }
    }
    if (s.fin) {
      const fr = this.execBlock(s.fin, sc);
      if (fr) return fr;
    }
    if (pending) throw pending;
    return result;
  }

  execForeach(s, sc) {
    const subject = this.eval(s.subject, sc);
    const assignTargets = (k, v) => {
      if (s.keyT) this.assignTo(s.keyT, k, sc);
      if (s.valT.k === 'arr') this.destructure(s.valT, v, sc);
      else this.assignTo(s.valT, v instanceof PArr ? v.clone() : v, sc);
    };
    const body = (k, v) => {
      this.tick();
      assignTargets(k, v);
      const r = this.execBlock(s.body, sc);
      if (r) {
        const x = this.loopSignal(r);
        if (x === 'break') return 'stop';
        if (x === 'continue') return null;
        return x;
      }
      return null;
    };
    if (subject instanceof PArr) {
      if (s.byRef) {
        const ref = this.getRef(s.subject, sc);
        let arr = ref.get();
        if (!(arr instanceof PArr)) return null;
        for (const k of arr.keys()) {
          if (!arr.m.has(k)) continue;
          this.tick();
          if (s.keyT) this.assignTo(s.keyT, k, sc);
          const cell = new Cell(arr.m.get(k));
          sc.vars.set(s.valT.name, cell);
          const r = this.execBlock(s.body, sc);
          arr = ref.get();
          if (arr instanceof PArr && arr.m.has(k)) arr.m.set(k, cell.v);
          if (r) { const x = this.loopSignal(r); if (x === 'break') break; if (x !== 'continue') return x; }
        }
        return null;
      }
      for (const [k, v] of subject.entries()) {
        const r = body(k, v);
        if (r === 'stop') break;
        if (r) return r;
      }
      return null;
    }
    if (subject instanceof PObj) {
      if (subject.cls.iterate) {
        for (const [k, v] of subject.cls.iterate(subject)) {
          const r = body(k, v);
          if (r === 'stop') break;
          if (r) return r;
        }
        return null;
      }
      if (this.findMethod(subject.cls, 'valid') && this.findMethod(subject.cls, 'current')) {
        this.callMethod(subject, 'rewind', []);
        while (toBool(this.callMethod(subject, 'valid', []))) {
          const r = body(this.callMethod(subject, 'key', []), this.callMethod(subject, 'current', []));
          if (r === 'stop') break;
          if (r) return r;
          this.callMethod(subject, 'next', []);
        }
        return null;
      }
      if (this.findMethod(subject.cls, 'getiterator')) {
        const it = this.callMethod(subject, 'getIterator', []);
        return this.execForeach({ ...s, subject: { k: '__value', v: it } }, sc);
      }
      for (const [k, v] of [...subject.props.entries()]) {
        if (v === undefined || !this.propAccessible(subject.cls, k, sc)) continue;
        const r = body(k, v);
        if (r === 'stop') break;
        if (r) return r;
      }
      return null;
    }
    this.warn(`foreach() argument must be of type array|object, ${typeName(subject)} given`);
    return null;
  }

  // ---------- zmienne ----------
  isSuperGlobal(n) {
    return n === '_GET' || n === '_POST' || n === '_SERVER' || n === '_COOKIE' || n === '_SESSION' || n === '_REQUEST' || n === '_FILES' || n === '_ENV' || n === 'GLOBALS';
  }
  scopeFor(name, sc) { return this.isSuperGlobal(name) ? this.globals : sc; }

  readVar(name, sc, quiet = false) {
    if (name === 'this') {
      if (sc.thisObj) return sc.thisObj;
      if (!quiet) this.throwError('Error', 'Using $this when not in object context');
      return null;
    }
    if (name === 'GLOBALS') {
      const a = new PArr();
      for (const [k, c] of this.globals.vars) a.set(k, c.v);
      return a;
    }
    const cell = this.scopeFor(name, sc).vars.get(name);
    if (!cell) {
      if (!quiet) this.warn(`Undefined variable $${name}`);
      return null;
    }
    return cell.v;
  }
  varCell(name, sc) {
    const s2 = this.scopeFor(name, sc);
    let cell = s2.vars.get(name);
    if (!cell) { cell = new Cell(null); s2.vars.set(name, cell); }
    return cell;
  }
  setVar(sc, name, v) { this.varCell(name, sc).v = v; }

  propAccessible(cls, name, sc) {
    const meta = this.propMeta(cls, name);
    if (!meta || meta.visibility === 'public') return true;
    const ctx = sc && sc.cls;
    if (!ctx) return false;
    if (meta.visibility === 'private') return ctx === meta.cls;
    return this.isSubclass(ctx, meta.cls) || this.isSubclass(meta.cls, ctx);
  }
  propMeta(cls, name) {
    for (let c = cls; c; c = c.parent) {
      const p = c.props.find((x) => x.name === name);
      if (p) return p;
    }
    return null;
  }

  propName(e, sc) { return typeof e.name === 'string' ? e.name : this.toStr(this.eval(e.name, sc)); }

  // referencja do miejsca w pamięci (lvalue)
  getRef(e, sc) {
    switch (e.k) {
      case 'var':
        if (e.name === 'this') this.throwError('Error', 'Cannot re-assign $this');
        return this.varCell(e.name, sc);
      case 'varvar': return this.varCell(this.toStr(this.eval(e.e, sc)), sc);
      case 'idx': {
        const base = this.getRef(e.obj, sc);
        let c = base.get();
        if (c === null || c === undefined) { c = new PArr(); base.set(c); }
        else if (c === false) { this.notice('Deprecated', 'Automatic conversion of false to array is deprecated'); c = new PArr(); base.set(c); }
        if (c instanceof PArr) {
          const arr = c;
          if (e.index === null) {
            let key = null;
            return {
              get: () => { if (key === null) { key = arr.push(null); } return arr.get(key); },
              set: (v) => { if (key === null) key = arr.push(v); else arr.set(key, v); },
            };
          }
          const key = this.arrKey(this.eval(e.index, sc));
          return {
            get: () => { const v = arr.get(key); return v === undefined ? null : v; },
            set: (v) => arr.set(key, v),
          };
        }
        if (typeof c === 'string') {
          const idx = toInt(this.eval(e.index, sc));
          return {
            get: () => c[idx] ?? '',
            set: (v) => {
              const s = base.get();
              const i2 = idx < 0 ? s.length + idx : idx;
              base.set(s.padEnd(i2, ' ').slice(0, i2) + this.toStr(v)[0] + s.slice(i2 + 1));
            },
          };
        }
        if (c instanceof PObj && this.findMethod(c.cls, 'offsetset')) {
          const key = e.index ? this.eval(e.index, sc) : null;
          return {
            get: () => this.callMethod(c, 'offsetGet', [key]),
            set: (v) => this.callMethod(c, 'offsetSet', [key, v]),
          };
        }
        this.throwError('Error', 'Cannot use a scalar value as an array');
        break;
      }
      case 'prop': {
        let obj = this.eval(e.obj, sc);
        const name = this.propName(e, sc);
        if (obj === null && LVAL_KINDS.has(e.obj.k)) this.throwError('Error', `Attempt to assign property "${name}" on null`);
        if (!(obj instanceof PObj)) this.throwError('Error', `Attempt to assign property "${name}" on ${typeName(obj)}`);
        return this.propRef(obj, name, sc);
      }
      case 'sprop': {
        const cls = this.resolveClassRef(e.cls, sc);
        return this.staticCell(cls, e.name, sc);
      }
      default:
        this.fatal('Cannot use temporary expression in write context');
    }
    return null;
  }

  propRef(obj, name, sc) {
    const meta = this.propMeta(obj.cls, name);
    if (meta && !this.propAccessible(obj.cls, name, sc)) {
      this.throwError('Error', `Cannot access ${meta.visibility} property ${obj.cls.name}::$${name}`);
    }
    if (!meta && !obj.props.has(name) && this.findMethod(obj.cls, '__set')) {
      return { get: () => this.callMethod(obj, '__get', [name]), set: (v) => this.callMethod(obj, '__set', [name, v]) };
    }
    return {
      get: () => { const v = obj.props.get(name); return v === undefined ? null : v; },
      set: (v) => {
        if (meta && meta.readonly && obj.props.get(name) !== undefined) this.throwError('Error', `Cannot modify readonly property ${obj.cls.name}::$${name}`);
        obj.props.set(name, v);
      },
    };
  }

  readProp(obj, name, sc, quiet) {
    if (!(obj instanceof PObj)) {
      if (!quiet) this.warn(`Attempt to read property "${name}" on ${typeName(obj)}`);
      return null;
    }
    const meta = this.propMeta(obj.cls, name);
    if (meta && !this.propAccessible(obj.cls, name, sc)) {
      if (this.findMethod(obj.cls, '__get')) return this.callMethod(obj, '__get', [name]);
      this.throwError('Error', `Cannot access ${meta.visibility} property ${obj.cls.name}::$${name}`);
    }
    if (!obj.props.has(name) || obj.props.get(name) === undefined) {
      if (this.findMethod(obj.cls, '__get')) return this.callMethod(obj, '__get', [name]);
      if (obj.props.has(name)) this.throwError('Error', `Typed property ${obj.cls.name}::$${name} must not be accessed before initialization`);
      if (!quiet) this.warn(`Undefined property: ${obj.cls.name}::$${name}`);
      return null;
    }
    return obj.props.get(name);
  }

  arrKey(k) {
    if (k instanceof PArr || k instanceof PObj) this.throwError('TypeError', 'Illegal offset type');
    if (k instanceof PFloat && !Number.isInteger(k.v)) this.notice('Deprecated', `Implicit conversion from float ${floatToStr(k.v)} to int loses precision`);
    return normKey(k);
  }

  unset(e, sc) {
    if (e.k === 'var') { this.scopeFor(e.name, sc).vars.delete(e.name); return; }
    if (e.k === 'idx') {
      const c = this.evalQuiet(e.obj, sc);
      if (c instanceof PArr && e.index) {
        const ref = this.getRef(e.obj, sc);
        const arr = ref.get();
        arr.delete(this.arrKey(this.eval(e.index, sc)));
      }
      return;
    }
    if (e.k === 'prop') {
      const o = this.eval(e.obj, sc);
      if (o instanceof PObj) o.props.delete(this.propName(e, sc));
    }
  }

  assignTo(target, v, sc) {
    if (target.k === 'arr') return this.destructure(target, v, sc);
    this.getRef(target, sc).set(v);
    return v;
  }

  destructure(target, v, sc) {
    if (!(v instanceof PArr)) return v;
    let i = 0;
    for (const it of target.items) {
      if (it === null) { i++; continue; }
      const key = it.key ? this.arrKey(this.eval(it.key, sc)) : i++;
      let val = v.get(key);
      if (val === undefined) { this.warn(`Undefined array key ${typeof key === 'string' ? `"${key}"` : key}`); val = null; }
      if (it.value.k === 'arr') this.destructure(it.value, val, sc);
      else this.getRef(it.value, sc).set(val instanceof PArr ? val.clone() : val);
    }
    return v;
  }

  evalQuiet(e, sc) {
    this.silence++;
    try {
      return this.issetEval(e, sc);
    } finally {
      this.silence--;
    }
  }

  // wartość wyrażenia dla isset/empty/?? — bez ostrzeżeń, undefined gdy brak
  issetEval(e, sc) {
    switch (e.k) {
      case 'var': {
        if (e.name === 'this') return sc.thisObj || undefined;
        const cell = this.scopeFor(e.name, sc).vars.get(e.name);
        return cell ? cell.v : undefined;
      }
      case 'idx': {
        const c = this.issetEval(e.obj, sc);
        if (c === undefined || c === null || e.index === null) return undefined;
        if (c instanceof PArr) { const v = c.get(this.arrKey(this.eval(e.index, sc))); return v; }
        if (typeof c === 'string') { const i = toInt(this.eval(e.index, sc)); return i < c.length ? c[i] : undefined; }
        if (c instanceof PObj && this.findMethod(c.cls, 'offsetexists')) {
          const k = this.eval(e.index, sc);
          return toBool(this.callMethod(c, 'offsetExists', [k])) ? this.callMethod(c, 'offsetGet', [k]) : undefined;
        }
        return undefined;
      }
      case 'prop': {
        const o = this.issetEval(e.obj, sc);
        if (!(o instanceof PObj)) return undefined;
        const name = this.propName(e, sc);
        if (!this.propAccessible(o.cls, name, sc)) {
          if (this.findMethod(o.cls, '__isset') && toBool(this.callMethod(o, '__isset', [name]))) return this.callMethod(o, '__get', [name]);
          return undefined;
        }
        if (!o.props.has(name) && this.findMethod(o.cls, '__isset')) {
          return toBool(this.callMethod(o, '__isset', [name])) ? this.callMethod(o, '__get', [name]) : undefined;
        }
        return o.props.get(name);
      }
      case 'sprop': {
        try { return this.getRef(e, sc).get(); } catch (err) { if (err instanceof PhpThrow) return undefined; throw err; }
      }
      case 'varvar': {
        const cell = this.scopeFor(this.toStr(this.eval(e.e, sc)), sc).vars.get(this.toStr(this.eval(e.e, sc)));
        return cell ? cell.v : undefined;
      }
      default:
        return this.eval(e, sc);
    }
  }

  // ---------- konwersje z ostrzeżeniami ----------
  toStr(v) {
    if (typeof v === 'string') return v;
    if (v === null || v === undefined) return '';
    if (v === true) return '1';
    if (v === false) return '';
    if (typeof v === 'number') return String(v);
    if (v instanceof PFloat) return floatToStr(v.v);
    if (v instanceof PArr) { this.warn('Array to string conversion'); return 'Array'; }
    if (v instanceof PObj) {
      if (this.findMethod(v.cls, '__tostring')) return this.toStr(this.callMethod(v, '__toString', []));
      this.throwError('Error', `Object of class ${v.cls.name} could not be converted to string`);
    }
    if (v instanceof PRes) return `Resource id #${v.id}`;
    return String(v);
  }

  toNumber(v, op) {
    if (typeof v === 'number' || v instanceof PFloat) return v;
    if (v === null || v === undefined || v === false) return 0;
    if (v === true) return 1;
    if (typeof v === 'string') {
      const r = strToNum(v);
      if (!r.ok) {
        if (r.leading) this.warn('A non-numeric value encountered');
        else this.throwError('TypeError', `Unsupported operand types: string ${op} ${'int'}`);
      }
      return r.n;
    }
    if (v instanceof PArr) this.throwError('TypeError', `Unsupported operand types: array ${op} int`);
    if (v instanceof PObj) this.throwError('TypeError', `Unsupported operand types: ${v.cls.name} ${op} int`);
    return 0;
  }

  arith(op, a, b) {
    if (op === '+' && a instanceof PArr && b instanceof PArr) {
      const r = a.clone();
      for (const [k, v] of b.m) if (!r.m.has(k)) r.set(k, v instanceof PArr ? v.clone() : v);
      return r;
    }
    let x;
    let y;
    try {
      x = this.toNumber(a, op);
      y = this.toNumber(b, op);
    } catch (e) {
      if (e instanceof PhpThrow && typeof a === 'string' && !(b instanceof PArr)) {
        // PHP 8: nienumeryczny string w działaniu arytmetycznym → TypeError? w praktyce: Warning + 0
        throw e;
      }
      throw e;
    }
    const fl = x instanceof PFloat || y instanceof PFloat;
    const xn = toJsNum(x);
    const yn = toJsNum(y);
    let r;
    switch (op) {
      case '+': r = xn + yn; break;
      case '-': r = xn - yn; break;
      case '*': r = xn * yn; break;
      case '/':
        if (yn === 0) this.throwError('DivisionByZeroError', 'Division by zero');
        r = xn / yn;
        return !fl && Number.isInteger(r) ? r : F(r);
      case '%': {
        const xi = Math.trunc(xn);
        const yi = Math.trunc(yn);
        if (yi === 0) this.throwError('DivisionByZeroError', 'Modulo by zero');
        return xi % yi || 0;
      }
      case '**':
        r = xn ** yn;
        return !fl && yn >= 0 && Number.isSafeInteger(r) ? r : F(r);
      default: r = 0;
    }
    if (fl || !Number.isSafeInteger(r)) return F(r);
    return r;
  }

  bitop(op, a, b) {
    const x = toInt(this.toNumber(a, op));
    const y = toInt(this.toNumber(b, op));
    switch (op) {
      case '&': return x & y;
      case '|': return x | y;
      case '^': return x ^ y;
      case '<<': return x << y;
      case '>>': return x >> y;
    }
    return 0;
  }

  binop(op, a, b) {
    switch (op) {
      case '+': case '-': case '*': case '/': case '%': case '**': return this.arith(op, a, b);
      case '.': return this.toStr(a) + this.toStr(b);
      case '==': return looseEq(a, b);
      case '!=': case '<>': return !looseEq(a, b);
      case '===': return strictEq(a, b);
      case '!==': return !strictEq(a, b);
      case '<': return compare(a, b) < 0;
      case '<=': return compare(a, b) <= 0;
      case '>': return compare(a, b) > 0;
      case '>=': return compare(a, b) >= 0;
      case '<=>': return compare(a, b);
      case '&': case '|': case '^': case '<<': case '>>': return this.bitop(op, a, b);
      case 'xor': return toBool(a) !== toBool(b);
    }
    this.fatal(`Nieznany operator ${op}`);
    return null;
  }

  // ---------- wyrażenia ----------
  eval(e, sc) {
    switch (e.k) {
      case 'num': return e.f ? F(e.v) : e.v;
      case 'str': return e.v;
      case 'bool': return e.v;
      case 'null': return null;
      case '__value': return e.v;
      case 'interp': {
        let s = '';
        for (const p of e.parts) s += typeof p === 'string' ? p : this.toStr(this.eval(p, sc));
        return s;
      }
      case 'var': return this.readVar(e.name, sc);
      case 'varvar': return this.readVar(this.toStr(this.eval(e.e, sc)), sc);
      case 'arr': {
        const a = new PArr();
        for (const it of e.items) {
          if (!it) continue;
          if (it.spread) {
            const src = this.eval(it.value, sc);
            if (src instanceof PArr) for (const [k, v] of src.m) { if (typeof k === 'number') a.push(v); else a.set(k, v); }
            continue;
          }
          let v = this.eval(it.value, sc);
          if (v instanceof PArr && LVAL_KINDS.has(it.value.k)) v = v.clone();
          if (it.key) a.set(this.arrKey(this.eval(it.key, sc)), v);
          else a.push(v);
        }
        return a;
      }
      case 'idx': {
        const c = this.eval(e.obj, sc);
        if (e.index === null) this.throwError('Error', 'Cannot use [] for reading');
        const k = this.eval(e.index, sc);
        if (c instanceof PArr) {
          const key = this.arrKey(k);
          const v = c.get(key);
          if (v === undefined) {
            this.warn(`Undefined array key ${typeof key === 'string' ? `"${key}"` : key}`);
            return null;
          }
          return v;
        }
        if (typeof c === 'string') {
          let i = toInt(k);
          if (i < 0) i += c.length;
          if (i >= c.length || i < 0) { this.warn(`Uninitialized string offset ${toInt(k)}`); return ''; }
          return c[i];
        }
        if (c === null || c === undefined) {
          this.warn(`Trying to access array offset on value of type null`);
          return null;
        }
        if (c instanceof PObj && this.findMethod(c.cls, 'offsetget')) return this.callMethod(c, 'offsetGet', [k]);
        if (c instanceof PObj) this.throwError('Error', `Cannot use object of type ${c.cls.name} as array`);
        this.warn(`Trying to access array offset on value of type ${typeName(c)}`);
        return null;
      }
      case 'prop': {
        const o = this.eval(e.obj, sc);
        if (e.nullsafe && o === null) return null;
        return this.readProp(o, this.propName(e, sc), sc);
      }
      case 'sprop': return this.getRef(e, sc).get();
      case 'cconst': {
        const cls = this.resolveClassRef(e.cls, sc);
        return this.classConst(cls, e.name);
      }
      case 'classname': {
        if (e.cls.k === 'name') return this.resolveClassRef(e.cls, sc).name;
        const o = this.eval(e.cls, sc);
        return o instanceof PObj ? o.cls.name : this.toStr(o);
      }
      case 'const': return this.getConst(e.name);
      case 'magic': return this.magic(e.name, sc);
      case 'assign': return this.evalAssign(e, sc);
      case 'assignRef': {
        if (e.src.k === 'var' && e.target.k === 'var') {
          const cell = this.varCell(e.src.name, sc);
          this.scopeFor(e.target.name, sc).vars.set(e.target.name, cell);
          return cell.v;
        }
        if (e.target.k === 'var' && (e.src.k === 'idx' || e.src.k === 'prop')) {
          // uproszczenie: referencja do elementu tablicy / właściwości
          const ref = this.getRef(e.src, sc);
          const cell = new Cell(ref.get());
          const proxy = {
            get v() { return ref.get(); },
            set v(x) { ref.set(x); },
            get() { return ref.get(); },
            set(x) { ref.set(x); },
          };
          void cell;
          this.scopeFor(e.target.name, sc).vars.set(e.target.name, proxy);
          return ref.get();
        }
        const v = this.eval(e.src, sc);
        this.getRef(e.target, sc).set(v);
        return v;
      }
      case 'incdec': {
        const ref = this.getRef(e.target, sc);
        const old = ref.get();
        let nv;
        if (old === null || old === undefined) nv = e.op === '++' ? 1 : null;
        else if (typeof old === 'string' && !isNumericStr(old)) {
          if (e.op === '++') nv = old === '' ? '1' : strInc(old);
          else nv = old;
        } else nv = this.arith(e.op === '++' ? '+' : '-', old, 1);
        ref.set(nv);
        return e.prefix ? nv : old;
      }
      case 'bin': {
        const op = e.op;
        if (op === '&&' || op === 'and') return toBool(this.eval(e.l, sc)) ? toBool(this.eval(e.r, sc)) : false;
        if (op === '||' || op === 'or') return toBool(this.eval(e.l, sc)) ? true : toBool(this.eval(e.r, sc));
        if (op === '??') {
          const l = this.evalQuiet(e.l, sc);
          return l === undefined || l === null ? this.eval(e.r, sc) : l;
        }
        return this.binop(op, this.eval(e.l, sc), this.eval(e.r, sc));
      }
      case 'un': {
        const v = this.eval(e.e, sc);
        if (e.op === '!') return !toBool(v);
        if (e.op === '-') return this.arith('*', v, -1);
        if (e.op === '+') return this.toNumber(v, '+');
        if (e.op === '~') return ~toInt(v);
        return null;
      }
      case 'tern': {
        const c = this.eval(e.cond, sc);
        if (e.then === null) return toBool(c) ? c : this.eval(e.els, sc);
        return toBool(c) ? this.eval(e.then, sc) : this.eval(e.els, sc);
      }
      case 'silence': {
        this.silence++;
        try { return this.eval(e.e, sc); } finally { this.silence--; }
      }
      case 'cast': return this.cast(e.type, this.eval(e.e, sc));
      case 'isset': return e.args.every((a) => { const v = this.evalQuiet(a, sc); return v !== undefined && v !== null; });
      case 'empty': { const v = this.evalQuiet(e.e, sc); return v === undefined || !toBool(v); }
      case 'exit': {
        if (e.e) {
          const v = this.eval(e.e, sc);
          if (typeof v === 'string') this.echo(v);
        }
        throw new ExitSignal();
      }
      case 'print': this.echo(this.toStr(this.eval(e.e, sc))); return 1;
      case 'instanceof': {
        const v = this.eval(e.e, sc);
        if (!(v instanceof PObj)) return false;
        let cls;
        if (e.cls.k === 'name') {
          const n = e.cls.name.toLowerCase();
          if (n === 'self' || n === 'static' || n === 'parent') cls = this.resolveClassRef(e.cls, sc);
          else cls = this.classes.get(n);
        } else {
          const c = this.eval(e.cls, sc);
          cls = c instanceof PObj ? c.cls : this.classes.get(this.toStr(c).toLowerCase());
        }
        return !!cls && this.isSubclass(v.cls, cls);
      }
      case 'new': {
        let cls;
        if (e.cls.k === 'name') cls = this.resolveClassRef(e.cls, sc);
        else {
          const c = this.eval(e.cls, sc);
          cls = c instanceof PObj ? c.cls : this.getClass(this.toStr(c));
        }
        this.line = e.line;
        return this.instantiate(cls, null, e.args, sc);
      }
      case 'clone': {
        const o = this.eval(e.e, sc);
        if (!(o instanceof PObj)) this.throwError('Error', '__clone method called on non-object');
        const c = new PObj(o.cls);
        for (const [k, v] of o.props) c.props.set(k, v instanceof PArr ? v.clone() : v);
        c.internal = o.internal && typeof o.internal === 'object' ? { ...o.internal } : o.internal;
        if (this.findMethod(o.cls, '__clone')) this.callMethod(c, '__clone', []);
        return c;
      }
      case 'call': return this.evalCall(e, sc);
      case 'mcall': {
        const o = this.eval(e.obj, sc);
        if (e.nullsafe && o === null) return null;
        const name = typeof e.name === 'string' ? e.name : this.toStr(this.eval(e.name, sc));
        if (!(o instanceof PObj)) this.throwError('Error', `Call to a member function ${name}() on ${typeName(o)}`);
        this.line = e.line;
        return this.invokeMethod(o, name, e.args, sc);
      }
      case 'scall': return this.evalStaticCall(e, sc);
      case 'closure':
      case 'arrow': return this.makeClosure(e, sc);
      case 'match': {
        const v = this.eval(e.subject, sc);
        for (const arm of e.arms) {
          if (arm.conds === null) continue;
          for (const c of arm.conds) if (strictEq(v, this.eval(c, sc))) return this.eval(arm.body, sc);
        }
        const def = e.arms.find((a) => a.conds === null);
        if (def) return this.eval(def.body, sc);
        this.throwError('UnhandledMatchError', `Unhandled match case ${this.exportScalar(v)}`);
        return null;
      }
      case 'include': return this.include(e, sc);
      case 'throwExpr': this.doThrow(this.eval(e.e, sc)); return null;
      case 'name': return e.name;
      default:
        this.fatal(`Nieobsługiwane wyrażenie: ${e.k}`);
    }
    return null;
  }

  exportScalar(v) {
    if (typeof v === 'string') return `'${v}'`;
    if (v === null) return 'NULL';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (v instanceof PObj) return 'of type ' + v.cls.name;
    return this.toStr(v);
  }

  evalAssign(e, sc) {
    if (e.op === '=') {
      let v = this.eval(e.value, sc);
      if (v instanceof PArr && LVAL_KINDS.has(e.value.k)) v = v.clone();
      if (e.target.k === 'arr') { this.destructure(e.target, v, sc); return v; }
      this.getRef(e.target, sc).set(v);
      return v;
    }
    if (e.op === '??=') {
      const cur = this.evalQuiet(e.target, sc);
      if (cur !== undefined && cur !== null) return cur;
      let v = this.eval(e.value, sc);
      if (v instanceof PArr && LVAL_KINDS.has(e.value.k)) v = v.clone();
      this.getRef(e.target, sc).set(v);
      return v;
    }
    const ref = this.getRef(e.target, sc);
    let cur = ref.get();
    if (cur === undefined) cur = null;
    if (cur === null && e.target.k === 'var' && !this.scopeFor(e.target.name, sc).vars.get(e.target.name)?.v) {
      // brak ostrzeżenia gdy zmienna istniała z wartością null
    }
    const rhs = this.eval(e.value, sc);
    const op = e.op.slice(0, -1);
    const v = this.binop(op, cur, rhs);
    ref.set(v);
    return v;
  }

  cast(type, v) {
    switch (type) {
      case 'int':
        if (typeof v === 'string') { const r = strToNum(v); return toInt(r.n); }
        return toInt(v);
      case 'float': {
        if (typeof v === 'string') { const r = strToNum(v); return F(toJsNum(r.n)); }
        return F(toJsNum(v));
      }
      case 'string': return this.toStr(v);
      case 'bool': return toBool(v);
      case 'array':
        if (v instanceof PArr) return v;
        if (v === null) return new PArr();
        if (v instanceof PObj) { const a = new PArr(); for (const [k, x] of v.props) a.set(k, x); return a; }
        return PArr.from([v]);
      case 'object': {
        if (v instanceof PObj) return v;
        const o = new PObj(this.getClass('stdClass'));
        if (v instanceof PArr) for (const [k, x] of v.m) o.props.set(String(k), x);
        else if (v !== null) o.props.set('scalar', v);
        return o;
      }
      case 'null': return null;
    }
    return v;
  }

  getConst(name) {
    const up = name.toUpperCase();
    if (this.constants.has(name)) return this.constants.get(name);
    const b = BUILTIN_CONSTS[name] ?? BUILTIN_CONSTS[up];
    if (b !== undefined) return typeof b === 'function' ? b(this) : b;
    this.throwError('Error', `Undefined constant "${name}"`);
    return null;
  }

  magic(name, sc) {
    switch (name) {
      case '__LINE__': return this.line;
      case '__FILE__': return this.displayPath();
      case '__DIR__': return DOC_ROOT;
      case '__FUNCTION__': return sc.fnName || '';
      case '__CLASS__': return sc.cls ? sc.cls.name : '';
      case '__METHOD__': return sc.cls ? `${sc.cls.name}::${sc.fnName}` : sc.fnName || '';
      case '__NAMESPACE__': return '';
    }
    return null;
  }

  resolveClassRef(ref, sc) {
    if (ref.k === 'name') {
      const n = ref.name.toLowerCase();
      if (n === 'self') { if (!sc.cls) this.throwError('Error', 'Cannot use "self" when no class scope is active'); return sc.cls; }
      if (n === 'static') { if (!sc.staticCls) this.throwError('Error', 'Cannot use "static" when no class scope is active'); return sc.staticCls; }
      if (n === 'parent') {
        if (!sc.cls || !sc.cls.parent) this.throwError('Error', 'Cannot use "parent" when current class scope has no parent');
        return sc.cls.parent;
      }
      return this.getClass(ref.name);
    }
    const v = this.eval(ref, sc);
    if (v instanceof PObj) return v.cls;
    return this.getClass(this.toStr(v));
  }

  include(e, sc) {
    let path = this.normPath(this.toStr(this.eval(e.e, sc)));
    const once = e.kind.endsWith('_once');
    const req = e.kind.startsWith('require');
    if (once && this.included.has(path)) return true;
    const src = this.env.vfs.get(path);
    if (src === undefined) {
      if (req) {
        this.warn(`require(${path}): Failed to open stream: No such file or directory`);
        this.fatal(`Uncaught Error: Failed opening required '${path}' (include_path='.:/usr/share/php')`);
      }
      this.warn(`include(${path}): Failed to open stream: No such file or directory`);
      this.warn(`include(): Failed opening '${path}' for inclusion (include_path='.:/usr/share/php')`);
      return false;
    }
    this.included.add(path);
    const prevFile = this.file;
    const prevLine = this.line;
    this.file = path;
    try {
      const ast = cachedParse(src);
      this.hoist(ast);
      const r = this.execBlock(ast, sc);
      if (r && r.t === 'r') return r.v;
      return 1;
    } finally {
      this.file = prevFile;
      this.line = prevLine;
    }
  }

  normPath(p) {
    p = String(p).replace(/\\/g, '/');
    if (p.startsWith(DOC_ROOT + '/')) p = p.slice(DOC_ROOT.length + 1);
    else if (p.startsWith('/')) p = p.slice(1);
    const parts = [];
    for (const seg of p.split('/')) {
      if (seg === '' || seg === '.') continue;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    }
    return parts.join('/');
  }

  // ---------- funkcje ----------
  makeClosure(e, sc) {
    const fn = {
      name: '{closure}',
      params: e.params,
      body: e.k === 'arrow' ? null : e.body,
      arrowExpr: e.k === 'arrow' ? e.body : null,
      statics: new Map(),
      bound: new Map(),
      parentScope: e.k === 'arrow' ? sc : null,
      thisObj: e.isStatic ? null : sc.thisObj,
      cls: sc.cls,
      staticCls: sc.staticCls,
    };
    if (e.k === 'closure') {
      for (const u of e.uses) {
        if (u.byRef) fn.bound.set(u.name, this.varCell(u.name, sc));
        else {
          const cell = this.scopeFor(u.name, sc).vars.get(u.name);
          if (!cell) this.warn(`Undefined variable $${u.name}`);
          let v = cell ? cell.v : null;
          if (v instanceof PArr) v = v.clone();
          fn.bound.set(u.name, new Cell(v));
        }
      }
    }
    const obj = new PObj(this.getClass('Closure'));
    obj.internal = { fn };
    return obj;
  }

  // oblicza argumenty; dla parametrów przez referencję zwraca komórki (Cell)
  evalArgs(argNodes, sc, fn, builtinRefs) {
    const out = [];
    const named = {};
    let hasNamed = false;
    argNodes.forEach((a, i) => {
      if (a.fcc) return;
      if (a.spread) {
        const v = this.eval(a.e, sc);
        if (v instanceof PArr) for (const [k, x] of v.m) { if (typeof k === 'string') { named[k] = x; hasNamed = true; } else out.push(x); }
        return;
      }
      if (a.name) { named[a.name] = this.eval(a.e, sc); hasNamed = true; return; }
      const idx = out.length;
      const byRef = fn ? fn.params[idx]?.byRef || (fn.params.length && fn.params[fn.params.length - 1].variadic && fn.params[fn.params.length - 1].byRef && idx >= fn.params.length - 1) : builtinRefs ? builtinRefs === 'all' || builtinRefs.includes(idx) || (builtinRefs.includes(-1) && idx > 0) : false;
      if (byRef && LVAL_KINDS.has(a.e.k)) {
        if (a.e.k === 'var' || a.e.k === 'varvar') out.push(this.getRef(a.e, sc));
        else {
          const ref = this.getRef(a.e, sc);
          const cell = new Cell(ref.get());
          cell.writeBack = ref;
          out.push(cell);
        }
        return;
      }
      if (byRef && fn) {
        // przekazanie wartości tymczasowej do parametru przez referencję
        out.push(new Cell(this.eval(a.e, sc)));
        return;
      }
      let v = this.eval(a.e, sc);
      if (v instanceof PArr && LVAL_KINDS.has(a.e.k)) v = v.clone();
      out.push(v);
      void i;
    });
    if (hasNamed) {
      if (!fn) {
        const bf = this.currentBuiltinParams;
        if (bf) {
          for (const [k, v] of Object.entries(named)) {
            const pi = bf.indexOf(k);
            if (pi < 0) this.throwError('Error', `Unknown named parameter $${k}`);
            while (out.length < pi) out.push(undefined);
            out[pi] = v;
          }
        } else for (const v of Object.values(named)) out.push(v);
      } else {
        for (const [k, v] of Object.entries(named)) {
          const pi = fn.params.findIndex((p) => p.name === k);
          if (pi < 0) this.throwError('Error', `Unknown named parameter $${k}`);
          while (out.length < pi) out.push(undefined);
          out[pi] = v;
        }
      }
    }
    return out;
  }

  writeBack(args) {
    for (const a of args) if (a instanceof Cell && a.writeBack) a.writeBack.set(a.v);
  }

  evalCall(e, sc) {
    if (e.name !== undefined) {
      const lname = e.name.toLowerCase();
      const uf = this.functions.get(lname);
      this.line = e.line;
      if (uf) {
        const args = this.evalArgs(e.args, sc, uf);
        const r = this.callFunction(uf, args, null, null, null);
        this.writeBack(args);
        return r;
      }
      const bf = this.builtins[lname];
      if (bf) {
        if (e.args.length && e.args[e.args.length - 1].fcc) return this.makeNativeClosure(lname);
        this.currentBuiltinParams = bf.params || null;
        const args = this.evalArgs(e.args, sc, null, BY_REF[lname]);
        this.currentBuiltinParams = null;
        this.line = e.line;
        const r = bf.call(this, args, sc);
        this.writeBack(args);
        return r === undefined ? null : r;
      }
      this.throwError('Error', `Call to undefined function ${e.name}()`);
    }
    const callee = this.eval(e.callee, sc);
    return this.callValueWithNodes(callee, e.args, sc);
  }

  makeNativeClosure(lname) {
    const obj = new PObj(this.getClass('Closure'));
    obj.internal = { native: lname };
    return obj;
  }

  callValueWithNodes(callee, argNodes, sc) {
    const target = this.resolveCallable(callee);
    if (!target) this.throwError('Error', `Value not callable`);
    if (target.native) {
      const args = this.evalArgs(argNodes, sc, null, BY_REF[target.native]);
      const r = this.builtins[target.native].call(this, args, sc);
      this.writeBack(args);
      return r === undefined ? null : r;
    }
    const args = this.evalArgs(argNodes, sc, target.fn);
    const r = this.callFunction(target.fn, args, target.thisObj, target.cls, target.staticCls);
    this.writeBack(args);
    return r;
  }

  resolveCallable(v) {
    if (v instanceof PObj && v.internal && v.internal.fn) {
      const fn = v.internal.fn;
      return { fn, thisObj: fn.thisObj, cls: fn.cls, staticCls: fn.staticCls };
    }
    if (v instanceof PObj && v.internal && v.internal.native) return { native: v.internal.native };
    if (v instanceof PObj && this.findMethod(v.cls, '__invoke')) {
      const m = this.findMethod(v.cls, '__invoke');
      return { fn: m, thisObj: v, cls: m.cls, staticCls: v.cls };
    }
    if (typeof v === 'string') {
      if (v.includes('::')) {
        const [c, m] = v.split('::');
        const cls = this.getClass(c);
        const meth = this.findMethod(cls, m.toLowerCase());
        if (!meth) return null;
        return { fn: meth, thisObj: null, cls: meth.cls, staticCls: cls };
      }
      const l = v.toLowerCase();
      if (this.functions.has(l)) return { fn: this.functions.get(l), thisObj: null, cls: null, staticCls: null };
      if (this.builtins[l]) return { native: l };
      return null;
    }
    if (v instanceof PArr && v.size === 2) {
      const o = v.get(0);
      const m = this.toStr(v.get(1));
      if (o instanceof PObj) {
        const meth = this.findMethod(o.cls, m.toLowerCase());
        if (meth) return { fn: meth, thisObj: meth.static ? null : o, cls: meth.cls, staticCls: o.cls };
        if (o.cls.native && o.cls.native[m.toLowerCase()]) return { nativeMethod: true, obj: o, name: m };
        return null;
      }
      const cls = this.getClass(this.toStr(o));
      const meth = this.findMethod(cls, m.toLowerCase());
      if (meth) return { fn: meth, thisObj: null, cls: meth.cls, staticCls: cls };
    }
    return null;
  }

  isCallable(v) {
    try { return !!this.resolveCallable(v); } catch (e) { if (e instanceof PhpThrow) return false; throw e; }
  }

  // wywołanie wartości wywoływalnej z gotowymi wartościami argumentów (używane przez funkcje wbudowane)
  callValue(callee, args) {
    const t = this.resolveCallable(callee);
    if (!t) this.throwError('TypeError', `Argument must be a valid callback, ${typeName(callee)} given`);
    if (t.native) return this.builtins[t.native].call(this, args, this.globals) ?? null;
    if (t.nativeMethod) return this.callMethod(t.obj, t.name, args);
    const prepared = args.map((a, i) => (t.fn.params[i]?.byRef && !(a instanceof Cell) ? new Cell(a) : a));
    return this.callFunction(t.fn, prepared, t.thisObj, t.cls, t.staticCls);
  }

  checkParamType(fn, p, i, v) {
    if (!p.type || v === undefined) return v;
    let t = p.type.toLowerCase();
    let nullable = false;
    if (t.startsWith('?')) { nullable = true; t = t.slice(1); }
    const types = t.split('|');
    if (types.includes('null')) nullable = true;
    if (v === null && (nullable || (p.def && p.def.k === 'null'))) return v;
    if (types.includes('mixed')) return v;
    const tn = typeName(v);
    const fname = fn.cls ? `${fn.cls.name}::${fn.name}` : fn.name;
    const fail = () => this.throwError('TypeError', `${fname}(): Argument #${i + 1} ($${p.name}) must be of type ${p.type}, ${tn} given, called in ${this.displayPath()} on line ${this.line}`);
    for (const ty of types) {
      switch (ty) {
        case 'int':
          if (typeof v === 'number') return v;
          break;
        case 'float':
          if (v instanceof PFloat) return v;
          if (typeof v === 'number') return F(v);
          break;
        case 'string': if (typeof v === 'string') return v; break;
        case 'bool': if (typeof v === 'boolean') return v; break;
        case 'false': if (v === false) return v; break;
        case 'true': if (v === true) return v; break;
        case 'array': if (v instanceof PArr) return v; break;
        case 'iterable': if (v instanceof PArr || v instanceof PObj) return v; break;
        case 'callable': if (this.isCallable(v)) return v; break;
        case 'object': if (v instanceof PObj) return v; break;
        default: {
          if (v instanceof PObj) {
            let target = ty === 'self' || ty === 'static' ? fn.cls : this.classes.get(ty);
            if (target && this.isSubclass(v.cls, target)) return v;
          }
        }
      }
    }
    // tryb niestrict: koercja skalarów
    const scalarTypes = types.filter((x) => ['int', 'float', 'string', 'bool'].includes(x));
    if (scalarTypes.length && (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' || v instanceof PFloat)) {
      for (const ty of scalarTypes) {
        if (ty === 'int') {
          if (v instanceof PFloat && Number.isInteger(v.v)) return v.v;
          if (typeof v === 'string' && isNumericStr(v)) { const n = toJsNum(v); if (Number.isInteger(n)) return n; }
          if (typeof v === 'boolean') return v ? 1 : 0;
          if (v instanceof PFloat) { this.notice('Deprecated', `Implicit conversion from float ${floatToStr(v.v)} to int loses precision`); return Math.trunc(v.v); }
        }
        if (ty === 'float') {
          if (typeof v === 'string' && isNumericStr(v)) return F(toJsNum(v));
          if (typeof v === 'boolean') return F(v ? 1 : 0);
        }
        if (ty === 'string' && (typeof v === 'number' || v instanceof PFloat || typeof v === 'boolean')) return this.toStr(v);
        if (ty === 'bool' && (typeof v === 'number' || v instanceof PFloat || typeof v === 'string')) return toBool(v);
      }
    }
    if (v instanceof PObj && types.includes('string') && this.findMethod(v.cls, '__tostring')) return this.toStr(v);
    fail();
    return v;
  }

  callFunction(fn, args, thisObj, cls, staticCls) {
    if (fn.native) return fn.native(this, thisObj, args.map((a) => (a instanceof Cell ? a.v : a)));
    if (fn.abstract) this.throwError('Error', `Cannot call abstract method ${fn.cls.name}::${fn.name}()`);
    if (++this.depth > MAX_DEPTH) {
      this.depth = 0;
      this.fatal('Maximum function nesting level of \'400\' reached, aborting! (nieskończona rekurencja?)');
    }
    const sc = new Scope();
    sc.thisObj = thisObj;
    sc.cls = cls;
    sc.staticCls = staticCls || cls;
    sc.fn = fn;
    sc.fnName = fn.name;
    sc.args = args.map((a) => (a instanceof Cell ? a.v : a));
    if (fn.bound) for (const [k, c] of fn.bound) sc.vars.set(k, c);
    const params = fn.params;
    const callLine = this.line;
    for (let i = 0; i < params.length; i++) {
      const p = params[i];
      if (p.variadic) {
        const rest = new PArr();
        for (let j = i; j < args.length; j++) rest.push(args[j] instanceof Cell ? args[j].v : args[j]);
        sc.vars.set(p.name, new Cell(rest));
        break;
      }
      let a = args[i];
      if (a === undefined) {
        if (p.def) { a = this.eval(p.def, sc); if (a instanceof PArr) a = a.clone(); }
        else {
          const required = params.filter((x) => !x.def && !x.variadic).length;
          const fname = fn.cls ? `${fn.cls.name}::${fn.name}` : fn.name;
          this.depth--;
          this.throwError('ArgumentCountError', `Too few arguments to function ${fname}(), ${args.filter((x) => x !== undefined).length} passed in ${this.displayPath()} on line ${callLine} and ${params.some((x) => x.def) ? 'at least' : 'exactly'} ${required} expected`);
        }
        sc.vars.set(p.name, new Cell(a));
      } else if (p.byRef && a instanceof Cell) {
        sc.vars.set(p.name, a);
      } else {
        let v = a instanceof Cell ? a.v : a;
        v = this.checkParamType(fn, p, i, v);
        sc.vars.set(p.name, new Cell(v));
      }
      if (p.promote && thisObj) thisObj.props.set(p.name, sc.vars.get(p.name).v);
    }
    let result = null;
    try {
      if (fn.arrowExpr) {
        // funkcja strzałkowa widzi zmienne z otaczającego zakresu (przez wartość)
        const parent = fn.parentScope;
        for (const [k, c] of parent.vars) if (!sc.vars.has(k)) sc.vars.set(k, new Cell(c.v instanceof PArr ? c.v.clone() : c.v));
        result = this.eval(fn.arrowExpr, sc);
      } else {
        const r = this.execBlock(fn.body, sc);
        if (r && r.t === 'r') result = r.v;
      }
    } finally {
      this.depth--;
    }
    if (fn.decl && fn.decl.ret) {
      const rt = fn.decl.ret.toLowerCase();
      if (rt === 'void' && result !== null) { /* błąd kompilacji w PHP — pomijamy */ }
      else if (rt !== 'void' && rt !== 'mixed' && rt !== 'never' && rt !== 'static' && rt !== 'self') {
        try {
          result = this.checkParamType({ ...fn, name: fn.name }, { type: fn.decl.ret, name: 'return' }, 0, result);
        } catch (err) {
          if (err instanceof PhpThrow) {
            const fname = fn.cls ? `${fn.cls.name}::${fn.name}` : fn.name;
            this.throwError('TypeError', `${fname}(): Return value must be of type ${fn.decl.ret}, ${typeName(result)} returned`);
          }
          throw err;
        }
      }
    }
    return result;
  }

  invokeMethod(obj, name, argNodes, sc) {
    const lname = name.toLowerCase();
    if (obj.internal && obj.internal.fn && (lname === 'call' || lname === '__invoke')) {
      const args = this.evalArgs(argNodes, sc, obj.internal.fn);
      if (lname === 'call') {
        const newThis = args.shift();
        return this.callFunction(obj.internal.fn, args, newThis, newThis.cls, newThis.cls);
      }
      return this.callFunction(obj.internal.fn, args, obj.internal.fn.thisObj, obj.internal.fn.cls, obj.internal.fn.staticCls);
    }
    const m = this.findMethod(obj.cls, lname);
    if (!m) {
      if (obj.cls.native && obj.cls.native[lname]) {
        const args = this.evalArgs(argNodes, sc, null, obj.cls.nativeRefs?.[lname]);
        const r = obj.cls.native[lname](obj, args, sc);
        this.writeBack(args);
        return r === undefined ? null : r;
      }
      const magic = this.findMethod(obj.cls, '__call');
      if (magic) {
        const args = this.evalArgs(argNodes, sc, null);
        return this.callFunction(magic, [name, PArr.from(args)], obj, magic.cls, obj.cls);
      }
      this.throwError('Error', `Call to undefined method ${obj.cls.name}::${name}()`);
    }
    this.checkMethodVisibility(m, obj.cls, sc);
    const args = this.evalArgs(argNodes, sc, m);
    const r = this.callFunction(m, args, m.static ? null : obj, m.cls, obj.cls);
    this.writeBack(args);
    return r;
  }

  checkMethodVisibility(m, cls, sc) {
    if (m.visibility === 'public') return;
    const ctx = sc && sc.cls;
    const ok = ctx && (m.visibility === 'private' ? ctx === m.cls : this.isSubclass(ctx, m.cls) || this.isSubclass(m.cls, ctx));
    if (!ok) this.throwError('Error', `Call to ${m.visibility} method ${cls.name}::${m.name}() from ${ctx ? `scope ${ctx.name}` : 'global scope'}`);
  }

  // wywołanie metody z gotowymi wartościami
  callMethod(obj, name, args) {
    const lname = name.toLowerCase();
    const m = this.findMethod(obj.cls, lname);
    if (!m) {
      if (obj.cls.native && obj.cls.native[lname]) return obj.cls.native[lname](obj, args, this.globals) ?? null;
      this.throwError('Error', `Call to undefined method ${obj.cls.name}::${name}()`);
    }
    return this.callFunction(m, args, m.static ? null : obj, m.cls, obj.cls);
  }

  evalStaticCall(e, sc) {
    const cls = this.resolveClassRef(e.cls, sc);
    const lname = e.name.toLowerCase();
    const isParentLike = e.cls.k === 'name' && ['parent', 'self', 'static'].includes(e.cls.name.toLowerCase());
    const m = this.findMethod(cls, lname);
    this.line = e.line;
    if (!m) {
      if (cls.staticNative && cls.staticNative[lname]) {
        const args = this.evalArgs(e.args, sc, null);
        return cls.staticNative[lname](args, sc) ?? null;
      }
      if (cls.native && cls.native[lname] && sc.thisObj) {
        const args = this.evalArgs(e.args, sc, null);
        return cls.native[lname](sc.thisObj, args, sc) ?? null;
      }
      const magic = this.findMethod(cls, '__callstatic');
      if (magic) {
        const args = this.evalArgs(e.args, sc, null);
        return this.callFunction(magic, [e.name, PArr.from(args)], null, magic.cls, cls);
      }
      this.throwError('Error', `Call to undefined method ${cls.name}::${e.name}()`);
    }
    this.checkMethodVisibility(m, cls, sc);
    const args = this.evalArgs(e.args, sc, m);
    let r;
    if (m.static) r = this.callFunction(m, args, null, m.cls, isParentLike && sc.staticCls ? sc.staticCls : cls);
    else if (sc.thisObj && this.isSubclass(sc.thisObj.cls, m.cls)) r = this.callFunction(m, args, sc.thisObj, m.cls, sc.thisObj.cls);
    else this.throwError('Error', `Non-static method ${cls.name}::${m.name}() cannot be called statically`);
    this.writeBack(args);
    return r;
  }
}

function strInc(s) {
  // inkrementacja łańcucha w stylu Perla: "a" → "b", "Az" → "Ba", "zz" → "aaa"
  const chars = s.split('');
  let i = chars.length - 1;
  for (;;) {
    const c = chars[i];
    if (c === 'z') { chars[i] = 'a'; }
    else if (c === 'Z') { chars[i] = 'A'; }
    else if (c === '9') { chars[i] = '0'; }
    else if (/[a-yA-Y0-8]/.test(c)) { chars[i] = String.fromCharCode(c.charCodeAt(0) + 1); return chars.join(''); }
    else return chars.join('');
    i--;
    if (i < 0) {
      const f = chars[0];
      chars.unshift(f === 'a' ? 'a' : f === 'A' ? 'A' : '1');
      return chars.join('');
    }
  }
}

export const BUILTIN_CONSTS = {
  PHP_EOL: '\n',
  PHP_VERSION: '8.3.0',
  PHP_MAJOR_VERSION: 8,
  PHP_MINOR_VERSION: 3,
  PHP_OS: 'Linux',
  PHP_OS_FAMILY: 'Linux',
  PHP_INT_MAX: Number.MAX_SAFE_INTEGER,
  PHP_INT_MIN: Number.MIN_SAFE_INTEGER,
  PHP_INT_SIZE: 8,
  PHP_FLOAT_EPSILON: F(Number.EPSILON),
  PHP_FLOAT_MAX: F(Number.MAX_VALUE),
  PHP_FLOAT_MIN: F(2.2250738585072014e-308),
  NAN: F(NaN),
  INF: F(Infinity),
  M_PI: F(Math.PI),
  M_E: F(Math.E),
  M_SQRT2: F(Math.SQRT2),
  E_ALL: 32767,
  E_ERROR: 1,
  E_WARNING: 2,
  E_PARSE: 4,
  E_NOTICE: 8,
  E_STRICT: 2048,
  E_DEPRECATED: 8192,
  E_USER_ERROR: 256,
  E_USER_WARNING: 512,
  E_USER_NOTICE: 1024,
  E_USER_DEPRECATED: 16384,
  DIRECTORY_SEPARATOR: '/',
  PATH_SEPARATOR: ':',
  SORT_REGULAR: 0,
  SORT_NUMERIC: 1,
  SORT_STRING: 2,
  SORT_FLAG_CASE: 8,
  SORT_NATURAL: 6,
  COUNT_RECURSIVE: 1,
  FILE_APPEND: 8,
  FILE_IGNORE_NEW_LINES: 2,
  FILE_SKIP_EMPTY_LINES: 4,
  FILE_USE_INCLUDE_PATH: 1,
  LOCK_SH: 1,
  LOCK_EX: 2,
  LOCK_UN: 3,
  SEEK_SET: 0,
  SEEK_CUR: 1,
  SEEK_END: 2,
  JSON_PRETTY_PRINT: 128,
  JSON_UNESCAPED_UNICODE: 256,
  JSON_UNESCAPED_SLASHES: 64,
  JSON_THROW_ON_ERROR: 4194304,
  JSON_ERROR_NONE: 0,
  JSON_NUMERIC_CHECK: 32,
  JSON_FORCE_OBJECT: 16,
  ENT_QUOTES: 3,
  ENT_COMPAT: 2,
  ENT_NOQUOTES: 0,
  ENT_HTML5: 48,
  ENT_HTML401: 0,
  ENT_SUBSTITUTE: 8,
  STR_PAD_RIGHT: 1,
  STR_PAD_LEFT: 0,
  STR_PAD_BOTH: 2,
  PREG_SPLIT_NO_EMPTY: 1,
  PREG_PATTERN_ORDER: 1,
  PREG_SET_ORDER: 2,
  ARRAY_FILTER_USE_KEY: 2,
  ARRAY_FILTER_USE_BOTH: 1,
  FILTER_VALIDATE_INT: 257,
  FILTER_VALIDATE_BOOLEAN: 258,
  FILTER_VALIDATE_BOOL: 258,
  FILTER_VALIDATE_FLOAT: 259,
  FILTER_VALIDATE_REGEXP: 272,
  FILTER_VALIDATE_URL: 273,
  FILTER_VALIDATE_EMAIL: 274,
  FILTER_VALIDATE_IP: 275,
  FILTER_DEFAULT: 516,
  FILTER_UNSAFE_RAW: 516,
  FILTER_SANITIZE_SPECIAL_CHARS: 515,
  FILTER_SANITIZE_FULL_SPECIAL_CHARS: 522,
  FILTER_SANITIZE_EMAIL: 517,
  FILTER_SANITIZE_NUMBER_INT: 519,
  FILTER_SANITIZE_STRING: 513,
  FILTER_NULL_ON_FAILURE: 134217728,
  INPUT_GET: 1,
  INPUT_POST: 0,
  INPUT_COOKIE: 2,
  INPUT_SERVER: 5,
  PASSWORD_DEFAULT: '2y',
  PASSWORD_BCRYPT: '2y',
  PASSWORD_ARGON2ID: 'argon2id',
  PHP_SESSION_DISABLED: 0,
  PHP_SESSION_NONE: 1,
  PHP_SESSION_ACTIVE: 2,
  MB_CASE_UPPER: 0,
  MB_CASE_LOWER: 1,
  MB_CASE_TITLE: 2,
  PHP_ROUND_HALF_UP: 1,
  PHP_ROUND_HALF_DOWN: 2,
  PHP_ROUND_HALF_EVEN: 3,
  PHP_ROUND_HALF_ODD: 4,
  MYSQLI_ASSOC: 1,
  MYSQLI_NUM: 2,
  MYSQLI_BOTH: 3,
  DATE_ATOM: 'Y-m-d\\TH:i:sP',
  LC_ALL: 6,
  CAL_GREGORIAN: 0,
};
