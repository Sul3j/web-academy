---
id: js-petle
title: Pętle for, while, do…while
summary: Powtarzanie kodu — pętle licznikowe i warunkowe, break i continue.
icon: Repeat
---
## Pętla for

Pętla `for` służy do powtórzenia kodu **określoną liczbę razy**. Składa się z trzech części:

```js
for (inicjalizacja; warunek; krok) {
  // ciało pętli
}
```

1. **inicjalizacja** — wykonuje się raz, na początku (`let i = 0`),
2. **warunek** — sprawdzany przed każdym obiegiem; gdy jest fałszywy, pętla się kończy (`i < 5`),
3. **krok** — wykonuje się po każdym obiegu (`i++`).

```js example="Liczenie i tabliczka mnożenia"
for (let i = 1; i <= 5; i++) {
  console.log('Obieg numer', i);
}

// co drugi element, w dół
for (let i = 10; i > 0; i -= 2) {
  console.log(i);
}

// pętla zagnieżdżona — tabliczka mnożenia 3x3
for (let w = 1; w <= 3; w++) {
  let linia = '';
  for (let k = 1; k <= 3; k++) {
    linia += (w * k) + '\t';
  }
  console.log(linia);
}
```

## Pętla while

`while` powtarza kod, **dopóki warunek jest prawdziwy**. Używamy jej, gdy nie wiemy z góry, ile będzie powtórzeń:

```js example="while — ile lat do miliona?"
let kapital = 1000;
let lata = 0;
while (kapital < 2000) {
  kapital = kapital * 1.07;  // 7% rocznie
  lata++;
}
console.log(`Kapitał podwoi się po ${lata} latach: ${kapital.toFixed(2)} zł`);
```

## Pętla do…while

`do … while` sprawdza warunek **na końcu**, więc ciało wykona się **co najmniej raz**:

```js example="do...while wykona się choć raz"
let i = 100;
do {
  console.log('Wykonano dla i =', i);
  i++;
} while (i < 3);
```

## break i continue

- `break` — natychmiast **przerywa** pętlę,
- `continue` — **pomija** resztę bieżącego obiegu i przechodzi do następnego.

```js example="break i continue"
for (let i = 1; i <= 10; i++) {
  if (i % 3 === 0) continue;   // pomiń wielokrotności 3
  if (i > 8) break;            // zakończ po 8
  console.log(i);
}
```

> [!WARN]
> Uważaj na **pętlę nieskończoną** — gdy warunek nigdy nie stanie się fałszywy (np. zapomnisz `i++`). W tej aplikacji jest zabezpieczenie, które przerwie taki kod po ok. 2,5 sekundy, ale w prawdziwej przeglądarce karta może się zawiesić.

:::task id=js-09-1 title="Suma liczb"
Za pomocą pętli **for** oblicz sumę wszystkich liczb całkowitych od 1 do 100 i wypisz wynik w konsoli (`5050`).

```js starter
let suma = 0;

console.log(suma);
```

```js solution
let suma = 0;
for (let i = 1; i <= 100; i++) {
  suma += i;
}
console.log(suma);
```
hint: W pętli for (let i = 1; i <= 100; i++) dodawaj i do zmiennej suma.
:::

:::task id=js-09-2 title="FizzBuzz"
Klasyczne zadanie rekrutacyjne! Wypisz liczby od **1 do 15**, każdą w osobnej linii, ale:

- zamiast liczb podzielnych przez 3 wypisz `Fizz`,
- zamiast liczb podzielnych przez 5 wypisz `Buzz`,
- zamiast liczb podzielnych przez 3 i 5 wypisz `FizzBuzz`.

```js starter
// Twój kod:

```

```js solution
for (let i = 1; i <= 15; i++) {
  if (i % 15 === 0) console.log('FizzBuzz');
  else if (i % 3 === 0) console.log('Fizz');
  else if (i % 5 === 0) console.log('Buzz');
  else console.log(i);
}
```
hint: Najpierw sprawdź podzielność przez 15 (czyli przez 3 i 5), dopiero potem przez 3 i przez 5.
:::
