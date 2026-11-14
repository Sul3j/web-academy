import { CheckCircle2, ArrowRight, Trophy, ListChecks, BookOpenCheck, FlaskConical, Braces, Server, Sparkles } from 'lucide-react';
import { useProgress, lessonDone } from '../progress.jsx';
import { LessonIcon } from '../App.jsx';

const INTRO = {
  js: {
    title: 'JavaScript — język przeglądarki',
    text: 'Naucz się programować interaktywne strony: od zmiennych i pętli, przez funkcje i tablice, aż po DOM, zdarzenia, localStorage i fetch. Każdy kod uruchomisz od razu w przeglądarce, a wynik zobaczysz w konsoli.',
    grad: 'from-amber-400 via-orange-500 to-rose-500',
    icon: Braces,
  },
  php: {
    title: 'PHP — serwer, formularze i bazy danych',
    text: 'Zrozum, jak działa backend: skrypty PHP generujące HTML, obsługa formularzy ($_GET, $_POST), ciasteczka, sesje i logowanie, pliki oraz bazy danych z PDO. Wbudowany symulator serwera pokazuje żądania i odpowiedzi HTTP krok po kroku.',
    grad: 'from-indigo-500 via-violet-600 to-fuchsia-600',
    icon: Server,
  },
};

const plural = (n) => (n === 1 ? 'zadanie' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'zadania' : 'zadań');

export default function Home({ track, lessons, stats }) {
  const p = useProgress();
  const s = stats[track];
  const intro = INTRO[track];
  const next = lessons.find((l) => !lessonDone(p, l)) || lessons[0];
  const Icon = intro.icon;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${intro.grad} p-8 text-white shadow-xl`}>
        <Icon className="absolute -right-6 -top-6 h-48 w-48 text-white/10" />
        <div className="relative max-w-2xl">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5" />
            {lessons.length} lekcji · {s.tasks} {plural(s.tasks)} z automatycznym sprawdzaniem
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl">{intro.title}</h1>
          <p className="mt-3 text-[15px] leading-7 text-white/90">{intro.text}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {next && (
              <a href={`#/${track}/lesson/${next.id}`} className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100 shadow-md hover:bg-slate-50 dark:hover:bg-slate-800">
                {s.doneLessons ? 'Kontynuuj' : 'Zacznij naukę'}: {next.title} <ArrowRight className="h-4 w-4" />
              </a>
            )}
            <a href={`#/${track}/playground`} className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/25">
              <FlaskConical className="h-4 w-4" /> Piaskownica
            </a>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat icon={Trophy} label="Postęp w kursie" value={`${s.pct}%`} bar={s.pct} />
        <Stat icon={BookOpenCheck} label="Ukończone lekcje" value={`${s.doneLessons} / ${s.lessons}`} bar={s.lessons ? (s.doneLessons / s.lessons) * 100 : 0} />
        <Stat icon={ListChecks} label="Rozwiązane zadania" value={`${s.doneTasks} / ${s.tasks}`} bar={s.tasks ? (s.doneTasks / s.tasks) * 100 : 0} />
      </div>

      <h2 className="mb-4 mt-10 text-lg font-bold text-slate-900 dark:text-slate-100">Program kursu</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {lessons.map((l, i) => {
          const done = lessonDone(p, l);
          const td = l.tasks.filter((t) => p.tasks[t.id]).length;
          return (
            <a key={l.id} href={`#/${track}/lesson/${l.id}`} className="group relative flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-md">
              <div className="flex items-start gap-3">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${track === 'js' ? 'bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300' : 'bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'}`}>
                  <LessonIcon name={l.icon} className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Lekcja {i + 1}</div>
                  <div className="font-bold leading-snug text-slate-900 dark:text-slate-100">{l.title}</div>
                </div>
                {done && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />}
              </div>
              <p className="mt-3 flex-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{l.summary}</p>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <span>{l.tasks.length} {plural(l.tasks.length)}{td ? ` · ${td} zrobione` : ''}</span>
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:text-slate-700 dark:group-hover:text-slate-200" />
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, bar }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Icon className="h-4 w-4" />{label}</div>
      <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100">{value}</div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-indigo-500 transition-all" style={{ width: `${bar}%` }} />
      </div>
    </div>
  );
}
