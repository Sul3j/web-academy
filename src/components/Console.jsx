import { useEffect, useRef } from 'react';
import { Terminal, Trash2, AlertCircle, AlertTriangle, Info, Bell, ChevronRight } from 'lucide-react';

const TYPE_COLOR = {
  string: 'text-slate-100',
  number: 'text-sky-300',
  boolean: 'text-violet-300',
  undefined: 'text-slate-500',
  null: 'text-slate-500',
  object: 'text-amber-100',
  array: 'text-amber-100',
  function: 'text-fuchsia-300 italic',
  element: 'text-orange-300',
  error: 'text-red-300',
  symbol: 'text-emerald-300',
  bigint: 'text-sky-300',
};

const LEVEL = {
  log: { cls: 'border-white/5', icon: null },
  debug: { cls: 'border-white/5', icon: null },
  info: { cls: 'border-sky-500/20 bg-sky-500/5', icon: Info, ic: 'text-sky-400' },
  warn: { cls: 'border-amber-500/30 bg-amber-500/10 text-amber-200', icon: AlertTriangle, ic: 'text-amber-400' },
  error: { cls: 'border-red-500/30 bg-red-500/10 text-red-200', icon: AlertCircle, ic: 'text-red-400' },
  alert: { cls: 'border-fuchsia-500/30 bg-fuchsia-500/10', icon: Bell, ic: 'text-fuchsia-300' },
  group: { cls: 'border-white/5 font-semibold', icon: ChevronRight, ic: 'text-slate-400' },
};

export default function Console({ entries, onClear, running, height = 'h-56', title = 'Konsola', grow = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [entries]);
  return (
    <div className={`flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#111318] ${grow ? 'flex-1' : ''}`}>
      <div className="flex items-center justify-between border-b border-white/5 bg-[#181b22] px-3 py-1.5">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
          <Terminal className="h-3.5 w-3.5 text-emerald-400" />
          {title}
          {running && <span className="ml-1 h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />}
          <span className="text-slate-500">{entries.length ? `(${entries.length})` : ''}</span>
        </div>
        {onClear && (
          <button onClick={onClear} className="rounded p-1 text-slate-500 hover:bg-white/5 hover:text-slate-300" title="Wyczyść konsolę">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div ref={ref} className={`scroll-dark overflow-auto font-mono text-[12.5px] leading-relaxed ${height}`}>
        {entries.length === 0 && <div className="px-3 py-3 text-slate-600">{'>'} Uruchom kod, aby zobaczyć wynik (Ctrl+Enter)</div>}
        {entries.map((e, i) => <Entry key={i} e={e} />)}
      </div>
    </div>
  );
}

function Entry({ e }) {
  const pad = { paddingLeft: 12 + (e.depth || 0) * 16 };
  if (e.type === 'table') {
    const cols = ['(index)', ...e.cols, ...(e.hasVal ? ['Values'] : [])];
    return (
      <div className="border-b border-white/5 px-3 py-2" style={pad}>
        <table className="border-collapse text-[12px] text-slate-200">
          <thead><tr>{cols.map((c) => <th key={c} className="border border-slate-700 bg-slate-800 px-2 py-0.5 text-left font-medium">{c}</th>)}</tr></thead>
          <tbody>{e.rows.map((r, j) => (
            <tr key={j}>
              <td className="border border-slate-700 px-2 py-0.5 text-slate-400">{r.__i}</td>
              {e.cols.map((c) => <td key={c} className="border border-slate-700 px-2 py-0.5">{r[c] ?? ''}</td>)}
              {e.hasVal && <td className="border border-slate-700 px-2 py-0.5">{r.__v ?? ''}</td>}
            </tr>
          ))}</tbody>
        </table>
      </div>
    );
  }
  if (e.type === 'error') {
    return (
      <div className="flex gap-2 border-b border-red-500/30 bg-red-500/10 px-3 py-1 text-red-300" style={pad}>
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
        <span className="whitespace-pre-wrap break-words">{e.message}{e.line > 0 && <span className="text-red-400/70">{`  (linia ${e.line})`}</span>}</span>
      </div>
    );
  }
  if (e.type === 'system') {
    return <div className="border-b border-white/5 px-3 py-1 italic text-slate-500" style={pad}>{e.message}</div>;
  }
  const L = LEVEL[e.level] || LEVEL.log;
  const Icon = L.icon;
  const plainLevel = e.level === 'warn' || e.level === 'error';
  return (
    <div className={`flex gap-2 border-b px-3 py-1 ${L.cls}`} style={pad}>
      {Icon ? <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${L.ic}`} /> : <span className="w-3.5 shrink-0 select-none text-slate-600">›</span>}
      <span className="whitespace-pre-wrap break-words">
        {e.level === 'alert' && <span className="mr-1 text-fuchsia-300">alert:</span>}
        {e.args.map((a, j) => (
          <span key={j} className={plainLevel ? '' : TYPE_COLOR[a.t] || 'text-slate-100'}>{j > 0 ? ' ' : ''}{a.s}</span>
        ))}
      </span>
      {e.count > 1 && <span className="ml-auto rounded-full bg-slate-700 px-1.5 text-[10px] text-slate-300">{e.count}</span>}
    </div>
  );
}

export const entryText = (e) => (e.type === 'error' ? e.message : e.type === 'table' ? JSON.stringify(e.rows) : e.args ? e.args.map((a) => a.s).join(' ') : e.message || '');
