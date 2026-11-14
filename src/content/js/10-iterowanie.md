---
id: js-iterowanie
title: Iterowanie po tablicach
summary: for…of, forEach, map, filter, reduce, find, some i every.
icon: ListChecks
---
## Klasyczna pętla i for…of

Po tablicy możemy przejść zwykłą pętlą `for` (gdy potrzebujemy indeksu) albo wygodniejszą `for…of`:

```js example="for i for...of"
const miasta = ['Kraków', 'Gdańsk', 'Poznań'];

for (let i = 0; i < miasta.length; i++) {
  console.log(i, miasta[i]);
}

for (const miasto of miasta) {
  console.log('Miasto:', miasto);
}
```

## Metody tablic przyjmujące funkcję

Nowoczesny JavaScript ma metody, którym przekazujemy **funkcję** wywoływaną dla każdego elementu. Najczęściej używamy krótkich funkcji strzałkowych `x => ...` (więcej o nich w lekcji o funkcjach).

| Metoda | Co robi | Zwraca |
|---|---|---|
| `forEach(fn)` | wykonuje `fn` dla każdego elementu | nic (`undefined`) |
| `map(fn)` | przekształca każdy element | **nową tablicę** tej samej długości |
| `filter(fn)` | zostawia elementy, dla których `fn` zwraca `true` | **nową tablicę** (może być krótsza) |
| `reduce(fn, start)` | „zwija” tablicę do jednej wartości | jedną wartość (np. sumę) |
| `find(fn)` | szuka pierwszego pasującego elementu | element lub `undefined` |
| `findIndex(fn)` | jak `find`, ale zwraca indeks | indeks lub `-1` |
| `some(fn)` | czy **choć jeden** element spełnia warunek | `true` / `false` |
| `every(fn)` | czy **wszystkie** elementy spełniają warunek | `true` / `false` |

```js example="map, filter, reduce w akcji"
const ceny = [12, 45, 7, 99, 30];

ceny.forEach((cena, i) => console.log(`Produkt ${i + 1}: ${cena} zł`));

const zVat = ceny.map(c => c * 1.23);
console.log('Z VAT:', zVat.map(c => c.toFixed(2)));

const tanie = ceny.filter(c => c < 40);
console.log('Tanie:', tanie);

const suma = ceny.reduce((acc, c) => acc + c, 0);
console.log('Suma:', suma, 'Średnia:', suma / ceny.length);

console.log('Pierwsza > 40:', ceny.find(c => c > 40));
console.log('Czy jest coś za darmo?', ceny.some(c => c === 0));
console.log('Wszystkie dodatnie?', ceny.every(c => c > 0));
```

## Tablice obiektów

W praktyce najczęściej przetwarzamy listy obiektów, np. dane uczniów:

```js example="Lista uczniów"
const uczniowie = [
  { imie: 'Ania', srednia: 4.8 },
  { imie: 'Bartek', srednia: 3.2 },
  { imie: 'Celina', srednia: 5.1 },
  { imie: 'Darek', srednia: 2.9 },
];

const wyroznieni = uczniowie
  .filter(u => u.srednia >= 4.75)
  .map(u => u.imie);
console.log('Pasek:', wyroznieni);

const najlepszy = [...uczniowie].sort((a, b) => b.srednia - a.srednia)[0];
console.log('Najlepsza średnia:', najlepszy.imie);
console.table(uczniowie);
```

> [!TIP]
> `map` i `filter` **nie zmieniają** oryginalnej tablicy — zwracają nową. Dzięki temu można je łączyć w łańcuchy: `tab.filter(...).map(...)`.

:::task id=js-10-1 title="Statystyki ocen"
Dana jest tablica `oceny`. Używając metod tablic (bez pętli `for`!):

1. utwórz tablicę `pozytywne` zawierającą tylko oceny **większe od 1** (`filter`) i wypisz ją,
2. oblicz **sumę** wszystkich ocen metodą `reduce` i wypisz ją,
3. utwórz tablicę `slownie`, w której każda ocena zamieniona jest na tekst `ocena: X` (`map`), i wypisz ją.

```js starter
const oceny = [5, 3, 1, 6, 4, 1, 2];

```

```js solution
const oceny = [5, 3, 1, 6, 4, 1, 2];
const pozytywne = oceny.filter(o => o > 1);
console.log(pozytywne);
const suma = oceny.reduce((acc, o) => acc + o, 0);
console.log(suma);
const slownie = oceny.map(o => 'ocena: ' + o);
console.log(slownie);
```
hint: oceny.filter(o => o > 1), oceny.reduce((acc, o) => acc + o, 0), oceny.map(o => 'ocena: ' + o).
:::

:::task id=js-10-2 title="Sklep internetowy"
Tablica `produkty` zawiera obiekty `{ nazwa, cena, dostepny }`. Używając łańcucha metod tablic wypisz:

1. nazwy produktów **dostępnych** i tańszych niż 50 zł, połączone przecinkiem i spacją: `Długopis, Zeszyt`,
2. łączną cenę **wszystkich** produktów (`reduce`): `227`,
3. czy **jakikolwiek** produkt kosztuje ponad 100 zł (`some`): `true`.

```js starter
const produkty = [
  { nazwa: 'Długopis', cena: 5, dostepny: true },
  { nazwa: 'Plecak', cena: 149, dostepny: true },
  { nazwa: 'Kalkulator', cena: 45, dostepny: false },
  { nazwa: 'Zeszyt', cena: 28, dostepny: true },
];

```

```js solution
const produkty = [
  { nazwa: 'Długopis', cena: 5, dostepny: true },
  { nazwa: 'Plecak', cena: 149, dostepny: true },
  { nazwa: 'Kalkulator', cena: 45, dostepny: false },
  { nazwa: 'Zeszyt', cena: 28, dostepny: true },
];
console.log(produkty.filter(p => p.dostepny && p.cena < 50).map(p => p.nazwa).join(', '));
console.log(produkty.reduce((s, p) => s + p.cena, 0));
console.log(produkty.some(p => p.cena > 100));
```
hint: produkty.filter(p => p.dostepny && p.cena < 50).map(p => p.nazwa).join(', ')
:::
