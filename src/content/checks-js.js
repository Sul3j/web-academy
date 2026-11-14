// Funkcje sprawdzające zadania JavaScript.
// Każda zwraca true (zaliczone) albo tekst z podpowiedzią, co poprawić.
// ctx: { out, logs, errors, tables, doc, win, code, wait, runWith(name, value), runCode(src) }

const lines = (c) => c.logs.map((l) => l.text.trim());
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
const noCode = (c) => !stripComments(c.code).trim();
const uses = (c, re) => re.test(stripComments(c.code));
const firstErr = (c) => (c.errors.length ? `Najpierw popraw błąd: ${c.errors[0]}` : null);

export default {
  'js-01-1': (c) => {
    if (noCode(c)) return 'Edytor jest pusty — napisz swój kod.';
    const l = lines(c);
    if (!l.some((x) => /cześć,? mam na imię \S+/i.test(x))) return 'Brakuje linii „Cześć, mam na imię …” z Twoim imieniem.';
    if (!l.includes('42')) return 'Brakuje wyniku działania 7 * 6 (powinno wyjść 42).';
    if (!/7\s*\*\s*6/.test(c.code)) return 'Wynik 42 ma obliczyć JavaScript — użyj działania 7 * 6.';
    return true;
  },

  'js-02-1': (c) => {
    const exp = ['number', 'string', 'boolean', 'undefined', 'object', '73'];
    const l = lines(c);
    if (l.length < 6) return `Oczekiwano 6 linii w konsoli, a jest ${l.length}.`;
    for (let i = 0; i < 6; i++) if (l[i] !== exp[i]) return `Linia ${i + 1}: oczekiwano „${exp[i]}”, a jest „${l[i]}”.`;
    if ((c.code.match(/typeof/g) || []).length < 5) return 'Użyj operatora typeof dla każdej zmiennej.';
    return true;
  },

  'js-03-1': (c) => {
    const l = lines(c);
    if (!uses(c, /const\s+a\s*=\s*8/) || !uses(c, /const\s+b\s*=\s*5/)) return 'Utwórz stałe a = 8 i b = 5 (słowem const).';
    if (!uses(c, /(let|const)\s+pole\s*=/) || !uses(c, /(let|const)\s+obwod\s*=/)) return 'Utwórz zmienne pole i obwod.';
    if (!l.some((x) => /^Pole:?\s*40$/.test(x))) return 'Brakuje linii „Pole: 40”.';
    if (!l.some((x) => /^Obwód:?\s*26$/.test(x))) return 'Brakuje linii „Obwód: 26”.';
    return true;
  },
  'js-03-2': (c) => {
    if (c.errors.length) return firstErr(c);
    if (!lines(c).some((x) => /Licznik:?\s*3/.test(x))) return 'Program powinien wypisać „Licznik: 3”.';
    if (!uses(c, /let\s+licznik/)) return 'Zmień deklarację licznika na let.';
    return true;
  },

  'js-04-1': (c) => {
    const l = lines(c);
    if (l[0] !== '1') return 'Pierwsza linia: reszta z dzielenia 37 przez 2 to 1.';
    if (l[1] !== 'false') return 'Druga linia powinna pokazać false (37 nie jest parzysta).';
    if (l[2] !== 'true') return 'Trzecia linia powinna pokazać true (37 jest w przedziale 10–50).';
    if (!uses(c, /%\s*2\s*===\s*0/)) return 'Sprawdź parzystość wyrażeniem liczba % 2 === 0.';
    if (!uses(c, /&&/)) return 'W trzecim warunku użyj operatora &&.';
    return true;
  },

  'js-05-1': async (c) => {
    if (!uses(c, /if\s*\(/)) return 'Użyj instrukcji if.';
    const cases = [[-5, 'Mróz'], [0, 'Zimno'], [14, 'Zimno'], [15, 'Przyjemnie'], [24, 'Przyjemnie'], [25, 'Upał'], [33, 'Upał']];
    for (const [t, exp] of cases) {
      const r = await c.runWith('temperatura', t);
      if (r.errors.length) return `Błąd dla temperatury ${t}: ${r.errors[0]}`;
      if (r.logs.length !== 1) return `Dla temperatury ${t} program powinien wypisać dokładnie jeden komunikat (wypisał ${r.logs.length}).`;
      if (r.logs[0].trim() !== exp) return `Dla temperatury ${t} oczekiwano „${exp}”, a jest „${r.logs[0]}”.`;
    }
    return true;
  },

  'js-06-1': async (c) => {
    if (!uses(c, /switch\s*\(/)) return 'Użyj instrukcji switch.';
    const cases = [['+', '12'], ['-', '4'], ['*', '32'], ['/', '2'], ['%', 'Nieznany operator']];
    for (const [op, exp] of cases) {
      const r = await c.runWith('operator', op);
      if (r.errors.length) return `Błąd dla operatora ${op}: ${r.errors[0]}`;
      if (r.logs.length !== 1) return `Dla operatora „${op}” program wypisał ${r.logs.length} linii zamiast jednej — czy nie brakuje break?`;
      if (r.logs[0].trim() !== exp) return `Dla operatora „${op}” oczekiwano „${exp}”, a jest „${r.logs[0]}”.`;
    }
    return true;
  },

  'js-07-1': async (c) => {
    if (!uses(c, /\?[^?.:]*:/)) return 'Użyj operatora trójargumentowego warunek ? a : b.';
    for (const [n, exp] of [[7, 'Liczba 7 jest nieparzysta'], [10, 'Liczba 10 jest parzysta'], [0, 'Liczba 0 jest parzysta']]) {
      const r = await c.runWith('n', n);
      if (r.logs[0]?.trim() !== exp) return `Dla n = ${n} oczekiwano „${exp}”, a jest „${r.logs[0] ?? '(nic)'}”.`;
    }
    return true;
  },

  'js-08-1': (c) => {
    const l = lines(c);
    if (!l.includes('Obsłużono: Dyrektor')) return 'Brakuje linii „Obsłużono: Dyrektor” — użyj shift() po unshift().';
    if (!l.includes('4')) return 'Liczba osób w kolejce powinna wynosić 4 (kolejka.length).';
    if (!l.includes('Adam, Basia, Czarek, Zosia')) return 'Ostatnia linia powinna brzmieć „Adam, Basia, Czarek, Zosia” — użyj join(\', \').';
    if (!uses(c, /\.push\(/) || !uses(c, /\.unshift\(/) || !uses(c, /\.shift\(/)) return 'Użyj metod push, unshift i shift.';
    return true;
  },

  'js-09-1': (c) => {
    if (!uses(c, /for\s*\(/)) return 'Użyj pętli for.';
    if (!lines(c).includes('5050')) return 'Suma powinna wynosić 5050.';
    if (/5050/.test(stripComments(c.code))) return 'Nie wpisuj wyniku ręcznie — niech policzy go pętla.';
    return true;
  },
  'js-09-2': (c) => {
    const exp = [1, 2, 'Fizz', 4, 'Buzz', 'Fizz', 7, 8, 'Fizz', 'Buzz', 11, 'Fizz', 13, 14, 'FizzBuzz'].map(String);
    const l = lines(c);
    if (l.length !== 15) return `Oczekiwano 15 linii, a jest ${l.length}.`;
    for (let i = 0; i < 15; i++) if (l[i] !== exp[i]) return `Linia ${i + 1}: oczekiwano „${exp[i]}”, a jest „${l[i]}”.`;
    return true;
  },

  'js-10-1': (c) => {
    const l = lines(c);
    if (uses(c, /for\s*\(/)) return 'W tym zadaniu nie używaj pętli for — użyj metod filter, reduce i map.';
    if (!uses(c, /\.filter\(/) || !uses(c, /\.reduce\(/) || !uses(c, /\.map\(/)) return 'Użyj metod filter, reduce i map.';
    if (!l.some((x) => x.replace(/\s/g, '') === "(5)[5,3,6,4,2]" || x.replace(/\s/g, '') === '[5,3,6,4,2]')) return 'Tablica pozytywne powinna mieć postać [5, 3, 6, 4, 2].';
    if (!l.includes('22')) return 'Suma ocen powinna wynosić 22.';
    if (!l.some((x) => x.includes("'ocena: 5'") && x.includes("'ocena: 2'"))) return "Tablica slownie powinna zawierać teksty w stylu 'ocena: 5'.";
    return true;
  },

  'js-11-1': async (c) => {
    if (uses(c, /Math\.max/)) return 'Nie używaj Math.max — napisz porównania samodzielnie.';
    if (!uses(c, /return/)) return 'Funkcja musi zwracać wynik przez return.';
    const r = await c.runCode(c.code + '\nconsole.log(max3(1,2,3), max3(3,2,1), max3(2,3,1), max3(-5,-2,-9), max3(7,7,7));');
    if (r.errors.length) return r.errors[0];
    const last = r.logs[r.logs.length - 1];
    if (last !== '3 3 3 -2 7') return `Testy funkcji max3 nie przeszły: dla (1,2,3), (3,2,1), (2,3,1), (-5,-2,-9), (7,7,7) wynik to „${last}”, a powinno być „3 3 3 -2 7”.`;
    return true;
  },
  'js-11-2': async (c) => {
    if (!uses(c, /naFahrenheita\s*=\s*(\([^)]*\)|\w+)\s*=>/)) return 'Zapisz naFahrenheita jako funkcję strzałkową: const naFahrenheita = c => ...';
    const r = await c.runCode(c.code + '\nconsole.log(naFahrenheita(0), naFahrenheita(-40), naFahrenheita(20));');
    const last = r.logs[r.logs.length - 1];
    if (last !== '32 -40 68') return `Dla 0, -40 i 20 °C oczekiwano „32 -40 68”, a funkcja zwróciła „${last}”.`;
    if (!lines(c).includes('212')) return 'Wypisz wynik dla 100 °C (212).';
    return true;
  },

  'js-12-1': async (c) => {
    if (!uses(c, /`[^`]*\$\{/)) return 'Użyj template literal z ${...} w powitaniu.';
    for (const [im, na] of [['Janina', 'Kowalska'], ['Piotr', 'Nowak']]) {
      const r = await c.runCode(c.code.replace(/const\s+imie\s*=\s*[^;\n]+/, `const imie = '${im}'`).replace(/const\s+nazwisko\s*=\s*[^;\n]+/, `const nazwisko = '${na}'`));
      const exp = [`${im[0]}.${na[0]}.`, (im.slice(0, 3) + na).toLowerCase(), `Witaj, ${im} ${na}!`];
      for (let i = 0; i < 3; i++) if (r.logs[i]?.trim() !== exp[i]) return `Dla „${im} ${na}” linia ${i + 1} powinna być „${exp[i]}”, a jest „${r.logs[i] ?? '(brak)'}”.`;
    }
    return true;
  },

  'js-13-1': (c) => {
    const d = c.doc;
    if (firstErr(c)) return firstErr(c);
    if (d.querySelector('#imie')?.textContent.trim() !== 'Jan Kowalski') return 'Element #imie powinien zawierać „Jan Kowalski”.';
    if (d.querySelector('#zawod')?.textContent.trim() !== 'Programista') return 'Element #zawod powinien zawierać „Programista”.';
    if (!d.querySelector('.karta')?.classList.contains('aktywna')) return 'Dodaj klasę „aktywna” do elementu .karta.';
    const li = [...d.querySelectorAll('#umiejetnosci li')].map((x) => x.textContent.trim());
    if (li.join('|') !== 'HTML|CSS|JavaScript') return `Lista #umiejetnosci powinna mieć elementy HTML, CSS, JavaScript (jest: ${li.join(', ') || 'pusto'}).`;
    if (!uses(c, /createElement/)) return 'Utwórz elementy listy metodą document.createElement.';
    return true;
  },

  'js-14-1': async (c) => {
    if (!uses(c, /setInterval/)) return 'Użyj setInterval, aby zegar aktualizował się co sekundę.';
    const t1 = c.doc.querySelector('#zegar')?.textContent.trim();
    if (!/^\d{2}:\d{2}:\d{2}$/.test(t1 || '')) return `Zegar powinien pokazywać czas w formacie GG:MM:SS (jest „${t1}”).`;
    const now = new Date();
    const exp = [now.getHours(), now.getMinutes()].map((x) => String(x).padStart(2, '0')).join(':');
    if (!t1.startsWith(exp.slice(0, 2))) return 'Godzina na zegarze nie zgadza się z aktualnym czasem.';
    await c.wait(1100);
    const t2 = c.doc.querySelector('#zegar')?.textContent.trim();
    if (t2 === t1) return 'Zegar się nie zmienia — czy setInterval wywołuje funkcję co 1000 ms?';
    return true;
  },

  'js-15-1': async (c) => {
    const btn = c.doc.querySelector('#motyw');
    const body = c.doc.body;
    btn.click();
    await c.wait(30);
    if (!body.classList.contains('ciemny')) return 'Po kliknięciu body powinno mieć klasę „ciemny”.';
    if (btn.textContent.trim() !== 'Tryb jasny') return 'Po pierwszym kliknięciu przycisk powinien mieć tekst „Tryb jasny”.';
    btn.click();
    await c.wait(30);
    if (body.classList.contains('ciemny')) return 'Po drugim kliknięciu klasa „ciemny” powinna zniknąć (toggle).';
    if (btn.textContent.trim() !== 'Tryb ciemny') return 'Po drugim kliknięciu tekst powinien wrócić do „Tryb ciemny”.';
    return true;
  },
  'js-15-2': async (c) => {
    const pole = c.doc.querySelector('#wiadomosc');
    const lic = c.doc.querySelector('#licznik');
    const type = (v) => { pole.value = v; pole.dispatchEvent(new c.win.Event('input', { bubbles: true })); };
    type('Hej!');
    await c.wait(20);
    if (lic.textContent.trim() !== '4 / 100') return `Po wpisaniu „Hej!” licznik powinien pokazać „4 / 100” (jest „${lic.textContent}”).`;
    type('x'.repeat(101));
    await c.wait(20);
    if (lic.textContent.trim() !== '101 / 100') return 'Licznik nie aktualizuje się poprawnie dla długiego tekstu.';
    if (!lic.classList.contains('za-dlugo')) return 'Przy ponad 100 znakach dodaj klasę „za-dlugo”.';
    type('ok');
    await c.wait(20);
    if (lic.classList.contains('za-dlugo')) return 'Gdy tekst znów jest krótki, usuń klasę „za-dlugo”.';
    return true;
  },

  'js-16-1': (c) => {
    const l = lines(c);
    if (!uses(c, /parseFloat/)) return 'Użyj parseFloat do odczytania kwoty.';
    if (!l.some((x) => /Napiwek:?\s*23\.61/.test(x))) return 'Napiwek powinien wynosić 23.61 (157.40 * 0.15, toFixed(2)).';
    if (!l.some((x) => /Do zapłaty:?\s*182$/.test(x))) return 'Kwota do zapłaty po zaokrągleniu w górę to 182.';
    if (!uses(c, /Math\.ceil/)) return 'Zaokrąglij kwotę w górę funkcją Math.ceil.';
    return true;
  },

  // ---------- zadania dodatkowe ----------
  'js-01-2': (c) => {
    if (c.errors.length) return firstErr(c);
    const l = lines(c);
    if (l[0] !== 'Uczę się JavaScript' || l[1] !== 'Dzień dobry') return 'Program powinien wypisać „Uczę się JavaScript” i „Dzień dobry”.';
    return true;
  },
  'js-02-2': (c) => {
    const l = lines(c);
    if (!uses(c, /Number\s*\(/)) return 'Użyj funkcji Number() do zamiany tekstu na liczbę.';
    if (!uses(c, /Boolean\s*\(/)) return 'Użyj funkcji Boolean().';
    const exp = ['20', '128', 'false'];
    for (let i = 0; i < 3; i++) if (l[i] !== exp[i]) return `Linia ${i + 1}: oczekiwano „${exp[i]}”, jest „${l[i] ?? '(brak)'}”.`;
    return true;
  },
  'js-04-2': async (c) => {
    if (!uses(c, /%/) || !uses(c, /&&/) || !uses(c, /\|\|/)) return 'Użyj operatorów %, && i ||.';
    for (const [rok, exp] of [[2024, 'true'], [1900, 'false'], [2000, 'true'], [2023, 'false'], [2100, 'false']]) {
      const r = await c.runWith('rok', rok);
      if (r.logs[0]?.trim() !== exp) return `Dla roku ${rok} oczekiwano ${exp}, jest „${r.logs[0] ?? '(nic)'}”.`;
    }
    return true;
  },
  'js-05-2': async (c) => {
    const cases = [['admin', '1234', 'Zalogowano'], ['admin', 'abcd', 'Złe hasło'], ['ola', '1234', 'Nieznany użytkownik']];
    for (const [l, h, exp] of cases) {
      const code = c.code.replace(/(const|let)\s+login\s*=\s*[^;\n]+/, `const login = '${l}'`).replace(/(const|let)\s+haslo\s*=\s*[^;\n]+/, `const haslo = '${h}'`);
      const r = await c.runCode(code);
      if (r.logs.length !== 1 || r.logs[0].trim() !== exp) return `Dla login=„${l}”, hasło=„${h}” oczekiwano jednego komunikatu „${exp}”, jest: ${r.logs.join(' / ') || '(nic)'}.`;
    }
    return true;
  },
  'js-06-2': async (c) => {
    if (!uses(c, /switch\s*\(/)) return 'Użyj instrukcji switch.';
    const dni = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    for (let m = 1; m <= 12; m++) {
      const r = await c.runWith('miesiac', m);
      if (r.logs.length !== 1 || r.logs[0].trim() !== String(dni[m - 1])) return `Dla miesiąca ${m} oczekiwano ${dni[m - 1]}, jest: ${r.logs.join(' / ') || '(nic)'}.`;
    }
    const r = await c.runWith('miesiac', 13);
    if (r.logs[0]?.trim() !== 'Błędny miesiąc') return 'Dla miesiąca 13 wypisz „Błędny miesiąc”.';
    return true;
  },
  'js-07-2': async (c) => {
    if (!uses(c, /`[^`]*\$\{[^}]*\?[^}]*:[^}]*\}/)) return 'Użyj operatora ?: wewnątrz ${...} w template literal.';
    for (const [p, w] of [[72, 'zaliczone'], [50, 'zaliczone'], [49, 'niezaliczone'], [0, 'niezaliczone']]) {
      const r = await c.runWith('punkty', p);
      const exp = `Zdobyto ${p} pkt — ${w}`;
      if (r.logs[0]?.trim() !== exp) return `Dla ${p} pkt oczekiwano „${exp}”, jest „${r.logs[0] ?? '(nic)'}”.`;
    }
    return true;
  },
  'js-08-2': (c) => {
    const exp = ['3', '4', 'true', '1,3,4,7,9', '3,7,1,9,4'];
    const l = lines(c);
    for (let i = 0; i < 5; i++) if (l[i] !== exp[i]) return `Linia ${i + 1}: oczekiwano „${exp[i]}”, jest „${l[i] ?? '(brak)'}”.`;
    if (!uses(c, /length\s*-\s*1/)) return 'Ostatni element odczytaj przez wyniki[wyniki.length - 1].';
    return true;
  },
  'js-10-2': (c) => {
    if (uses(c, /for\s*\(/)) return 'Rozwiąż zadanie metodami tablic, bez pętli for.';
    const l = lines(c);
    if (l[0] !== 'Długopis, Zeszyt') return `Linia 1: oczekiwano „Długopis, Zeszyt”, jest „${l[0] ?? ''}”.`;
    if (l[1] !== '227') return 'Linia 2: łączna cena powinna wynosić 227.';
    if (l[2] !== 'true') return 'Linia 3: wynik some(...) powinien być true.';
    if (!uses(c, /\.some\(/)) return 'Użyj metody some.';
    return true;
  },
  'js-12-2': async (c) => {
    const r = await c.runCode(c.code + "\nconsole.log([czyPalindrom('kajak'), czyPalindrom('Kobyła ma mały bok'), czyPalindrom('JavaScript'), czyPalindrom('Ile Roman ładny dyndał na moreli'), czyPalindrom('ab')].join(','));");
    if (r.errors.length) return r.errors[0];
    const last = r.logs[r.logs.length - 1];
    if (last !== 'true,true,false,true,false') return `Testy: kajak, „Kobyła ma mały bok”, JavaScript, „Ile Roman ładny dyndał na moreli”, ab → oczekiwano true,true,false,true,false; jest ${last}.`;
    return true;
  },
  'js-dom-2': (c) => {
    if (firstErr(c)) return firstErr(c);
    const rows = [...c.doc.querySelectorAll('#tabela tbody tr')];
    if (rows.length !== 5) return `Tabela powinna mieć 5 wierszy w tbody (ma ${rows.length}).`;
    const first = [...rows[0].querySelectorAll('td')].map((t) => t.textContent.trim()).join('|');
    if (first !== 'Matematyka|5') return 'Pierwszy wiersz powinien zawierać komórki „Matematyka” i „5”.';
    const zag = [...c.doc.querySelectorAll('#tabela td.zagrozenie')];
    if (zag.length !== 1 || zag[0].textContent.trim() !== '1') return 'Klasę „zagrozenie” powinna mieć tylko komórka z oceną 1.';
    if (c.doc.querySelector('#srednia')?.textContent.trim() !== 'Średnia: 3.80') return 'W #srednia powinno być „Średnia: 3.80”.';
    return true;
  },
  'js-window-2': async (c) => {
    if (!uses(c, /setTimeout/) || !uses(c, /setInterval/) || !uses(c, /clearInterval/)) return 'Użyj setTimeout, setInterval i clearInterval.';
    const early = await c.runCode(c.code, { wait: 60 });
    if (early.doc.querySelector('#info').textContent.trim() === 'Gotowe!') return 'Tekst „Gotowe!” pojawił się od razu — powinien po 300 ms.';
    const info = c.doc.querySelector('#info');
    await c.wait(800);
    if (info.textContent.trim() !== 'Gotowe!') return 'Po 300 ms #info powinno zawierać „Gotowe!”.';
    if (c.doc.querySelector('#stoper').textContent.trim() !== '5') return `Stoper powinien zatrzymać się na 5 (jest ${c.doc.querySelector('#stoper').textContent}).`;
    return true;
  },
  'js-16-2': async (c) => {
    const r = await c.runCode(c.code + "\nconst h=[losujHaslo(8),losujHaslo(20),losujHaslo(20),losujHaslo(0)];console.log(JSON.stringify(h));");
    if (r.errors.length) return r.errors[0];
    let h;
    try { h = JSON.parse(r.logs[r.logs.length - 1]); } catch { return 'Funkcja losujHaslo powinna zwracać tekst.'; }
    if (h[0].length !== 8 || h[1].length !== 20 || h[3] !== '') return 'Hasło musi mieć dokładnie tyle znaków, ile wynosi parametr dlugosc.';
    if (!h.every((x) => /^[a-zA-Z0-9]*$/.test(x))) return 'Hasło może zawierać tylko znaki z tekstu znaki.';
    if (h[1] === h[2]) return 'Dwa wylosowane hasła są identyczne — czy na pewno używasz Math.random()?';
    return true;
  },
  'js-obiekty-1': async (c) => {
    if (!uses(c, /this\.cena/) || !uses(c, /this\.ilosc/)) return 'Metoda wartosc() powinna korzystać z this.cena i this.ilosc.';
    const l = lines(c);
    if (l[0] !== 'Słuchawki: 537 zł') return `Linia 1: oczekiwano „Słuchawki: 537 zł”, jest „${l[0] ?? ''}”.`;
    if (l[1] !== 'nazwa,cena,ilosc,wartosc,kategoria') return 'Linia 2: oczekiwano listy kluczy „nazwa,cena,ilosc,wartosc,kategoria” (Object.keys).';
    const r = await c.runCode(c.code + '\nproduktTest = produkt; produkt.ilosc = 10; console.log(produkt.wartosc());'.replace('produktTest = produkt; ', ''));
    if (r.logs[r.logs.length - 1] !== '1790') return 'Metoda wartosc() powinna liczyć wynik na bieżąco z this.cena * this.ilosc.';
    return true;
  },
  'js-obiekty-2': async (c) => {
    const l = lines(c);
    const exp = '{"liczba":4,"srednia":4.2,"najlepszy":"Celina","klasy":{"3a":2,"3b":2}}';
    if (l[0] !== exp) return `Oczekiwano ${exp}, jest ${l[0] ?? '(nic)'}.`;
    const r = await c.runCode(c.code + "\nconsole.log(JSON.stringify(raport([{imie:'X',klasa:'1a',srednia:3},{imie:'Y',klasa:'1b',srednia:5},{imie:'Z',klasa:'1a',srednia:4.5}])));");
    const exp2 = '{"liczba":3,"srednia":4.2,"najlepszy":"Y","klasy":{"1a":2,"1b":1}}';
    if (r.logs[r.logs.length - 1] !== exp2) return `Dla innej listy uczniów oczekiwano ${exp2}, jest ${r.logs[r.logs.length - 1]}.`;
    return true;
  },
  'js-storage-2': async (c) => {
    await c.runCode("localStorage.removeItem('ulubione');");
    const r1 = await c.runCode(c.code, { wait: 100 });
    if (r1.errors.length) return r1.errors[0];
    r1.doc.querySelector('#kolor').value = 'turkusowy';
    r1.doc.querySelector('form').requestSubmit();
    await c.wait(50);
    if (![...r1.doc.querySelectorAll('#ulubione li')].some((li) => li.textContent.trim() === 'turkusowy')) return 'Po wysłaniu formularza kolor powinien pojawić się na liście.';
    const r2 = await c.runCode(c.code, { wait: 100 });
    const li = [...r2.doc.querySelectorAll('#ulubione li')].map((x) => x.textContent.trim());
    if (!li.includes('turkusowy')) return 'Po ponownym uruchomieniu kolor powinien zostać wczytany z localStorage.';
    await c.runCode("localStorage.removeItem('ulubione');");
    return true;
  },
  'js-formularze-1': async (c) => {
    const tests = "\nconsole.log([czyKodPocztowy('30-001'),czyKodPocztowy('30001'),czyKodPocztowy('3-0001'),czyKodPocztowy('ab-cde'),czyKodPocztowy('30-0011'),czyPesel('05211512345'),czyPesel('0521151234'),czyPesel('052115123456'),czyPesel('0521151234a')].join(','));";
    const r = await c.runCode(c.code + tests);
    if (r.errors.length) return r.errors[0];
    const exp = 'true,false,false,false,false,true,false,false,false';
    if (r.logs[r.logs.length - 1] !== exp) return `Testy nie przeszły: oczekiwano ${exp}, jest ${r.logs[r.logs.length - 1]}. Pamiętaj o ^ i $.`;
    if (!uses(c, /\.test\(/)) return 'Użyj metody test wyrażenia regularnego.';
    return true;
  },
  'js-formularze-2': async (c) => {
    const f = c.doc.querySelector('#zapis');
    const w = c.doc.querySelector('#wynik');
    const send = async (imie, email, zgoda) => {
      f.imie.value = imie; f.email.value = email; f.zgoda.checked = zgoda;
      f.requestSubmit();
      await c.wait(30);
      return [w.textContent.trim(), w.className.trim()];
    };
    const cases = [
      [['A', 'ola@szkola.pl', true], 'Podaj imię', 'blad'],
      [['Ola', 'ola@szkola', true], 'Niepoprawny e-mail', 'blad'],
      [['Ola', 'ola@szkola.pl', false], 'Zaznacz zgodę', 'blad'],
      [['  Ola ', 'ola@szkola.pl', true], 'Zapisano: Ola (ola@szkola.pl)', 'ok'],
    ];
    for (const [args, txt, cls] of cases) {
      const [t, k] = await send(...args);
      if (t !== txt) return `Dla danych (${args.join(', ')}) oczekiwano „${txt}”, jest „${t}”.`;
      if (k !== cls) return `Dla komunikatu „${txt}” akapit #wynik powinien mieć tylko klasę „${cls}” (ma „${k}”).`;
    }
    return true;
  },
  'js-async-1': (c) => {
    if (!uses(c, /async\s+function|async\s*\(/) || !uses(c, /await/)) return 'Użyj funkcji async i słowa await.';
    const l = lines(c);
    if (l.join(',') !== '3,2,1,Start!') return `Oczekiwano kolejno 3, 2, 1, Start! — jest: ${l.join(', ') || '(nic)'}. Upewnij się, że wywołałeś funkcję.`;
    return true;
  },
  'js-async-2': async (c) => {
    const mock = `window.fetch = async (u) => u.includes('404') ? { ok: false, status: 404, json: async () => ({}) } : { ok: true, status: 200, json: async () => ({ imie: 'Ola', url: u }) };\n`;
    const test = `\n(async () => {
      try { const d = await pobierzJSON('/api/ok'); console.log('OK', d.imie, d.url); } catch (e) { console.log('BLAD1', e.message); }
      try { await pobierzJSON('/api/404'); console.log('BRAK BLEDU'); } catch (e) { console.log('BLAD', e.message); }
    })();`;
    const r = await c.runCode(mock + c.code + test, { wait: 300 });
    if (r.errors.length) return r.errors[0];
    if (!r.logs.includes('OK Ola /api/ok')) return 'Dla poprawnej odpowiedzi funkcja powinna zwrócić dane z res.json().';
    if (!r.logs.includes('BLAD HTTP 404')) return 'Dla odpowiedzi 404 funkcja powinna rzucić błąd „HTTP 404”.';
    return true;
  },
  'js-klasy-1': (c) => {
    if (!uses(c, /class\s+Kwadrat\s+extends\s+Prostokat/)) return 'Klasa Kwadrat powinna dziedziczyć: class Kwadrat extends Prostokat.';
    if (!uses(c, /super\s*\(/)) return 'W konstruktorze Kwadrat wywołaj super(...).';
    if (!uses(c, /get\s+czyKwadrat/)) return 'czyKwadrat powinien być getterem: get czyKwadrat() { ... }.';
    const l = lines(c);
    if (l[0] !== '15 16 false') return `Linia 1: oczekiwano „15 16 false”, jest „${l[0] ?? ''}”.`;
    if (l[1] !== '16 16 true true') return `Linia 2: oczekiwano „16 16 true true”, jest „${l[1] ?? ''}”.`;
    return true;
  },
  'js-klasy-2': async (c) => {
    if (!uses(c, /#wartosc/)) return 'Użyj pola prywatnego #wartosc.';
    if (lines(c)[0] !== '3') return 'Wynik powinien wynosić 3 (licznik nie może przekroczyć max).';
    const r = await c.runCode(c.code + "\nconst t = new Licznik(5); t.zwieksz().zwieksz(); const a = t.wartosc; t.zeruj(); console.log(a, t.wartosc, t.zwieksz().wartosc, 'wartosc' in t, Object.keys(t).includes('wartosc'));");
    if (r.errors.length) return r.errors[0];
    const last = r.logs[r.logs.length - 1];
    if (last !== '2 0 1 true false') return `Test metod nie przeszedł (oczekiwano „2 0 1 true false”, jest „${last}”). Czy zeruj() i zwieksz() zwracają this, a wartosc jest getterem?`;
    return true;
  },
  'js-projekt-1': async (c) => {
    if (firstErr(c)) return firstErr(c);
    const f = c.doc.querySelector('#form');
    const add = async (n, i) => { f.nazwa.value = n; f.ilosc.value = i; f.requestSubmit(); await c.wait(30); };
    await add('Chleb', 2);
    await add('Mleko', 3);
    await add('   ', 1);
    let li = [...c.doc.querySelectorAll('#lista li')];
    if (li.length !== 2) return `Po dodaniu dwóch produktów (i próbie dodania pustego) lista powinna mieć 2 elementy (ma ${li.length}).`;
    if (!li[0].textContent.includes('Chleb × 2')) return 'Pierwszy element powinien zawierać tekst „Chleb × 2”.';
    if (c.doc.querySelector('#suma').textContent.trim() !== 'Razem sztuk: 5') return 'Po dodaniu suma powinna wynosić „Razem sztuk: 5”.';
    const btn = li[0].querySelector('button.usun');
    if (!btn) return 'Każdy element listy musi mieć przycisk <button class="usun">.';
    btn.click();
    await c.wait(30);
    li = [...c.doc.querySelectorAll('#lista li')];
    if (li.length !== 1 || !li[0].textContent.includes('Mleko × 3')) return 'Po kliknięciu „usuń” przy chlebie na liście powinno zostać tylko „Mleko × 3”.';
    if (c.doc.querySelector('#suma').textContent.trim() !== 'Razem sztuk: 3') return 'Po usunięciu suma powinna wynosić „Razem sztuk: 3”.';
    return true;
  },

  'js-17-1': async (c) => {
    if (!uses(c, /try\s*\{/) || !uses(c, /catch/)) return 'Użyj bloku try…catch.';
    if (lines(c)[0] !== 'jasny') return 'Dla uszkodzonego JSON-a funkcja powinna zwrócić { motyw: "jasny" }.';
    const fn = c.code.replace(/localStorage\.setItem\('ustawienia'[^\n]*\n/, '').replace(/console\.log\(wczytajUstawienia\(\)\.motyw\);?/, '');
    const r1 = await c.runCode(`localStorage.setItem('ustawienia', '{"motyw":"ciemny"}');\n${fn}\nconsole.log(wczytajUstawienia().motyw);`);
    if (r1.logs[r1.logs.length - 1] !== 'ciemny') return 'Dla poprawnego JSON {"motyw":"ciemny"} funkcja powinna zwrócić odczytany obiekt.';
    const r2 = await c.runCode(`localStorage.removeItem('ustawienia');\n${fn}\nconsole.log(wczytajUstawienia().motyw);`);
    if (r2.logs[r2.logs.length - 1] !== 'jasny') return 'Gdy klucza nie ma w localStorage, funkcja powinna zwrócić obiekt domyślny.';
    return true;
  },
};
