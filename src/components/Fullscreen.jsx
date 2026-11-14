import { useCallback, useEffect, useState } from 'react';
import { Maximize2, Minimize2, Target } from 'lucide-react';
import Markdown from './Markdown.jsx';

// Tryb pełnoekranowy edytora: nakładka na całe okno + (jeśli przeglądarka pozwala) prawdziwy pełny ekran.
// id — opcjonalny identyfikator zadania; przycisk w treści lekcji otwiera wtedy pełny ekran zdarzeniem
export function useFullscreen(id) {
  const [fs, setFs] = useState(false);

  const open = useCallback(() => {
    setFs(true);
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {});
  }, []);

  const close = useCallback(() => {
    setFs(false);
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    if (!id) return undefined;
    const onReq = (e) => { if (e.detail === id) open(); };
    window.addEventListener('academy-fullscreen', onReq);
    return () => window.removeEventListener('academy-fullscreen', onReq);
  }, [id, open]);

  useEffect(() => {
    if (!fs) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    // Esc w prawdziwym pełnym ekranie obsługuje przeglądarka — wtedy zamykamy też nakładkę
    const onFsChange = () => { if (!document.fullscreenElement) setFs(false); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [fs, close]);

  return { fs, open, close, toggle: fs ? close : open };
}

export const requestFullscreen = (id) => window.dispatchEvent(new CustomEvent('academy-fullscreen', { detail: id }));

export function FsButton({ fs, toggle }) {
  const Icon = fs ? Minimize2 : Maximize2;
  return (
    <button
      onClick={toggle}
      title={fs ? 'Zamknij pełny ekran (Esc)' : 'Otwórz na pełnym ekranie'}
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
    >
      <Icon className="h-4 w-4" />
      <span className="hidden sm:inline">{fs ? 'Zamknij' : 'Pełny ekran'}</span>
    </button>
  );
}

// klasa kontenera runnera: zwykła karta albo nakładka na cały ekran
export const shellClass = (fs) => (fs
  ? 'fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[#1b1d23]'
  : 'overflow-hidden rounded-2xl border border-slate-800 bg-[#1b1d23] shadow-lg shadow-slate-900/10');

// panel z treścią zadania widoczny obok edytora w trybie pełnoekranowym
export function TaskSidebar({ task }) {
  if (!task) return null;
  return (
    <aside className="scroll-thin hidden w-[360px] shrink-0 overflow-y-auto border-r border-white/5 bg-white p-5 text-[14px] text-slate-700 md:block xl:w-[420px] dark:bg-slate-900 dark:text-slate-300">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-indigo-600"><Target className="h-4 w-4" /></div>
        <h3 className="font-bold leading-tight text-slate-900 dark:text-slate-100">{task.title}</h3>
      </div>
      <Markdown text={task.desc} />
    </aside>
  );
}
