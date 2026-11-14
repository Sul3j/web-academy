import { useEffect, useMemo, useState } from 'react';
import { Braces, Server, CheckCircle2, Circle, FlaskConical, LayoutDashboard, Menu, X, GraduationCap, RotateCcw, BookOpen, Sun, Moon } from 'lucide-react';
import { LESSONS, TRACKS } from './content/index.js';
import { LESSON_ICONS } from './icons.js';
import { useProgress, lessonDone, trackStats } from './progress.jsx';
import LessonView from './components/LessonView.jsx';
import Home from './components/Home.jsx';
import Playground from './components/Playground.jsx';

export const LessonIcon = ({ name, className }) => {
  const I = LESSON_ICONS[name] || BookOpen;
  return <I className={className} />;
};

function parseHash() {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [track = 'js', view = 'home', id] = h.split('/');
  return { track: track === 'php' ? 'php' : 'js', view, id };
}

export const navigate = (track, view = 'home', id) => {
  window.location.hash = `/${track}/${view}${id ? '/' + id : ''}`;
};

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const [menu, setMenu] = useState(false);
  const progress = useProgress();
  useEffect(() => {
    const on = () => { setRoute(parseHash()); setMenu(false); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const { track, view, id } = route;
  const lessons = LESSONS[track];
  const lesson = view === 'lesson' ? lessons.find((l) => l.id === id) : null;
  const stats = useMemo(() => ({ js: trackStats(progress, LESSONS.js), php: trackStats(progress, LESSONS.php) }), [progress]);
  const isJs = track === 'js';

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur">
        <div className="flex h-16 items-center gap-3 px-4 lg:px-6">
          <button className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden" onClick={() => setMenu(!menu)}>{menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          <a href={`#/${track}/home`} className="flex items-center gap-2.5">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 dark:bg-slate-700 shadow-md">
              <GraduationCap className="h-5 w-5 text-white" />
              <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-gradient-to-br from-amber-400 to-indigo-500" />
            </div>
            <div className="hidden leading-tight sm:block">
              <div className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-slate-100"><span className="bg-gradient-to-r from-amber-500 to-indigo-600 bg-clip-text text-transparent">Web Academy</span></div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Interaktywna nauka programowania webowego</div>
            </div>
          </a>
          <div className="mx-auto flex rounded-2xl bg-slate-100 dark:bg-slate-800 p-1 shadow-inner">
            <TrackBtn active={isJs} onClick={() => navigate('js', view === 'lesson' ? 'home' : view)} icon={Braces} title="JavaScript" sub="Frontend" pct={stats.js.pct} color="amber" />
            <TrackBtn active={!isJs} onClick={() => navigate('php', view === 'lesson' ? 'home' : view)} icon={Server} title="PHP" sub="Backend / Fullstack" pct={stats.php.pct} color="indigo" />
          </div>
          <ThemeToggle />
          <div className="hidden items-center gap-3 md:flex">
            <Ring pct={Math.round((stats.js.pct + stats.php.pct) / 2)} />
            <div className="text-xs leading-tight text-slate-500 dark:text-slate-400">
              <div className="font-semibold text-slate-800 dark:text-slate-200">Postęp ogólny</div>
              {stats.js.doneTasks + stats.php.doneTasks}/{stats.js.tasks + stats.php.tasks} zadań
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <aside className={`${menu ? 'fixed inset-0 top-16 z-20 block' : 'hidden'} w-full shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 lg:sticky lg:top-16 lg:block lg:h-[calc(100vh-4rem)] lg:w-80`}>
          <div className="scroll-thin flex h-full flex-col overflow-y-auto p-3">
            <div className={`mb-3 rounded-xl p-3 text-white ${isJs ? 'bg-gradient-to-br from-amber-500 to-orange-500' : 'bg-gradient-to-br from-indigo-600 to-violet-600'}`}>
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>{TRACKS[track].name} · {TRACKS[track].sub}</span>
                <span>{stats[track].pct}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/30"><div className="h-full rounded-full bg-white dark:bg-slate-900 transition-all" style={{ width: stats[track].pct + '%' }} /></div>
              <div className="mt-1.5 text-[11px] text-white/85">Lekcje: {stats[track].doneLessons}/{stats[track].lessons} · Zadania: {stats[track].doneTasks}/{stats[track].tasks}</div>
            </div>
            <NavItem href={`#/${track}/home`} active={view === 'home'} icon={LayoutDashboard}>Pulpit kursu</NavItem>
            <NavItem href={`#/${track}/playground`} active={view === 'playground'} icon={FlaskConical}>Piaskownica {isJs ? 'JS' : 'PHP'}</NavItem>
            <div className="mb-1 mt-4 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Lekcje</div>
            <nav className="space-y-0.5">
              {lessons.map((l, i) => {
                const done = lessonDone(progress, l);
                const act = lesson?.id === l.id;
                const tDone = l.tasks.filter((t) => progress.tasks[t.id]).length;
                return (
                  <a key={l.id} href={`#/${track}/lesson/${l.id}`} className={`group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] transition ${act ? (isJs ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200' : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-200') : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${act ? (isJs ? 'bg-amber-500 text-white' : 'bg-indigo-600 text-white') : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>{i + 1}</span>
                    <span className="flex-1 truncate font-medium">{l.title}</span>
                    {l.tasks.length > 0 && !done && tDone > 0 && <span className="text-[10px] text-slate-400">{tDone}/{l.tasks.length}</span>}
                    {done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /> : <Circle className="h-4 w-4 shrink-0 text-slate-200" />}
                  </a>
                );
              })}
            </nav>
            <button
              onClick={() => { if (confirm('Na pewno wyzerować cały postęp i zapisany kod?')) progress.reset(); }}
              className="mt-6 flex items-center gap-1.5 self-start rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-red-500"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Resetuj postęp
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {view === 'lesson' && lesson && <LessonView key={lesson.id} lesson={lesson} lessons={lessons} />}
          {view === 'lesson' && !lesson && <div className="p-10 text-slate-500 dark:text-slate-400">Nie znaleziono lekcji.</div>}
          {view === 'playground' && <Playground key={track} track={track} />}
          {view === 'home' && <Home track={track} lessons={lessons} stats={stats} />}
        </main>
      </div>
    </div>
  );
}

function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('jspa-theme', dark ? 'dark' : 'light'); } catch { /* brak dostępu */ }
  }, [dark]);
  return [dark, () => setDark((d) => !d)];
}

function ThemeToggle() {
  const [dark, toggle] = useTheme();
  return (
    <button
      onClick={toggle}
      title={dark ? 'Włącz jasny motyw' : 'Włącz ciemny motyw'}
      aria-label="Przełącz motyw"
      className="relative flex h-9 w-16 shrink-0 items-center rounded-full bg-slate-200 p-1 transition dark:bg-slate-700"
    >
      <span className={`flex h-7 w-7 items-center justify-center rounded-full bg-white shadow transition-transform dark:bg-slate-900 ${dark ? 'translate-x-7' : ''}`}>
        {dark ? <Moon className="h-4 w-4 text-indigo-300" /> : <Sun className="h-4 w-4 text-amber-500" />}
      </span>
    </button>
  );
}

function TrackBtn({ active, onClick, icon: Icon, title, sub, pct, color }) {
  const on = color === 'amber' ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md shadow-amber-500/30' : 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/30';
  return (
    <button onClick={onClick} className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-left transition sm:px-4 ${active ? on : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'}`}>
      <Icon className="h-4 w-4" />
      <div className="leading-tight">
        <div className="text-sm font-bold">{title}</div>
        <div className={`hidden text-[10px] sm:block ${active ? 'text-white/85' : 'text-slate-400'}`}>{sub} · {pct}%</div>
      </div>
    </button>
  );
}

function NavItem({ href, active, icon: Icon, children }) {
  return (
    <a href={href} className={`flex items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] font-medium ${active ? 'bg-slate-900 dark:bg-slate-700 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
      <Icon className="h-4 w-4" /> {children}
    </a>
  );
}

export function Ring({ pct, size = 40, stroke = 4, color = '#6366f1' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="#e2e8f0" strokeWidth={stroke} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke="url(#g)" strokeWidth={stroke} fill="none" strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} strokeLinecap="round" className="transition-all" />
      <defs><linearGradient id="g"><stop offset="0" stopColor="#f59e0b" /><stop offset="1" stopColor={color} /></linearGradient></defs>
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="rotate-90 fill-slate-700 text-[10px] font-bold dark:fill-slate-200" style={{ transformOrigin: 'center' }}>{pct}%</text>
    </svg>
  );
}
