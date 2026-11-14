---
id: js-switch
title: Instrukcja wyboru switch
summary: switch / case / break / default — wygodny wybór jednej z wielu wartości.
icon: ListTree
---
## Kiedy switch zamiast if?

Gdy porównujemy **jedną wartość** z wieloma konkretnymi przypadkami, łańcuch `else if` robi się długi. Wtedy czytelniejsza jest instrukcja `switch`:

```js
switch (wyrazenie) {
  case wartosc1:
    // kod
    break;
  case wartosc2:
    // kod
    break;
  default:
    // kod, gdy nic nie pasuje
}
```

- `switch` porównuje wartość ze stałymi w `case` **ścisłe** (jak `===`),
- `break` kończy działanie switcha — bez niego wykonanie „przelatuje” do następnego `case`,
- `default` wykona się, gdy żaden przypadek nie pasuje (odpowiednik `else`).

```js example="Dzień tygodnia"
const numerDnia = 3;
let nazwa;

switch (numerDnia) {
  case 1: nazwa = 'poniedziałek'; break;
  case 2: nazwa = 'wtorek'; break;
  case 3: nazwa = 'środa'; break;
  case 4: nazwa = 'czwartek'; break;
  case 5: nazwa = 'piątek'; break;
  case 6:
  case 7:
    nazwa = 'weekend!';
    break;
  default:
    nazwa = 'nieprawidłowy numer dnia';
}

console.log(`Dzień ${numerDnia}: ${nazwa}`);
```

Zwróć uwagę na `case 6:` i `case 7:` — świadomie pominęliśmy `break`, więc oba przypadki wykonują ten sam kod.

## Pułapka: zapomniany break

```js example="Co się dzieje bez break?"
const kolor = 'zielony';
switch (kolor) {
  case 'czerwony':
    console.log('Stop!');
  case 'zielony':
    console.log('Jedź!');
  case 'żółty':
    console.log('Uwaga!');     // wykona się też to...
  default:
    console.log('Nieznany kolor'); // ...i to!
}
```

> [!WARN]
> Brak `break` to jeden z najczęstszych błędów. Kod „przepada” w dół przez kolejne `case`, aż trafi na `break` lub koniec instrukcji.

## switch a typy

Ponieważ porównanie jest ścisłe, `case 1` nie dopasuje tekstu `'1'`:

```js
switch ('1') {
  case 1: console.log('liczba'); break;
  case '1': console.log('tekst'); break; // ← to się wykona
}
```

:::task id=js-06-1 title="Kalkulator z operatorem"
Dane są zmienne `a`, `b` oraz `operator` (jeden ze znaków `+`, `-`, `*`, `/`). Za pomocą instrukcji **switch** oblicz wynik i wypisz go w konsoli (np. `12`). Jeśli operator jest nieznany, wypisz `Nieznany operator`.

Sprawdzarka przetestuje różne operatory.

```js starter
const a = 8;
const b = 4;
const operator = '*';

```

```js solution
const a = 8;
const b = 4;
const operator = '*';

switch (operator) {
  case '+': console.log(a + b); break;
  case '-': console.log(a - b); break;
  case '*': console.log(a * b); break;
  case '/': console.log(a / b); break;
  default: console.log('Nieznany operator');
}
```
hint: Napisz switch (operator) z czterema case: '+', '-', '*', '/' i default. Nie zapomnij o break!
:::

:::task id=js-06-2 title="Ile dni ma miesiąc?"
Dla zmiennej `miesiac` (numer 1–12, rok nieprzestępny) wypisz liczbę dni w miesiącu: `31`, `30` lub `28`. Użyj instrukcji **switch** i **celowo pomiń `break`**, grupując miesiące o tej samej liczbie dni. Dla numeru spoza zakresu wypisz `Błędny miesiąc`.

```js starter
const miesiac = 4;

```

```js solution
const miesiac = 4;

switch (miesiac) {
  case 1: case 3: case 5: case 7: case 8: case 10: case 12:
    console.log(31);
    break;
  case 4: case 6: case 9: case 11:
    console.log(30);
    break;
  case 2:
    console.log(28);
    break;
  default:
    console.log('Błędny miesiąc');
}
```
hint: Kilka case pod rząd bez instrukcji między nimi wykona ten sam kod: case 4: case 6: case 9: case 11: console.log(30); break;
:::
