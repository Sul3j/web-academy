// Funkcje sprawdzające zadania PHP.
// Każda zwraca true (zaliczone) albo tekst z podpowiedzią.
// ctx: { res, body, text, doc, code, files, run(req), withValue(name, value, req), server, diag }

const strip = (code) => code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$|#.*$/gm, '');
const uses = (c, re) => re.test(strip(c.code));
const warnings = (r) => (r.diag || []).filter((d) => d.level !== 'error_log');
const firstWarn = (r) => {
  const w = warnings(r)[0];
  return w ? `PHP zgłosił: ${w.level}: ${w.msg} (linia ${w.line}).` : null;
};
const q = (doc, sel) => doc.querySelector(sel)?.textContent.replace(/\s+/g, ' ').trim();
const items = (doc, sel) => [...doc.querySelectorAll(sel)].map((e) => e.textContent.replace(/\s+/g, ' ').trim());
const get = (c, url) => c.run({ url });
const post = (c, url, data) => c.run({ method: 'POST', url, post: Object.entries(data) });

export default {
  'php-01-1': (c) => {
    const h1 = c.doc.querySelector('h1');
    if (!h1 || !/moja pierwsza strona/i.test(h1.textContent)) return 'Brakuje nagłówka <h1> z tekstem „Moja pierwsza strona”.';
    if (![...c.doc.querySelectorAll('p')].some((p) => /60/.test(p.textContent))) return 'W akapicie <p> powinna pojawić się liczba 60.';
    if (!/(echo|print)\s*\(?\s*15\s*\*\s*4|<\?=\s*15\s*\*\s*4/.test(c.code)) return 'Wynik ma obliczyć PHP — użyj echo 15 * 4.';
    return true;
  },

  'php-02-1': (c) => {
    if (!uses(c, /<\?=/)) return 'Użyj skróconego zapisu <?= $zmienna ?>.';
    const r = c.withValue('imie', 'Bartek');
    const r2 = c.withValue('klasa', '4D');
    const r3 = c.withValue('hobby', 'szachy');
    if (q(r.doc, 'h1') !== 'Bartek') return 'W <h1> powinno być imię ze zmiennej $imie (sprawdzono dla „Bartek”).';
    if (q(r2.doc, 'p.klasa') !== 'Klasa: 4D') return 'Akapit .klasa powinien mieć postać „Klasa: …” z wartością $klasa.';
    if (q(r3.doc, 'p.hobby') !== 'Hobby: szachy') return 'Akapit .hobby powinien mieć postać „Hobby: …” z wartością $hobby.';
    return true;
  },

  'php-03-1': (c) => {
    if (!uses(c, /const\s+VAT\s*=|define\s*\(\s*['"]VAT['"]/)) return 'Utwórz stałą VAT (const VAT = 0.23; lub define).';
    if (!uses(c, /\$cenaBrutto\s*=/)) return 'Utwórz zmienną $cenaBrutto.';
    if (!uses(c, /"[^"]*\$produkt[^"]*"/)) return 'Użyj interpolacji zmiennych w cudzysłowach "...$produkt...".';
    const p = q(c.doc, 'p');
    if (p !== 'Produkt: Plecak, cena brutto: 147.6 zł') return `Oczekiwano akapitu „Produkt: Plecak, cena brutto: 147.6 zł”, jest „${p ?? '(brak)'}”.`;
    return true;
  },

  'php-04-1': (c) => {
    if (!uses(c, /intdiv/) || !uses(c, /%/)) return 'Użyj funkcji intdiv() i operatora %.';
    for (const s of [3725, 59, 7200, 86399]) {
      const exp = `${s} s = ${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min ${s % 60} s`;
      const r = c.withValue('sekundy', s);
      if (r.text !== exp) return `Dla $sekundy = ${s} oczekiwano „${exp}”, jest „${r.text}”.`;
    }
    return true;
  },

  'php-05-1': (c) => {
    for (const [w, cena] of [[0, 0], [3, 0], [4, 15], [17, 15], [18, 30], [64, 30], [65, 12], [90, 12]]) {
      const r = c.withValue('wiek', w);
      const p = q(r.doc, 'p');
      if (p !== `Bilet: ${cena} zł`) return `Dla wieku ${w} oczekiwano „Bilet: ${cena} zł”, jest „${p ?? r.text}”.`;
    }
    return true;
  },

  'php-06-1': (c) => {
    if (!uses(c, /for\s*\(/)) return 'Użyj pętli for.';
    const li = items(c.doc, 'ul > li');
    const exp = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20].map(String);
    if (li.join(',') !== exp.join(',')) return `Lista powinna zawierać liczby 2, 4, …, 20 (jest: ${li.join(', ') || 'pusto'}).`;
    return true;
  },
  'php-06-2': (c) => {
    if (!uses(c, /foreach\s*\(\s*\$cennik\s+as\s+\$\w+\s*=>/)) return 'Użyj foreach ($cennik as $nazwa => $cena).';
    const rows = [...c.doc.querySelectorAll('table tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent.trim()).join('|'));
    const exp = ['Kawa|9 zł', 'Herbata|6 zł', 'Sok|7 zł', 'Ciastko|5 zł'];
    if (rows.join(';') !== exp.join(';')) return `Tabela powinna mieć wiersze: ${exp.join(', ')} (jest: ${rows.join(', ') || 'pusto'}).`;
    return true;
  },

  'php-07-1': (c) => {
    if (!uses(c, /foreach\s*\([^)]*\)\s*:/) || !uses(c, /endforeach/)) return 'Użyj składni alternatywnej foreach (...): ... endforeach;';
    if (!uses(c, /if\s*\([^)]*\)\s*:/) || !uses(c, /endif/)) return 'Użyj składni alternatywnej if (...): ... endif;';
    const li = [...c.doc.querySelectorAll('ul li')];
    if (li.length !== 4) return `Lista powinna mieć 4 elementy (ma ${li.length}).`;
    const exp = [['Ania: 5.2', true], ['Bartek: 3.9', false], ['Celina: 4.75', true], ['Dawid: 4.1', false]];
    for (let i = 0; i < 4; i++) {
      const t = li[i].textContent.replace(/\s+/g, ' ').trim();
      if (t !== exp[i][0]) return `Element ${i + 1} powinien mieć tekst „${exp[i][0]}”, a ma „${t}”.`;
      if (li[i].classList.contains('pasek') !== exp[i][1]) return `${exp[i][0]}: ${exp[i][1] ? 'brakuje klasy „pasek”' : 'nie powinien mieć klasy „pasek”'}.`;
    }
    return true;
  },

  'php-08-1': (c) => {
    if (!uses(c, /function\s+bmi\s*\(/) || !uses(c, /function\s+opisBmi\s*\(/)) return 'Zdefiniuj funkcje bmi() i opisBmi().';
    if (c.text !== 'BMI: 22.9 (norma)') return `Oczekiwano „BMI: 22.9 (norma)”, jest „${c.text}”.`;
    c.server.vfs.set('test_bmi.php', c.code.replace(/echo[^;]*;\s*$/m, '') + '\necho opisBmi(17.9), "|", opisBmi(18.5), "|", opisBmi(24.99), "|", opisBmi(25), "|", bmi(50, 1.6);');
    const r = c.run({ url: '/test_bmi.php' });
    if (r.text !== 'niedowaga|norma|norma|nadwaga|19.5') return `Testy funkcji nie przeszły: opisBmi(17.9), opisBmi(18.5), opisBmi(24.99), opisBmi(25), bmi(50,1.6) dały „${r.text}”, oczekiwano „niedowaga|norma|norma|nadwaga|19.5”.`;
    return true;
  },
  'php-08-2': (c) => {
    if (!uses(c, /function\s+zamien\s*\(\s*&\s*\$\w+\s*,\s*&\s*\$\w+/)) return 'Funkcja zamien musi przyjmować oba parametry przez referencję (&$a, &$b).';
    if (c.text !== 'x=2, y=1') return `Oczekiwano „x=2, y=1”, jest „${c.text}”.`;
    return true;
  },

  'php-09-1': (c) => {
    const check = (zdanie) => {
      const slowa = zdanie.split(' ');
      let naj = '';
      for (const s of slowa) if ([...s].length > [...naj].length) naj = s;
      const sorted = [...slowa].sort();
      return [`Słów: ${slowa.length}`, `Wielkimi: ${zdanie.toUpperCase()}`, `Najdłuższe: ${naj}`, `Posortowane: ${sorted.join(', ')}`];
    };
    for (const z of ['żaba skacze po zielonej łące', 'ala ma kota a kot ma ale', 'programowanie w php']) {
      const r = c.withValue('zdanie', z);
      const ps = items(r.doc, 'p');
      const exp = check(z);
      for (let i = 0; i < 4; i++) if (ps[i] !== exp[i]) return `Dla zdania „${z}” akapit ${i + 1} powinien brzmieć „${exp[i]}”, a jest „${ps[i] ?? '(brak)'}”.`;
    }
    return true;
  },

  'php-10-1': (c) => {
    const a = q(c.doc, 'p');
    if (a !== 'Odwiedzin: 1') return `Przy pierwszym wejściu powinno być „Odwiedzin: 1” (jest „${a ?? c.text}”).`;
    const r2 = get(c, '/index.php');
    const r3 = get(c, '/index.php');
    if (q(r3.doc, 'p') !== 'Odwiedzin: 3') return `Po trzecim wejściu powinno być „Odwiedzin: 3” (jest „${q(r3.doc, 'p')}”). Czy zapisujesz licznik do pliku?`;
    void r2;
    if ((c.server.vfs.get('licznik.txt') || '').trim() !== '3') return 'Plik licznik.txt powinien zawierać liczbę 3.';
    return true;
  },
  'php-10-2': (c) => {
    if (!uses(c, /FILE_APPEND/)) return 'Dopisz wpis z flagą FILE_APPEND.';
    const li = items(c.doc, 'ul li');
    const exp = ['Marek: Cześć wszystkim', 'Ola: Pozdrawiam klasę 3B', 'Zuzia: Super strona!'];
    if (li.join('|') !== exp.join('|')) return `Lista powinna zawierać: ${exp.join(' / ')} (jest: ${li.join(' / ') || 'pusto'}).`;
    if (!c.doc.querySelector('ul li b')) return 'Imię powinno być pogrubione znacznikiem <b>.';
    if (!/Zuzia\|Super strona!\n?$/.test(c.server.vfs.get('goscie.txt') || '')) return 'Nowy wpis powinien znaleźć się na końcu pliku goscie.txt.';
    return true;
  },

  'php-11-1': (c) => {
    const form = c.doc.querySelector('form');
    if (!form || (form.getAttribute('method') || 'get').toLowerCase() !== 'get') return 'Dodaj formularz z method="get".';
    if (!c.doc.querySelector('input[name="imie"]')) return 'Formularz musi mieć pole o nazwie imie.';
    if (q(c.doc, 'h2') !== 'Witaj, nieznajomy!') return `Bez parametru powinno być „Witaj, nieznajomy!” (jest „${q(c.doc, 'h2')}”). ${firstWarn(c.res) || ''}`;
    const r = get(c, '/index.php?imie=Ola');
    if (q(r.doc, 'h2') !== 'Witaj, Ola!') return `Dla ?imie=Ola powinno być „Witaj, Ola!” (jest „${q(r.doc, 'h2')}”).`;
    const r2 = get(c, '/index.php?imie=' + encodeURIComponent('<b>X</b>'));
    if (r2.doc.querySelector('h2 b')) return 'Wpisany kod HTML został wykonany — użyj htmlspecialchars()!';
    const r3 = get(c, '/index.php?imie=');
    if (q(r3.doc, 'h2') !== 'Witaj, nieznajomy!') return 'Dla pustego imienia powinno być „Witaj, nieznajomy!”.';
    return true;
  },
  'php-11-2': (c) => {
    if (c.doc.querySelector('.blad, .ok')) return 'Przy pierwszym wejściu (GET) nie wyświetlaj żadnego komunikatu.';
    const cases = [
      [{ haslo: 'abc1', powtorz: 'abc1' }, 'blad', 'Hasło musi mieć co najmniej 8 znaków'],
      [{ haslo: 'abcdefghij', powtorz: 'abcdefghij' }, 'blad', 'Hasło musi zawierać cyfrę'],
      [{ haslo: 'abcdefgh1', powtorz: 'abcdefgh2' }, 'blad', 'Hasła nie są identyczne'],
      [{ haslo: 'tajne12345', powtorz: 'tajne12345' }, 'ok', 'Hasło poprawne'],
    ];
    for (const [data, cls, msg] of cases) {
      const r = post(c, '/index.php', data);
      const t = q(r.doc, `p.${cls}`);
      if (t !== msg) return `Dla hasła „${data.haslo}” / „${data.powtorz}” oczekiwano <p class="${cls}">${msg}</p>, jest: „${t ?? r.text.slice(0, 80)}”.`;
    }
    return true;
  },

  'php-12-1': (c) => {
    if (q(c.doc, 'h1') !== 'Dzień dobry!') return 'Domyślnie (bez ciasteczka) powinno być „Dzień dobry!”.';
    const r1 = get(c, '/index.php?lang=en');
    if (q(r1.doc, 'h1') !== 'Good morning!') return 'Po kliknięciu ?lang=en od razu powinno być „Good morning!”.';
    const sc = r1.headers.find(([n, v]) => n === 'Set-Cookie' && v.startsWith('lang=en'));
    if (!sc) return 'Nie ustawiono ciasteczka lang (setcookie).';
    const m = sc[1].match(/Max-Age=(\d+)/);
    if (!m || Math.abs(Number(m[1]) - 2592000) > 120) return 'Ciasteczko powinno być ważne 30 dni (time() + 60 * 60 * 24 * 30).';
    const r2 = get(c, '/index.php');
    if (q(r2.doc, 'h1') !== 'Good morning!') return 'Po wejściu bez parametru strona powinna pamiętać język z ciasteczka.';
    const r3 = get(c, '/index.php?lang=xx');
    if (q(r3.doc, 'h1') !== 'Good morning!') return 'Nieznany język (?lang=xx) nie powinien zmieniać ustawienia.';
    return true;
  },

  'php-13-1': (c) => {
    if (!uses(c, /\$_SESSION/)) return 'Przechowuj koszyk w $_SESSION.';
    get(c, '/index.php?dodaj=Jabłko');
    const r = get(c, '/index.php?dodaj=Gruszka');
    if (q(r.doc, 'p') !== 'Produktów w koszyku: 2') return `Po dodaniu dwóch produktów powinno być „Produktów w koszyku: 2” (jest „${q(r.doc, 'p') ?? r.text.slice(0, 60)}”).`;
    if (items(r.doc, 'ul li').join(',') !== 'Jabłko,Gruszka') return 'Lista powinna zawierać: Jabłko, Gruszka.';
    const r2 = get(c, '/index.php');
    if (q(r2.doc, 'p') !== 'Produktów w koszyku: 2') return 'Koszyk powinien pamiętać produkty po odświeżeniu (sesja).';
    const r3 = get(c, '/index.php?wyczysc=1');
    if (q(r3.doc, 'p') !== 'Produktów w koszyku: 0') return 'Po ?wyczysc=1 koszyk powinien być pusty.';
    if (warnings(r3).length) return firstWarn(r3);
    return true;
  },
  'php-13-2': (c) => {
    const r0 = c.run({ url: '/tajne.php', follow: false });
    if (r0.status !== 302 || !/login\.php/.test(r0.location || '')) return 'Niezalogowany użytkownik powinien zostać przekierowany na login.php (header Location).';
    if (/Tajne materiały/.test(r0.body)) return 'Po przekierowaniu brakuje exit — tajna treść i tak została wysłana!';
    const r1 = post(c, '/login.php', { login: 'uczen', haslo: 'php8' });
    if (q(r1.doc, 'h1') !== 'Tajne materiały') return 'Po zalogowaniu tajne.php powinno wyświetlić <h1>Tajne materiały</h1>.';
    if (q(r1.doc, 'p') !== 'Witaj, uczen') return 'Po zalogowaniu wyświetl <p>Witaj, uczen</p> (login z sesji).';
    return true;
  },

  'php-14-1': (c) => {
    if (!/limit\s+3/i.test(c.code) || !/order\s+by\s+cena/i.test(c.code)) return 'Użyj w zapytaniu ORDER BY cena i LIMIT 3.';
    const li = items(c.doc, 'ol li');
    const exp = ['Pan Tadeusz — Adam Mickiewicz (19.90 zł)', 'Quo vadis — Henryk Sienkiewicz (22.00 zł)', 'Solaris — Stanisław Lem (27.50 zł)'];
    if (li.join('|') !== exp.join('|')) return `Lista powinna zawierać: ${exp.join('; ')} — jest: ${li.join('; ') || 'pusto'}.`;
    return true;
  },

  'php-15-1': (c) => {
    if (!uses(c, /->prepare\s*\(/) || !uses(c, /->execute\s*\(/)) return 'Użyj zapytania przygotowanego: $pdo->prepare(...) i ->execute([...]).';
    if (/LIKE\s*['"]%?\s*\.\s*\$|LIKE\s*'%\$|LIKE\s*'\$/.test(c.code)) return 'Nie wklejaj zmiennej do zapytania SQL — użyj parametru ? lub :nazwa.';
    const r = get(c, '/index.php?q=mysz');
    const li = items(r.doc, 'ul li');
    if (li.length !== 2 || !li.some((x) => x.startsWith('Mysz bezprzewodowa')) || !li.some((x) => x.startsWith('Podkładka pod mysz'))) return `Dla frazy „mysz” powinny być 2 wyniki (Mysz bezprzewodowa, Podkładka pod mysz) — jest: ${li.join('; ') || r.text.slice(0, 80)}.`;
    if (!li.includes('Mysz bezprzewodowa — 89.99 zł')) return 'Format pozycji: „nazwa — cena zł”, np. „Mysz bezprzewodowa — 89.99 zł”.';
    const r2 = get(c, '/index.php?q=' + encodeURIComponent("' OR '1'='1"));
    if (items(r2.doc, 'ul li').length) return 'Próba SQL Injection zwróciła produkty — zapytanie nie jest bezpieczne!';
    if (q(r2.doc, 'p') !== 'Brak wyników') return 'Gdy nic nie znaleziono, wyświetl <p>Brak wyników</p>.';
    if (!c.doc.querySelector('form input[name="q"]')) return 'Dodaj formularz z polem o nazwie q.';
    return true;
  },

  'php-16-1': (c) => {
    if (warnings(c.res).length) return firstWarn(c.res);
    if (q(c.doc, 'p') !== 'Średnia: 4.5') return `Oczekiwano „Średnia: 4.5”, jest „${c.text}”.`;
    return true;
  },
  'php-16-2': (c) => {
    if (!uses(c, /throw\s+new\s+InvalidArgumentException/)) return 'Rzuć wyjątek: throw new InvalidArgumentException("Dzielenie przez zero").';
    if (!uses(c, /catch\s*\(\s*InvalidArgumentException|catch\s*\(\s*Exception/)) return 'Złap wyjątek w bloku catch.';
    if (q(c.doc, 'p.blad') !== 'Błąd: Dzielenie przez zero') return `Oczekiwano <p class="blad">Błąd: Dzielenie przez zero</p>, jest „${c.text}”.`;
    c.server.vfs.set('t.php', c.code.replace(/try\s*\{[\s\S]*$/, '') + '\necho podziel(9, 3), "|", podziel(1, 4);');
    const r = c.run({ url: '/t.php' });
    if (r.text !== '3|0.25') return `Funkcja podziel zwraca złe wyniki: podziel(9,3) i podziel(1,4) dały „${r.text}”.`;
    return true;
  },

  'php-17-1': (c) => {
    const m = c.code.match(/\/\*\*([\s\S]*?)\*\/\s*function\s+cenaPoRabacie/);
    if (!m) return 'Dodaj blok PHPDoc /** ... */ bezpośrednio nad funkcją cenaPoRabacie.';
    const doc = m[1];
    if (!/^\s*\*\s*[A-ZĄĆĘŁŃÓŚŹŻa-ząćęłńóśźż]/m.test(doc)) return 'Dodaj krótki opis funkcji w pierwszej linii bloku.';
    if (!/@param\s+float\s+\$cena/.test(doc)) return 'Brakuje: @param float $cena …';
    if (!/@param\s+int\s+\$rabat/.test(doc)) return 'Brakuje: @param int $rabat …';
    if (!/@return\s+float/.test(doc)) return 'Brakuje: @return float …';
    if (!/@throws\s+\\?InvalidArgumentException/.test(doc)) return 'Brakuje: @throws InvalidArgumentException …';
    if (c.text !== '170') return 'Funkcja przestała działać — wynik powinien wynosić 170.';
    return true;
  },

  'php-18-1': (c) => {
    if (!uses(c, /class\s+Uczen/)) return 'Zdefiniuj klasę Uczen.';
    if (!uses(c, /private\s+(string\s+)?\$imie/) || !uses(c, /private\s+(array\s+)?\$oceny/)) return 'Właściwości $imie i $oceny muszą być prywatne (private).';
    if (q(c.doc, 'p') !== 'Marta (średnia: 5)') return `Oczekiwano „Marta (średnia: 5)”, jest „${c.text}”.`;
    const base = c.code.replace(/\$u\s*=\s*new[\s\S]*$/, '');
    c.server.vfs.set('t.php', base + `
$a = new Uczen("Ola"); echo $a, "|";
$a->dodajOcene(5); $a->dodajOcene(4); $a->dodajOcene(4); echo $a->srednia(), "|";
try { $a->dodajOcene(7); echo "brak wyjątku"; } catch (InvalidArgumentException $e) { echo "ok"; }
echo "|";
try { $a->dodajOcene(0); echo "brak wyjątku"; } catch (InvalidArgumentException $e) { echo "ok"; }
echo "|", $a->srednia();
try { echo $a->imie; } catch (Error $e) { echo "|prywatne"; }`);
    const r = c.run({ url: '/t.php' });
    const exp = 'Ola (średnia: 0)|4.33|ok|ok|4.33|prywatne';
    if (r.text !== exp) return `Testy klasy nie przeszły. Oczekiwano „${exp}”, otrzymano „${r.text.slice(0, 120)}”.`;
    return true;
  },
  // ---------- zadania dodatkowe ----------
  'php-01-2': (c) => {
    const li = items(c.doc, 'ul li');
    if (li[0] !== 'Wersja PHP: 8.3.0') return 'Pierwszy element listy: „Wersja PHP: …” (stała PHP_VERSION).';
    const d = new Date();
    const exp = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
    if (li[1] !== `Data: ${exp}`) return `Drugi element: „Data: ${exp}” (date("d.m.Y")).`;
    if (li[2] !== 'Wynik: 1024') return 'Trzeci element: „Wynik: 1024”.';
    if (!uses(c, /PHP_VERSION/) || !uses(c, /2\s*\*\*\s*10/)) return 'Użyj stałej PHP_VERSION i działania 2 ** 10 w kodzie PHP.';
    return true;
  },
  'php-02-2': (c) => {
    for (const [p, cls] of [[40, 'niski'], [50, 'wysoki'], [87, 'wysoki']]) {
      const r = c.withValue('procent', p);
      const div = r.doc.querySelector('div.pasek');
      if (!div) return 'Brakuje elementu <div class="pasek">.';
      if (!div.classList.contains(cls) || div.classList.contains(cls === 'niski' ? 'wysoki' : 'niski')) return `Dla ${p}% div powinien mieć klasy „pasek ${cls}”.`;
      if (!/width:\s*\d+%/.test(div.getAttribute('style') || '') || !(div.getAttribute('style') || '').includes(`${p}%`)) return `Dla ${p}% atrybut style powinien zawierać width: ${p}%.`;
      if (div.textContent.trim() !== `${p}%`) return `Tekst w pasku powinien brzmieć „${p}%”.`;
    }
    return true;
  },
  'php-03-2': (c) => {
    const pre = c.doc.querySelector('pre')?.textContent.trim();
    const exp = 'string(4) "17.5"\nint(17)\nfloat(17.5)\nbool(true)';
    if (pre !== exp) return `Oczekiwano w <pre>:\n${exp}\n— a jest:\n${pre}`;
    if ((c.code.match(/var_dump/g) || []).length !== 1) return 'Użyj jednego wywołania var_dump z czterema argumentami.';
    return true;
  },
  'php-04-2': (c) => {
    if (!uses(c, /<=>/) || !uses(c, /match\s*\(/)) return 'Użyj operatora <=> i wyrażenia match.';
    for (const [a, b, exp] of [[120, 135, 'Taniej w sklepie A o 15 zł'], [99, 80, 'Taniej w sklepie B o 19 zł'], [50, 50, 'Ceny są równe']]) {
      const code = c.code.replace(/\$cenaA\s*=\s*[^;]+;/, `$cenaA = ${a};`).replace(/\$cenaB\s*=\s*[^;]+;/, `$cenaB = ${b};`);
      c.server.vfs.set('t.php', code);
      const r = c.run({ url: '/t.php' });
      if (q(r.doc, 'p') !== exp) return `Dla cen ${a} i ${b} oczekiwano „${exp}”, jest „${q(r.doc, 'p') ?? r.text}”.`;
    }
    return true;
  },
  'php-05-2': (c) => {
    if (!uses(c, /match\s*\(/)) return 'Użyj wyrażenia match.';
    const nazwy = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
    for (let d = 1; d <= 7; d++) {
      const exp = `${nazwy[d - 1]} (${d >= 6 ? 'weekend' : 'dzień roboczy'})`;
      const r = c.withValue('dzien', d);
      if (q(r.doc, 'p') !== exp) return `Dla dnia ${d} oczekiwano „${exp}”, jest „${q(r.doc, 'p') ?? r.text.slice(0, 80)}”.`;
    }
    const r = c.withValue('dzien', 9);
    if (q(r.doc, 'p') !== 'błędny numer') return 'Dla numeru 9 wypisz „błędny numer”.';
    return true;
  },
  'php-tablice-1': (c) => {
    const rows = [...c.doc.querySelectorAll('table tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent.trim()).join('|'));
    const exp = ['biologia|6, 5|5.5', 'fizyka|3, 4, 2, 3|3', 'matematyka|5, 4, 4|4.33'];
    if (rows.join(';') !== exp.join(';')) return `Oczekiwano wierszy: ${exp.join(' ; ')} — jest: ${rows.join(' ; ') || 'pusto'}.`;
    if (!uses(c, /ksort/)) return 'Posortuj przedmioty funkcją ksort.';
    return true;
  },
  'php-tablice-2': (c) => {
    if (!uses(c, /usort/) || !uses(c, /<=>/)) return 'Użyj usort i operatora <=>.';
    const li = items(c.doc, 'ol li');
    const exp = ['Rakieta — 310 pkt', 'Zenek — 210 pkt', 'Smok — 150 pkt'];
    if (li.join('|') !== exp.join('|')) return `Oczekiwano: ${exp.join(', ')} — jest: ${li.join(', ') || 'pusto'}.`;
    const code = c.code.replace(/\$gracze\s*=\s*\[[\s\S]*?\];/, '$gracze = [["nick" => "A", "punkty" => 5], ["nick" => "B", "punkty" => 50], ["nick" => "C", "punkty" => 7], ["nick" => "D", "punkty" => 1]];');
    c.server.vfs.set('t.php', code);
    const r = c.run({ url: '/t.php' });
    if (items(r.doc, 'ol li').join('|') !== 'B — 50 pkt|C — 7 pkt|A — 5 pkt') return 'Dla innych danych ranking jest niepoprawny — czy sortujesz malejąco i bierzesz 3 pierwszych?';
    return true;
  },
  'php-szablony-2': (c) => {
    if (!uses(c, /for\s*\(.*\)\s*:\s*\?>/) || !uses(c, /endfor/)) return 'Użyj składni alternatywnej for (...): ... endfor;';
    const rows = [...c.doc.querySelectorAll('table tr')];
    if (rows.length !== 5) return `Tabela powinna mieć 5 wierszy (ma ${rows.length}).`;
    const t = rows.map((r) => [...r.querySelectorAll('td')].map((x) => x.textContent.trim()).join('|'));
    if (t[0] !== '1|matematyka' || t[4] !== '5|informatyka') return 'Wiersz powinien zawierać numer lekcji i przedmiot, np. 1 | matematyka.';
    const fav = rows.map((r) => r.classList.contains('ulubiona'));
    if (fav.join() !== 'false,false,true,false,true') return 'Klasę „ulubiona” mają mieć tylko wiersze z informatyką.';
    return true;
  },
  'php-wbudowane-2': (c) => {
    const exp = ['Imię: Jan Kowalski', 'Telefon: 600-700-800', 'Saldo: 1 234,50 zł'];
    const ps = items(c.doc, 'p');
    for (let i = 0; i < 3; i++) if (ps[i] !== exp[i]) return `Akapit ${i + 1}: oczekiwano „${exp[i]}”, jest „${ps[i] ?? '(brak)'}”.`;
    const code = c.code.replace(/\$nazwa\s*=\s*[^;]+;/, '$nazwa = " aNNA  nOWAK";').replace(/\$telefon\s*=\s*[^;]+;/, '$telefon = "(12) 345-67-89";').replace(/\$saldo\s*=\s*[^;]+;/, '$saldo = 99999.999;');
    c.server.vfs.set('t.php', code);
    const r = items(c.run({ url: '/t.php' }).doc, 'p');
    const exp2 = ['Imię: Anna Nowak', 'Telefon: 123-456-789', 'Saldo: 100 000,00 zł'];
    for (let i = 0; i < 3; i++) if (r[i] !== exp2[i]) return `Dla innych danych akapit ${i + 1} powinien brzmieć „${exp2[i]}”, jest „${r[i] ?? '(brak)'}”.`;
    return true;
  },
  'php-include-1': (c) => {
    for (const [url, t] of [['/index.php', 'Strona główna'], ['/o-nas.php', 'O nas']]) {
      const r = get(c, url);
      if (warnings(r).length) return firstWarn(r);
      if (q(r.doc, 'header h1') !== 'Moja Strona') return `${url}: brakuje <header><h1>Moja Strona</h1></header>.`;
      const links = [...r.doc.querySelectorAll('nav a')].map((a) => a.getAttribute('href'));
      if (!links.includes('index.php') || !links.includes('o-nas.php')) return `${url}: menu <nav> powinno mieć linki do index.php i o-nas.php.`;
      if (q(r.doc, 'h2') !== t) return `${url}: nagłówek <h2> powinien zawierać „${t}” (zmienna $tytul).`;
      if (q(r.doc, 'footer') !== 'Kontakt: kontakt@moja-strona.pl') return `${url}: brakuje stopki <footer>Kontakt: kontakt@moja-strona.pl</footer>.`;
    }
    return true;
  },
  'php-cookies-2': (c) => {
    const r1 = get(c, '/index.php?produkt=Rower');
    if (q(r1.doc, 'h1') !== 'Oglądasz: Rower') return 'Dla ?produkt=Rower wyświetl <h1>Oglądasz: Rower</h1>.';
    if (q(r1.doc, 'p') !== 'Ostatnio oglądany: brak') return 'Przy pierwszym wejściu ciasteczka jeszcze nie ma — akapit powinien pokazać „brak”.';
    const sc = r1.headers.find(([n, v]) => n === 'Set-Cookie' && v.startsWith('ostatni='));
    const m = sc?.[1].match(/Max-Age=(\d+)/);
    if (!m || Math.abs(Number(m[1]) - 604800) > 120) return 'Ustaw ciasteczko „ostatni” ważne 7 dni.';
    const r2 = get(c, '/index.php');
    if (q(r2.doc, 'p') !== 'Ostatnio oglądany: Rower') return 'Przy kolejnym wejściu powinno być „Ostatnio oglądany: Rower”.';
    if (r2.doc.querySelector('h1')) return 'Bez parametru produkt nie wyświetlaj nagłówka <h1>.';
    const r3 = get(c, '/index.php?produkt=' + encodeURIComponent('<b>X</b>'));
    if (r3.doc.querySelector('h1 b')) return 'Użyj htmlspecialchars przy wyświetlaniu nazwy produktu.';
    return true;
  },
  'php-bazy-2': (c) => {
    if (!uses(c, /mysqli_real_escape_string/)) return 'Zabezpiecz dane funkcją mysqli_real_escape_string.';
    if (q(c.doc, 'p') !== 'Liczba uczniów: 2') return 'Pod formularzem wyświetl „Liczba uczniów: 2” (SELECT COUNT(*)).';
    const r1 = post(c, '/index.php', { imie: '', klasa: '1a' });
    if (q(r1.doc, 'p.blad') !== 'Uzupełnij wszystkie pola') return 'Dla pustego imienia wyświetl <p class="blad">Uzupełnij wszystkie pola</p>.';
    const r2 = post(c, '/index.php', { imie: "D'Artagnan", klasa: '1a' });
    if (warnings(r2).length) return firstWarn(r2);
    if (!r2.text.includes('Liczba uczniów: 3')) return 'Po dodaniu ucznia „D\'Artagnan” liczba powinna wynosić 3 — czy apostrof nie psuje zapytania?';
    const row = c.server.db.tables.uczniowie.rows.find((r) => r.imie === "D'Artagnan");
    if (!row || row.klasa !== '1a') return 'Uczeń nie został poprawnie zapisany w bazie.';
    return true;
  },
  'php-pdo-2': (c) => {
    if (!uses(c, /:cena/) || !uses(c, /:id/)) return 'Użyj parametrów nazwanych :cena i :id.';
    const rows0 = [...c.doc.querySelectorAll('table tr')].length;
    if (rows0 !== 3) return 'Zawsze wyświetlaj tabelę z 3 produktami.';
    const r1 = post(c, '/index.php', { id: '2', cena: 'abc' });
    if (q(r1.doc, 'p.blad') !== 'Niepoprawna cena') return 'Dla ceny „abc” wyświetl <p class="blad">Niepoprawna cena</p>.';
    const r0 = post(c, '/index.php', { id: '2', cena: '-5' });
    if (q(r0.doc, 'p.blad') !== 'Niepoprawna cena') return 'Cena musi być większa od 0.';
    const r2 = post(c, '/index.php', { id: '2', cena: '129.99' });
    if (q(r2.doc, 'p.ok') !== 'Zmieniono: 1') return 'Po poprawnej zmianie wyświetl <p class="ok">Zmieniono: 1</p> (rowCount()).';
    const cells = [...([...r2.doc.querySelectorAll('table tr')][1]?.querySelectorAll('td') || [])].map((td) => td.textContent.trim()).join(' ');
    if (cells !== 'Plecak 129.99') return `Drugi wiersz tabeli powinien pokazać „Plecak 129.99”, jest „${cells}”.`;
    const r3 = post(c, '/index.php', { id: '99', cena: '10' });
    if (q(r3.doc, 'p.ok') !== 'Zmieniono: 0') return 'Dla nieistniejącego id rowCount() zwróci 0 — wyświetl „Zmieniono: 0”.';
    return true;
  },
  'php-phpdoc-2': (c) => {
    const code = c.code;
    if (!/\/\*\*[\s\S]*?\*\/\s*class\s+Termometr/.test(code)) return 'Dodaj blok PHPDoc nad klasą Termometr.';
    if (!/\/\*\*[^]*?@var\s+float\[\][^]*?\*\/\s*private\s+array\s+\$odczyty/.test(code)) return 'Nad właściwością $odczyty dodaj blok z @var float[].';
    const dodaj = code.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*public\s+function\s+dodaj/);
    if (!dodaj || !/@param\s+float\s+\$stopnie/.test(dodaj[1]) || !/@return\s+void/.test(dodaj[1])) return 'Nad metodą dodaj: @param float $stopnie i @return void.';
    const sr = code.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*public\s+function\s+srednia/);
    if (!sr || !/@return\s+float/.test(sr[1]) || !/@throws\s+\\?LogicException/.test(sr[1])) return 'Nad metodą srednia: @return float i @throws LogicException.';
    if (c.text !== '21.5') return 'Kod przestał działać — wynik powinien wynosić 21.5.';
    return true;
  },
  'php-oop-2': (c) => {
    if (!uses(c, /interface\s+MaKoszt/)) return 'Utwórz interfejs MaKoszt.';
    if (!uses(c, /abstract\s+class\s+Pojazd\s+implements\s+MaKoszt/)) return 'Pojazd ma być klasą abstrakcyjną implementującą MaKoszt.';
    if (!uses(c, /protected\s+(string\s+)?\$nazwa/)) return 'Właściwość $nazwa ma być protected.';
    if (!uses(c, /parent::__construct/)) return 'W klasach Rower i Taxi wywołaj parent::__construct(...).';
    const ps = items(c.doc, 'p');
    if (ps[0] !== 'Rower: 10 km = 0 zł' || ps[1] !== 'Taxi: 10 km = 43 zł') return `Oczekiwano „Rower: 10 km = 0 zł” i „Taxi: 10 km = 43 zł”, jest: ${ps.join(' / ')}.`;
    c.server.vfs.set('t.php', c.code.replace(/foreach\s*\(\[new Rower[\s\S]*$/, '') + '\necho (new Taxi())->opis(3), "|"; var_dump((new Rower()) instanceof MaKoszt); try { new Pojazd("x"); } catch (Error $e) { echo "abstrakcyjna"; }');
    const r = c.run({ url: '/t.php' });
    if (!r.text.startsWith('Taxi: 3 km = 18.5 zł|bool(true)') || !r.text.includes('abstrakcyjna')) return `Test dodatkowy nie przeszedł: „${r.text.slice(0, 100)}”.`;
    return true;
  },
  'php-api-1': (c) => {
    const call = (qs) => {
      const r = get(c, '/index.php?' + qs);
      let json = null;
      try { json = JSON.parse(r.body); } catch { /* */ }
      return { r, json, ct: (r.headers.find(([n]) => n.toLowerCase() === 'content-type') || [])[1] || '' };
    };
    const a = call('a=8&b=4&op=pomnoz');
    if (!a.ct.includes('application/json')) return 'Ustaw nagłówek Content-Type: application/json.';
    if (!a.json || Number(a.json.wynik) !== 32) return `Dla a=8, b=4, op=pomnoz oczekiwano JSON {"wynik": 32}, jest: ${a.r.body.slice(0, 80)}.`;
    for (const [qs, w] of [['a=8&b=4&op=dodaj', 12], ['a=8&b=4&op=odejmij', 4], ['a=9&b=2&op=podziel', 4.5], ['a=1.5&b=2&op=dodaj', 3.5]]) {
      const x = call(qs);
      if (!x.json || Number(x.json.wynik) !== w || x.r.status !== 200) return `Dla ${qs} oczekiwano wyniku ${w} (status 200), jest: ${x.r.status} ${x.r.body.slice(0, 60)}.`;
    }
    for (const qs of ['a=1&b=0&op=podziel', 'a=1&b=2&op=potega', 'a=1&op=dodaj', 'a=x&b=2&op=dodaj']) {
      const x = call(qs);
      if (x.r.status !== 400) return `Dla ${qs} oczekiwano kodu 400, jest ${x.r.status}.`;
      if (!x.json || !x.json.blad) return `Dla ${qs} zwróć JSON z kluczem "blad".`;
    }
    return true;
  },
  'php-projekt-1': (c) => {
    if (!uses(c, /DELETE\s+FROM\s+notatki/i)) return 'Usuń notatkę zapytaniem DELETE FROM notatki ...';
    if (!/uzytkownik_id\s*=\s*(\?|:)/i.test(c.files['usun.php'] || '')) return 'Usuwaj tylko notatki zalogowanego użytkownika: WHERE id = ? AND uzytkownik_id = ?.';
    const r0 = c.run({ url: '/usun.php?id=1', follow: false });
    if (r0.status !== 302 || !/logowanie\.php/.test(r0.location || '')) return 'Niezalogowany użytkownik wchodzący na usun.php powinien zostać przekierowany na logowanie.php.';
    if (c.server.db.tables.notatki.rows.length !== 3) return 'Niezalogowany użytkownik nie może niczego usunąć!';
    post(c, '/logowanie.php', { login: 'ola', haslo: 'haslo123' });
    const r1 = get(c, '/usun.php?id=1');
    const li = items(r1.doc, 'ul li');
    if (li.length !== 1 || !li[0].startsWith('Projekt z PHP na piątek')) return `Po usunięciu notatki 1 Ola powinna mieć jedną notatkę „Projekt z PHP na piątek” (lista po przekierowaniu: ${li.join('; ') || 'pusto'}).`;
    get(c, '/usun.php?id=3');
    if (!c.server.db.tables.notatki.rows.some((r) => r.id === 3)) return 'Ola usunęła notatkę Jana! Dodaj warunek uzytkownik_id = ? z $_SESSION[\'id\'].';
    return true;
  },

  'php-18-2': (c) => {
    if (c.doc.querySelector('.blad, .ok')) return 'Przy pierwszym wejściu (GET) nie wyświetlaj komunikatu.';
    const r1 = post(c, '/index.php', { email: 'zly-adres', temat: 'Test' });
    if (q(r1.doc, 'p.blad') !== 'Niepoprawny e-mail') return 'Dla niepoprawnego adresu wyświetl <p class="blad">Niepoprawny e-mail</p>.';
    if (c.server.mails.length) return 'Dla niepoprawnego adresu nie wysyłaj wiadomości.';
    const r2 = post(c, '/index.php', { email: 'jan@example.com', temat: 'Pytanie o lekcje' });
    if (q(r2.doc, 'p.ok') !== 'Wysłano') return 'Po wysłaniu wyświetl <p class="ok">Wysłano</p>.';
    const m = c.server.mails[c.server.mails.length - 1];
    if (!m) return 'Nie wysłano wiadomości funkcją mail().';
    if (m.to !== 'jan@example.com') return `Adresatem powinien być podany e-mail (jest „${m.to}”).`;
    if (m.subject !== 'Pytanie o lekcje') return 'Temat wiadomości powinien pochodzić z formularza.';
    if (m.message.trim() !== 'Dziękujemy za kontakt!') return 'Treść wiadomości powinna brzmieć „Dziękujemy za kontakt!”.';
    return true;
  },
};
