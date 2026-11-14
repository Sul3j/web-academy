import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const KEY = 'jspa-progress-v1';
const Ctx = createContext(null);

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { tasks: v.tasks || {}, lessons: v.lessons || {}, visited: v.visited || {}, last: v.last || null };
  } catch {
    return { tasks: {}, lessons: {}, visited: {}, last: null };
  }
}

export function ProgressProvider({ children }) {
  const [state, setState] = useState(load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* brak dostępu */ }
  }, [state]);
  const markTask = useCallback((id) => setState((s) => (s.tasks[id] ? s : { ...s, tasks: { ...s.tasks, [id]: Date.now() } })), []);
  const toggleLesson = useCallback((id, value) => setState((s) => {
    const lessons = { ...s.lessons };
    if (value ?? !lessons[id]) lessons[id] = Date.now(); else delete lessons[id];
    return { ...s, lessons };
  }), []);
  const visit = useCallback((id) => setState((s) => ({ ...s, visited: { ...s.visited, [id]: true }, last: id })), []);
  const reset = useCallback(() => {
    setState({ tasks: {}, lessons: {}, visited: {}, last: null });
    try { Object.keys(localStorage).filter((k) => k.startsWith('jspa-code-')).forEach((k) => localStorage.removeItem(k)); } catch { /* */ }
  }, []);
  return <Ctx.Provider value={{ ...state, markTask, toggleLesson, visit, reset }}>{children}</Ctx.Provider>;
}

export const useProgress = () => useContext(Ctx);

export function lessonDone(p, lesson) {
  if (p.lessons[lesson.id]) return true;
  const tasks = lesson.tasks;
  return tasks.length > 0 && tasks.every((t) => p.tasks[t.id]);
}

export function trackStats(p, lessons) {
  const tasks = lessons.flatMap((l) => l.tasks);
  const doneTasks = tasks.filter((t) => p.tasks[t.id]).length;
  const doneLessons = lessons.filter((l) => lessonDone(p, l)).length;
  const pct = lessons.length ? Math.round(((doneLessons / lessons.length) * 0.5 + (tasks.length ? doneTasks / tasks.length : 0) * 0.5) * 100) : 0;
  return { lessons: lessons.length, doneLessons, tasks: tasks.length, doneTasks, pct };
}

// zapamiętywanie kodu ucznia
export function loadCode(id, fallback) {
  try {
    const v = localStorage.getItem('jspa-code-' + id);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
export function saveCode(id, value) {
  try { localStorage.setItem('jspa-code-' + id, JSON.stringify(value)); } catch { /* */ }
}
export function clearCode(id) {
  try { localStorage.removeItem('jspa-code-' + id); } catch { /* */ }
}
