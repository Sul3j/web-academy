import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play, RotateCcw, Globe, Code2, ArrowLeftRight, Server, ArrowLeft, RefreshCw, FilePlus2, FileCode2, FileText,
  Cookie, Database, Mail, KeyRound, AlertTriangle, ChevronDown, ChevronRight, Send, Plus, Trash2, FolderOpen, Lock,
} from 'lucide-react';
import CodeEditor from './CodeEditor.jsx';
import { Btn, TaskControls, praise } from './TaskBar.jsx';
import { TabBtn } from './JsRunner.jsx';
import { PhpServer } from '../php/server.js';
import { useProgress, loadCode, saveCode } from '../progress.jsx';
import { useFullscreen, FsButton, TaskSidebar, shellClass } from './Fullscreen.jsx';

const langOf = (name) => {
  const ext = name.split('.').pop().toLowerCase();
  if (ext === 'php') return 'php';
  if (ext === 'html' || ext === 'htm') return 'html';
  if (ext === 'js') return 'js';
  if (ext === 'sql') return 'sql';
  return 'text';
};

function resolveUrl(loc, curPath) {
  let l = String(loc).trim().replace(/^https?:\/\/localhost(:\d+)?/i, '');
  if (!l) return '/' + curPath;
  if (l.startsWith('/')) return l;
  if (l.startsWith('?')) return '/' + curPath + l;
  const dir = curPath.includes('/') ? curPath.slice(0, curPath.lastIndexOf('/') + 1) : '';
  const parts = [];
  for (const seg of (dir + l).split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.') parts.push(seg);
  }
  return '/' + parts.join('/');
}

const NAV_SCRIPT = (rid) => `<script>(function(){var R=${JSON.stringify(rid)};
function go(m){m.__phpnav=R;parent.postMessage(m,'*');}
var pend={},seq=0,ofetch=window.fetch;
window.addEventListener('message',function(e){var d=e.data;if(!d||d.__phpfetch!==R||!pend[d.id])return;var p=pend[d.id];delete pend[d.id];var nob=d.status===204||d.status===304;p(new Response(nob?null:d.body,{status:d.status,statusText:d.statusText||'',headers:d.headers}));});
window.fetch=function(input,init){init=init||{};var url=typeof input==='string'?input:(input&&input.url)||String(input);
if(/^https?:/i.test(url)&&!/^https?:\\/\\/localhost/i.test(url))return ofetch.apply(window,arguments);
var body=init.body,ct=null,h=init.headers||{};
if(typeof Headers!=='undefined'&&h instanceof Headers){ct=h.get('Content-Type');}else{for(var k in h){if(k.toLowerCase()==='content-type')ct=h[k];}}
if(typeof FormData!=='undefined'&&body instanceof FormData){var ps=[];body.forEach(function(v,k){ps.push(encodeURIComponent(k)+'='+encodeURIComponent(typeof v==='string'?v:''));});body=ps.join('&');ct='application/x-www-form-urlencoded';}
else if(typeof URLSearchParams!=='undefined'&&body instanceof URLSearchParams){body=body.toString();ct='application/x-www-form-urlencoded';}
return new Promise(function(res){var id=++seq;pend[id]=res;go({fetch:true,id:id,method:(init.method||'GET').toUpperCase(),action:url,body:body==null?null:String(body),ctype:ct});});};
window.addEventListener('submit',function(e){if(e.defaultPrevented)return;e.preventDefault();var f=e.target,fd;try{fd=new FormData(f,e.submitter);}catch(x){fd=new FormData(f);if(e.submitter&&e.submitter.name)fd.append(e.submitter.name,e.submitter.value);}var p=[];fd.forEach(function(v,k){p.push([k,typeof v==='string'?v:(v&&v.name)||'']);});go({form:true,method:(f.getAttribute('method')||'GET').toUpperCase(),action:f.getAttribute('action')||'',pairs:p});},false);
window.addEventListener('click',function(e){if(e.defaultPrevented)return;var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href');if(h.charAt(0)==='#')return;if(/^(mailto:|tel:|javascript:)/i.test(h))return;e.preventDefault();if(/^https?:/i.test(h)&&!/^https?:\\/\\/localhost/i.test(h)){go({external:h});return;}go({method:'GET',action:h,pairs:[]});},false);
})();<\/script>`;

function buildPreview(res, vfs, rid) {
  const ct = (res.headers.find(([n]) => n.toLowerCase() === 'content-type')?.[1] || 'text/html').toLowerCase();
  let body = res.body;
  if (!ct.includes('text/html')) {
    const esc = body.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return `<!doctype html><meta charset="utf-8"><pre style="font:13px/1.5 'JetBrains Mono',monospace;white-space:pre-wrap;margin:12px">${esc}</pre>`;
  }
  // wstawiamy lokalne pliki CSS/JS, bo podgląd nie ma prawdziwego serwera plików
  body = body.replace(/<link\b[^>]*href=["']([^"']+\.css)["'][^>]*>/gi, (m, href) => (vfs.has(href.replace(/^\.?\//, '')) ? `<style>${vfs.get(href.replace(/^\.?\//, ''))}</style>` : m));
  body = body.replace(/<script\b([^>]*)src=["']([^"']+\.js)["']([^>]*)><\/script>/gi, (m, a, src) => (vfs.has(src.replace(/^\.?\//, '')) ? `<script>${vfs.get(src.replace(/^\.?\//, ''))}</script>` : m));
  const base = '<style>body{font-family:Inter,system-ui,sans-serif;margin:12px;color:#0f172a;line-height:1.5}input,button,select,textarea{font:inherit}</style>';
  const hasHead = /<head[^>]*>/i.test(body);
  const inject = '<meta charset="utf-8">' + base + NAV_SCRIPT(rid);
  return hasHead ? body.replace(/<head[^>]*>/i, (h) => h + inject) : inject + body;
}

export default function PhpRunner({ files: initialFiles = { 'index.php': '' }, seed = '', request = null, task = null, title, storageKey, playground = false, tall = false }) {
  const progress = useProgress();
  const { fs, toggle: toggleFs } = useFullscreen(task?.id);
  const [files, setFiles] = useState(() => (storageKey ? loadCode(storageKey, initialFiles) : initialFiles));
  const names = Object.keys(files);
  const [active, setActive] = useState(names[0]);
  const entry = names.find((n) => n.endsWith('.php')) || names[0];
  const serverRef = useRef(null);
  const [res, setRes] = useState(null);
  const [chain, setChain] = useState([]);
  const [history, setHistory] = useState([]);
  const [url, setUrl] = useState(request?.url || '/' + entry);
  const [tab, setTab] = useState('preview');
  const [snap, setSnap] = useState(null);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [showSol, setShowSol] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [reqMethod, setReqMethod] = useState(request?.method || 'GET');
  const [reqPost, setReqPost] = useState(request?.post?.length ? request.post : [['', '']]);
  const [newFile, setNewFile] = useState(null);
  const [external, setExternal] = useState(null);
  const saved = useRef(null);
  const iframeRef = useRef(null);
  const ridRef = useRef(Math.random().toString(36).slice(2));
  const filesRef = useRef(files);
  filesRef.current = files;
  const resRef = useRef(null);
  resRef.current = res;

  const getServer = useCallback(() => {
    if (!serverRef.current) serverRef.current = new PhpServer({ files: filesRef.current, seedSql: seed });
    return serverRef.current;
  }, [seed]);

  const exec = useCallback((req, { push = true } = {}) => {
    const srv = getServer();
    for (const [n, c] of Object.entries(filesRef.current)) srv.vfs.set(n, c);
    let r;
    try {
      r = srv.request(req);
    } catch (e) {
      r = { method: req.method, url: req.url, path: '', status: 500, statusText: 'Internal Server Error', headers: [], requestHeaders: [], body: `<pre style="color:#b91c1c">Błąd symulatora: ${String(e.message).replace(/</g, '&lt;')}</pre>`, diag: [{ level: 'Błąd symulatora', msg: e.message, line: 0 }] };
      console.error(e);
    }
    const ch = [r];
    let n = 0;
    while (r.location && r.status >= 300 && r.status < 400 && n++ < 6) {
      r = srv.request({ method: 'GET', url: resolveUrl(r.location, r.path) });
      ch.push(r);
    }
    // pliki zmienione przez skrypt (np. file_put_contents) aktualizujemy w zakładkach
    const changed = {};
    for (const name of Object.keys(filesRef.current)) {
      if (srv.vfs.has(name) && srv.vfs.get(name) !== filesRef.current[name]) changed[name] = srv.vfs.get(name);
    }
    if (Object.keys(changed).length) setFiles((f) => ({ ...f, ...changed }));
    if (push && resRef.current) setHistory((h) => [...h.slice(-20), { method: 'GET', url: resRef.current.url }]);
    setChain(ch);
    setRes(r);
    setUrl(r.url);
    setSnap(srv.snapshot());
    return { final: r, chain: ch };
  }, [getServer]);

  const defaultReq = useCallback(() => request || { method: 'GET', url: '/' + entry }, [request, entry]);
  const run = useCallback(() => {
    setExternal(null);
    exec(defaultReq(), { push: false });
    setHistory([]);
    setTab((t) => (t === 'server' || t === 'http' || t === 'source' ? t : 'preview'));
  }, [exec, defaultReq]);

  // nawigacja z podglądu (formularze i linki)
  useEffect(() => {
    const onMsg = (ev) => {
      const d = ev.data;
      if (!d || d.__phpnav !== ridRef.current) return;
      if (ev.source !== iframeRef.current?.contentWindow) return;
      if (d.external) { setExternal(d.external); return; }
      const cur = resRef.current;
      const curPath = cur?.path || entry;
      if (d.fetch) {
        // żądanie fetch() z JavaScriptu na stronie → obsługuje je symulowany serwer PHP
        const srv = getServer();
        for (const [n, c] of Object.entries(filesRef.current)) srv.vfs.set(n, c);
        let r;
        try {
          r = srv.request({ method: d.method, url: resolveUrl(d.action, curPath), rawBody: d.body, contentType: d.ctype });
        } catch (e) {
          r = { status: 500, statusText: 'Internal Server Error', headers: [], body: String(e.message), method: d.method, url: d.action };
        }
        const ct = r.headers?.find(([n]) => n.toLowerCase() === 'content-type')?.[1] || 'text/html';
        iframeRef.current?.contentWindow?.postMessage({ __phpfetch: ridRef.current, id: d.id, status: r.status, statusText: r.statusText, headers: { 'Content-Type': ct }, body: r.body }, '*');
        setChain((ch) => [...ch, { ...r, xhr: true }]);
        setSnap(srv.snapshot());
        return;
      }
      let target = d.action ? resolveUrl(d.action, curPath) : cur?.url || '/' + entry;
      if (d.method === 'POST') exec({ method: 'POST', url: target, post: d.pairs });
      else {
        if (d.form) {
          const qs = d.pairs.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`.replace(/%20/g, '+')).join('&');
          target = target.split('?')[0] + (qs ? '?' + qs : '');
        }
        exec({ method: 'GET', url: target });
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [exec, entry]);

  const srcdoc = useMemo(() => (res ? buildPreview(res, serverRef.current?.vfs || new Map(), ridRef.current) : ''), [res]);

  const update = (name, v) => {
    const nf = { ...filesRef.current, [name]: v };
    setFiles(nf);
    if (storageKey && !showSol) saveCode(storageKey, nf);
    setResult(null);
  };
  const reset = () => {
    serverRef.current = null;
    setFiles(initialFiles);
    filesRef.current = initialFiles;
    if (storageKey) saveCode(storageKey, initialFiles);
    setActive(Object.keys(initialFiles)[0]);
    setRes(null);
    setChain([]);
    setSnap(null);
    setResult(null);
    setHistory([]);
    setUrl(request?.url || '/' + entry);
  };
  const resetServer = () => {
    serverRef.current = null;
    setSnap(getServer().snapshot());
  };
  const back = () => {
    const h = history[history.length - 1];
    if (!h) return;
    setHistory(history.slice(0, -1));
    exec(h, { push: false });
  };
  const go = (e) => {
    e?.preventDefault();
    let u = url.trim().replace(/^https?:\/\/localhost(:\d+)?/i, '');
    if (!u.startsWith('/')) u = '/' + u;
    exec({ method: 'GET', url: u });
  };
  const sendCustom = () => exec({ method: reqMethod, url: url.startsWith('/') ? url : '/' + url, post: reqMethod === 'POST' ? reqPost.filter(([k]) => k) : [] });

  const check = async () => {
    if (!task?.check) return;
    setChecking(true);
    setResult(null);
    await new Promise((r) => setTimeout(r, 30));
    const srv = new PhpServer({ files: filesRef.current, seedSql: seed });
    const runReq = (req = {}) => {
      let r = srv.request({ method: req.method || 'GET', url: req.url || '/' + entry, post: req.post || [], rawBody: req.rawBody, contentType: req.contentType });
      const ch = [r];
      let n = 0;
      if (req.follow !== false) {
        while (r.location && r.status >= 300 && r.status < 400 && n++ < 6) { r = srv.request({ method: 'GET', url: resolveUrl(r.location, r.path) }); ch.push(r); }
      }
      const doc = new DOMParser().parseFromString(r.body, 'text/html');
      const text = (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
      return { ...r, chain: ch, doc, text, first: ch[0] };
    };
    let msg;
    try {
      const first = runReq(task.request || defaultReq());
      const ctx = {
        res: first, body: first.body, text: first.text, doc: first.doc, code: filesRef.current[entry], files: filesRef.current, run: runReq, server: srv, diag: first.diag,
        // uruchamia skrypt z podmienioną wartością zmiennej, np. withValue('wiek', 15)
        withValue: (name, value, req) => {
          const lit = typeof value === 'string' ? `'${value.replace(/'/g, "\\'")}'` : String(value);
          const code = filesRef.current[entry].replace(new RegExp(`(\\$${name}\\s*=\\s*)[^;]+;`), `$1${lit};`);
          const s2 = new PhpServer({ files: { ...filesRef.current, [entry]: code }, seedSql: seed });
          const r = s2.request({ method: req?.method || 'GET', url: req?.url || '/' + entry, post: req?.post || [] });
          const doc = new DOMParser().parseFromString(r.body, 'text/html');
          return { ...r, doc, text: (doc.body?.textContent || '').replace(/\s+/g, ' ').trim() };
        },
      };
      msg = await task.check(ctx);
      if (msg !== true && first.diag?.some((d) => /error/i.test(d.level))) {
        const err = first.diag.find((d) => /error/i.test(d.level));
        msg = (typeof msg === 'string' ? msg : 'Jeszcze nie.') + ` Skrypt zgłosił błąd: „${err.level}: ${err.msg}” (linia ${err.line}).`;
      }
    } catch (e) {
      msg = `Sprawdzanie nie powiodło się: ${e.message}`;
    }
    exec(task.request || defaultReq(), { push: false });
    if (msg === true) { setResult({ ok: true, msg: praise() }); progress.markTask(task.id); }
    else setResult({ ok: false, msg: typeof msg === 'string' ? msg : 'Jeszcze nie — przeczytaj treść zadania jeszcze raz.' });
    setChecking(false);
  };

  const toggleSolution = (show) => {
    if (show) { saved.current = files; setFiles({ ...files, ...task.solution }); }
    else if (saved.current) setFiles(saved.current);
    setShowSol(show);
    setResult(null);
  };

  const addFile = (e) => {
    e.preventDefault();
    const n = (newFile || '').trim();
    if (!n || files[n] !== undefined) { setNewFile(null); return; }
    update(n, n.endsWith('.php') ? '<?php\n\n' : '');
    setActive(n);
    setNewFile(null);
  };
  const removeFile = (n) => {
    if (Object.keys(files).length <= 1) return;
    const nf = { ...files };
    delete nf[n];
    setFiles(nf);
    if (storageKey) saveCode(storageKey, nf);
    if (serverRef.current) serverRef.current.vfs.delete(n);
    if (active === n) setActive(Object.keys(nf)[0]);
  };

  const diag = res?.diag || [];
  const warnCount = diag.filter((d) => d.level !== 'error_log').length;
  const edH = tall ? '460px' : task ? '300px' : '200px';
  const outH = fs ? 'min-h-0 flex-1' : tall ? 'h-[420px]' : task ? 'h-[300px]' : 'h-[230px]';
  const frameH = fs ? 'h-full' : outH;

  return (
    <div className={shellClass(fs)}>
      <div className="flex flex-wrap items-center gap-2 border-b border-white/5 bg-[#22252d] px-3 py-2">
        <div className="mr-auto flex items-center gap-2 text-sm font-medium text-slate-200">
          <span className="flex gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="ml-1">{title}</span>
          {showSol && <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] text-amber-300">rozwiązanie</span>}
        </div>
        <Btn variant="primary" icon={Play} onClick={run} title="Wyślij żądanie do serwera (Ctrl+Enter)">Uruchom</Btn>
        <Btn variant="ghost" icon={RotateCcw} onClick={reset} title="Przywróć pliki i wyczyść serwer">Reset</Btn>
        <FsButton fs={fs} toggle={toggleFs} />
      </div>
      <div className={fs ? 'flex min-h-0 flex-1' : ''}>
      {fs && <TaskSidebar task={task} />}
      <div className={`grid lg:grid-cols-2 ${fs ? 'min-h-0 min-w-0 flex-1 grid-rows-2 lg:grid-rows-1' : ''}`}>
        {/* edytor */}
        <div className={`min-w-0 border-white/5 lg:border-r ${fs ? 'flex min-h-0 flex-col' : ''}`}>
          <div className="scroll-dark flex overflow-x-auto border-b border-white/5 bg-[#252526] text-xs">
            {Object.keys(files).map((n) => (
              <TabBtn key={n} active={active === n} onClick={() => setActive(n)} icon={n.endsWith('.php') ? FileCode2 : FileText} onClose={playground && Object.keys(files).length > 1 ? () => removeFile(n) : undefined}>{n}</TabBtn>
            ))}
            {playground && (newFile === null ? (
              <button onClick={() => setNewFile('')} className="flex items-center gap-1 px-3 text-slate-500 hover:text-slate-200" title="Nowy plik"><FilePlus2 className="h-3.5 w-3.5" /></button>
            ) : (
              <form onSubmit={addFile} className="flex items-center px-2">
                <input autoFocus value={newFile} onChange={(e) => setNewFile(e.target.value)} onBlur={addFile} placeholder="nazwa.php" className="w-28 rounded border border-slate-600 bg-slate-800 px-1.5 py-0.5 text-xs text-slate-100 outline-none" />
              </form>
            ))}
          </div>
          <div className={fs ? 'min-h-0 flex-1 overflow-hidden' : ''}>
            {files[active] !== undefined && (
              <CodeEditor key={active} value={files[active]} onChange={(v) => update(active, v)} lang={langOf(active)} onRun={run} minHeight={edH} height={fs ? '100%' : undefined} />
            )}
          </div>
        </div>
        {/* wynik */}
        <div className={`flex min-w-0 flex-col ${fs ? 'min-h-0' : ''}`}>
          <div className="flex border-b border-white/5 bg-[#252526] text-xs">
            <OutTab id="preview" tab={tab} setTab={setTab} icon={Globe}>Przeglądarka</OutTab>
            <OutTab id="source" tab={tab} setTab={setTab} icon={Code2}>Źródło HTML</OutTab>
            <OutTab id="http" tab={tab} setTab={setTab} icon={ArrowLeftRight}>HTTP</OutTab>
            <OutTab id="server" tab={tab} setTab={setTab} icon={Server}>Serwer</OutTab>
          </div>
          {tab === 'preview' && (
            <div className={`flex flex-1 flex-col bg-white ${fs ? 'min-h-0' : ''}`}>
              <form onSubmit={go} className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-100 px-2 py-1.5">
                <button type="button" onClick={back} disabled={!history.length} className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30" title="Wstecz"><ArrowLeft className="h-4 w-4" /></button>
                <button type="button" onClick={() => res && exec({ method: res.method, url: res.url, post: [] }, { push: false })} className="rounded p-1 text-slate-500 hover:bg-slate-200" title="Odśwież"><RefreshCw className="h-3.5 w-3.5" /></button>
                <div className="flex flex-1 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-0.5">
                  <Lock className="h-3 w-3 text-slate-400" />
                  <span className="text-xs text-slate-400">localhost</span>
                  <input value={url} onChange={(e) => setUrl(e.target.value)} className="min-w-0 flex-1 bg-transparent font-mono text-xs text-slate-800 outline-none" spellCheck={false} />
                </div>
                {res && <StatusBadge status={res.status} method={res.method} />}
              </form>
              <div className={fs ? 'relative min-h-0 flex-1' : 'relative'}>
                {!res && (
                  <div className={`flex ${frameH} flex-col items-center justify-center gap-2 text-sm text-slate-400`}>
                    <Server className="h-8 w-8 text-slate-300" />
                    Kliknij <b className="text-slate-600">Uruchom</b>, aby wysłać żądanie do serwera PHP.
                  </div>
                )}
                {res && <iframe ref={iframeRef} title="przeglądarka" srcDoc={srcdoc} sandbox="allow-scripts allow-forms allow-modals" className={`w-full ${frameH}`} />}
                {external && (
                  <div className="absolute inset-x-2 bottom-2 rounded-lg bg-slate-900/90 px-3 py-2 text-xs text-slate-100">
                    Link zewnętrzny: <a href={external} target="_blank" rel="noreferrer" className="underline">{external}</a> (otworzy się w nowej karcie)
                    <button className="ml-2 text-slate-400" onClick={() => setExternal(null)}>✕</button>
                  </div>
                )}
              </div>
              {warnCount > 0 && <DiagList diag={diag} />}
              <div className="border-t border-slate-200 bg-slate-50 text-xs">
                <button onClick={() => setReqOpen(!reqOpen)} className="flex w-full items-center gap-1 px-3 py-1.5 font-medium text-slate-600 hover:text-slate-900">
                  {reqOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                  <Send className="h-3.5 w-3.5" /> Wyślij własne żądanie (GET/POST)
                </button>
                {reqOpen && (
                  <div className="space-y-2 px-3 pb-3">
                    <div className="flex gap-2">
                      <select value={reqMethod} onChange={(e) => setReqMethod(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1 font-mono">
                        <option>GET</option><option>POST</option>
                      </select>
                      <input value={url} onChange={(e) => setUrl(e.target.value)} className="flex-1 rounded border border-slate-300 bg-white px-2 py-1 font-mono" />
                      <button onClick={sendCustom} className="rounded bg-indigo-600 px-3 py-1 font-medium text-white hover:bg-indigo-700">Wyślij</button>
                    </div>
                    {reqMethod === 'POST' && (
                      <div className="space-y-1">
                        <div className="text-slate-500">Pola formularza ($_POST):</div>
                        {reqPost.map(([k, v], i) => (
                          <div key={i} className="flex gap-1">
                            <input value={k} placeholder="nazwa" onChange={(e) => setReqPost(reqPost.map((p, j) => (j === i ? [e.target.value, p[1]] : p)))} className="w-1/3 rounded border border-slate-300 px-2 py-0.5 font-mono" />
                            <input value={v} placeholder="wartość" onChange={(e) => setReqPost(reqPost.map((p, j) => (j === i ? [p[0], e.target.value] : p)))} className="flex-1 rounded border border-slate-300 px-2 py-0.5 font-mono" />
                            <button onClick={() => setReqPost(reqPost.filter((_, j) => j !== i))} className="px-1 text-slate-400 hover:text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        ))}
                        <button onClick={() => setReqPost([...reqPost, ['', '']])} className="inline-flex items-center gap-1 text-indigo-600"><Plus className="h-3.5 w-3.5" />dodaj pole</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          {tab === 'source' && (
            <div className={`scroll-dark overflow-auto ${outH} bg-[#1e1e1e]`} style={{ minHeight: 280 }}>
              {res ? <CodeEditor value={res.body || '(pusta odpowiedź)'} lang="html" readOnly /> : <Empty />}
            </div>
          )}
          {tab === 'http' && <HttpView chain={chain} h={outH} />}
          {tab === 'server' && <ServerView snap={snap} server={serverRef} onReset={resetServer} h={outH} refresh={() => setSnap(getServer().snapshot())} />}
        </div>
      </div>
      </div>
      {task && (
        <div className="border-t border-white/5 bg-[#22252d] px-3 py-2.5">
          <TaskControls task={task} onCheck={check} onShowSolution={toggleSolution} checking={checking} result={result} done={!!progress.tasks[task.id]} />
        </div>
      )}
    </div>
  );
}

function OutTab({ id, tab, setTab, icon: Icon, children }) {
  return (
    <button onClick={() => setTab(id)} className={`flex items-center gap-1.5 border-r border-white/5 px-3 py-1.5 ${tab === id ? 'bg-[#1e1e1e] text-slate-100' : 'text-slate-500 hover:text-slate-300'}`}>
      <Icon className="h-3.5 w-3.5" />{children}
    </button>
  );
}

function Empty() {
  return <div className="p-4 text-sm text-slate-500">Brak odpowiedzi — kliknij „Uruchom”.</div>;
}

function StatusBadge({ status, method }) {
  const c = status >= 500 ? 'bg-red-100 text-red-700' : status >= 400 ? 'bg-orange-100 text-orange-700' : status >= 300 ? 'bg-sky-100 text-sky-700' : 'bg-emerald-100 text-emerald-700';
  return <span className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${c}`}>{method} {status}</span>;
}

function DiagList({ diag }) {
  return (
    <div className="max-h-24 overflow-auto border-t border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
      {diag.filter((d) => d.level !== 'error_log').map((d, i) => (
        <div key={i} className="flex gap-1.5"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" /><b>{d.level}:</b> {d.msg} <span className="text-amber-600">({d.file}, linia {d.line})</span></div>
      ))}
    </div>
  );
}

function HttpView({ chain, h }) {
  if (!chain.length) return <div className={`${h} bg-[#1e1e1e]`}><Empty /></div>;
  return (
    <div className={`scroll-dark ${h} space-y-3 overflow-auto bg-[#1e1e1e] p-3 font-mono text-[12px] text-slate-300`} style={{ minHeight: 280 }}>
      {chain.map((r, i) => (
        <div key={i} className="overflow-hidden rounded-lg border border-slate-700">
          <div className="border-b border-slate-700 bg-slate-800/60 px-3 py-2">
            <div className="mb-1 text-[10px] font-sans font-semibold uppercase tracking-wider text-sky-400">➜ {r.xhr ? 'Żądanie fetch() z JavaScriptu' : 'Żądanie przeglądarki'} {chain.length > 1 ? `#${i + 1}` : ''}</div>
            <div className="text-slate-100"><span className="text-sky-300">{r.method}</span> {r.url} HTTP/1.1</div>
            {r.requestHeaders?.map(([n, v], j) => <div key={j}><span className="text-slate-500">{n}:</span> {v}</div>)}
            {r.requestBody && <div className="mt-2 break-all text-amber-200">{r.requestBody}</div>}
          </div>
          <div className="px-3 py-2">
            <div className="mb-1 text-[10px] font-sans font-semibold uppercase tracking-wider text-emerald-400">⬅ Odpowiedź serwera</div>
            <div className="text-slate-100">HTTP/1.1 <span className={r.status >= 400 ? 'text-red-400' : r.status >= 300 ? 'text-sky-300' : 'text-emerald-300'}>{r.status} {r.statusText}</span></div>
            {r.headers?.map(([n, v], j) => (
              <div key={j} className={n === 'Set-Cookie' || n === 'Location' ? 'text-amber-200' : ''}><span className="text-slate-500">{n}:</span> {v}</div>
            ))}
            <div className="mt-1 text-slate-500">(treść: {new TextEncoder().encode(r.body || '').length} B{r.ms !== undefined ? `, czas ${r.ms.toFixed(1)} ms` : ''})</div>
          </div>
        </div>
      ))}
      {chain.length > 1 && <div className="font-sans text-xs text-slate-400">Przeglądarka automatycznie podążyła za przekierowaniem (nagłówek <code>Location</code>).</div>}
    </div>
  );
}

function Section({ icon: Icon, title, children, count }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-lg border border-slate-700">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 bg-slate-800/60 px-3 py-1.5 text-left text-xs font-semibold text-slate-200">
        {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        <Icon className="h-3.5 w-3.5 text-indigo-300" /> {title}
        {count !== undefined && <span className="ml-auto rounded-full bg-slate-700 px-1.5 text-[10px] font-normal">{count}</span>}
      </button>
      {open && <div className="px-3 py-2 text-[12px]">{children}</div>}
    </div>
  );
}

const fmtVal = (v) => (typeof v === 'string' ? `"${v}"` : JSON.stringify(v));

function ServerView({ snap, server, onReset, h, refresh }) {
  const [sql, setSql] = useState('SELECT * FROM ');
  const [sqlRes, setSqlRes] = useState(null);
  const [openFile, setOpenFile] = useState(null);
  if (!snap) {
    return (
      <div className={`${h} bg-[#1e1e1e] p-4 text-sm text-slate-500`}>
        Stan serwera pojawi się po pierwszym uruchomieniu skryptu.
        <button onClick={refresh} className="ml-2 text-indigo-400 underline">Pokaż teraz</button>
      </div>
    );
  }
  const runSql = (e) => {
    e.preventDefault();
    try {
      const r = server.current.db.exec(sql);
      setSqlRes(r.rows ? { cols: r.columns, rows: r.rows } : { msg: `OK, zmienione wiersze: ${r.affected ?? 0}` });
      refresh();
    } catch (err) {
      setSqlRes({ err: err.message });
    }
  };
  return (
    <div className={`scroll-dark ${h} space-y-2 overflow-auto bg-[#1e1e1e] p-3 font-mono text-slate-300`} style={{ minHeight: 280 }}>
      <div className="flex items-center justify-between font-sans text-xs text-slate-400">
        <span>Stan symulowanego serwera (zachowywany między żądaniami)</span>
        <button onClick={onReset} className="rounded border border-slate-600 px-2 py-0.5 hover:bg-white/5">Wyczyść serwer</button>
      </div>
      <Section icon={KeyRound} title="Sesje ($_SESSION)" count={Object.keys(snap.sessions).length}>
        {Object.keys(snap.sessions).length === 0 ? <i className="text-slate-500">brak aktywnych sesji</i> : Object.entries(snap.sessions).map(([id, data]) => (
          <div key={id} className="mb-1">
            <div className="text-slate-500">PHPSESSID = {id}</div>
            <pre className="whitespace-pre-wrap text-emerald-200">{JSON.stringify(data, null, 2)}</pre>
          </div>
        ))}
      </Section>
      <Section icon={Cookie} title="Ciasteczka przeglądarki ($_COOKIE w kolejnym żądaniu)" count={Object.keys(snap.cookies).length}>
        {Object.keys(snap.cookies).length === 0 ? <i className="text-slate-500">brak ciasteczek</i> : Object.entries(snap.cookies).map(([k, c]) => (
          <div key={k}><span className="text-amber-200">{k}</span> = {fmtVal(c.value)} <span className="text-slate-500">{c.expires ? `(wygasa: ${new Date(c.expires * 1000).toLocaleString('pl-PL')})` : '(sesyjne)'}</span></div>
        ))}
      </Section>
      <Section icon={FolderOpen} title="Pliki na serwerze (/var/www/html)" count={snap.files.length}>
        {snap.files.map((f) => (
          <div key={f.name}>
            <button onClick={() => setOpenFile(openFile === f.name ? null : f.name)} className="hover:text-white">{openFile === f.name ? '▾' : '▸'} {f.name} <span className="text-slate-500">({f.size} B)</span></button>
            {openFile === f.name && <pre className="my-1 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-black/30 p-2 text-slate-200">{f.content}</pre>}
          </div>
        ))}
        {snap.dirs.map((d) => <div key={d} className="text-slate-500">📁 {d}/</div>)}
      </Section>
      <Section icon={Database} title="Baza danych MySQL (symulowana)" count={snap.tables.length}>
        {snap.tables.length === 0 && <i className="text-slate-500">brak tabel</i>}
        {snap.tables.map((t) => (
          <div key={t.name} className="mb-2 overflow-x-auto">
            <div className="mb-0.5 text-indigo-300">{t.name}</div>
            <table className="border-collapse text-[11px]">
              <thead><tr>{t.cols.map((c, i) => <th key={c} className="border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-left font-medium" title={t.types[i]}>{c}</th>)}</tr></thead>
              <tbody>{t.rows.slice(0, 30).map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className="border border-slate-700 px-1.5 py-0.5">{v === null ? <i className="text-slate-500">NULL</i> : String(v)}</td>)}</tr>)}</tbody>
            </table>
            {t.rows.length > 30 && <div className="text-slate-500">… i {t.rows.length - 30} więcej</div>}
          </div>
        ))}
        <form onSubmit={runSql} className="mt-2 flex gap-1">
          <input value={sql} onChange={(e) => setSql(e.target.value)} className="flex-1 rounded border border-slate-600 bg-black/30 px-2 py-1 text-slate-100 outline-none" spellCheck={false} />
          <button className="rounded bg-indigo-600 px-2 font-sans text-xs text-white">Wykonaj SQL</button>
        </form>
        {sqlRes?.err && <div className="mt-1 text-red-300">{sqlRes.err}</div>}
        {sqlRes?.msg && <div className="mt-1 text-emerald-300">{sqlRes.msg}</div>}
        {sqlRes?.cols && (
          <table className="mt-1 border-collapse text-[11px]">
            <thead><tr>{sqlRes.cols.map((c) => <th key={c} className="border border-slate-700 bg-slate-800 px-1.5">{c}</th>)}</tr></thead>
            <tbody>{sqlRes.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className="border border-slate-700 px-1.5">{v === null ? 'NULL' : typeof v === 'object' ? v.f : String(v)}</td>)}</tr>)}</tbody>
          </table>
        )}
      </Section>
      <Section icon={Mail} title="Skrzynka pocztowa (funkcja mail())" count={snap.mails.length}>
        {snap.mails.length === 0 ? <i className="text-slate-500">brak wysłanych wiadomości</i> : snap.mails.map((m, i) => (
          <div key={i} className="mb-2 rounded bg-black/30 p-2">
            <div><span className="text-slate-500">Do:</span> {m.to}</div>
            <div><span className="text-slate-500">Temat:</span> {m.subject}</div>
            {m.headers && <div className="text-slate-500">{m.headers}</div>}
            <pre className="mt-1 whitespace-pre-wrap text-slate-200">{m.message}</pre>
          </div>
        ))}
      </Section>
      <Section icon={ArrowLeftRight} title="Dziennik żądań (access.log)" count={snap.log.length}>
        {snap.log.map((l, i) => <div key={i}><span className="text-slate-500">{l.time}</span> {l.method} {l.url} → <span className={l.status >= 400 ? 'text-red-300' : 'text-emerald-300'}>{l.status}</span></div>)}
      </Section>
    </div>
  );
}
