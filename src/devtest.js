// Narzędzie deweloperskie (tylko `npm run dev`): automatycznie sprawdza zadania w lekcjach.
// W konsoli przeglądarki: await __taskTest('js' | 'php', ['id-lekcji', ...], 'sol' | 'start')
// 'sol'   — wstawia rozwiązania wzorcowe; zgłasza zadania, które NIE przechodzą,
// 'start' — używa kodu startowego; zgłasza zadania, które (błędnie) przechodzą.
window.__taskTest = async (track, ids, mode = 'sol') => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  if (!ids) {
    location.hash = `/${track}/home`;
    await sleep(500);
    ids = [...new Set([...document.querySelectorAll(`a[href^="#/${track}/lesson/"]`)].map((a) => a.getAttribute('href').split('/').pop()))];
  }
  const out = [];
  for (const id of ids) {
    location.hash = `/${track}/lesson/${id}`;
    await sleep(600);
    for (const [i, s] of [...document.querySelectorAll('section')].entries()) {
      const b = (t) => [...s.querySelectorAll('button')].find((x) => x.textContent.includes(t));
      if (mode === 'sol') {
        if (!b('Wróć do mojego')) b('Pokaż rozwiązanie').click();
      } else {
        if (b('Wróć do mojego')) b('Wróć do mojego').click();
        await sleep(50);
        b('Reset').click();
      }
      await sleep(120);
      b('Sprawdź rozwiązanie').click();
      for (let k = 0; k < 60; k++) { await sleep(150); if (!b('Sprawdzam')) break; }
      const t = s.querySelector('.basis-full:last-child')?.innerText || '?';
      const ok = /Brawo|Świetnie|Doskonale|Zaliczone!|Perfekc/.test(t);
      if ((mode === 'sol') !== ok) out.push(`${id}#${i + 1}: ${t.slice(0, 220)}`);
    }
  }
  return out.length ? out.join('\n') : `wszystko OK (${ids.length} lekcji)`;
};
