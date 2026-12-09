---
id: js-funkcje
title: Funkcje
summary: Deklaracje, wyrażenia funkcyjne, funkcje strzałkowe, parametry i return.
icon: FunctionSquare
---
## Po co nam funkcje?

Funkcja to **nazwany fragment kodu**, który możemy wywoływać wielokrotnie. Dzięki funkcjom nie powtarzamy kodu, a program jest podzielony na czytelne części.

```js
function przywitaj(imie) {        // deklaracja z parametrem imie
  return 'Cześć, ' + imie + '!';   // return zwraca wynik
}

const tekst = przywitaj('Ola');    // wywołanie z argumentem 'Ola'
console.log(tekst);
```

- **parametr** — nazwa w definicji funkcji (`imie`),
- **argument** — konkretna wartość przekazana przy wywołaniu (`'Ola'`),
- **return** — kończy funkcję i zwraca wartość; bez `return` funkcja zwraca `undefined`.

## Trzy sposoby tworzenia funkcji

```js example="Deklaracja, wyrażenie, strzałka"
// 1. deklaracja funkcji — można ją wywołać nawet przed definicją (hoisting)
function poleKwadratu(a) {
  return a * a;
}

// 2. wyrażenie funkcyjne — funkcja zapisana w zmiennej
const poleProstokata = function (a, b) {
  return a * b;
};

// 3. funkcja strzałkowa (arrow function) — krótki zapis
const poleTrojkata = (a, h) => (a * h) / 2;   // niejawny return
const podwoj = x => x * 2;                     // jeden parametr — nawiasy opcjonalne
const losuj = () => Math.floor(Math.random() * 6) + 1;

console.log(poleKwadratu(4), poleProstokata(3, 5), poleTrojkata(6, 4));
console.log(podwoj(21), 'kostka:', losuj());
```

> [!INFO]
> Funkcja strzałkowa z nawiasami klamrowymi wymaga jawnego `return`: `(a, b) => { return a + b; }`. Bez klamer wynik wyrażenia zwracany jest automatycznie.

## Parametry domyślne i reszta parametrów

```js example="Parametry domyślne i ...reszta"
function powitanie(imie = 'Gościu', jezyk = 'pl') {
  return jezyk === 'pl' ? `Witaj, ${imie}` : `Hello, ${imie}`;
}
console.log(powitanie());
console.log(powitanie('Kamil'));
console.log(powitanie('Kamil', 'en'));

function suma(...liczby) {       // dowolna liczba argumentów → tablica
  return liczby.reduce((a, b) => a + b, 0);
}
console.log(suma(1, 2, 3, 4));
```

## Zasięg i czyste funkcje

Zmienne utworzone wewnątrz funkcji są **lokalne** — nie widać ich na zewnątrz. Dobra funkcja:

- robi **jedną rzecz**,
- ma **opisową nazwę** z czasownikiem (`obliczSrednia`, `pokazKomunikat`),
- najlepiej zwraca wynik przez `return`, zamiast zmieniać zmienne globalne.

## Funkcje jako wartości

W JS funkcję można przekazać jako argument do innej funkcji (tzw. *callback*) — tak działają `map`, `filter` czy `addEventListener`:

```js example="Funkcja jako argument"
function wykonajDwaRazy(akcja) {
  akcja();
  akcja();
}
wykonajDwaRazy(() => console.log('Hop!'));

const operacje = { dodaj: (a, b) => a + b, pomnoz: (a, b) => a * b };
console.log(operacje.dodaj(2, 3), operacje.pomnoz(2, 3));
```

:::task id=js-11-1 title="Funkcja maksimum"
Napisz funkcję `max3(a, b, c)`, która **zwraca** (`return`) największą z trzech liczb. **Nie używaj** `Math.max` — użyj instrukcji warunkowych. Wywołanie przykładowe jest już w kodzie.

```js starter
function max3(a, b, c) {

}

console.log(max3(4, 9, 2));
```

```js solution
function max3(a, b, c) {
  let wynik = a;
  if (b > wynik) wynik = b;
  if (c > wynik) wynik = c;
  return wynik;
}

console.log(max3(4, 9, 2));
```
hint: Załóż, że największa jest a, a potem porównaj ją z b i c. Pamiętaj o return!
:::

:::task id=js-11-2 title="Przelicznik temperatur"
Napisz **funkcję strzałkową** `naFahrenheita`, która przyjmuje temperaturę w °C i zwraca ją w °F według wzoru `F = C * 9 / 5 + 32`. Następnie wypisz wynik dla `100` (powinno być `212`).

```js starter
// const naFahrenheita = ...

```

```js solution
const naFahrenheita = (c) => c * 9 / 5 + 32;
console.log(naFahrenheita(100));
```
hint: const naFahrenheita = c => c * 9 / 5 + 32;
:::
