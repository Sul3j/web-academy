import { useState } from 'react';
import { CheckCircle2, XCircle, Lightbulb, Eye, EyeOff, Loader2, ShieldCheck, PartyPopper } from 'lucide-react';

export function Btn({ onClick, icon: Icon, children, variant = 'ghost', disabled, title, small }) {
  const styles = {
    primary: 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm shadow-emerald-500/30',
    check: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm shadow-indigo-500/30',
    ghost: 'text-slate-300 hover:bg-white/10 hover:text-white',
    light: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${small ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-[13px]'} ${styles[variant]}`}
    >
      {Icon && <Icon className="h-4 w-4" />}
      {children}
    </button>
  );
}

// panel zadania: przycisk „Sprawdź”, podpowiedź, rozwiązanie, wynik
export function TaskControls({ task, onCheck, onShowSolution, checking, result, done }) {
  const [hint, setHint] = useState(false);
  const [sol, setSol] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Btn variant="check" icon={checking ? Loader2 : ShieldCheck} onClick={onCheck} disabled={checking}>
        {checking ? 'Sprawdzam…' : 'Sprawdź rozwiązanie'}
      </Btn>
      {task.hint && (
        <Btn variant="ghost" icon={Lightbulb} onClick={() => setHint((h) => !h)}>{hint ? 'Ukryj podpowiedź' : 'Podpowiedź'}</Btn>
      )}
      <Btn variant="ghost" icon={sol ? EyeOff : Eye} onClick={() => { setSol(!sol); onShowSolution(!sol); }}>{sol ? 'Wróć do mojego kodu' : 'Pokaż rozwiązanie'}</Btn>
      {done && !result && <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400"><CheckCircle2 className="h-4 w-4" />Zaliczone wcześniej</span>}
      {hint && <div className="basis-full rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-sm text-amber-100"><Lightbulb className="mr-1.5 inline h-4 w-4 text-amber-300" />{task.hint}</div>}
      {result && <Result result={result} />}
    </div>
  );
}

function Result({ result }) {
  if (result.ok) {
    return (
      <div className="flex basis-full items-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-sm font-medium text-emerald-200">
        <PartyPopper className="h-5 w-5 text-emerald-300" />
        {result.msg}
      </div>
    );
  }
  return (
    <div className="flex basis-full items-start gap-2 rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-sm text-red-100">
      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
      <span>{result.msg}</span>
    </div>
  );
}

export const PRAISE = ['Brawo! Zadanie zaliczone 🎉', 'Świetnie! Wszystko działa ✅', 'Doskonale — tak trzymaj! 🚀', 'Zaliczone! Jesteś coraz lepszy 💪', 'Perfekcyjnie! 🌟'];
export const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];
