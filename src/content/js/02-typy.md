---
id: js-typy
title: Typy danych
summary: number, string, boolean, undefined, null, object — oraz operator typeof.
icon: Shapes
---
## Typy proste i złożone

Każda wartość w JavaScript ma swój **typ**. Typ decyduje o tym, co możemy z wartością zrobić (np. liczby dodajemy, a teksty łączymy).

| Typ | Przykład | Opis |
|---|---|---|
| `number` | `42`, `3.14`, `-7`, `NaN` | liczby całkowite i ułamkowe (jeden wspólny typ) |
| `string` | `'Ala'`, `"kot"`, `` `tekst` `` | tekst (łańcuch znaków) |
| `boolean` | `true`, `false` | wartość logiczna: prawda / fałsz |
| `undefined` | `undefined` | „brak wartości” — zmienna istnieje, ale nic do niej nie przypisano |
| `null` | `null` | celowo pusta wartość („nic tu nie ma”) |
| `object` | `{ imie: 'Ola' }`, `[1, 2]` | obiekty i tablice — złożone struktury danych |
| `bigint`, `symbol` | `10n`, `Symbol()` | typy specjalne, rzadziej używane |

## Operator typeof

Typ wartości sprawdzimy operatorem `typeof`, który zwraca nazwę typu jako tekst:

```js example="Sprawdzanie typów"
console.log(typeof 42);          // "number"
console.log(typeof 3.5);         // "number"
console.log(typeof 'Hej');       // "string"
console.log(typeof true);        // "boolean"
console.log(typeof undefined);   // "undefined"
console.log(typeof null);        // "object"  ← historyczny błąd JS!
console.log(typeof { a: 1 });    // "object"
console.log(typeof [1, 2, 3]);   // "object" (tablica to też obiekt)
console.log(Array.isArray([1, 2, 3])); // true — tak sprawdzamy tablice
```

> [!WARN]
> `typeof null` zwraca `"object"`. To znany błąd z pierwszej wersji języka, którego nie da się już poprawić. Aby sprawdzić `null`, użyj porównania `wartosc === null`.

## Specjalne wartości liczbowe

- `NaN` (*Not a Number*) — wynik niepoprawnego działania, np. `'abc' * 2`. Co ciekawe, `typeof NaN` to `"number"`.
- `Infinity` — nieskończoność, np. wynik `1 / 0`.
- Liczby ułamkowe mają ograniczoną precyzję: `0.1 + 0.2` daje `0.30000000000000004`.

```js example="Liczby specjalne i konwersje"
console.log('abc' * 2);         // NaN
console.log(1 / 0);             // Infinity
console.log(0.1 + 0.2);         // 0.30000000000000004
console.log(Number('42') + 1);  // 43 — zamiana tekstu na liczbę
console.log(String(42) + 1);    // "421" — zamiana liczby na tekst
console.log(Boolean(0), Boolean('tekst')); // false true
```

## Konwersja typów (koercja)

JavaScript często **sam zamienia typy**, co bywa zaskakujące:

```js
'5' + 2    // "52"  — plus z tekstem skleja teksty
'5' - 2    // 3     — minus zamienia tekst na liczbę
'5' * '2'  // 10
true + 1   // 2
```

Wartości „fałszywe” (*falsy*), które w warunkach zachowują się jak `false`: `false`, `0`, `''` (pusty tekst), `null`, `undefined`, `NaN`. Wszystkie inne wartości są „prawdziwe” (*truthy*) — nawet `'0'` i `[]`!

:::task id=js-02-1 title="Detektyw typów"
W edytorze są przygotowane zmienne. Dla **każdej** z nich wypisz w konsoli jej typ, używając `typeof` (5 linii wyniku). Na koniec w szóstej linii wypisz wynik działania `'7' + 3` — zobacz, co się stanie!

```js starter
const a = 2024;
const b = 'JavaScript';
const c = false;
let d;
const e = { klasa: '3a' };

// wypisz typy zmiennych a, b, c, d, e:

```

```js solution
const a = 2024;
const b = 'JavaScript';
const c = false;
let d;
const e = { klasa: '3a' };

console.log(typeof a);
console.log(typeof b);
console.log(typeof c);
console.log(typeof d);
console.log(typeof e);
console.log('7' + 3);
```
hint: Napisz console.log(typeof a); i analogicznie dla pozostałych zmiennych. '7' + 3 to sklejenie tekstów.
:::

:::task id=js-02-2 title="Konwersja danych z formularza"
Dane z formularzy zawsze trafiają do JavaScriptu jako **teksty**. Zmienne `a` i `b` symulują dwa wpisane pola. Wypisz w konsoli trzy linie:

1. **sumę liczbową** obu wartości (`20`) — zamień teksty na liczby funkcją `Number()`,
2. wynik „naiwnego” dodawania `a + b` (`128`),
3. wartość logiczną pustego tekstu `''` uzyskaną funkcją `Boolean()` (`false`).

```js starter
const a = '12';
const b = '8';

```

```js solution
const a = '12';
const b = '8';
console.log(Number(a) + Number(b));
console.log(a + b);
console.log(Boolean(''));
```
hint: Number('12') zamienia tekst na liczbę 12. Bez konwersji plus skleja teksty.
:::
