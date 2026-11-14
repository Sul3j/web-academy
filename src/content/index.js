// Wczytywanie lekcji z plików .md i łączenie ich z funkcjami sprawdzającymi zadania.
import jsChecks from './checks-js.js';
import phpChecks from './checks-php.js';

const jsFiles = import.meta.glob('./js/*.md', { query: '?raw', import: 'default', eager: true });
const phpFiles = import.meta.glob('./php/*.md', { query: '?raw', import: 'default', eager: true });

function parseAttrs(info) {
  const out = {};
  const re = /([\w-]+)(?:=(?:"([^"]*)"|(\S+)))?/g;
  let m;
  const [lang, ...rest] = info.trim().split(/\s+/);
  const restStr = info.trim().slice(lang.length);
  while ((m = re.exec(restStr))) out[m[1]] = m[2] ?? m[3] ?? true;
  void rest;
  return { lang: lang || 'text', attrs: out };
}

// pliki danych (txt, csv…) kończą się znakiem nowej linii, tak jak zwykle na dysku
const dataFile = (name, code) => (/\.php$/i.test(name) || code.endsWith('\n') ? code : code + '\n');

// dzieli tekst na fragmenty markdown i bloki kodu
function splitFences(text) {
  const parts = [];
  const lines = text.split(/\r?\n/);
  let buf = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(`{3,})(.*)$/);
    if (m) {
      if (buf.length) parts.push({ type: 'md', text: buf.join('\n') });
      buf = [];
      const fence = m[1];
      const { lang, attrs } = parseAttrs(m[2]);
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith(fence)) code.push(lines[i++]);
      parts.push({ type: 'fence', lang, attrs, code: code.join('\n') });
    } else buf.push(lines[i]);
  }
  if (buf.length) parts.push({ type: 'md', text: buf.join('\n') });
  return parts;
}

const isBlank = (p) => p.type === 'md' && !p.text.trim();

function buildBlocks(text, track) {
  const parts = splitFences(text);
  const blocks = [];
  let current = null;
  for (const p of parts) {
    if (isBlank(p)) continue;
    if (p.type === 'fence') {
      const a = p.attrs;
      if (a.example !== undefined) {
        current = { type: 'example', title: a.example === true ? 'Przykład' : a.example, lang: p.lang, code: p.code, html: '', files: {}, seed: '', request: null, preview: !!a.preview };
        if (track === 'php') current.files[a.file || 'index.php'] = p.code;
        blocks.push(current);
        continue;
      }
      if (current && (a.setup || a.file || a.seed || a.request)) {
        if (a.setup) current.html = p.code;
        else if (a.seed) current.seed = p.code;
        else if (a.request) current.request = parseRequest(p.code);
        else if (a.file) current.files[a.file] = dataFile(a.file, p.code);
        continue;
      }
      current = null;
      blocks.push({ type: 'code', lang: p.lang, code: p.code });
    } else {
      current = null;
      blocks.push({ type: 'md', text: p.text });
    }
  }
  return blocks;
}

export function parseRequest(text) {
  const lines = text.trim().split(/\r?\n/);
  const [method, url] = lines[0].trim().split(/\s+/);
  const post = lines.slice(1).filter((l) => l.includes('=')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; });
  return { method: (method || 'GET').toUpperCase(), url: url || '/index.php', post };
}

function parseTask(attrsStr, body, track, checks) {
  const { attrs } = parseAttrs('x ' + attrsStr);
  const parts = splitFences(body);
  const task = { id: attrs.id, title: attrs.title || 'Zadanie', desc: '', starter: track === 'php' ? {} : '', solution: track === 'php' ? {} : '', html: '', seed: '', request: null, hint: '', wait: Number(attrs.wait || 0), preview: !!attrs.preview, prompts: [] };
  const desc = [];
  for (const p of parts) {
    if (p.type === 'md') {
      const lines = p.text.split('\n');
      for (const l of lines) {
        if (/^hint:/i.test(l.trim())) task.hint += (task.hint ? ' ' : '') + l.trim().replace(/^hint:\s*/i, '');
        else if (/^wait:/i.test(l.trim())) task.wait = Number(l.trim().replace(/^wait:\s*/i, '')) || 0;
        else if (/^prompts:/i.test(l.trim())) task.prompts = l.trim().replace(/^prompts:\s*/i, '').split('|');
        else desc.push(l);
      }
      continue;
    }
    const a = p.attrs;
    const file = a.file || 'index.php';
    if (a.starter) { if (track === 'php') task.starter[file] = p.code; else task.starter = p.code; }
    else if (a.solution) { if (track === 'php') task.solution[file] = p.code; else task.solution = p.code; }
    else if (a.setup) task.html = p.code;
    else if (a.seed) task.seed = p.code;
    else if (a.request) task.request = parseRequest(p.code);
    else if (a.file && track === 'php') task.starter[a.file] = dataFile(a.file, p.code);
    else desc.push('```' + p.lang + '\n' + p.code + '\n```');
  }
  task.desc = desc.join('\n').trim();
  task.check = checks[task.id] || null;
  if (!task.check) console.warn('Brak funkcji sprawdzającej dla zadania', task.id);
  return task;
}

function parseLesson(src, track, checks) {
  const fm = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  const meta = {};
  if (fm) for (const l of fm[1].split(/\r?\n/)) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  let body = fm ? src.slice(fm[0].length) : src;
  const items = [];
  const tasks = [];
  const re = /^:::task\s+(.*)\r?\n([\s\S]*?)^:::\s*$/gm;
  let last = 0;
  let m;
  while ((m = re.exec(body))) {
    if (m.index > last) items.push(...buildBlocks(body.slice(last, m.index), track));
    const task = parseTask(m[1], m[2], track, checks);
    tasks.push(task);
    items.push({ type: 'task', task });
    last = m.index + m[0].length;
  }
  items.push(...buildBlocks(body.slice(last), track));
  return { id: meta.id, title: meta.title, summary: meta.summary || '', icon: meta.icon || 'BookOpen', track, blocks: items, tasks };
}

function load(files, track, checks) {
  return Object.keys(files).sort().map((k) => parseLesson(files[k], track, checks));
}

export const LESSONS = {
  js: load(jsFiles, 'js', jsChecks),
  php: load(phpFiles, 'php', phpChecks),
};

export const TRACKS = {
  js: { id: 'js', name: 'JavaScript', sub: 'Frontend', color: 'amber' },
  php: { id: 'php', name: 'PHP', sub: 'Backend / Fullstack', color: 'indigo' },
};
