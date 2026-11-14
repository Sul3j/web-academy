import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Target, PlayCircle, Maximize2 } from 'lucide-react';
import { requestFullscreen } from './Fullscreen.jsx';
import Markdown, { StaticCode } from './Markdown.jsx';
import JsRunner from './JsRunner.jsx';
import PhpRunner from './PhpRunner.jsx';
import { useProgress, lessonDone } from '../progress.jsx';
import { LessonIcon } from '../App.jsx';

export default function LessonView({ lesson, lessons }) {
  const p = useProgress();
  const { visit } = p;
  useEffect(() => { visit(lesson.id); }, [lesson.id, visit]);
  const idx = lessons.findIndex((l) => l.id === lesson.id);
  const prev = lessons[idx - 1];
  const next = lessons[idx + 1];
  const done = lessonDone(p, lesson);
  const isJs = lesson.track === 'js';
  let exN = 0;
  let taskN = 0;
  return (
    <article className="mx-auto max-w-5xl px-4 py-8 lg:px-8">
      <div className="mb-6 flex items-start gap-4">
        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm ${isJs ? 'bg-gradient-to-br from-amber-400 to-orange-500' : 'bg-gradient-to-br from-indigo-500 to-violet-600'}`}>
          <LessonIcon name={lesson.icon} className="h-7 w-7" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">{isJs ? 'JavaScript' : 'PHP'} · Lekcja {idx + 1} z {lessons.length}</div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 lg:text-3xl">{lesson.title}</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">{lesson.summary}</p>
        </div>
      </div>

      <div className="space-y-2">
        {lesson.blocks.map((b, i) => {
          if (b.type === 'md') return <Markdown key={i} text={b.text} />;
          if (b.type === 'code') return <StaticCode key={i} code={b.code} lang={b.lang} />;
          if (b.type === 'example') {
            exN++;
            const t = <span className="flex items-center gap-1.5"><PlayCircle className="h-4 w-4 text-emerald-400" />Przykład {exN}: {b.title}</span>;
            return (
              <div key={i} className="my-5">
                {isJs
                  ? <JsRunner title={t} initialCode={b.code} html={b.html} preview={b.preview} />
                  : <PhpRunner title={t} files={b.files} seed={b.seed} request={b.request} />}
              </div>
            );
          }
          if (b.type === 'task') {
            taskN++;
            const task = b.task;
            const tdone = !!p.tasks[task.id];
            const starter = isJs ? task.starter : (Object.keys(task.starter).length ? task.starter : { 'index.php': '<?php\n\n' });
            return (
              <section key={i} className={`my-8 rounded-2xl border-2 p-4 lg:p-5 ${tdone ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-500/10' : 'border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'}`}>
                <div className="mb-2 flex items-center gap-2">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-white ${tdone ? 'bg-emerald-500' : 'bg-slate-900 dark:bg-slate-700'}`}>
                    {tdone ? <CheckCircle2 className="h-4 w-4" /> : <Target className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Zadanie {taskN}</div>
                    <h3 className="font-bold leading-tight text-slate-900 dark:text-slate-100">{task.title}</h3>
                  </div>
                  <button
                    onClick={() => requestFullscreen(task.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                    title="Otwórz edytor zadania na pełnym ekranie (Esc — zamknij)"
                  >
                    <Maximize2 className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Rozwiąż na pełnym ekranie</span>
                  </button>
                </div>
                <div className="mb-4 text-[15px]"><Markdown text={task.desc} /></div>
                {isJs
                  ? <JsRunner title="Twoje rozwiązanie" initialCode={starter} html={task.html} task={task} storageKey={task.id} preview={task.preview} />
                  : <PhpRunner title="Twoje rozwiązanie" files={starter} seed={task.seed} request={task.request} task={task} storageKey={task.id} />}
              </section>
            );
          }
          return null;
        })}
      </div>

      <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center shadow-sm">
        {done
          ? <div className="flex items-center gap-2 font-semibold text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="h-5 w-5" />Lekcja ukończona!</div>
          : <div className="text-sm text-slate-500 dark:text-slate-400">Rozwiąż wszystkie zadania albo oznacz lekcję ręcznie jako przerobioną.</div>}
        <button
          onClick={() => p.toggleLesson(lesson.id)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${p.lessons[lesson.id] ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700' : 'bg-emerald-500 text-white hover:bg-emerald-600'}`}
        >
          {p.lessons[lesson.id] ? <Circle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
          {p.lessons[lesson.id] ? 'Cofnij oznaczenie' : 'Oznacz jako ukończoną'}
        </button>
      </div>

      <nav className="mt-6 flex justify-between gap-3">
        {prev ? (
          <a href={`#/${lesson.track}/lesson/${prev.id}`} className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-sm hover:border-slate-300 dark:hover:border-slate-600">
            <ArrowLeft className="h-4 w-4" /><span><span className="block text-xs text-slate-400">Poprzednia</span><b>{prev.title}</b></span>
          </a>
        ) : <span />}
        {next && (
          <a href={`#/${lesson.track}/lesson/${next.id}`} className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-right text-sm hover:border-slate-300 dark:hover:border-slate-600">
            <span><span className="block text-xs text-slate-400">Następna</span><b>{next.title}</b></span><ArrowRight className="h-4 w-4" />
          </a>
        )}
      </nav>
    </article>
  );
}
