---
id: js-ternary
title: Operator trójargumentowy ?:
summary: Krótki zapis warunku zwracającego wartość — warunek ? wartośćA : wartośćB.
icon: Split
---
## Składnia

Operator warunkowy (trójargumentowy) to skrócona forma `if … else`, która **zwraca wartość**:

```js
warunek ? wartoscGdyPrawda : wartoscGdyFalsz
```

Porównaj dwa zapisy, które robią to samo:

```js
// klasycznie
let status;
if (punkty >= 50) {
  status = 'zdany';
} else {
  status = 'niezdany';
}

// operator trójargumentowy
const status = punkty >= 50 ? 'zdany' : 'niezdany';
```

```js example="Typowe zastosowania"
const wiek = 20;
const komunikat = wiek >= 18 ? 'pełnoletni' : 'niepełnoletni';
console.log(komunikat);

// bezpośrednio w console.log lub w tekście
const sztuk = 1;
console.log(`Masz ${sztuk} ${sztuk === 1 ? 'wiadomość' : 'wiadomości'}`);

// wybór wartości liczbowej
const czyVip = true;
const cena = 100;
const doZaplaty = czyVip ? cena * 0.8 : cena;
console.log('Do zapłaty:', doZaplaty);
```

## Zagnieżdżanie

Operatory można łączyć, ale szybko tracimy czytelność. Formatuj je w kilku liniach:

```js example="Zagnieżdżony operator"
const temp = 28;
const opis =
  temp < 0 ? 'mróz' :
  temp < 15 ? 'zimno' :
  temp < 25 ? 'ciepło' :
  'upał';
console.log(opis);
```

> [!TIP]
> Używaj `?:`, gdy wybierasz **jedną z dwóch wartości**. Jeśli w gałęziach trzeba wykonać kilka instrukcji albo warunków jest dużo — wybierz zwykłe `if` lub `switch`.

## Pokrewne skróty: || i ??

```js
const imie = '';
console.log(imie || 'Anonim');   // 'Anonim' — bo '' jest falsy
console.log(imie ?? 'Anonim');   // ''       — ?? reaguje tylko na null/undefined
```

:::task id=js-07-1 title="Parzysta / nieparzysta"
Dana jest zmienna `n`. Za pomocą **operatora trójargumentowego** utwórz stałą `opis`, która będzie miała wartość `'parzysta'` albo `'nieparzysta'`, a następnie wypisz w konsoli tekst w formacie: `Liczba 7 jest nieparzysta`.

```js starter
const n = 7;

```

```js solution
const n = 7;
const opis = n % 2 === 0 ? 'parzysta' : 'nieparzysta';
console.log(`Liczba ${n} jest ${opis}`);
```
hint: const opis = n % 2 === 0 ? 'parzysta' : 'nieparzysta';
:::

:::task id=js-07-2 title="Wynik testu"
Dla zmiennej `punkty` (0–100) wypisz w **jednej** linii tekst w formacie `Zdobyto 72 pkt — zaliczone`. Jeśli punktów jest mniej niż 50, zamiast `zaliczone` ma być `niezaliczone`. Słowo wybierz operatorem `?:` bezpośrednio wewnątrz template literal.

```js starter
const punkty = 72;

```

```js solution
const punkty = 72;
console.log(`Zdobyto ${punkty} pkt — ${punkty >= 50 ? 'zaliczone' : 'niezaliczone'}`);
```
hint: Wewnątrz ${ } możesz wpisać całe wyrażenie: ${punkty >= 50 ? 'zaliczone' : 'niezaliczone'}
:::
