import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Monitor, FileCode2, FileType2 } from 'lucide-react';
import CodeEditor from './CodeEditor.jsx';
import Console, { entryText } from './Console.jsx';
import { Btn, TaskControls, praise } from './TaskBar.jsx';
import { buildSrcdoc } from '../js/sandbox.js';
import { runIsolated, withValue } from '../js/runIsolated.js';
import { useProgress, loadCode, saveCode } from '../progress.jsx';
import { useFullscreen, FsButton, TaskSidebar, shellClass } from './Fullscreen.jsx';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function JsRunner({ initialCode = '', html = '', task = null, title, storageKey, preview = false, editableHtml = false, autoRun = false, tall = false }) {
  const progress = useProgress();
  const { fs, toggle: toggleFs } = useFullscreen(task?.id);
  const [code, setCode] = useState(() => (storageKey ? loadCode(storageKey, initialCode) : initialCode));
  const [htmlCode, setHtmlCode] = useState(() => (storageKey && editableHtml ? loadCode(storageKey + '-html', html) : html));
  const [tab, setTab] = useState('js');
  const [entries, setEntries] = useState([]);
  const [running, setRunning] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [showingSolution, setShowingSolution] = useState(false);
  const savedCode = useRef(null);
  const iframeRef = useRef(null);
  const ridRef = useRef(null);
  const doneRef = useRef(null);
  const entriesRef = useRef([]);
  const codeRef = useRef(code);
  const htmlRef = useRef(htmlCode);
  codeRef.current = code;
  htmlRef.current = htmlCode;
  const showPreview = preview || !!htmlCode.trim() || editableHtml || task?.preview;

  useEffect(() => {
    const onMsg = (ev) => {
      const d = ev.data;
      if (!d || d.__academy !== ridRef.current) return;
      if (d.type === 'done') {
        if (doneRef.current) { doneRef.current(); doneRef.current = null; }
        setRunning(false);
        return;
      }
      if (d.type === 'clear') { entriesRef.current = [{ type: 'system', message: 'Konsola została wyczyszczona (console.clear)' }]; setEntries(entriesRef.current); return; }
      entriesRef.current = [...entriesRef.current, d];
      if (entriesRef.current.length > 500) entriesRef.current = entriesRef.current.slice(-500);
      setEntries(entriesRef.current);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const run = useCallback(() => new Promise((resolve) => {
    const rid = Math.random().toString(36).slice(2);
    ridRef.current = rid;
    entriesRef.current = [];
    setEntries([]);
    setRunning(true);
    doneRef.current = resolve;
    if (iframeRef.current) iframeRef.current.srcdoc = buildSrcdoc({ code: codeRef.current, html: htmlRef.current, rid, promptAnswers: task?.prompts || [] });
    setTimeout(() => {
      if (ridRef.current === rid && doneRef.current) { doneRef.current(); doneRef.current = null; }
      setRunning(false);
    }, 4000);
  }), [task]);

  useEffect(() => {
    if (autoRun) run();
  }, [autoRun, run]);

  const onChange = (v) => {
    setCode(v);
    if (storageKey && !showingSolution) saveCode(storageKey, v);
    setResult(null);
  };
  const onHtmlChange = (v) => {
    setHtmlCode(v);
    if (storageKey) saveCode(storageKey + '-html', v);
  };
  const reset = () => {
    setCode(initialCode);
    if (editableHtml) setHtmlCode(html);
    if (storageKey) { saveCode(storageKey, initialCode); if (editableHtml) saveCode(storageKey + '-html', html); }
    setResult(null);
    setEntries([]);
    entriesRef.current = [];
  };

  const check = async () => {
    if (!task?.check) return;
    setChecking(true);
    setResult(null);
    await run();
    await sleep(task.wait || 300);
    const ents = entriesRef.current;
    const logs = ents.filter((e) => e.type === 'log').map((e) => ({ level: e.level, text: entryText(e), args: e.args }));
    const ctx = {
      logs,
      out: logs.map((l) => l.text).join('\n'),
      errors: ents.filter((e) => e.type === 'error').map((e) => e.message),
      tables: ents.filter((e) => e.type === 'table'),
      doc: iframeRef.current?.contentDocument,
      win: iframeRef.current?.contentWindow,
      code: codeRef.current,
      wait: sleep,
      runWith: async (name, value, extra = '') => runIsolated(withValue(codeRef.current, name, value) + extra, htmlRef.current),
      runCode: (src, opts) => runIsolated(src, htmlRef.current, opts),
      logsAfter: (n) => entriesRef.current.slice(n).filter((e) => e.type === 'log').map((e) => entryText(e)),
      count: () => entriesRef.current.length,
    };
    let r;
    try {
      r = await task.check(ctx);
    } catch (e) {
      r = `Sprawdzanie nie powiodło się: ${e.message}`;
    }
    if (r === true) {
      setResult({ ok: true, msg: praise() });
      progress.markTask(task.id);
    } else {
      let msg = typeof r === 'string' ? r : 'Jeszcze nie — sprawdź treść zadania i spróbuj ponownie.';
      if (ctx.errors.length && !msg.includes(ctx.errors[0])) msg += ` W konsoli pojawił się błąd: „${ctx.errors[0]}”.`;
      setResult({ ok: false, msg });
    }
    setChecking(false);
  };

  const toggleSolution = (show) => {
    if (show) {
      savedCode.current = code;
      setCode(task.solution);
    } else if (savedCode.current !== null) setCode(savedCode.current);
    setShowingSolution(show);
    setResult(null);
  };

  const editorH = tall ? '420px' : task ? '260px' : '160px';
  const consoleH = fs ? 'min-h-0 flex-1' : showPreview ? 'h-40' : tall ? 'h-96' : task ? 'h-56' : 'h-36';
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
          {showingSolution && <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] text-amber-300">rozwiązanie</span>}
        </div>
        <Btn variant="primary" icon={Play} onClick={run} title="Uruchom (Ctrl+Enter)">Uruchom</Btn>
        <Btn variant="ghost" icon={RotateCcw} onClick={reset} title="Przywróć kod początkowy">Reset</Btn>
        <FsButton fs={fs} toggle={toggleFs} />
      </div>
      <div className={fs ? 'flex min-h-0 flex-1' : ''}>
      {fs && <TaskSidebar task={task} />}
      <div className={`grid ${showPreview ? 'lg:grid-cols-[1.1fr_1fr]' : 'lg:grid-cols-[1.25fr_1fr]'} ${fs ? 'min-h-0 min-w-0 flex-1 grid-rows-2 lg:grid-rows-1' : ''}`}>
        <div className={`min-w-0 border-white/5 lg:border-r ${fs ? 'flex min-h-0 flex-col' : ''}`}>
          {editableHtml && (
            <div className="flex border-b border-white/5 bg-[#1e1e1e] text-xs">
              <TabBtn active={tab === 'js'} onClick={() => setTab('js')} icon={FileCode2}>script.js</TabBtn>
              <TabBtn active={tab === 'html'} onClick={() => setTab('html')} icon={FileType2}>index.html (body)</TabBtn>
            </div>
          )}
          <div className={fs ? 'min-h-0 flex-1 overflow-hidden' : ''}>
            {tab === 'js' || !editableHtml ? (
              <CodeEditor value={code} onChange={onChange} lang="js" onRun={run} minHeight={editorH} height={fs ? '100%' : undefined} />
            ) : (
              <CodeEditor value={htmlCode} onChange={onHtmlChange} lang="html" onRun={run} minHeight={editorH} height={fs ? '100%' : undefined} />
            )}
          </div>
        </div>
        <div className={`flex min-w-0 flex-col gap-2 p-2 ${fs ? 'min-h-0' : ''}`}>
          <div className={showPreview ? `overflow-hidden rounded-xl border border-slate-700 bg-white ${fs ? 'flex min-h-0 flex-1 flex-col' : ''}` : 'hidden'}>
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-3 py-1 text-[11px] text-slate-500">
              <Monitor className="h-3.5 w-3.5" /> Podgląd strony
            </div>
            <iframe ref={iframeRef} title="podgląd" sandbox="allow-scripts allow-same-origin allow-forms allow-modals" className={`w-full bg-white ${fs ? 'min-h-0 flex-1' : tall ? 'h-72' : 'h-48'}`} />
          </div>
          <Console entries={entries} running={running} onClear={() => { entriesRef.current = []; setEntries([]); }} height={consoleH} grow={fs} />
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

export function TabBtn({ active, onClick, icon: Icon, children, onClose }) {
  return (
    <button onClick={onClick} className={`group flex items-center gap-1.5 border-r border-white/5 px-3 py-1.5 ${active ? 'bg-[#1e1e1e] text-slate-100' : 'bg-[#252526] text-slate-500 hover:text-slate-300'}`}>
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {children}
      {onClose && <span onClick={(e) => { e.stopPropagation(); onClose(); }} className="ml-1 rounded px-1 text-slate-500 opacity-0 hover:bg-white/10 hover:text-white group-hover:opacity-100">×</span>}
    </button>
  );
}
