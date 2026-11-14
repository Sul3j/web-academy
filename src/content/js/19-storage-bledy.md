---
id: js-zaawansowane
title: localStorage i obsługa błędów
summary: Trwałe zapisywanie danych w przeglądarce, JSON, sessionStorage oraz try…catch, throw i własne błędy.
icon: Database
---
## Pamięć przeglądarki — Web Storage

Przeglądarka udostępnia stronom dwa proste „schowki” typu klucz → wartość:

| | `localStorage` | `sessionStorage` |
|---|---|---|
| jak długo? | **na stałe** (do ręcznego usunięcia) | do zamknięcia karty |
| widoczność | wszystkie karty tej samej strony | tylko bieżąca karta |
| pojemność | ok. 5 MB | ok. 5 MB |

Obie mają te same metody:

```js
localStorage.setItem('klucz', 'wartość');   // zapis
localStorage.getItem('klucz');              // odczyt (null, gdy brak)
localStorage.removeItem('klucz');           // usunięcie jednego klucza
localStorage.clear();                       // usunięcie wszystkiego
localStorage.length;                        // liczba kluczy
```

> [!INFO]
> Ta aplikacja też korzysta z `localStorage` — zapisuje w nim Twoje postępy i kod zadań! Edytory mają jednak osobny, bezpieczny „schowek”, więc eksperymentując, nie zepsujesz postępów.

```js example="Licznik uruchomień" preview
const ile = Number(localStorage.getItem('uruchomienia') || 0) + 1;
localStorage.setItem('uruchomienia', ile);
document.querySelector('#info').textContent = `Uruchomiłeś ten przykład ${ile} razy.`;
console.log('Zapisana wartość:', localStorage.getItem('uruchomienia'));
console.log('Typ odczytanej wartości:', typeof localStorage.getItem('uruchomienia'));
```
```html setup
<h3 id="info"></h3><p>Uruchom przykład kilka razy — licznik przetrwa nawet odświeżenie strony.</p>
```

## Zapisywanie obiektów i tablic — JSON

`localStorage` przechowuje **wyłącznie teksty**. Liczba `5` zostanie zapisana jako `'5'`, a obiekt jako bezużyteczne `'[object Object]'`. Dlatego obiekty i tablice zamieniamy na JSON:

```js example="Notatki w localStorage" preview
const pole = document.querySelector('#tekst');
const lista = document.querySelector('#lista');
let notatki = JSON.parse(localStorage.getItem('notatki') || '[]');

function rysuj() {
  lista.innerHTML = '';
  notatki.forEach((n, i) => {
    const li = document.createElement('li');
    li.textContent = n;
    li.title = 'Kliknij, aby usunąć';
    li.addEventListener('click', () => {
      notatki.splice(i, 1);
      zapisz();
    });
    lista.appendChild(li);
  });
}
function zapisz() {
  localStorage.setItem('notatki', JSON.stringify(notatki));
  rysuj();
}
document.querySelector('form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (pole.value.trim()) notatki.push(pole.value.trim());
  pole.value = '';
  zapisz();
});
rysuj();
console.log('Wczytane notatki:', notatki);
```
```html setup
<form><input id="tekst" placeholder="Nowa notatka"> <button>Dodaj</button></form>
<ul id="lista" style="cursor:pointer"></ul>
<small>Uruchom przykład ponownie — notatki zostaną.</small>
```

> [!WARN]
> W `localStorage` **nie przechowuj haseł ani danych wrażliwych** — każdy skrypt na stronie (i każdy, kto ma dostęp do komputera) może je odczytać.

## Obsługa błędów — try…catch…finally

Gdy kod może się nie udać (np. niepoprawny JSON, brak elementu, błąd sieci), otaczamy go blokiem `try…catch`. Zamiast przerwać program, przechodzimy do bloku `catch`, a `finally` wykona się **zawsze**:

```js example="try, catch, finally"
const dane = ['{"imie":"Ola"}', '{zepsuty json', '[1, 2, 3]'];

for (const tekst of dane) {
  try {
    const wynik = JSON.parse(tekst);
    console.log('OK:', wynik);
  } catch (blad) {
    console.warn('Nie udało się odczytać:', tekst, '→', blad.message);
  } finally {
    console.log('— sprawdzono kolejny element');
  }
}
console.log('Program działa dalej!');
```

## Rodzaje błędów i własne wyjątki

| Typ błędu | Kiedy powstaje |
|---|---|
| `ReferenceError` | użycie nieistniejącej zmiennej |
| `TypeError` | operacja na złym typie, np. `null.length`, wywołanie czegoś, co nie jest funkcją |
| `SyntaxError` | błąd składni (także w `JSON.parse`) |
| `RangeError` | wartość spoza zakresu, np. `new Array(-1)` |

Własny błąd zgłaszamy instrukcją `throw`. Obiekt błędu ma właściwości `name` i `message`:

```js example="throw i własne klasy błędów"
class BladWalidacji extends Error {
  constructor(pole, wiadomosc) {
    super(wiadomosc);
    this.name = 'BladWalidacji';
    this.pole = pole;
  }
}

function zarejestruj(nick, wiek) {
  if (nick.length < 3) throw new BladWalidacji('nick', 'Nick jest za krótki');
  if (wiek < 13) throw new BladWalidacji('wiek', 'Musisz mieć co najmniej 13 lat');
  return `Zarejestrowano ${nick}`;
}

for (const [nick, wiek] of [['Ola', 15], ['A', 20], ['Kuba', 10]]) {
  try {
    console.log(zarejestruj(nick, wiek));
  } catch (e) {
    if (e instanceof BladWalidacji) console.error(`Pole „${e.pole}”: ${e.message}`);
    else throw e;   // nieznane błędy przekazujemy dalej
  }
}
```

> [!TIP]
> Nie łap błędów „na ślepo” pustym `catch {}` — błąd zniknie, a Ty nie dowiesz się, co poszło nie tak. Zawsze przynajmniej wypisz `console.error`.

:::task id=js-17-1 title="Bezpieczny odczyt ustawień"
Napisz funkcję `wczytajUstawienia()`, która:

1. odczyta z `localStorage` klucz `ustawienia`,
2. spróbuje zamienić go na obiekt za pomocą `JSON.parse` wewnątrz **try…catch**,
3. jeśli klucza nie ma (`null`) **albo** JSON jest uszkodzony — zwróci obiekt domyślny `{ motyw: 'jasny' }`,
4. w przeciwnym razie zwróci odczytany obiekt.

Kod w edytorze zapisuje celowo **uszkodzony** JSON i wypisuje wynik funkcji — powinno pojawić się `jasny`.

```js starter
localStorage.setItem('ustawienia', '{ to nie jest json');

function wczytajUstawienia() {

}

console.log(wczytajUstawienia().motyw);
```

```js solution
localStorage.setItem('ustawienia', '{ to nie jest json');

function wczytajUstawienia() {
  const tekst = localStorage.getItem('ustawienia');
  if (tekst === null) return { motyw: 'jasny' };
  try {
    return JSON.parse(tekst);
  } catch (e) {
    return { motyw: 'jasny' };
  }
}

console.log(wczytajUstawienia().motyw);
```
hint: W bloku try zwróć JSON.parse(tekst), w catch zwróć obiekt domyślny. Najpierw sprawdź, czy tekst nie jest null.
:::

:::task id=js-storage-2 title="Ulubione kolory"
Na stronie jest formularz z polem `#kolor` i lista `#ulubione`. Napisz kod, który:

1. przy starcie wczyta z `localStorage` tablicę z klucza `ulubione` (gdy brak — pusta tablica) i wyświetli każdy kolor jako `<li>` w `#ulubione`,
2. po wysłaniu formularza (`submit`, pamiętaj o `preventDefault`) doda wpisany kolor do tablicy, **zapisze ją** w `localStorage` jako JSON i doda nowy `<li>`.

Sprawdzarka doda kolor, a potem uruchomi Twój kod ponownie — kolor musi zostać wczytany z pamięci.

```js starter
const form = document.querySelector('form');
const pole = document.querySelector('#kolor');
const lista = document.querySelector('#ulubione');

```

```html setup
<form><input id="kolor" placeholder="np. zielony"> <button>Dodaj</button></form>
<ul id="ulubione"></ul>
```

```js solution
const form = document.querySelector('form');
const pole = document.querySelector('#kolor');
const lista = document.querySelector('#ulubione');
const ulubione = JSON.parse(localStorage.getItem('ulubione') || '[]');

function dodajLi(kolor) {
  const li = document.createElement('li');
  li.textContent = kolor;
  lista.appendChild(li);
}
ulubione.forEach(dodajLi);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const kolor = pole.value.trim();
  if (!kolor) return;
  ulubione.push(kolor);
  localStorage.setItem('ulubione', JSON.stringify(ulubione));
  dodajLi(kolor);
  pole.value = '';
});
```
hint: Odczyt: JSON.parse(localStorage.getItem('ulubione') || '[]'). Zapis: localStorage.setItem('ulubione', JSON.stringify(tablica)).
:::
