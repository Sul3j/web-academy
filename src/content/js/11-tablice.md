---
id: js-tablice
title: Tablice
summary: Tworzenie tablic, indeksy, długość, dodawanie i usuwanie elementów.
icon: Rows3
---
## Czym jest tablica?

Tablica (`Array`) to **uporządkowana lista wartości** zapisana pod jedną nazwą. Elementy numerowane są **od zera** — pierwszy element ma indeks `0`.

```js
const owoce = ['jabłko', 'banan', 'gruszka'];
//  indeks:      0         1         2
console.log(owoce[0]);       // 'jabłko'
console.log(owoce.length);   // 3 — liczba elementów
console.log(owoce[owoce.length - 1]); // ostatni element: 'gruszka'
```

Tablica może przechowywać dowolne typy, także inne tablice (tablice wielowymiarowe):

```js
const mieszana = [1, 'dwa', true, null, [5, 6]];
const plansza = [
  ['X', 'O', 'X'],
  ['O', 'X', 'O'],
];
console.log(plansza[1][2]); // 'O' — wiersz 1, kolumna 2
```

## Modyfikacja tablicy

| Metoda | Działanie | Zwraca |
|---|---|---|
| `push(x)` | dodaje element **na koniec** | nową długość |
| `pop()` | usuwa **ostatni** element | usunięty element |
| `unshift(x)` | dodaje element **na początek** | nową długość |
| `shift()` | usuwa **pierwszy** element | usunięty element |
| `splice(i, n)` | usuwa `n` elementów od indeksu `i` | tablicę usuniętych |
| `indexOf(x)` | szuka elementu | indeks albo `-1` |
| `includes(x)` | czy element istnieje | `true` / `false` |
| `slice(a, b)` | kopia fragmentu (bez zmiany oryginału) | nową tablicę |
| `join(sep)` | łączy elementy w tekst | string |

```js example="Operacje na liście zakupów"
const zakupy = ['mleko', 'chleb'];
zakupy.push('masło');           // na koniec
zakupy.unshift('jajka');        // na początek
console.log(zakupy);

zakupy[1] = 'mleko bez laktozy'; // zmiana elementu po indeksie
const usuniety = zakupy.pop();   // usuń ostatni
console.log('Usunięto:', usuniety);

console.log('Ile pozycji:', zakupy.length);
console.log('Czy jest chleb?', zakupy.includes('chleb'));
console.log('Indeks chleba:', zakupy.indexOf('chleb'));
console.log('Lista:', zakupy.join(', '));

zakupy.splice(0, 1);             // usuń 1 element od indeksu 0
console.log(zakupy);
```

> [!WARN]
> Odwołanie do nieistniejącego indeksu nie powoduje błędu — zwraca `undefined`. `owoce[10]` w tablicy trzyelementowej to po prostu `undefined`.

## Tablice a const

Tablicę zwykle deklarujemy przez `const`. Możemy zmieniać jej zawartość (`push`, `pop`), ale nie możemy przypisać do zmiennej zupełnie nowej tablicy.

## Przydatne operacje

```js example="Sortowanie i odwracanie"
const liczby = [40, 1, 5, 200];
console.log([...liczby].sort());              // [1, 200, 40, 5] — sortuje jak teksty!
console.log([...liczby].sort((a, b) => a - b)); // [1, 5, 40, 200] — poprawnie
console.log(liczby.reverse());
console.log(Math.max(...liczby));             // 200 — największa wartość
const imiona = 'Ala,Ola,Ela'.split(',');      // tekst → tablica
console.log(imiona);
```

:::task id=js-08-1 title="Kolejka do sklepiku"
Masz tablicę `kolejka`. Wykonaj kolejno operacje:

1. dodaj na **koniec** osobę `'Zosia'`,
2. dodaj na **początek** osobę `'Dyrektor'`,
3. obsłuż (usuń) **pierwszą** osobę w kolejce i wypisz `Obsłużono: Dyrektor`,
4. wypisz liczbę osób w kolejce (powinno być `4`),
5. wypisz całą kolejkę jako tekst rozdzielony przecinkami i spacją: `Adam, Basia, Czarek, Zosia`.

```js starter
const kolejka = ['Adam', 'Basia', 'Czarek'];

```

```js solution
const kolejka = ['Adam', 'Basia', 'Czarek'];
kolejka.push('Zosia');
kolejka.unshift('Dyrektor');
const obsluzony = kolejka.shift();
console.log('Obsłużono: ' + obsluzony);
console.log(kolejka.length);
console.log(kolejka.join(', '));
```
hint: push dodaje na koniec, unshift na początek, shift usuwa i zwraca pierwszy element, join(', ') łączy w tekst.
:::

## Kopiowanie tablic

Tablica w zmiennej to **odwołanie** (referencja). Przypisanie `const b = a` nie tworzy kopii — obie nazwy wskazują tę samą tablicę! Kopię tworzymy operatorem rozproszenia `[...a]` albo `a.slice()`:

```js example="Referencja a kopia"
const a = [1, 2, 3];
const b = a;          // ta sama tablica
const c = [...a];     // kopia
b.push(4);
console.log('a:', a); // [1, 2, 3, 4] — zmieniła się!
console.log('c:', c); // [1, 2, 3]
console.log(a === b, a === c);
const polaczona = [...a, ...c, 99];
console.log(polaczona);
```

:::task id=js-08-2 title="Analiza wyników"
Dana jest tablica `wyniki`. Wypisz w konsoli kolejno (5 linii):

1. pierwszy element,
2. ostatni element (użyj `length`, nie wpisuj indeksu na sztywno),
3. czy tablica zawiera liczbę `9` (`true`/`false`),
4. **kopię** tablicy posortowaną rosnąco, połączoną przecinkami: `1,3,4,7,9`,
5. oryginalną tablicę połączoną przecinkami — **ma pozostać niezmieniona**: `3,7,1,9,4`.

```js starter
const wyniki = [3, 7, 1, 9, 4];

```

```js solution
const wyniki = [3, 7, 1, 9, 4];
console.log(wyniki[0]);
console.log(wyniki[wyniki.length - 1]);
console.log(wyniki.includes(9));
console.log([...wyniki].sort((a, b) => a - b).join(','));
console.log(wyniki.join(','));
```
hint: sort() zmienia oryginał — posortuj kopię: [...wyniki].sort((a, b) => a - b).
:::
