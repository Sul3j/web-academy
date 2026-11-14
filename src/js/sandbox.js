// Budowanie dokumentu iframe dla kodu JS ucznia + przechwytywanie konsoli.

// Wstawia strażnika do warunków pętli for/while/do-while (bez zmiany liczby linii),
// żeby nieskończona pętla nie zawiesiła przeglądarki.
export function guardLoops(code) {
  let out = '';
  let i = 0;
  const n = code.length;
  const isIdChar = (c) => /[\w$]/.test(c || '');
  const skipString = (q) => {
    let j = i + 1;
    while (j < n) {
      if (code[j] === '\\') { j += 2; continue; }
      if (code[j] === q) return j + 1;
      if (q === '`' && code[j] === '$' && code[j + 1] === '{') {
        let depth = 1;
        j += 2;
        while (j < n && depth) {
          if (code[j] === '{') depth++;
          else if (code[j] === '}') depth--;
          else if (code[j] === '"' || code[j] === "'" || code[j] === '`') { const save = i; i = j; j = skipString(code[j]) - 1; i = save; }
          j++;
        }
        continue;
      }
      j++;
    }
    return n;
  };
  const matchParen = (start) => {
    let depth = 0;
    let j = start;
    while (j < n) {
      const c = code[j];
      if (c === '"' || c === "'" || c === '`') { const save = i; i = j; j = skipString(c); i = save; continue; }
      if (c === '/' && code[j + 1] === '/') { while (j < n && code[j] !== '\n') j++; continue; }
      if (c === '/' && code[j + 1] === '*') { const e = code.indexOf('*/', j + 2); j = e < 0 ? n : e + 2; continue; }
      if (c === '(') depth++;
      else if (c === ')') { depth--; if (depth === 0) return j; }
      j++;
    }
    return -1;
  };
  while (i < n) {
    const c = code[i];
    if (c === '"' || c === "'" || c === '`') { const e = skipString(c); out += code.slice(i, e); i = e; continue; }
    if (c === '/' && code[i + 1] === '/') { const e = code.indexOf('\n', i); const end = e < 0 ? n : e; out += code.slice(i, end); i = end; continue; }
    if (c === '/' && code[i + 1] === '*') { const e = code.indexOf('*/', i + 2); const end = e < 0 ? n : e + 2; out += code.slice(i, end); i = end; continue; }
    if (!isIdChar(code[i - 1]) && (code.startsWith('while', i) || code.startsWith('for', i)) ) {
      const kw = code.startsWith('while', i) ? 'while' : 'for';
      if (!isIdChar(code[i + kw.length])) {
        let j = i + kw.length;
        while (j < n && /\s/.test(code[j])) j++;
        if (kw === 'for' && code.startsWith('await', j)) { out += code[i]; i++; continue; }
        if (code[j] === '(') {
          const close = matchParen(j);
          if (close > 0) {
            const inner = code.slice(j + 1, close);
            if (kw === 'while') {
              out += code.slice(i, j + 1) + '__g() && (' + inner + ')' + ')';
              i = close + 1;
              continue;
            }
            // for(a; b; c) — tylko klasyczna pętla z dwoma średnikami na najwyższym poziomie
            const semis = [];
            let depth = 0;
            for (let k = 0; k < inner.length; k++) {
              const ch = inner[k];
              if (ch === '(' || ch === '[' || ch === '{') depth++;
              else if (ch === ')' || ch === ']' || ch === '}') depth--;
              else if (ch === ';' && depth === 0) semis.push(k);
              else if (ch === '"' || ch === "'" || ch === '`') {
                const q = ch;
                k++;
                while (k < inner.length && inner[k] !== q) { if (inner[k] === '\\') k++; k++; }
              }
            }
            if (semis.length === 2) {
              const a = inner.slice(0, semis[0]);
              const b = inner.slice(semis[0] + 1, semis[1]);
              const cc = inner.slice(semis[1] + 1);
              const cond = b.trim() ? `__g() && (${b})` : '__g()';
              out += code.slice(i, j + 1) + a + ';' + cond + ';' + cc + ')';
              i = close + 1;
              continue;
            }
          }
        }
      }
    }
    out += c;
    i++;
  }
  return out;
}

const BRIDGE = (rid) => `
(function(){
  var RID = ${JSON.stringify(rid)};
  var P = window.parent;
  function send(m){ m.__academy = RID; try { P.postMessage(m, '*'); } catch(e){} }
  var SEEN;
  function isEl(v){ return typeof Element !== 'undefined' && v instanceof Element; }
  function q(s){ return "'" + String(s).replace(/\\\\/g,'\\\\\\\\').replace(/'/g,"\\\\'").replace(/\\n/g,'\\\\n') + "'"; }
  function fmt(v, d, top){
    if (v === null) return 'null';
    if (v === undefined) return 'undefined';
    var t = typeof v;
    if (t === 'string') return top ? v : q(v);
    if (t === 'number') return Object.is(v, -0) ? '-0' : String(v);
    if (t === 'boolean' || t === 'bigint') return String(v) + (t === 'bigint' ? 'n' : '');
    if (t === 'symbol') return v.toString();
    if (t === 'function') {
      var src = Function.prototype.toString.call(v);
      if (/^class\\b/.test(src)) return 'class ' + (v.name || '(anonimowa)');
      var m = src.match(/^[^{=]*/);
      return 'ƒ ' + (v.name || '') + (m && /\\(/.test(m[0]) ? m[0].slice(m[0].indexOf('(')).trim() : '()');
    }
    if (v instanceof Error) return (v.name || 'Error') + ': ' + v.message;
    if (isEl(v)) {
      var s = '<' + v.tagName.toLowerCase();
      for (var i = 0; i < v.attributes.length && i < 4; i++) s += ' ' + v.attributes[i].name + '="' + v.attributes[i].value + '"';
      return s + '>';
    }
    if (v === window) return 'Window {…}';
    if (v === document) return '#document';
    if (v instanceof Date) return v.toString();
    if (v instanceof RegExp) return String(v);
    if (SEEN.indexOf(v) >= 0) return '[Circular]';
    if (d > 2) return Array.isArray(v) ? 'Array(' + v.length + ')' : '{…}';
    SEEN.push(v);
    try {
      if (Array.isArray(v)) {
        var items = v.slice(0, 50).map(function(x){ return fmt(x, d + 1); });
        if (v.length > 50) items.push('…');
        return (top && v.length > 1 ? '(' + v.length + ') ' : '') + '[' + items.join(', ') + ']';
      }
      if (typeof NodeList !== 'undefined' && (v instanceof NodeList || v instanceof HTMLCollection)) {
        return (v instanceof NodeList ? 'NodeList' : 'HTMLCollection') + '(' + v.length + ') [' + Array.prototype.map.call(v, function(x){ return fmt(x, d + 1); }).join(', ') + ']';
      }
      if (v instanceof Map) return 'Map(' + v.size + ') {' + Array.from(v).map(function(e){ return fmt(e[0], d+1) + ' => ' + fmt(e[1], d+1); }).join(', ') + '}';
      if (v instanceof Set) return 'Set(' + v.size + ') {' + Array.from(v).map(function(x){ return fmt(x, d+1); }).join(', ') + '}';
      if (typeof Promise !== 'undefined' && v instanceof Promise) return 'Promise {<pending>}';
      if (typeof Event !== 'undefined' && v instanceof Event) return v.constructor.name + " {type: '" + v.type + "', target: " + fmt(v.target, 3) + '}';
      var keys = Object.keys(v);
      var name = v.constructor && v.constructor !== Object && v.constructor.name ? v.constructor.name + ' ' : '';
      var body = keys.slice(0, 30).map(function(k){ return (/^[A-Za-z_$][\\w$]*$/.test(k) ? k : q(k)) + ': ' + fmt(v[k], d + 1); });
      if (keys.length > 30) body.push('…');
      return name + '{' + body.join(', ') + '}';
    } finally { SEEN.pop(); }
  }
  function ser(v){ SEEN = []; var t = v === null ? 'null' : Array.isArray(v) ? 'array' : isEl(v) ? 'element' : (v instanceof Error ? 'error' : typeof v); return { t: t, s: fmt(v, 0, true) }; }
  var levels = ['log','info','warn','error','debug'];
  var groupDepth = 0;
  levels.forEach(function(l){
    var orig = console[l];
    console[l] = function(){
      var a = Array.prototype.slice.call(arguments);
      if (typeof a[0] === 'string' && /%[sdifoOc]/.test(a[0])) {
        var f = a.shift();
        f = f.replace(/%[sdifoOc]/g, function(m){ if (!a.length) return m; var x = a.shift(); if (m === '%c') return ''; if (m === '%d' || m === '%i') return String(parseInt(x)); if (m === '%f') return String(parseFloat(x)); return typeof x === 'string' ? x : fmt(x, 0, true); });
        a.unshift(f);
      }
      send({ type: 'log', level: l, args: a.map(ser), depth: groupDepth });
      try { orig.apply(console, arguments); } catch(e){}
    };
  });
  console.table = function(data){
    try {
      var rows = [];
      var cols = [];
      var hasVal = false;
      Object.keys(data).forEach(function(k){
        var r = data[k];
        var row = { __i: k };
        if (r !== null && typeof r === 'object') Object.keys(r).forEach(function(c){ if (cols.indexOf(c) < 0) cols.push(c); row[c] = fmt(r[c], 1); });
        else { row.__v = fmt(r, 1); hasVal = true; }
        rows.push(row);
      });
      send({ type: 'table', cols: cols, rows: rows, hasVal: hasVal, depth: groupDepth });
    } catch(e) { console.log(data); }
  };
  console.clear = function(){ send({ type: 'clear' }); };
  console.group = console.groupCollapsed = function(){ var a = Array.prototype.slice.call(arguments); send({ type: 'log', level: 'group', args: a.length ? a.map(ser) : [ser('console.group')], depth: groupDepth }); groupDepth++; };
  console.groupEnd = function(){ if (groupDepth) groupDepth--; };
  var counts = {};
  console.count = function(l){ l = l === undefined ? 'default' : l; counts[l] = (counts[l] || 0) + 1; console.log(l + ': ' + counts[l]); };
  console.countReset = function(l){ counts[l === undefined ? 'default' : l] = 0; };
  var timers = {};
  console.time = function(l){ timers[l || 'default'] = performance.now(); };
  console.timeEnd = console.timeLog = function(l){ l = l || 'default'; if (timers[l] !== undefined) console.log(l + ': ' + (performance.now() - timers[l]).toFixed(3) + ' ms'); };
  console.assert = function(c){ if (!c) { var a = Array.prototype.slice.call(arguments, 1); send({ type: 'log', level: 'error', args: [ser('Assertion failed:')].concat(a.map(ser)), depth: groupDepth }); } };
  console.dir = function(v){ console.log(v); };
  window.alert = function(m){ send({ type: 'log', level: 'alert', args: [ser(m === undefined ? '' : String(m))], depth: 0 }); };
  var answers = window.__promptAnswers || [];
  window.confirm = function(m){ var a = answers.length ? !!answers.shift() : true; send({ type: 'log', level: 'alert', args: [ser('[confirm] ' + (m === undefined ? '' : String(m)) + ' → ' + a)], depth: 0 }); return a; };
  window.prompt = function(m, d){ var a = answers.length ? String(answers.shift()) : (d === undefined ? '' : String(d)); send({ type: 'log', level: 'alert', args: [ser('[prompt] ' + (m === undefined ? '' : String(m)) + ' → "' + a + '"')], depth: 0 }); return a; };
  window.onerror = function(msg, src, line, col, err){
    var text = err && err.name ? err.name + ': ' + err.message : String(msg).replace(/^Uncaught /, '');
    send({ type: 'error', message: 'Uncaught ' + text, line: line - window.__LINE_OFFSET });
    return true;
  };
  window.addEventListener('unhandledrejection', function(e){
    var r = e.reason;
    send({ type: 'error', message: 'Uncaught (in promise) ' + (r && r.name ? r.name + ': ' + r.message : fmt(r, 0, true)) });
  });
  // bezpieczny localStorage (oddzielony od postępów aplikacji)
  try {
    var KEY = '__academy_sandbox_storage__';
    var real = window.parent.localStorage;
    var load = function(){ try { return JSON.parse(real.getItem(KEY) || '{}'); } catch(e) { return {}; } };
    var save = function(o){ try { real.setItem(KEY, JSON.stringify(o)); } catch(e) {} };
    var store = {
      getItem: function(k){ var o = load(); return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null; },
      setItem: function(k, v){ var o = load(); o[k] = String(v); save(o); },
      removeItem: function(k){ var o = load(); delete o[k]; save(o); },
      clear: function(){ save({}); },
      key: function(i){ return Object.keys(load())[i] || null; },
    };
    Object.defineProperty(store, 'length', { get: function(){ return Object.keys(load()).length; } });
    Object.defineProperty(window, 'localStorage', { value: store, configurable: true });
    var ss = {}; var sstore = { getItem: function(k){ return k in ss ? ss[k] : null; }, setItem: function(k,v){ ss[k] = String(v); }, removeItem: function(k){ delete ss[k]; }, clear: function(){ ss = {}; } };
    Object.defineProperty(window, 'sessionStorage', { value: sstore, configurable: true });
  } catch (e) {}
  // strażnik pętli
  var __gc = 0, __gt = performance.now();
  setInterval(function(){ __gt = performance.now(); }, 300);
  window.__g = function(){
    if ((++__gc & 4095) === 0 && performance.now() - __gt > 2500) {
      __gt = performance.now();
      throw new Error('Przerwano wykonanie: prawdopodobnie nieskończona pętla (kod działał ponad 2,5 s bez przerwy).');
    }
    return true;
  };
  window.__done = function(){ send({ type: 'done' }); };
})();
`;

const BASE_STYLE = `
  :root { color-scheme: light; }
  body { font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; margin: 12px; color: #0f172a; font-size: 15px; line-height: 1.5; }
  button { font: inherit; padding: 6px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; cursor: pointer; }
  button:hover { background: #e2e8f0; }
  input, select, textarea { font: inherit; padding: 6px 10px; border-radius: 8px; border: 1px solid #cbd5e1; }
  .hidden { display: none; }
`;

export function buildSrcdoc({ code, html = '', rid, promptAnswers = [] }) {
  const safeCode = guardLoops(code).replace(/<\/script/gi, '<\\/script');
  const head = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>${BASE_STYLE}</style><script>window.__promptAnswers=${JSON.stringify(promptAnswers)};</script><script>${BRIDGE(rid)}</script></head><body>${html}\n<script>\n`;
  const offset = head.split('\n').length - 1;
  return head.replace('window.__promptAnswers=', `window.__LINE_OFFSET=${offset};window.__promptAnswers=`) + safeCode + `\n</script><script>window.__done();</script></body></html>`;
}
