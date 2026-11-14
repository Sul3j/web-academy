---
id: js-window
title: Obiekty window i document
summary: Globalny obiekt window, okna dialogowe, location, timery i właściwości dokumentu.
icon: AppWindow
---
## Obiekt window

`window` to **globalny obiekt przeglądarki** — reprezentuje okno (kartę). Wszystkie globalne zmienne i funkcje są jego właściwościami, dlatego zamiast `window.alert()` piszemy po prostu `alert()`.

| Właściwość / metoda | Opis |
|---|---|
| `window.innerWidth`, `innerHeight` | rozmiar obszaru strony w pikselach |
| `alert(tekst)` | okno z komunikatem |
| `confirm(tekst)` | okno OK/Anuluj — zwraca `true` lub `false` |
| `prompt(tekst, domyślna)` | okno z polem tekstowym — zwraca wpisany tekst lub `null` |
| `setTimeout(fn, ms)` | wykonaj funkcję **raz** po czasie |
| `setInterval(fn, ms)` | wykonuj funkcję **co** określony czas |
| `clearTimeout(id)`, `clearInterval(id)` | anulowanie timera |
| `location` | adres strony (`location.href`, `location.reload()`) |
| `history` | historia (`history.back()`) |
| `navigator` | informacje o przeglądarce (`navigator.language`) |

> [!INFO]
> W tej aplikacji `alert`, `confirm` i `prompt` nie otwierają prawdziwych okien (blokowałyby edytor) — ich treść pojawia się w konsoli na różowym tle, `confirm` zwraca `true`, a `prompt` wartość domyślną.

```js example="Okna dialogowe i informacje o oknie"
alert('To jest komunikat alert');
const zgoda = confirm('Czy chcesz kontynuować?');
console.log('Odpowiedź confirm:', zgoda);
const imie = prompt('Jak masz na imię?', 'Ola');
console.log('Podane imię:', imie);

console.log('Szerokość okna:', window.innerWidth, 'px');
console.log('Język przeglądarki:', navigator.language);
console.log('Typ obiektu window:', typeof window);
```

## Timery — setTimeout i setInterval

```js example="Odliczanie" preview
const ekran = document.querySelector('#licznik');
let sekundy = 5;
ekran.textContent = sekundy;

const id = setInterval(() => {
  sekundy--;
  ekran.textContent = sekundy;
  console.log('Pozostało:', sekundy);
  if (sekundy === 0) {
    clearInterval(id);              // zatrzymanie timera
    ekran.textContent = 'START! 🚀';
  }
}, 1000);

setTimeout(() => console.log('Minęło 2,5 sekundy'), 2500);
console.log('Ten napis pojawi się NAJPIERW — timery działają asynchronicznie');
```
```html setup
<div id="licznik" style="font-size:48px;font-weight:800;text-align:center;margin-top:30px"></div>
```

## Obiekt document

`document` (właściwość `window.document`) reprezentuje wczytaną stronę — to punkt wejścia do DOM.

```js example="Właściwości dokumentu" preview
document.title = 'Nowy tytuł karty';
console.log('Tytuł:', document.title);
console.log('Liczba akapitów:', document.querySelectorAll('p').length);
console.log('Element body:', document.body.tagName);
console.log('Wszystkie linki:', document.links.length);
document.body.style.background = '#fef3c7';
```
```html setup
<p>Akapit 1</p>
<p>Akapit 2 z <a href="#">linkiem</a></p>
```

:::task id=js-14-1 title="Zegar na stronie"
Na stronie jest element `#zegar`. Napisz kod, który:

1. utworzy funkcję `pokazCzas()`, wpisującą do `#zegar` aktualną godzinę w formacie `GG:MM:SS` (użyj `new Date()` i `padStart`, aby liczby miały 2 cyfry),
2. wywoła ją od razu,
3. będzie ją wywoływać **co sekundę** za pomocą `setInterval`.

```js starter
const zegar = document.querySelector('#zegar');

```

```html setup
<div id="zegar" style="font: 700 42px 'JetBrains Mono', monospace; text-align:center; margin-top:40px">--:--:--</div>
```

```js solution
const zegar = document.querySelector('#zegar');

function pokazCzas() {
  const d = new Date();
  const g = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  const s = String(d.getSeconds()).padStart(2, '0');
  zegar.textContent = `${g}:${m}:${s}`;
}
pokazCzas();
setInterval(pokazCzas, 1000);
```
hint: String(d.getHours()).padStart(2, '0') daje dwie cyfry. setInterval(pokazCzas, 1000) uruchamia funkcję co sekundę.
wait: 1300
:::

## Obiekt location i adres strony

`location` opisuje aktualny adres i pozwala go zmienić:

| Właściwość / metoda | Przykład dla `https://szkola.pl/plan?klasa=3a#pon` |
|---|---|
| `location.href` | cały adres |
| `location.hostname` | `szkola.pl` |
| `location.pathname` | `/plan` |
| `location.search` | `?klasa=3a` |
| `location.hash` | `#pon` |
| `location.href = '...'` | przejście na inną stronę |
| `location.reload()` | odświeżenie |

Parametry z adresu wygodnie odczytuje `new URLSearchParams(location.search).get('klasa')`.

```js example="URLSearchParams"
const adres = new URL('https://szkola.pl/plan?klasa=3a&dzien=pon#lekcje');
console.log(adres.hostname, adres.pathname, adres.hash);
const p = new URLSearchParams(adres.search);
console.log('Klasa:', p.get('klasa'), 'Dzień:', p.get('dzien'));
p.set('dzien', 'wt');
console.log('Nowe parametry:', p.toString());
```

:::task id=js-window-2 title="Opóźniony komunikat i stoper"
1. Za pomocą `setTimeout` wpisz po **300 ms** do elementu `#info` tekst `Gotowe!` (na początku element ma tekst `Czekaj…`).
2. Za pomocą `setInterval` co **100 ms** zwiększaj liczbę w `#stoper` o 1. Gdy dojdzie do **5**, zatrzymaj timer (`clearInterval`).

```js starter
const info = document.querySelector('#info');
const stoper = document.querySelector('#stoper');

```

```html setup
<p id="info">Czekaj…</p>
<p>Stoper: <b id="stoper">0</b></p>
```

```js solution
const info = document.querySelector('#info');
const stoper = document.querySelector('#stoper');

setTimeout(() => {
  info.textContent = 'Gotowe!';
}, 300);

let n = 0;
const id = setInterval(() => {
  n++;
  stoper.textContent = n;
  if (n === 5) clearInterval(id);
}, 100);
```
hint: Zapamiętaj identyfikator: const id = setInterval(...). W środku po dojściu do 5 wywołaj clearInterval(id).
:::
