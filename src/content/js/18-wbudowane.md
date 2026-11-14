---
id: js-wbudowane
title: Funkcje i obiekty wbudowane
summary: Math, Date, parseInt, parseFloat, Number, toFixed, isNaN i JSON.
icon: Wrench
---
## Obiekt Math

| Funkcja | Działanie | Przykład |
|---|---|---|
| `Math.round(x)` | zaokrąglenie do najbliższej całkowitej | `Math.round(4.5)` → `5` |
| `Math.floor(x)` | zaokrąglenie w dół | `Math.floor(4.9)` → `4` |
| `Math.ceil(x)` | zaokrąglenie w górę | `Math.ceil(4.1)` → `5` |
| `Math.abs(x)` | wartość bezwzględna | `Math.abs(-7)` → `7` |
| `Math.sqrt(x)`, `Math.pow(a, b)` | pierwiastek, potęga | `Math.sqrt(16)` → `4` |
| `Math.min(...)`, `Math.max(...)` | najmniejsza / największa wartość | `Math.max(3, 9, 1)` → `9` |
| `Math.random()` | losowa liczba z przedziału [0, 1) | |
| `Math.PI` | liczba π | `3.14159...` |

**Losowa liczba całkowita z zakresu od `min` do `max`:**

```js
Math.floor(Math.random() * (max - min + 1)) + min
```

```js example="Matematyka i losowanie"
console.log(Math.round(2.49), Math.round(2.5), Math.floor(-2.5), Math.ceil(2.01));
console.log('Pole koła r=3:', (Math.PI * 3 ** 2).toFixed(2));
console.log('Przeciwprostokątna 3,4:', Math.hypot(3, 4));

const kostka = () => Math.floor(Math.random() * 6) + 1;
console.log('Rzuty kostką:', kostka(), kostka(), kostka());

const lotto = [];
while (lotto.length < 6) {
  const n = Math.floor(Math.random() * 49) + 1;
  if (!lotto.includes(n)) lotto.push(n);
}
console.log('Lotto:', lotto.sort((a, b) => a - b).join(', '));
```

## Konwersja liczb

| Funkcja | Działanie |
|---|---|
| `parseInt('42px')` | odczytuje liczbę całkowitą z początku tekstu → `42` |
| `parseFloat('3.75 zł')` | odczytuje liczbę zmiennoprzecinkową → `3.75` |
| `Number('12.5')` | zamienia **cały** tekst na liczbę; `'12a'` → `NaN` |
| `isNaN(x)`, `Number.isInteger(x)` | sprawdzenie, czy wartość nie jest liczbą / czy jest całkowita |
| `x.toFixed(2)` | tekst z 2 miejscami po przecinku |
| `x.toString(2)` | zapis w innym systemie liczbowym (tu binarnym) |

```js example="Konwersje"
console.log(parseInt('42px'), parseInt('px42'), parseFloat('3.75 zł'));
console.log(Number('12.5'), Number('12a'), Number(''), Number(true));
console.log(isNaN('abc'), Number.isInteger(5.0), Number.isInteger(5.1));
console.log((1234.5678).toFixed(2), (255).toString(2), (255).toString(16));
console.log((1234567.891).toLocaleString('pl-PL'));
```

## Obiekt Date

```js example="Daty"
const teraz = new Date();
console.log('Teraz:', teraz.toLocaleString('pl-PL'));
console.log('Rok:', teraz.getFullYear(), 'Miesiąc (0-11!):', teraz.getMonth());
console.log('Dzień tygodnia (0=niedziela):', teraz.getDay());

const wakacje = new Date(teraz.getFullYear(), 5, 27); // 27 czerwca (miesiąc 5!)
const dni = Math.ceil((wakacje - teraz) / (1000 * 60 * 60 * 24));
console.log(dni > 0 ? `Do wakacji zostało ${dni} dni` : 'Wakacje już były!');
```

> [!WARN]
> W `Date` miesiące numerowane są **od 0** (styczeń = 0, grudzień = 11), a dni miesiąca od 1.

## JSON

`JSON.stringify(obiekt)` zamienia obiekt na tekst, a `JSON.parse(tekst)` — tekst z powrotem w obiekt. Przyda się przy `localStorage` i `fetch`.

```js
const tekst = JSON.stringify({ imie: 'Ola', oceny: [5, 4] }); // '{"imie":"Ola","oceny":[5,4]}'
const obiekt = JSON.parse(tekst);
```

:::task id=js-16-1 title="Rachunek w restauracji"
Kwota rachunku zapisana jest jako tekst `rachunek = '157.40 zł'`. Napisz kod, który:

1. zamieni rachunek na liczbę za pomocą `parseFloat`,
2. obliczy napiwek 15% i wypisze go z dokładnością do 2 miejsc po przecinku (`toFixed`), np. `Napiwek: 23.61`,
3. obliczy kwotę do zapłaty (rachunek + napiwek), **zaokrągli ją w górę** do pełnych złotych (`Math.ceil`) i wypisze: `Do zapłaty: 182`.

```js starter
const rachunek = '157.40 zł';

```

```js solution
const rachunek = '157.40 zł';
const kwota = parseFloat(rachunek);
const napiwek = kwota * 0.15;
console.log('Napiwek: ' + napiwek.toFixed(2));
console.log('Do zapłaty: ' + Math.ceil(kwota + napiwek));
```
hint: parseFloat('157.40 zł') zwraca 157.4. Napiwek: kwota * 0.15. Math.ceil zaokrągla w górę.
:::

## Formatowanie po polsku — Intl

Obiekt `Intl` formatuje liczby, waluty i daty zgodnie z lokalnymi zwyczajami:

```js example="Intl — waluty i daty"
const zl = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' });
console.log(zl.format(1234.5));
console.log(new Intl.NumberFormat('pl-PL', { style: 'percent' }).format(0.23));
const data = new Date(2024, 8, 1);
console.log(data.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
```

:::task id=js-16-2 title="Generator haseł"
Napisz funkcję `losujHaslo(dlugosc)`, która zwraca losowe hasło o podanej długości, złożone wyłącznie ze znaków z tekstu `znaki` (małe i wielkie litery oraz cyfry). Użyj `Math.random()` i `Math.floor()`, aby wylosować indeks znaku.

```js starter
const znaki = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function losujHaslo(dlugosc) {

}

console.log(losujHaslo(12));
```

```js solution
const znaki = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function losujHaslo(dlugosc) {
  let haslo = '';
  for (let i = 0; i < dlugosc; i++) {
    haslo += znaki[Math.floor(Math.random() * znaki.length)];
  }
  return haslo;
}

console.log(losujHaslo(12));
```
hint: Indeks losowego znaku: Math.floor(Math.random() * znaki.length). Doklejaj znaki w pętli for.
:::
