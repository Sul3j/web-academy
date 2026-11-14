---
id: js-zdarzenia
title: Obsługa zdarzeń
summary: addEventListener — kliknięcia, klawiatura, formularze, obiekt event i delegacja.
icon: MousePointerClick
---
## Zdarzenia

**Zdarzenie** (*event*) to sygnał, że coś się stało: użytkownik kliknął, nacisnął klawisz, wpisał tekst, wysłał formularz. Do elementu podpinamy **funkcję nasłuchującą**:

```js
element.addEventListener('nazwaZdarzenia', funkcja);
```

| Zdarzenie | Kiedy zachodzi |
|---|---|
| `click`, `dblclick` | kliknięcie / dwuklik |
| `mouseover`, `mouseout` | najechanie / zjechanie kursorem |
| `input` | każda zmiana treści pola (na bieżąco) |
| `change` | zmiana wartości po opuszczeniu pola (np. select, checkbox) |
| `submit` | wysłanie formularza |
| `keydown`, `keyup` | naciśnięcie / puszczenie klawisza |
| `focus`, `blur` | wejście do pola / wyjście z pola |
| `DOMContentLoaded` | dokument HTML został wczytany |

```js example="Licznik kliknięć" preview
const przycisk = document.querySelector('#klik');
const wynik = document.querySelector('#wynik');
let licznik = 0;

przycisk.addEventListener('click', () => {
  licznik++;
  wynik.textContent = `Kliknięto ${licznik} razy`;
  console.log('click!', licznik);
});

przycisk.addEventListener('mouseover', () => przycisk.style.background = '#fde68a');
przycisk.addEventListener('mouseout', () => przycisk.style.background = '');
```
```html setup
<button id="klik">Kliknij mnie</button>
<p id="wynik">Jeszcze nie kliknięto.</p>
```

## Obiekt event

Funkcja obsługi otrzymuje obiekt zdarzenia z dodatkowymi informacjami:

- `e.target` — element, na którym zaszło zdarzenie,
- `e.key` — naciśnięty klawisz (dla zdarzeń klawiatury),
- `e.preventDefault()` — blokuje domyślne działanie (np. przeładowanie strony przy wysłaniu formularza).

```js example="Formularz i klawiatura" preview
const form = document.querySelector('form');
const pole = document.querySelector('#imie');
const podglad = document.querySelector('#podglad');

pole.addEventListener('input', (e) => {
  podglad.textContent = 'Piszesz: ' + e.target.value;
});

pole.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') pole.value = '';
});

form.addEventListener('submit', (e) => {
  e.preventDefault();               // nie przeładowuj strony
  if (pole.value.trim() === '') {
    console.warn('Pole jest puste!');
    return;
  }
  console.log('Wysłano formularz z imieniem:', pole.value);
});
```
```html setup
<form>
  <input id="imie" placeholder="Wpisz imię (Esc czyści)">
  <button>Wyślij</button>
</form>
<p id="podglad"></p>
```

## Delegacja zdarzeń

Zamiast dodawać nasłuchiwacz do każdego elementu listy, podpinamy **jeden** do rodzica i sprawdzamy `e.target`. Działa to także dla elementów dodanych później:

```js example="Delegacja na liście zadań" preview
const lista = document.querySelector('#zadania');
lista.addEventListener('click', (e) => {
  if (e.target.tagName === 'LI') {
    e.target.classList.toggle('zrobione');
    console.log('Przełączono:', e.target.textContent);
  }
});
```
```html setup
<style>.zrobione { text-decoration: line-through; color: #94a3b8; } li { cursor: pointer; }</style>
<p>Kliknij zadanie, aby je odhaczyć:</p>
<ul id="zadania"><li>Nauczyć się zdarzeń</li><li>Zrobić projekt</li><li>Odpocząć</li></ul>
```

> [!TIP]
> Nie pisz `addEventListener('click', funkcja())` z nawiasami — wtedy funkcja wykona się od razu! Przekazujemy **samą funkcję**: `addEventListener('click', funkcja)`.

:::task id=js-15-1 title="Przełącznik motywu"
Na stronie jest przycisk `#motyw`. Napisz obsługę zdarzenia `click`, która:

1. przełącza (toggle) klasę `ciemny` na elemencie `body`,
2. zmienia tekst przycisku: gdy motyw jest ciemny — `Tryb jasny`, w przeciwnym razie — `Tryb ciemny`.

Sprawdzarka sama kliknie przycisk dwa razy.

```js starter
const btn = document.querySelector('#motyw');

```

```html setup
<style>
  body { transition: .2s; }
  body.ciemny { background: #0f172a; color: #e2e8f0; }
</style>
<h2>Przełącznik motywu</h2>
<button id="motyw">Tryb ciemny</button>
```

```js solution
const btn = document.querySelector('#motyw');
btn.addEventListener('click', () => {
  document.body.classList.toggle('ciemny');
  const ciemny = document.body.classList.contains('ciemny');
  btn.textContent = ciemny ? 'Tryb jasny' : 'Tryb ciemny';
});
```
hint: document.body.classList.toggle('ciemny'), a potem classList.contains('ciemny') powie, który tekst ustawić.
:::

:::task id=js-15-2 title="Licznik znaków"
Pod polem `#wiadomosc` jest akapit `#licznik`. Za pomocą zdarzenia `input` aktualizuj na bieżąco jego treść w formacie `12 / 100` (liczba wpisanych znaków / 100). Gdy znaków jest **więcej niż 100**, dodaj do `#licznik` klasę `za-dlugo` (a gdy znów jest ich mniej — usuń ją).

```js starter
const pole = document.querySelector('#wiadomosc');
const licznik = document.querySelector('#licznik');

```

```html setup
<style>.za-dlugo { color: #dc2626; font-weight: 700; }</style>
<textarea id="wiadomosc" rows="4" cols="40" placeholder="Napisz wiadomość..."></textarea>
<p id="licznik">0 / 100</p>
```

```js solution
const pole = document.querySelector('#wiadomosc');
const licznik = document.querySelector('#licznik');
pole.addEventListener('input', () => {
  const n = pole.value.length;
  licznik.textContent = `${n} / 100`;
  if (n > 100) licznik.classList.add('za-dlugo');
  else licznik.classList.remove('za-dlugo');
});
```
hint: W funkcji obsługi odczytaj pole.value.length. Możesz też użyć classList.toggle('za-dlugo', n > 100).
:::
