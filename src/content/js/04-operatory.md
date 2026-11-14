---
id: js-operatory
title: Operatory
summary: Operatory arytmetyczne, przypisania, porównania (== vs ===) i logiczne.
icon: Calculator
---
## Operatory arytmetyczne

| Operator | Znaczenie | Przykład | Wynik |
|---|---|---|---|
| `+` | dodawanie / łączenie tekstów | `5 + 2` | `7` |
| `-` | odejmowanie | `5 - 2` | `3` |
| `*` | mnożenie | `5 * 2` | `10` |
| `/` | dzielenie | `5 / 2` | `2.5` |
| `%` | reszta z dzielenia (modulo) | `5 % 2` | `1` |
| `**` | potęgowanie | `2 ** 3` | `8` |
| `++` / `--` | zwiększ / zmniejsz o 1 | `x++` | |

Operator `%` przydaje się do sprawdzania podzielności: liczba jest parzysta, gdy `n % 2 === 0`.

```js example="Działania matematyczne"
const a = 17, b = 5;
console.log('Suma:', a + b);
console.log('Iloraz:', a / b);
console.log('Dzielenie całkowite:', Math.floor(a / b));
console.log('Reszta:', a % b);
console.log('Potęga:', 2 ** 10);

let x = 5;
x++;            // 6
x *= 2;         // 12  (skrót od x = x * 2)
x -= 2;         // 10
console.log('x =', x);
```

## Operatory porównania

Porównania zwracają wartość logiczną `true` lub `false`.

| Operator | Znaczenie |
|---|---|
| `===` | równe (wartość **i typ**) — używaj tego! |
| `!==` | różne (wartość lub typ) |
| `==` | równe po konwersji typów — unikaj |
| `!=` | różne po konwersji typów |
| `>` `<` `>=` `<=` | większe, mniejsze, większe lub równe, mniejsze lub równe |

```js example="== kontra ==="
console.log(5 === 5);      // true
console.log(5 === '5');    // false — różne typy
console.log(5 == '5');     // true  — == zamienia typy!
console.log(0 == false);   // true  — pułapka
console.log(null == undefined, null === undefined); // true false
console.log('b' > 'a', 10 >= 10);
```

> [!WARN]
> Zawsze używaj `===` i `!==`. Luźne porównanie `==` wykonuje ukryte konwersje typów i prowadzi do trudnych do wykrycia błędów.

## Operatory logiczne

| Operator | Nazwa | Działanie |
|---|---|---|
| `&&` | AND (i) | `true`, gdy **oba** warunki są prawdziwe |
| `\|\|` | OR (lub) | `true`, gdy **co najmniej jeden** warunek jest prawdziwy |
| `!` | NOT (nie) | odwraca wartość logiczną |
| `??` | nullish | zwraca prawą stronę, gdy lewa to `null` lub `undefined` |

```js example="Logika w praktyce"
const wiek = 17;
const maZgode = true;
console.log('Pełnoletni:', wiek >= 18);
console.log('Może wejść:', wiek >= 18 || maZgode);
console.log('Nastolatek:', wiek >= 13 && wiek <= 19);
console.log('Zaprzeczenie:', !maZgode);

const nick = null;
console.log('Wyświetlana nazwa:', nick ?? 'Gość');
```

:::task id=js-04-1 title="Parzysta czy nie?"
Dana jest zmienna `liczba = 37`. Wypisz w konsoli trzy linie:

1. resztę z dzielenia liczby przez 2,
2. wynik porównania (true/false), czy liczba jest **parzysta** — użyj `%` i `===`,
3. wynik porównania, czy liczba jest **większa od 10 i mniejsza od 50** (jedno wyrażenie z `&&`).

```js starter
const liczba = 37;

```

```js solution
const liczba = 37;
console.log(liczba % 2);
console.log(liczba % 2 === 0);
console.log(liczba > 10 && liczba < 50);
```
hint: Parzystość: liczba % 2 === 0. Przedział: liczba > 10 && liczba < 50.
:::

## Kolejność wykonywania działań

Operatory mają **priorytety**, tak jak w matematyce: najpierw `**`, potem `* / %`, potem `+ -`, następnie porównania, a na końcu `&&` i `||`. W razie wątpliwości używaj nawiasów — kod staje się czytelniejszy.

```js example="Priorytety operatorów"
console.log(2 + 3 * 4);        // 14, nie 20
console.log((2 + 3) * 4);      // 20
console.log(2 ** 3 ** 2);      // 512 — potęgowanie łączy się od prawej
console.log(10 - 2 - 3);       // 5  — reszta od lewej
console.log(true || false && false); // true — && ma wyższy priorytet niż ||

let i = 5;
console.log(i++, i);           // 5 6 — postinkrementacja zwraca starą wartość
console.log(++i, i);           // 7 7 — preinkrementacja zwraca nową
```

:::task id=js-04-2 title="Rok przestępny"
Rok jest przestępny, gdy jest podzielny przez 4, ale **nie** przez 100 — chyba że jest podzielny przez 400. Dla zmiennej `rok` wypisz w konsoli **jedną** wartość logiczną (`true` lub `false`), używając jednego wyrażenia z operatorami `%`, `&&` i `||`.

Sprawdzarka przetestuje lata 2024, 1900, 2000 i 2023.

```js starter
const rok = 2024;

```

```js solution
const rok = 2024;
console.log((rok % 4 === 0 && rok % 100 !== 0) || rok % 400 === 0);
```
hint: (rok % 4 === 0 && rok % 100 !== 0) || rok % 400 === 0
:::
