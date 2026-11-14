# Web Academy

Interaktywna platforma do nauki **JavaScriptu** (frontend) i **PHP** (backend / fullstack) dla uczniów szkół i osób początkujących.

- **44 lekcje** (22 × JavaScript, 22 × PHP) z teorią, uruchamialnymi przykładami i **85 zadaniami** z automatycznym sprawdzaniem,
- edytor kodu w stylu VS Code (CodeMirror) z podglądem na żywo i konsolą,
- **symulator serwera PHP 8 działający w przeglądarce**: żądania GET/POST, formularze, ciasteczka, sesje, pliki, baza danych (PDO i mysqli), `mail()`, nagłówki HTTP, przekierowania, a nawet `fetch()` z JavaScriptu do własnego API w PHP,
- postępy i kod zadań zapisywane w `localStorage`,
- piaskownice (playground) dla obu języków.

## Uruchomienie krok po kroku

1. Zainstaluj **Node.js** w wersji 18 lub nowszej (https://nodejs.org). Sprawdź w terminalu:
   ```bash
   node -v
   npm -v
   ```
2. Otwórz terminal w katalogu projektu (tym, w którym jest `package.json`).
3. Zainstaluj zależności:
   ```bash
   npm install
   ```
4. Uruchom serwer deweloperski:
   ```bash
   npm run dev
   ```
5. Otwórz w przeglądarce adres wypisany w terminalu (domyślnie http://localhost:5173).

### Wersja produkcyjna

```bash
npm run build     # tworzy gotową stronę w katalogu dist/
npm run preview   # podgląd zbudowanej wersji
```

Katalog `dist/` to statyczna strona — można ją wrzucić na dowolny hosting (GitHub Pages, Netlify, serwer szkoły). Ścieżki są względne, więc działa także z podkatalogu.

### Testy

```bash
npm run test:php  # 89 testów interpretera PHP (Node.js)
```

W trybie `npm run dev` w konsoli przeglądarki dostępne jest narzędzie `await __taskTest('js' | 'php', null, 'sol' | 'start')`, które automatycznie sprawdza wszystkie zadania rozwiązaniami wzorcowymi (`sol`) lub kodem startowym (`start`).

## Struktura projektu

```text
src/
  App.jsx, main.jsx, progress.jsx   – układ aplikacji, routing (#/js/lesson/…), zapis postępów
  components/                       – edytor, konsola, runnery JS i PHP, widoki lekcji
  js/sandbox.js, js/runIsolated.js  – uruchamianie kodu JS w iframe (konsola, ochrona przed pętlami)
  php/                              – symulator PHP: lekser, parser, interpreter, funkcje wbudowane,
                                      klasy (wyjątki, PDO, mysqli), mini-silnik SQL, serwer HTTP
  content/js/*.md, content/php/*.md – treść lekcji
  content/checks-js.js, checks-php.js – funkcje sprawdzające zadania
scripts/test-php.mjs                – testy interpretera
```

## Dodawanie lekcji

Każda lekcja to plik Markdown w `src/content/js/` lub `src/content/php/` (kolejność wg nazwy pliku):

````markdown
---
id: js-nowa-lekcja
title: Tytuł lekcji
summary: Krótki opis na kafelku.
icon: Rocket            # nazwa ikony z src/icons.js
---
## Teoria
Zwykły Markdown: **pogrubienie**, `kod`, listy, tabele.

> [!TIP]
> Ramka ze wskazówką ([!WARN], [!INFO] — inne kolory).

```js example="Tytuł przykładu" preview
console.log('Przykład z przyciskiem Uruchom');
```
```html setup
<button id="b">HTML dla przykładu (podgląd strony)</button>
```

:::task id=js-nowa-1 title="Tytuł zadania"
Opis zadania w Markdown.

```js starter
// kod startowy
```

```js solution
// rozwiązanie wzorcowe
```
hint: Podpowiedź dla ucznia.
:::
````

W lekcjach PHP przykłady i zadania mogą mieć wiele plików (` ```php file=panel.php `), dane do bazy (` ```sql seed `) i domyślne żądanie (` ```text request ` z treścią `GET /index.php`). Funkcję sprawdzającą zadanie dopisz do `checks-js.js` / `checks-php.js` pod kluczem równym `id` zadania — zwraca `true` albo tekst podpowiedzi.

## Ograniczenia symulatora PHP

Symulator implementuje dużą część PHP 8 (składnię, OOP, wyjątki, ponad 400 funkcji, PDO/mysqli na wbudowanym silniku SQL zgodnym z podstawami MySQL), ale nie jest pełnym PHP: nie obsługuje m.in. przesyłania plików (`$_FILES`), przestrzeni nazw z autoloadingiem, typów wyliczeniowych (`enum`) ani prawdziwej sieci. Do pracy poza kursem polecany jest XAMPP lub `php -S localhost:8000`.
