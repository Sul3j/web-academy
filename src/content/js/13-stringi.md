---
id: js-stringi
title: Ciągi znaków
summary: Template literals, długość tekstu, wycinanie, wyszukiwanie i zamiana.
icon: Type
---
## Trzy rodzaje cudzysłowów

```js
const a = 'apostrofy';
const b = "cudzysłowy";
const c = `backticki — template literal`;
```

**Template literals** (odwrócone apostrofy `` ` ``) pozwalają wstawiać wartości przez `${...}` i pisać tekst w wielu liniach:

```js example="Template literals"
const imie = 'Marta';
const wiek = 17;
console.log('Mam na imię ' + imie + ' i mam ' + wiek + ' lat.'); // klasycznie
console.log(`Mam na imię ${imie} i mam ${wiek} lat.`);          // nowocześnie
console.log(`Za rok będę mieć ${wiek + 1} lat.`);               // dowolne wyrażenie

const wiersz = `Linia pierwsza
Linia druga`;
console.log(wiersz);
```

## Długość i dostęp do znaków

```js
const s = 'JavaScript';
s.length      // 10
s[0]          // 'J'
s.at(-1)      // 't' — ostatni znak
```

> [!INFO]
> Teksty w JS są **niezmienne** (immutable). Metody takie jak `toUpperCase()` nie zmieniają oryginału — zwracają nowy tekst.

## Najważniejsze metody

| Metoda | Przykład | Wynik |
|---|---|---|
| `toUpperCase()` / `toLowerCase()` | `'Ala'.toUpperCase()` | `'ALA'` |
| `trim()` | `'  hej  '.trim()` | `'hej'` |
| `includes(x)` | `'kotek'.includes('kot')` | `true` |
| `startsWith(x)` / `endsWith(x)` | `'plik.pdf'.endsWith('.pdf')` | `true` |
| `indexOf(x)` | `'banan'.indexOf('n')` | `2` |
| `slice(od, do)` | `'Warszawa'.slice(0, 4)` | `'Wars'` |
| `replace(a, b)` / `replaceAll(a, b)` | `'a-b-c'.replaceAll('-', '+')` | `'a+b+c'` |
| `split(sep)` | `'a,b,c'.split(',')` | `['a', 'b', 'c']` |
| `repeat(n)` | `'ha'.repeat(3)` | `'hahaha'` |
| `padStart(n, z)` | `'7'.padStart(3, '0')` | `'007'` |

```js example="Metody w praktyce"
const email = '  Jan.Kowalski@Szkola.PL  ';
const czysty = email.trim().toLowerCase();
console.log(czysty);
console.log('Domena:', czysty.slice(czysty.indexOf('@') + 1));
console.log('Login:', czysty.split('@')[0]);
console.log('Czy szkolny?', czysty.endsWith('szkola.pl'));

const zdanie = 'Ala ma kota, a kot ma Alę';
console.log('Liczba słów:', zdanie.split(' ').length);
console.log(zdanie.replaceAll('kot', 'pies'));
console.log('Odwrócone:', [...'kajak'].reverse().join(''));
console.log('Numer:', String(5).padStart(3, '0'));
```

## Porównywanie tekstów

Teksty porównujemy `===`. Pamiętaj o wielkości liter — `'Ala' === 'ala'` to `false`. Często przed porównaniem zamieniamy oba teksty na małe litery.

:::task id=js-12-1 title="Inicjały i login"
Dane są zmienne `imie` i `nazwisko`. Wypisz w konsoli:

1. inicjały z kropkami, np. `J.K.` (użyj indeksu `[0]` lub `charAt`),
2. login utworzony z pierwszych 3 liter imienia i całego nazwiska, zapisany **małymi literami**, np. `jankowalski`,
3. tekst powitania za pomocą **template literal**: `Witaj, Jan Kowalski!`

Sprawdzarka przetestuje kod również dla innych imion.

```js starter
const imie = 'Janina';
const nazwisko = 'Kowalska';

```

```js solution
const imie = 'Janina';
const nazwisko = 'Kowalska';
console.log(`${imie[0]}.${nazwisko[0]}.`);
console.log((imie.slice(0, 3) + nazwisko).toLowerCase());
console.log(`Witaj, ${imie} ${nazwisko}!`);
```
hint: imie[0] to pierwsza litera, imie.slice(0, 3) to trzy pierwsze, toLowerCase() zamienia na małe litery.
:::

## Znaki specjalne i polskie litery

W tekstach możemy używać sekwencji ucieczki: `\n` (nowa linia), `\t` (tabulator), `\'` i `\"` (cudzysłowy), `\\` (ukośnik). Przy porównywaniu i sortowaniu tekstów z polskimi znakami używaj `localeCompare` — zwykłe `<` porównuje kody znaków i umieszcza „ż” za „z”, ale „Ł” przed „a”:

```js example="Sortowanie po polsku"
const imiona = ['Łukasz', 'Adam', 'Żaneta', 'Zenon', 'ćma'];
console.log([...imiona].sort());                                  // kolejność kodów znaków
console.log([...imiona].sort((a, b) => a.localeCompare(b, 'pl'))); // alfabetycznie po polsku
console.log('Linia 1\nLinia 2\tz tabulatorem');
```

:::task id=js-12-2 title="Palindromy"
Palindrom czyta się tak samo od przodu i od tyłu (np. *kajak*, *Kobyła ma mały bok*). Napisz funkcję `czyPalindrom(tekst)`, która zwraca `true` lub `false`, **ignorując wielkość liter i spacje**.

```js starter
function czyPalindrom(tekst) {

}

console.log(czyPalindrom('Kobyła ma mały bok'));
```

```js solution
function czyPalindrom(tekst) {
  const czysty = tekst.toLowerCase().replaceAll(' ', '');
  return czysty === [...czysty].reverse().join('');
}

console.log(czyPalindrom('Kobyła ma mały bok'));
```
hint: Usuń spacje (replaceAll(' ', '')), zmień na małe litery i porównaj z odwróconym tekstem: [...s].reverse().join('').
:::
