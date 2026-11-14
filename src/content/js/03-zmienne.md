---
id: js-zmienne
title: Zmienne — let, const, var
summary: Deklarowanie zmiennych, nazewnictwo, stałe i zasięg (scope).
icon: Box
---
## Czym jest zmienna?

Zmienna to **nazwane „pudełko” w pamięci**, w którym przechowujemy wartość. W nowoczesnym JavaScript zmienne tworzymy słowami kluczowymi `let` i `const`:

```js
let wiek = 16;          // let — wartość można później zmienić
const imie = 'Kasia';   // const — stała, nie można przypisać nowej wartości
wiek = 17;              // OK
// imie = 'Ola';        // TypeError: Assignment to constant variable.
```

| Słowo | Zmiana wartości | Zasięg | Kiedy używać |
|---|---|---|---|
| `const` | ❌ nie | blokowy `{ }` | domyślnie — gdy wartość się nie zmienia |
| `let` | ✅ tak | blokowy `{ }` | liczniki, wartości zmieniające się w czasie |
| `var` | ✅ tak | funkcyjny | stary styl — **unikaj** w nowym kodzie |

> [!TIP]
> Dobra praktyka: zawsze zaczynaj od `const`. Zmień na `let` dopiero wtedy, gdy naprawdę musisz zmienić wartość.

## Zasady nazywania

- nazwa może zawierać litery, cyfry, `_` i `$`, ale **nie może zaczynać się od cyfry**,
- wielkość liter ma znaczenie: `wynik` i `Wynik` to dwie różne zmienne,
- nie można używać słów zarezerwowanych (`let`, `if`, `class`…),
- w JS stosujemy styl **camelCase**: `liczbaUczniow`, `sredniaOcen`, `czyZalogowany`.

```js example="Deklaracje i zmiana wartości"
let punkty = 10;
console.log('Start:', punkty);
punkty = punkty + 5;
console.log('Po bonusie:', punkty);
punkty += 3;      // skrót od punkty = punkty + 3
console.log('Po kolejnym:', punkty);

const PI = 3.14159;
const promien = 2;
console.log('Pole koła:', PI * promien * promien);

let nieustawiona;
console.log('Zmienna bez wartości:', nieustawiona); // undefined
```

## Zasięg zmiennych (scope)

Zmienne `let` i `const` istnieją tylko wewnątrz **bloku** `{ ... }`, w którym zostały utworzone. `var` „przecieka” poza bloki (ale nie poza funkcje), co bywa źródłem błędów:

```js example="Zasięg blokowy vs var"
if (true) {
  let wBloku = 'widać mnie tylko w bloku';
  var stary = 'var ignoruje bloki';
  console.log(wBloku);
}
console.log(stary);           // działa — var wyciekł z bloku
console.log(typeof wBloku);   // "undefined" — let nie istnieje poza blokiem

const globalna = 'jestem globalna';
function pokaz() {
  const lokalna = 'jestem lokalna';
  console.log(globalna, '|', lokalna); // funkcja widzi zmienne z zewnątrz
}
pokaz();
```

## const z obiektami

`const` blokuje **przypisanie nowej wartości**, ale nie zabrania zmieniać zawartości obiektu lub tablicy:

```js
const lista = [1, 2];
lista.push(3);      // OK — modyfikujemy zawartość
// lista = [];      // błąd — to nowe przypisanie
```

:::task id=js-03-1 title="Kalkulator prostokąta"
1. Utwórz stałe `a` (wartość `8`) i `b` (wartość `5`) — boki prostokąta.
2. Utwórz zmienne `pole` i `obwod` i oblicz w nich pole (`a * b`) oraz obwód (`2 * a + 2 * b`).
3. Wypisz w konsoli: `Pole: 40` oraz `Obwód: 26` (dwie linie).

```js starter
// Twój kod:

```

```js solution
const a = 8;
const b = 5;
const pole = a * b;
const obwod = 2 * a + 2 * b;
console.log('Pole:', pole);
console.log('Obwód:', obwod);
```
hint: console.log('Pole:', pole) wypisze tekst i wartość oddzielone spacją.
:::

:::task id=js-03-2 title="Napraw błąd ze stałą"
Poniższy kod zgłasza błąd `TypeError: Assignment to constant variable`. Popraw **deklarację** zmiennej tak, aby program działał i wypisał `Licznik: 3`.

```js starter
const licznik = 0;
licznik = licznik + 1;
licznik = licznik + 1;
licznik = licznik + 1;
console.log('Licznik:', licznik);
```

```js solution
let licznik = 0;
licznik = licznik + 1;
licznik = licznik + 1;
licznik = licznik + 1;
console.log('Licznik:', licznik);
```
hint: Wartość licznika się zmienia — której instrukcji deklaracji należy wtedy użyć?
:::
