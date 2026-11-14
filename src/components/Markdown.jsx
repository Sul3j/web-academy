import { Lightbulb, AlertTriangle, Info } from 'lucide-react';
import CodeEditor from './CodeEditor.jsx';

function inline(text, keyBase = '') {
  const out = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    const key = keyBase + '-' + k++;
    if (m[1]) out.push(<code key={key} className="inline">{t.slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={key}>{inline(t.slice(2, -2), key)}</strong>);
    else if (m[3]) out.push(<em key={key}>{inline(t.slice(1, -1), key)}</em>);
    else {
      const mm = t.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      out.push(<a key={key} href={mm[2]} target="_blank" rel="noreferrer">{mm[1]}</a>);
    }
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const CALLOUT = {
  tip: { icon: Lightbulb, cls: 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-500/10 dark:border-emerald-700 dark:text-emerald-100', label: 'Wskazówka' },
  warn: { icon: AlertTriangle, cls: 'bg-amber-50 border-amber-300 text-amber-900 dark:bg-amber-500/10 dark:border-amber-700 dark:text-amber-100', label: 'Uwaga' },
  info: { icon: Info, cls: 'bg-sky-50 border-sky-300 text-sky-900 dark:bg-sky-500/10 dark:border-sky-700 dark:text-sky-100', label: 'Ciekawostka' },
};

function renderMd(text, kb) {
  const lines = text.split(/\r?\n/);
  const out = [];
  let i = 0;
  let k = 0;
  const key = () => `${kb}-${k++}`;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{2,4})\s+(.*)$/))) {
      const H = m[1].length === 2 ? 'h2' : 'h3';
      out.push(<H key={key()}>{inline(m[2], kb)}</H>);
      i++;
      continue;
    }
    if (/^>\s?/.test(l)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      let kind = 'tip';
      const first = buf[0];
      const km = first.match(/^\[!(TIP|WARN|INFO)\]\s*/i);
      if (km) { kind = km[1].toLowerCase(); buf[0] = first.slice(km[0].length); }
      const C = CALLOUT[kind];
      const Icon = C.icon;
      out.push(
        <blockquote key={key()} className={`flex gap-3 rounded-xl border-l-4 px-4 py-3 ${C.cls}`}>
          <Icon className="mt-1 h-5 w-5 shrink-0" />
          <div className="text-[15px] leading-7 [&_p]:my-1">{renderMd(buf.join('\n'), key())}</div>
        </blockquote>,
      );
      continue;
    }
    if (/^\|/.test(l)) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      out.push(
        <div key={key()} className="overflow-x-auto"><table>
          <thead><tr>{head.map((h, j) => <th key={j}>{inline(h, kb + j)}</th>)}</tr></thead>
          <tbody>{body.map((r, j) => <tr key={j}>{r.map((c, n) => <td key={n}>{inline(c, kb + j + n)}</td>)}</tr>)}</tbody>
        </table></div>,
      );
      continue;
    }
    if (/^\s*[-*]\s+/.test(l) || /^\s*\d+\.\s+/.test(l)) {
      const ordered = /^\s*\d+\./.test(l);
      const items = [];
      while (i < lines.length && (ordered ? /^\s*\d+\.\s+/ : /^\s*[-*]\s+/).test(lines[i])) {
        let item = lines[i++].replace(/^\s*(?:[-*]|\d+\.)\s+/, '');
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*(?:[-*]|\d+\.)\s+/.test(lines[i])) item += ' ' + lines[i++].trim();
        items.push(item);
      }
      const L = ordered ? 'ol' : 'ul';
      out.push(<L key={key()}>{items.map((it, j) => <li key={j}>{inline(it, kb + j)}</li>)}</L>);
      continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s|>|\||\s*[-*]\s+|\s*\d+\.\s+)/.test(lines[i])) buf.push(lines[i++]);
    out.push(<p key={key()}>{inline(buf.join(' '), kb)}</p>);
  }
  return out;
}

export default function Markdown({ text }) {
  // obsługa bloków kodu wewnątrz tekstu (np. w opisach zadań)
  const parts = text.split(/^```(\w*)\n([\s\S]*?)^```$/m);
  const out = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) out.push(<div key={'t' + i}>{renderMd(parts[i], 'm' + i)}</div>);
    if (parts[i + 2] !== undefined) out.push(<StaticCode key={'c' + i} lang={parts[i + 1]} code={parts[i + 2].replace(/\n$/, '')} />);
  }
  return <div className="md">{out}</div>;
}

export function StaticCode({ code, lang }) {
  return (
    <div className="my-4 overflow-hidden rounded-xl border border-slate-800 bg-[#1e1e1e] shadow-sm">
      <div className="flex items-center justify-between border-b border-white/5 px-4 py-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
        <span>{lang || 'kod'}</span>
      </div>
      <CodeEditor value={code} lang={lang} readOnly />
    </div>
  );
}
