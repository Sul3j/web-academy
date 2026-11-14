// Uruchamia kod w osobnym, ukrytym iframe i zwraca logi (do sprawdzania zadań dla wielu danych wejściowych).
import { buildSrcdoc } from './sandbox.js';

export function runIsolated(code, html = '', { wait = 150, promptAnswers = [] } = {}) {
  return new Promise((resolve) => {
    const rid = 'iso-' + Math.random().toString(36).slice(2);
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
    iframe.style.cssText = 'position:absolute;width:1px;height:1px;left:-9999px;top:0;border:0';
    const entries = [];
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      setTimeout(() => {
        window.removeEventListener('message', onMsg);
        const doc = iframe.contentDocument;
        const logs = entries.filter((e) => e.type === 'log').map((e) => e.args.map((a) => a.s).join(' '));
        const errors = entries.filter((e) => e.type === 'error').map((e) => e.message);
        resolve({ logs, out: logs.join('\n'), errors, doc, win: iframe.contentWindow, remove: () => iframe.remove() });
        setTimeout(() => iframe.remove(), 2000);
      }, wait);
    };
    const onMsg = (ev) => {
      const d = ev.data;
      if (!d || d.__academy !== rid) return;
      if (d.type === 'done') finish();
      else entries.push(d);
    };
    window.addEventListener('message', onMsg);
    document.body.appendChild(iframe);
    iframe.srcdoc = buildSrcdoc({ code, html, rid, promptAnswers });
    setTimeout(finish, 4000);
  });
}

// podmienia wartość początkową zmiennej w kodzie: const temperatura = 18; → const temperatura = -5;
export function withValue(code, name, value) {
  const re = new RegExp(`((?:const|let|var)\\s+${name}\\s*=\\s*)([^;\\n]+)`);
  return code.replace(re, (m, a) => a + JSON.stringify(value));
}
