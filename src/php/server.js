// Symulowany serwer WWW z PHP: przyjmuje żądanie HTTP, uruchamia skrypt, zwraca odpowiedź.
import { Interpreter } from './interpreter.js';
import { PArr, PObj, PFloat, Cell, floatRepr } from './values.js';
import { Database } from './sql.js';
import { parseQuery, setNested } from './builtins.js';

const MIME = {
  html: 'text/html; charset=UTF-8', htm: 'text/html; charset=UTF-8', css: 'text/css', js: 'text/javascript', json: 'application/json',
  txt: 'text/plain; charset=UTF-8', csv: 'text/csv', xml: 'application/xml', svg: 'image/svg+xml', md: 'text/markdown',
};
const REASONS = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 307: 'Temporary Redirect', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 418: "I'm a teapot", 422: 'Unprocessable Content', 500: 'Internal Server Error', 503: 'Service Unavailable' };

export class PhpServer {
  constructor({ files = {}, seedSql = '', dbName = 'szkola' } = {}) {
    this.vfs = new Map(Object.entries(files));
    this.dirs = new Set();
    this.mtimes = {};
    this.cookies = {};
    this.sessions = {};
    this.mails = [];
    this.db = new Database(dbName);
    if (seedSql) this.db.runScript(seedSql);
    this.log = [];
  }

  liveCookies() {
    const t = Date.now() / 1000;
    for (const [k, c] of Object.entries(this.cookies)) if (c.expires && c.expires < t) delete this.cookies[k];
    return this.cookies;
  }

  // req: { method, url, post: [[k,v],...] | {k:v}, rawBody }
  request(req = {}) {
    const started = performance.now();
    const method = (req.method || 'GET').toUpperCase();
    let url = req.url || '/';
    if (!url.startsWith('/')) url = '/' + url;
    const qi = url.indexOf('?');
    let path = decodeURIComponent((qi < 0 ? url : url.slice(0, qi)).replace(/^\/+/, ''));
    const query = qi < 0 ? '' : url.slice(qi + 1).split('#')[0];
    if (path === '' || path.endsWith('/')) path += 'index.php';
    const cookiesIn = { ...this.liveCookies() };
    const reqHeaders = [
      ['Host', 'localhost'],
      ['User-Agent', 'Mozilla/5.0 (Symulator Web Academy)'],
      ['Accept', 'text/html,application/xhtml+xml'],
    ];
    if (Object.keys(cookiesIn).length) reqHeaders.push(['Cookie', Object.entries(cookiesIn).map(([k, c]) => `${k}=${encodeURIComponent(c.value)}`).join('; ')]);
    let postPairs = Array.isArray(req.post) ? req.post : Object.entries(req.post || {});
    let body;
    let ctype = req.contentType || null;
    if (req.rawBody !== undefined && req.rawBody !== null) {
      // surowa treść (np. z fetch): JSON albo dane formularza
      body = String(req.rawBody);
      if (!ctype) ctype = /^\s*[[{]/.test(body) ? 'application/json' : 'application/x-www-form-urlencoded';
      postPairs = ctype.includes('x-www-form-urlencoded')
        ? body.split('&').filter(Boolean).map((p) => { const i = p.indexOf('='); const d = (s) => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } }; return i < 0 ? [d(p), ''] : [d(p.slice(0, i)), d(p.slice(i + 1))]; })
        : [];
    } else {
      body = method !== 'GET' && postPairs.length ? postPairs.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&') : '';
      if (method === 'POST' && !ctype) ctype = 'application/x-www-form-urlencoded';
    }
    if (body || method === 'POST') {
      reqHeaders.push(['Content-Type', ctype || 'application/x-www-form-urlencoded']);
      reqHeaders.push(['Content-Length', String(new TextEncoder().encode(body).length)]);
    }
    const base = { method, url, path, query, requestHeaders: reqHeaders, requestBody: body, cookiesSent: cookiesIn };

    // plik statyczny
    if (!path.endsWith('.php')) {
      const ext = path.split('.').pop().toLowerCase();
      if (this.vfs.has(path)) {
        return { ...base, status: 200, statusText: 'OK', headers: [['Content-Type', MIME[ext] || 'application/octet-stream']], body: this.vfs.get(path), diag: [], static: true, ms: performance.now() - started };
      }
      return { ...base, status: 404, statusText: 'Not Found', headers: [['Content-Type', 'text/html; charset=UTF-8']], body: `<h1>Not Found</h1><p>The requested URL /${path} was not found on this server.</p>`, diag: [], ms: performance.now() - started };
    }

    const env = {
      vfs: this.vfs, dirs: this.dirs, mtimes: this.mtimes, cookies: cookiesIn, sessions: this.sessions, db: this.db, mails: this.mails,
      request: { method, rawBody: body },
    };
    const I = new Interpreter(env);
    const G = I.globals.vars;
    const get = parseQuery(query);
    const post = new PArr();
    if (method === 'POST' && (ctype || '').includes('x-www-form-urlencoded')) for (const [k, v] of postPairs) setNested(post, String(k), String(v));
    const request = get.clone();
    for (const [k, v] of post.m) request.set(k, v instanceof PArr ? v.clone() : v);
    const cookieArr = new PArr();
    for (const [k, c] of Object.entries(cookiesIn)) cookieArr.set(k, c.value);
    const nowSec = Math.floor(Date.now() / 1000);
    const server = PArr.fromObj({
      REQUEST_METHOD: method, REQUEST_URI: url, SCRIPT_NAME: '/' + path, SCRIPT_FILENAME: '/var/www/html/' + path, PHP_SELF: '/' + path,
      QUERY_STRING: query, HTTP_HOST: 'localhost', SERVER_NAME: 'localhost', SERVER_PORT: '80', SERVER_PROTOCOL: 'HTTP/1.1',
      SERVER_SOFTWARE: 'Apache/2.4.58 (Symulator)', DOCUMENT_ROOT: '/var/www/html', REMOTE_ADDR: '127.0.0.1', REMOTE_PORT: '52144',
      HTTP_USER_AGENT: 'Mozilla/5.0 (Symulator Web Academy)', HTTP_ACCEPT: 'text/html,application/xhtml+xml', HTTP_ACCEPT_LANGUAGE: 'pl-PL,pl;q=0.9',
      REQUEST_TIME: nowSec, REQUEST_TIME_FLOAT: new PFloat(Date.now() / 1000), HTTPS: '',
    });
    if (!server.get('HTTPS')) server.delete('HTTPS');
    if (body || method === 'POST') { server.set('CONTENT_TYPE', ctype || 'application/x-www-form-urlencoded'); server.set('CONTENT_LENGTH', String(body.length)); }
    if (Object.keys(cookiesIn).length) server.set('HTTP_COOKIE', reqHeaders.find(([n]) => n === 'Cookie')[1]);
    G.set('_GET', new Cell(get));
    G.set('_POST', new Cell(post));
    G.set('_REQUEST', new Cell(request));
    G.set('_COOKIE', new Cell(cookieArr));
    G.set('_SERVER', new Cell(server));
    G.set('_FILES', new Cell(new PArr()));
    G.set('_ENV', new Cell(new PArr()));
    I.file = path;
    const r = I.run(path);
    // aktualizacja „słoika” ciasteczek przeglądarki
    for (const u of r.cookieUpdates) {
      if (u.delete) delete this.cookies[u.name];
      else this.cookies[u.name] = { value: u.value, expires: u.expires || 0 };
    }
    const headers = [['Date', new Date().toUTCString()], ['Server', 'Apache/2.4.58 (Symulator)'], ['X-Powered-By', 'PHP/8.3.0']];
    if (!r.headers.some(([n]) => n.toLowerCase() === 'content-type')) headers.push(['Content-Type', 'text/html; charset=UTF-8']);
    headers.push(...r.headers);
    const location = r.headers.find(([n]) => n.toLowerCase() === 'location')?.[1] || null;
    const res = {
      ...base, status: r.status, statusText: REASONS[r.status] || '', headers, body: r.output, diag: r.diag, location,
      ms: performance.now() - started, steps: I.steps,
    };
    this.log.unshift({ method, url, status: r.status, time: new Date().toLocaleTimeString() });
    this.log = this.log.slice(0, 30);
    return res;
  }

  snapshot() {
    return {
      cookies: { ...this.liveCookies() },
      sessions: Object.fromEntries(Object.entries(this.sessions).map(([k, v]) => [k, toPlain(v)])),
      files: [...this.vfs.entries()].map(([name, content]) => ({ name, content, size: new TextEncoder().encode(content).length })),
      dirs: [...this.dirs],
      tables: Object.values(this.db.tables).map((t) => ({ name: t.name, cols: t.cols.map((c) => c.name), types: t.cols.map((c) => c.type), rows: t.rows.map((r) => t.cols.map((c) => r[c.name])) })),
      mails: [...this.mails],
      log: [...this.log],
    };
  }
}

// zamiana wartości PHP na zwykły obiekt JS (do wyświetlania w panelu)
export function toPlain(v) {
  if (v instanceof PArr) {
    if (v.isList()) return v.values().map(toPlain);
    const o = {};
    for (const [k, x] of v.m) o[k] = toPlain(x);
    return o;
  }
  if (v instanceof PObj) {
    const o = { __class: v.cls.name };
    for (const [k, x] of v.props) o[k] = toPlain(x);
    return o;
  }
  if (v instanceof PFloat) return Number(floatRepr(v.v));
  return v;
}

// jednorazowe uruchomienie (np. dla przykładów i testów)
export function runPhp(code, opts = {}) {
  const srv = new PhpServer({ files: { 'index.php': code, ...(opts.files || {}) }, seedSql: opts.seedSql });
  return srv.request({ method: opts.method || 'GET', url: opts.url || '/index.php', post: opts.post });
}
