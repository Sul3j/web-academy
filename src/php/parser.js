// Parser podzbioru PHP 8 — buduje drzewo składniowe (AST) z tokenów.
import { tokenize, PhpParseError } from './lexer.js';

const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '.=', '%=', '**=', '??=', '&=', '|=', '^=', '<<=', '>>=']);

// moc wiązania operatorów binarnych (im wyżej, tym mocniej wiąże)
const BIN = {
  or: 1, xor: 2, and: 3,
  '??': 6, '||': 7, '&&': 8, '|': 9, '^': 10, '&': 11,
  '==': 12, '!=': 12, '===': 12, '!==': 12, '<>': 12, '<=>': 12,
  '<': 13, '<=': 13, '>': 13, '>=': 13,
  '.': 14, '<<': 15, '>>': 15, '+': 16, '-': 16, '*': 17, '/': 17, '%': 17,
  instanceof: 19, '**': 21,
};
const RIGHT_ASSOC = new Set(['??', '**']);
const MAGIC = new Set(['__LINE__', '__FILE__', '__DIR__', '__FUNCTION__', '__CLASS__', '__METHOD__', '__NAMESPACE__']);
const MODIFIERS = new Set(['public', 'private', 'protected', 'static', 'abstract', 'final', 'readonly', 'var']);

const KEYWORDS = new Set(['echo', 'print', 'if', 'else', 'elseif', 'endif', 'while', 'endwhile', 'do', 'for', 'endfor', 'foreach', 'endforeach', 'as',
  'switch', 'endswitch', 'case', 'default', 'break', 'continue', 'return', 'function', 'fn', 'class', 'interface', 'trait', 'extends', 'implements',
  'new', 'public', 'private', 'protected', 'static', 'abstract', 'final', 'const', 'global', 'try', 'catch', 'finally', 'throw', 'match',
  'isset', 'unset', 'empty', 'array', 'list', 'include', 'require', 'include_once', 'require_once', 'and', 'or', 'xor', 'instanceof', 'use', 'namespace']);

const tokDesc = (t) => {
  if (!t || t.t === 'eof') return 'end of file';
  if (t.t === 'var') return `variable "$${t.v}"`;
  if (t.t === 'id') return KEYWORDS.has(t.v.toLowerCase()) ? `token "${t.v}"` : `identifier "${t.v}"`;
  if (t.t === 'num') return `integer "${t.v}"`;
  if (t.t === 'str' || t.t === 'tpl') return 'string content';
  if (t.t === 'html') return 'inline html';
  if (t.t === 'cast') return `"(${t.v})"`;
  return `token "${t.v}"`;
};

export class Parser {
  constructor(tokens) {
    this.toks = tokens;
    this.p = 0;
  }
  peek(o = 0) { return this.toks[Math.min(this.p + o, this.toks.length - 1)]; }
  next() { return this.toks[this.p++]; }
  isOp(v, o = 0) { const t = this.peek(o); return t.t === 'op' && t.v === v; }
  isKw(v, o = 0) { const t = this.peek(o); return t.t === 'id' && t.v.toLowerCase() === v; }
  acceptOp(v) { if (this.isOp(v)) { this.p++; return true; } return false; }
  acceptKw(v) { if (this.isKw(v)) { this.p++; return true; } return false; }
  error(t = this.peek(), expecting) {
    let msg = `syntax error, unexpected ${tokDesc(t)}`;
    if (expecting) msg += `, expecting "${expecting}"`;
    throw new PhpParseError(msg, t.line);
  }
  expectOp(v) { if (!this.acceptOp(v)) this.error(this.peek(), v); }
  expectKw(v) { if (!this.acceptKw(v)) this.error(this.peek(), v); }
  semi() {
    if (this.acceptOp(';')) return;
    if (this.peek().t === 'html' || this.peek().t === 'eof') {
      // brak średnika przed końcem pliku
    }
    this.error(this.peek(), ';');
  }
  ident() {
    const t = this.next();
    if (t.t !== 'id') this.error(t);
    return t.v;
  }

  parseProgram() {
    const body = [];
    while (this.peek().t !== 'eof') body.push(this.statement());
    return body;
  }

  statementsUntil(kws) {
    const body = [];
    while (!kws.some((k) => this.isKw(k)) && this.peek().t !== 'eof') body.push(this.statement());
    if (this.peek().t === 'eof') this.error(this.peek());
    return body;
  }

  block() {
    this.expectOp('{');
    const body = [];
    while (!this.isOp('}')) {
      if (this.peek().t === 'eof') this.error(this.peek());
      body.push(this.statement());
    }
    this.p++;
    return body;
  }

  bodyStmt() {
    if (this.isOp('{')) return this.block();
    return [this.statement()];
  }

  statement() {
    const t = this.peek();
    const line = t.line;
    const S = (o) => ({ line, ...o });
    if (t.t === 'html') { this.p++; return S({ k: 'html', v: t.v }); }
    if (t.t === 'op') {
      if (t.v === '{') return S({ k: 'block', body: this.block() });
      if (t.v === ';') { this.p++; return S({ k: 'nop' }); }
    }
    if (t.t === 'id') {
      const kw = t.v.toLowerCase();
      switch (kw) {
        case 'echo': {
          this.p++;
          const args = [this.expr()];
          while (this.acceptOp(',')) args.push(this.expr());
          this.semi();
          return S({ k: 'echo', args });
        }
        case 'if': return this.ifStmt();
        case 'while': {
          this.p++;
          this.expectOp('(');
          const cond = this.expr();
          this.expectOp(')');
          let body;
          if (this.acceptOp(':')) { body = this.statementsUntil(['endwhile']); this.p++; this.semi(); } else body = this.bodyStmt();
          return S({ k: 'while', cond, body });
        }
        case 'do': {
          this.p++;
          const body = this.bodyStmt();
          this.expectKw('while');
          this.expectOp('(');
          const cond = this.expr();
          this.expectOp(')');
          this.semi();
          return S({ k: 'dowhile', cond, body });
        }
        case 'for': {
          this.p++;
          this.expectOp('(');
          const list = (end) => {
            const a = [];
            if (this.isOp(end)) return a;
            a.push(this.expr());
            while (this.acceptOp(',')) a.push(this.expr());
            return a;
          };
          const init = list(';'); this.expectOp(';');
          const cond = list(';'); this.expectOp(';');
          const step = list(')'); this.expectOp(')');
          let body;
          if (this.acceptOp(':')) { body = this.statementsUntil(['endfor']); this.p++; this.semi(); } else body = this.bodyStmt();
          return S({ k: 'for', init, cond, step, body });
        }
        case 'foreach': {
          this.p++;
          this.expectOp('(');
          const subject = this.expr();
          this.expectKw('as');
          let byRef = this.acceptOp('&');
          let first = this.expr(22);
          let keyT = null;
          let valT = first;
          if (this.acceptOp('=>')) {
            keyT = first;
            byRef = this.acceptOp('&');
            valT = this.expr(22);
          }
          this.expectOp(')');
          let body;
          if (this.acceptOp(':')) { body = this.statementsUntil(['endforeach']); this.p++; this.semi(); } else body = this.bodyStmt();
          return S({ k: 'foreach', subject, keyT, valT, byRef, body });
        }
        case 'switch': return this.switchStmt();
        case 'break':
        case 'continue': {
          this.p++;
          let nLev = 1;
          if (this.peek().t === 'num') nLev = this.next().v;
          this.semi();
          return S({ k: kw, n: nLev });
        }
        case 'return': {
          this.p++;
          let e = null;
          if (!this.isOp(';') && this.peek().t !== 'eof') e = this.expr();
          this.semi();
          return S({ k: 'return', e });
        }
        case 'function':
          if (this.peek(1).t === 'id' || (this.isOp('&', 1) && this.peek(2).t === 'id')) return this.funcDecl();
          break;
        case 'abstract':
        case 'final':
        case 'readonly':
        case 'class':
          if (kw === 'class' || this.isKw('class', 1) || this.isKw('class', 2)) return this.classDecl();
          break;
        case 'interface':
        case 'trait':
          return this.classDecl();
        case 'try': return this.tryStmt();
        case 'throw': {
          this.p++;
          const e = this.expr();
          this.semi();
          return S({ k: 'throw', e });
        }
        case 'global': {
          this.p++;
          const names = [];
          do {
            const v = this.next();
            if (v.t !== 'var') this.error(v);
            names.push(v.v);
          } while (this.acceptOp(','));
          this.semi();
          return S({ k: 'global', names });
        }
        case 'static':
          if (this.peek(1).t === 'var') {
            this.p++;
            const vars = [];
            do {
              const v = this.next();
              const init = this.acceptOp('=') ? this.expr() : null;
              vars.push({ name: v.v, init });
            } while (this.acceptOp(','));
            this.semi();
            return S({ k: 'static', vars });
          }
          break;
        case 'unset': {
          this.p++;
          this.expectOp('(');
          const args = [];
          if (!this.isOp(')')) {
            args.push(this.expr());
            while (this.acceptOp(',')) { if (this.isOp(')')) break; args.push(this.expr()); }
          }
          this.expectOp(')');
          this.semi();
          return S({ k: 'unset', args });
        }
        case 'const': {
          this.p++;
          const items = [];
          do {
            const name = this.ident();
            this.expectOp('=');
            items.push({ name, e: this.expr() });
          } while (this.acceptOp(','));
          this.semi();
          return S({ k: 'const', items });
        }
        case 'namespace': {
          this.p++;
          if (this.peek().t === 'id') this.p++;
          if (this.isOp('{')) return S({ k: 'block', body: this.block() });
          this.semi();
          return S({ k: 'nop' });
        }
        case 'use': {
          this.p++;
          while (!this.isOp(';') && this.peek().t !== 'eof') this.p++;
          this.semi();
          return S({ k: 'nop' });
        }
        case 'declare': {
          this.p++;
          this.expectOp('(');
          while (!this.isOp(')')) this.p++;
          this.p++;
          this.semi();
          return S({ k: 'nop' });
        }
        default:
      }
    }
    const e = this.expr();
    this.semi();
    return S({ k: 'expr', e });
  }

  ifStmt() {
    const line = this.next().line;
    this.expectOp('(');
    const cond = this.expr();
    this.expectOp(')');
    const node = { k: 'if', line, cond, then: null, elifs: [], els: null };
    if (this.acceptOp(':')) {
      node.then = this.statementsUntil(['elseif', 'else', 'endif']);
      for (;;) {
        if (this.acceptKw('elseif')) {
          this.expectOp('(');
          const c = this.expr();
          this.expectOp(')');
          this.expectOp(':');
          node.elifs.push({ cond: c, body: this.statementsUntil(['elseif', 'else', 'endif']) });
        } else if (this.acceptKw('else')) {
          if (this.isKw('if')) this.error(this.peek(), ':');
          this.expectOp(':');
          node.els = this.statementsUntil(['endif']);
        } else break;
      }
      this.expectKw('endif');
      this.semi();
      return node;
    }
    node.then = this.bodyStmt();
    for (;;) {
      if (this.isKw('elseif') || (this.isKw('else') && this.isKw('if', 1))) {
        if (this.isKw('else')) this.p++;
        this.p++;
        this.expectOp('(');
        const c = this.expr();
        this.expectOp(')');
        node.elifs.push({ cond: c, body: this.bodyStmt() });
      } else if (this.acceptKw('else')) {
        node.els = this.bodyStmt();
        break;
      } else break;
    }
    return node;
  }

  switchStmt() {
    const line = this.next().line;
    this.expectOp('(');
    const subject = this.expr();
    this.expectOp(')');
    const alt = this.acceptOp(':');
    if (!alt) this.expectOp('{');
    const endCheck = () => (alt ? this.isKw('endswitch') : this.isOp('}'));
    const cases = [];
    while (!endCheck()) {
      if (this.peek().t === 'eof') this.error(this.peek());
      if (this.peek().t === 'op' && this.peek().v === ';') { this.p++; continue; }
      if (this.peek().t === 'html' && /^\s*$/.test(this.peek().v) && cases.length === 0) { this.p++; continue; }
      let test;
      if (this.acceptKw('case')) test = this.expr();
      else if (this.acceptKw('default')) test = null;
      else this.error(this.peek());
      if (!this.acceptOp(':')) this.expectOp(';');
      const body = [];
      while (!this.isKw('case') && !this.isKw('default') && !endCheck()) {
        if (this.peek().t === 'eof') this.error(this.peek());
        body.push(this.statement());
      }
      cases.push({ test, body });
    }
    this.p++;
    if (alt) this.semi();
    return { k: 'switch', line, subject, cases };
  }

  tryStmt() {
    const line = this.next().line;
    const body = this.block();
    const catches = [];
    let fin = null;
    while (this.acceptKw('catch')) {
      this.expectOp('(');
      const types = [this.ident()];
      while (this.acceptOp('|')) types.push(this.ident());
      let v = null;
      if (this.peek().t === 'var') v = this.next().v;
      this.expectOp(')');
      catches.push({ types, v, body: this.block() });
    }
    if (this.acceptKw('finally')) fin = this.block();
    if (!catches.length && !fin) this.error(this.peek(), 'catch');
    return { k: 'try', line, body, catches, fin };
  }

  skipType() {
    // pomija deklarację typu, np. ?int, string|null, array, self
    let type = '';
    if (this.isOp('?')) { this.p++; type += '?'; }
    for (;;) {
      const t = this.peek();
      if (t.t === 'id') { type += t.v; this.p++; }
      else break;
      if (this.isOp('|')) { this.p++; type += '|'; continue; }
      if (this.isOp('&') && this.peek(1).t === 'id') { this.p++; type += '&'; continue; }
      break;
    }
    return type || null;
  }

  params() {
    this.expectOp('(');
    const ps = [];
    while (!this.isOp(')')) {
      const p = { name: null, def: null, byRef: false, variadic: false, type: null, promote: null, readonly: false };
      while (this.peek().t === 'id' && ['public', 'private', 'protected', 'readonly'].includes(this.peek().v.toLowerCase())) {
        const m = this.next().v.toLowerCase();
        if (m === 'readonly') { p.readonly = true; if (!p.promote) p.promote = 'public'; } else p.promote = m;
      }
      if (this.peek().t === 'id' || this.isOp('?')) p.type = this.skipType();
      if (this.acceptOp('&')) p.byRef = true;
      if (this.acceptOp('...')) p.variadic = true;
      const v = this.next();
      if (v.t !== 'var') this.error(v, 'variable');
      p.name = v.v;
      if (this.acceptOp('=')) p.def = this.expr();
      ps.push(p);
      if (!this.acceptOp(',')) break;
    }
    this.expectOp(')');
    return ps;
  }

  funcDecl() {
    const line = this.next().line;
    const byRefRet = this.acceptOp('&');
    const name = this.ident();
    const params = this.params();
    let ret = null;
    if (this.acceptOp(':')) ret = this.skipType();
    const body = this.block();
    return { k: 'func', line, name, params, body, byRefRet, ret };
  }

  classDecl() {
    const line = this.peek().line;
    const mods = new Set();
    while (['abstract', 'final', 'readonly'].includes(this.peek().v?.toLowerCase?.())) mods.add(this.next().v.toLowerCase());
    const kind = this.next().v.toLowerCase(); // class / interface / trait
    const name = this.ident();
    let parent = null;
    const interfaces = [];
    if (this.acceptKw('extends')) {
      parent = this.ident();
      if (kind === 'interface') { interfaces.push(parent); parent = null; while (this.acceptOp(',')) interfaces.push(this.ident()); }
    }
    if (this.acceptKw('implements')) {
      do interfaces.push(this.ident()); while (this.acceptOp(','));
    }
    this.expectOp('{');
    const consts = [];
    const props = [];
    const methods = [];
    const traits = [];
    while (!this.acceptOp('}')) {
      if (this.peek().t === 'eof') this.error(this.peek());
      if (this.acceptKw('use')) {
        do traits.push(this.ident()); while (this.acceptOp(','));
        if (this.isOp('{')) { while (!this.acceptOp('}')) this.p++; } else this.semi();
        continue;
      }
      const m = { visibility: 'public', static: false, abstract: false, readonly: mods.has('readonly'), final: false };
      while (this.peek().t === 'id' && MODIFIERS.has(this.peek().v.toLowerCase())) {
        const mod = this.next().v.toLowerCase();
        if (mod === 'public' || mod === 'private' || mod === 'protected') m.visibility = mod;
        else if (mod === 'var') m.visibility = 'public';
        else m[mod] = true;
      }
      const mline = this.peek().line;
      if (this.acceptKw('const')) {
        if (this.peek().t === 'id' && this.peek(1).t === 'id') this.p++; // typ stałej
        do {
          const cname = this.ident();
          this.expectOp('=');
          consts.push({ name: cname, e: this.expr(), visibility: m.visibility });
        } while (this.acceptOp(','));
        this.semi();
        continue;
      }
      if (this.acceptKw('function')) {
        const byRefRet = this.acceptOp('&');
        const t = this.next();
        if (t.t !== 'id') this.error(t);
        const params = this.params();
        let ret = null;
        if (this.acceptOp(':')) ret = this.skipType();
        let body = null;
        if (this.isOp('{')) body = this.block();
        else { this.semi(); m.abstract = true; }
        methods.push({ ...m, name: t.v, params, body, byRefRet, ret, line: mline });
        continue;
      }
      let type = null;
      if (this.peek().t !== 'var') type = this.skipType();
      do {
        const v = this.next();
        if (v.t !== 'var') this.error(v, 'variable');
        const def = this.acceptOp('=') ? this.expr() : null;
        props.push({ ...m, name: v.v, def, type, line: mline });
      } while (this.acceptOp(','));
      this.semi();
    }
    return { k: 'class', line, kind, name, parent, interfaces, abstract: mods.has('abstract'), final: mods.has('final'), consts, props, methods, traits };
  }

  // ---------------- wyrażenia ----------------

  expr(minBp = 0) {
    let left = this.prefix();
    for (;;) {
      const t = this.peek();
      if (t.t === 'op' && ASSIGN_OPS.has(t.v) && isLvalue(left)) {
        this.p++;
        if (t.v === '=' && this.isOp('&')) {
          this.p++;
          const src = this.expr(4);
          left = { k: 'assignRef', line: t.line, target: left, src };
        } else {
          const value = this.expr(4);
          left = { k: 'assign', line: t.line, op: t.v, target: left, value };
        }
        continue;
      }
      let op = null;
      if (t.t === 'op') op = t.v;
      else if (t.t === 'id') {
        const l = t.v.toLowerCase();
        if (l === 'and' || l === 'or' || l === 'xor' || l === 'instanceof') op = l;
      }
      if (op === '?') {
        if (5 <= minBp) break;
        this.p++;
        if (this.acceptOp(':')) {
          const els = this.expr(5);
          left = { k: 'tern', line: t.line, cond: left, then: null, els };
        } else {
          const then = this.expr(0);
          this.expectOp(':');
          const els = this.expr(5);
          left = { k: 'tern', line: t.line, cond: left, then, els };
        }
        continue;
      }
      if (op === null || !(op in BIN)) break;
      const bp = BIN[op];
      if (bp <= minBp) break;
      this.p++;
      if (op === 'instanceof') {
        let cls;
        const c = this.peek();
        if (c.t === 'id') { this.p++; cls = { k: 'name', name: c.v }; } else cls = this.prefix();
        left = { k: 'instanceof', line: t.line, e: left, cls };
        continue;
      }
      const right = this.expr(RIGHT_ASSOC.has(op) ? bp - 1 : bp);
      left = { k: 'bin', line: t.line, op, l: left, r: right };
    }
    return left;
  }

  args() {
    this.expectOp('(');
    const args = [];
    while (!this.isOp(')')) {
      if (this.isOp('...') && this.isOp(')', 1)) { this.p++; args.push({ fcc: true }); break; }
      if (this.acceptOp('...')) args.push({ spread: true, e: this.expr() });
      else if (this.peek().t === 'id' && this.isOp(':', 1) && !this.isOp('::', 1)) {
        const name = this.next().v;
        this.p++;
        args.push({ name, e: this.expr() });
      } else args.push({ e: this.expr() });
      if (!this.acceptOp(',')) break;
    }
    this.expectOp(')');
    return args;
  }

  arrayItems(close) {
    const items = [];
    while (!this.isOp(close)) {
      if (this.isOp(',')) { this.p++; items.push(null); continue; }
      if (this.acceptOp('...')) { items.push({ spread: true, value: this.expr() }); }
      else {
        let byRef = this.acceptOp('&');
        let v = this.expr();
        let key = null;
        if (this.acceptOp('=>')) {
          key = v;
          byRef = this.acceptOp('&');
          v = this.expr();
        }
        items.push({ key, value: v, byRef });
      }
      if (!this.acceptOp(',')) break;
    }
    this.expectOp(close);
    return items;
  }

  closure(isStatic) {
    const line = this.peek().line;
    const kw = this.next().v.toLowerCase();
    if (kw === 'fn') {
      const byRef = this.acceptOp('&');
      const params = this.params();
      if (this.acceptOp(':')) this.skipType();
      this.expectOp('=>');
      const body = this.expr(4);
      return { k: 'arrow', line, params, body, byRef, isStatic };
    }
    const byRef = this.acceptOp('&');
    const params = this.params();
    const uses = [];
    if (this.acceptKw('use')) {
      this.expectOp('(');
      while (!this.isOp(')')) {
        const r = this.acceptOp('&');
        const v = this.next();
        if (v.t !== 'var') this.error(v);
        uses.push({ name: v.v, byRef: r });
        if (!this.acceptOp(',')) break;
      }
      this.expectOp(')');
    }
    if (this.acceptOp(':')) this.skipType();
    const body = this.block();
    return { k: 'closure', line, params, uses, body, byRef, isStatic };
  }

  prefix() {
    const t = this.next();
    const line = t.line;
    let e;
    switch (t.t) {
      case 'var': e = { k: 'var', line, name: t.v }; break;
      case 'num': e = { k: 'num', line, v: t.v, f: t.f }; break;
      case 'str': e = { k: 'str', line, v: t.v }; break;
      case 'tpl':
        if (t.v.every((p) => typeof p === 'string')) e = { k: 'str', line, v: t.v.join('') };
        else e = { k: 'interp', line, parts: t.v.map((p) => (typeof p === 'string' ? p : parseSubExpr(p.src, line))) };
        break;
      case 'cast': e = { k: 'cast', line, type: t.v, e: this.expr(20) }; break;
      case 'op':
        switch (t.v) {
          case '(': e = this.expr(); this.expectOp(')'); e = { ...e, paren: true }; break;
          case '[': e = { k: 'arr', line, items: this.arrayItems(']') }; break;
          case '-': case '+': case '~': {
            const operand = this.expr(20);
            if (t.v === '-' && operand.k === 'num' && !operand.paren) e = { ...operand, v: -operand.v };
            else e = { k: 'un', line, op: t.v, e: operand };
            break;
          }
          case '!': e = { k: 'un', line, op: '!', e: this.expr(18) }; break;
          case '@': e = { k: 'silence', line, e: this.expr(20) }; break;
          case '++': case '--': e = { k: 'incdec', line, op: t.v, prefix: true, target: this.expr(22) }; break;
          case '$': {
            if (this.acceptOp('{')) { const inner = this.expr(); this.expectOp('}'); e = { k: 'varvar', line, e: inner }; }
            else e = { k: 'varvar', line, e: this.prefixNoPostfix() };
            break;
          }
          case '&': this.error(t); break;
          default: this.error(t);
        }
        break;
      case 'id': {
        const name = t.v;
        const kw = name.toLowerCase();
        if (kw === 'true') { e = { k: 'bool', line, v: true }; break; }
        if (kw === 'false') { e = { k: 'bool', line, v: false }; break; }
        if (kw === 'null') { e = { k: 'null', line }; break; }
        if (kw === 'array' && this.isOp('(')) { this.p++; e = { k: 'arr', line, items: this.arrayItems(')') }; break; }
        if (kw === 'list' && this.isOp('(')) { this.p++; e = { k: 'arr', line, items: this.arrayItems(')'), list: true }; break; }
        if (kw === 'isset' && this.isOp('(')) { const a = this.args(); e = { k: 'isset', line, args: a.map((x) => x.e) }; break; }
        if (kw === 'empty' && this.isOp('(')) { this.p++; const x = this.expr(); this.expectOp(')'); e = { k: 'empty', line, e: x }; break; }
        if (kw === 'exit' || kw === 'die') {
          let x = null;
          if (this.acceptOp('(')) { if (!this.isOp(')')) x = this.expr(); this.expectOp(')'); }
          e = { k: 'exit', line, e: x };
          break;
        }
        if (kw === 'print') { e = { k: 'print', line, e: this.expr(4) }; break; }
        if (kw === 'echo') this.error(t);
        if (kw === 'new') {
          let cls;
          const c = this.peek();
          if (c.t === 'id' && c.v.toLowerCase() === 'class') this.error(c);
          if (c.t === 'id') { this.p++; cls = { k: 'name', name: c.v }; }
          else if (c.t === 'var') { this.p++; cls = { k: 'var', line, name: c.v }; while (this.isOp('->') || this.isOp('::')) cls = this.postfixOne(cls); }
          else if (this.acceptOp('(')) { cls = this.expr(); this.expectOp(')'); }
          else this.error(c);
          const args = this.isOp('(') ? this.args() : [];
          e = { k: 'new', line, cls, args };
          break;
        }
        if (kw === 'clone') { e = { k: 'clone', line, e: this.expr(22) }; break; }
        if (kw === 'function' || kw === 'fn') { this.p--; e = this.closure(false); break; }
        if (kw === 'static' && (this.isKw('function') || this.isKw('fn'))) { e = this.closure(true); break; }
        if (['include', 'include_once', 'require', 'require_once'].includes(kw)) { e = { k: 'include', line, kind: kw, e: this.expr(4) }; break; }
        if (kw === 'match' && this.isOp('(')) { e = this.matchExpr(line); break; }
        if (kw === 'throw') { e = { k: 'throwExpr', line, e: this.expr(4) }; break; }
        if (MAGIC.has(name.toUpperCase()) && name === name.toUpperCase()) { e = { k: 'magic', line, name: name.toUpperCase() }; break; }
        if (this.isOp('(')) { e = { k: 'call', line, name, args: this.args() }; break; }
        if (this.isOp('::')) { e = { k: 'name', line, name }; break; }
        e = { k: 'const', line, name };
        break;
      }
      default:
        this.error(t);
    }
    return this.postfix(e);
  }

  prefixNoPostfix() {
    const t = this.next();
    if (t.t === 'var') return { k: 'var', line: t.line, name: t.v };
    if (t.t === 'op' && t.v === '$') return { k: 'varvar', line: t.line, e: this.prefixNoPostfix() };
    this.error(t);
  }

  matchExpr(line) {
    this.expectOp('(');
    const subject = this.expr();
    this.expectOp(')');
    this.expectOp('{');
    const arms = [];
    while (!this.acceptOp('}')) {
      let conds = null;
      if (this.acceptKw('default')) conds = null;
      else {
        conds = [this.expr()];
        while (this.acceptOp(',')) { if (this.isOp('=>')) break; conds.push(this.expr()); }
      }
      this.expectOp('=>');
      arms.push({ conds, body: this.expr() });
      if (!this.acceptOp(',')) { this.expectOp('}'); break; }
    }
    return { k: 'match', line, subject, arms };
  }

  postfixOne(e) {
    const t = this.next();
    const line = t.line;
    if (t.v === '->' || t.v === '?->') {
      const nullsafe = t.v === '?->';
      let name;
      const n = this.next();
      if (n.t === 'id') name = n.v;
      else if (n.t === 'var') name = { k: 'var', line, name: n.v };
      else if (n.t === 'op' && n.v === '{') { name = this.expr(); this.expectOp('}'); }
      else this.error(n);
      if (this.isOp('(')) return { k: 'mcall', line, obj: e, name, args: this.args(), nullsafe };
      return { k: 'prop', line, obj: e, name, nullsafe };
    }
    if (t.v === '::') {
      const n = this.next();
      if (n.t === 'var') {
        const sp = { k: 'sprop', line, cls: e, name: n.v };
        if (this.isOp('(')) return { k: 'call', line, callee: sp, args: this.args() };
        return sp;
      }
      if (n.t === 'id') {
        if (n.v.toLowerCase() === 'class') return { k: 'classname', line, cls: e };
        if (this.isOp('(')) return { k: 'scall', line, cls: e, name: n.v, args: this.args() };
        return { k: 'cconst', line, cls: e, name: n.v };
      }
      this.error(n);
    }
    this.error(t);
  }

  postfix(e) {
    for (;;) {
      const t = this.peek();
      if (t.t !== 'op') break;
      if (t.v === '[') {
        this.p++;
        if (this.acceptOp(']')) { e = { k: 'idx', line: t.line, obj: e, index: null }; continue; }
        const index = this.expr();
        this.expectOp(']');
        e = { k: 'idx', line: t.line, obj: e, index };
        continue;
      }
      if (t.v === '{' && (e.k === 'var' || e.k === 'idx') && false) break;
      if (t.v === '->' || t.v === '?->' || t.v === '::') { e = this.postfixOne(e); continue; }
      if (t.v === '(' && e.k !== 'name' && e.k !== 'const') {
        e = { k: 'call', line: t.line, callee: e, args: this.args() };
        continue;
      }
      if ((t.v === '++' || t.v === '--') && isLvalue(e)) {
        this.p++;
        e = { k: 'incdec', line: t.line, op: t.v, prefix: false, target: e };
        continue;
      }
      break;
    }
    return e;
  }
}

function isLvalue(e) {
  return ['var', 'varvar', 'idx', 'prop', 'sprop'].includes(e.k) || (e.k === 'arr' && !e.paren);
}

function parseSubExpr(src, line) {
  const toks = tokenize('<?php ' + src + ';');
  for (const t of toks) t.line = line;
  const p = new Parser(toks);
  return p.expr();
}

export function parse(src) {
  const p = new Parser(tokenize(src));
  return p.parseProgram();
}
