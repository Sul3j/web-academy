---
id: js-obiekty
title: Obiekty
summary: Literały obiektów, właściwości i metody, this, destrukturyzacja, spread oraz pętle po obiektach.
icon: Braces
---
## Obiekt — dane z nazwami

Tablica przechowuje wartości pod **numerami**, a obiekt — pod **nazwami** (kluczami). Obiekt opisuje jedną „rzecz” za pomocą jej cech:

```js
const uczen = {
  imie: 'Ola',            // klucz: wartość
  nazwisko: 'Nowak',
  wiek: 16,
  oceny: [5, 4, 6],       // wartością może być tablica…
  adres: {                // …albo inny obiekt (zagnieżdżenie)
    miasto: 'Kraków',
    kod: '30-001',
  },
};
```

## Odczyt i zmiana właściwości

| Zapis | Kiedy używać |
|---|---|
| `obiekt.klucz` | notacja kropkowa — najczęściej |
| `obiekt['klucz']` | gdy nazwa klucza jest w zmiennej albo zawiera spacje / myślniki |
| `obiekt.nowy = 1` | dodanie nowej właściwości |
| `delete obiekt.klucz` | usunięcie właściwości |
| `'klucz' in obiekt` | czy właściwość istnieje |
| `obiekt?.a?.b` | bezpieczny odczyt (optional chaining) — nie rzuca błędu, gdy czegoś brak |

```js example="Praca z właściwościami"
const uczen = { imie: 'Ola', wiek: 16, adres: { miasto: 'Kraków' } };

console.log(uczen.imie);              // notacja kropkowa
console.log(uczen['wiek']);           // notacja nawiasowa
const pole = 'imie';
console.log(uczen[pole]);             // klucz ze zmiennej
console.log(uczen.adres.miasto);      // zagnieżdżony obiekt

uczen.wiek = 17;                      // zmiana
uczen.klasa = '3b';                   // dodanie
delete uczen.adres;                   // usunięcie
console.log(uczen);

console.log('klasa' in uczen, 'adres' in uczen);
console.log(uczen.telefon);           // undefined — nie ma takiej właściwości
console.log(uczen.adres?.miasto);     // undefined zamiast błędu
```

## Metody i this

Funkcja zapisana jako właściwość obiektu to **metoda**. Wewnątrz metody słowo `this` oznacza obiekt, na którym ją wywołano:

```js example="Metody obiektu"
const konto = {
  wlasciciel: 'Jan',
  saldo: 100,
  wplac(kwota) {                 // skrócony zapis metody
    this.saldo += kwota;
    return this.saldo;
  },
  opis() {
    return `${this.wlasciciel} ma ${this.saldo} zł`;
  },
};

konto.wplac(50);
console.log(konto.opis());
```

> [!WARN]
> Funkcje strzałkowe **nie mają własnego `this`**. Nie używaj ich jako metod obiektu: `opis: () => this.saldo` nie zadziała tak, jak oczekujesz.

## Pętle po obiektach

```js example="Object.keys, values, entries i for...in"
const cennik = { kawa: 9, herbata: 6, sok: 7 };

console.log(Object.keys(cennik));     // ['kawa', 'herbata', 'sok']
console.log(Object.values(cennik));   // [9, 6, 7]
console.log(Object.entries(cennik));  // [['kawa', 9], ...]

for (const klucz in cennik) {
  console.log(`${klucz}: ${cennik[klucz]} zł`);
}

for (const [nazwa, cena] of Object.entries(cennik)) {
  if (cena > 6) console.log('Drogie:', nazwa);
}

const suma = Object.values(cennik).reduce((a, b) => a + b, 0);
console.log('Wszystko razem:', suma);
```

## Destrukturyzacja i spread

**Destrukturyzacja** wyciąga wartości z obiektu (lub tablicy) do zmiennych. **Spread** `...` kopiuje i łączy obiekty:

```js example="Destrukturyzacja i spread"
const film = { tytul: 'Matrix', rok: 1999, ocena: 8.7 };

const { tytul, rok } = film;              // zmienne tytul i rok
console.log(tytul, rok);

const { ocena: gwiazdki, rezyser = 'nieznany' } = film; // zmiana nazwy i wartość domyślna
console.log(gwiazdki, rezyser);

const [pierwszy, , trzeci] = ['a', 'b', 'c'];  // destrukturyzacja tablicy
console.log(pierwszy, trzeci);

const kopia = { ...film, ocena: 9 };       // kopia z nadpisaną właściwością
console.log(kopia, film.ocena);

function wizytowka({ imie, miasto = 'Polska' }) {   // destrukturyzacja parametru
  return `${imie} z ${miasto}`;
}
console.log(wizytowka({ imie: 'Kasia', miasto: 'Gdańsk' }));
```

## Obiekty są przekazywane przez referencję

Zmienna przechowuje **odwołanie** do obiektu, a nie jego kopię. Dwie zmienne mogą wskazywać ten sam obiekt:

```js example="Referencja vs kopia"
const a = { x: 1 };
const b = a;          // ta sama referencja!
b.x = 99;
console.log(a.x);     // 99

const c = { ...a };   // płytka kopia
c.x = 5;
console.log(a.x, c.x);

console.log({ x: 1 } === { x: 1 });  // false — to dwa różne obiekty
```

## JSON — obiekty jako tekst

Format **JSON** wygląda prawie jak literał obiektu JS (klucze muszą być w cudzysłowach). Służy do przesyłania danych między przeglądarką a serwerem:

```js
const tekst = JSON.stringify({ imie: 'Ola', oceny: [5, 6] }); // '{"imie":"Ola","oceny":[5,6]}'
const obiekt = JSON.parse(tekst);
```

:::task id=js-obiekty-1 title="Karta produktu"
Utwórz obiekt `produkt` z właściwościami: `nazwa` (`'Słuchawki'`), `cena` (`199`), `ilosc` (`3`) oraz **metodą** `wartosc()`, która zwraca `cena * ilosc` (użyj `this`).

Następnie:
1. zmień cenę na `179`,
2. dodaj właściwość `kategoria` o wartości `'audio'`,
3. wypisz `Słuchawki: 537 zł` — wynik metody `wartosc()` w template literal,
4. wypisz listę kluczy obiektu połączoną przecinkami: `nazwa,cena,ilosc,wartosc,kategoria`.

```js starter
// Twój kod:

```

```js solution
const produkt = {
  nazwa: 'Słuchawki',
  cena: 199,
  ilosc: 3,
  wartosc() {
    return this.cena * this.ilosc;
  },
};
produkt.cena = 179;
produkt.kategoria = 'audio';
console.log(`${produkt.nazwa}: ${produkt.wartosc()} zł`);
console.log(Object.keys(produkt).join(','));
```
hint: Metodę zapisz jako wartosc() { return this.cena * this.ilosc; }. Klucze zwraca Object.keys(produkt).
:::

:::task id=js-obiekty-2 title="Raport uczniów"
Dana jest tablica obiektów `uczniowie`. Napisz funkcję `raport(lista)`, która **zwraca obiekt** postaci:

```js
{ liczba: 4, srednia: 4.2, najlepszy: 'Celina', klasy: { '3a': 2, '3b': 2 } }
```

- `liczba` — liczba uczniów,
- `srednia` — średnia wszystkich `srednia` zaokrąglona do 1 miejsca (`Math.round(x * 10) / 10`),
- `najlepszy` — imię ucznia z najwyższą średnią,
- `klasy` — obiekt zliczający, ilu uczniów jest w każdej klasie.

Kod wypisujący wynik jest gotowy. Sprawdzarka przetestuje też inną listę.

```js starter
const uczniowie = [
  { imie: 'Ania', klasa: '3a', srednia: 4.5 },
  { imie: 'Bartek', klasa: '3b', srednia: 3.4 },
  { imie: 'Celina', klasa: '3a', srednia: 5.2 },
  { imie: 'Darek', klasa: '3b', srednia: 3.7 },
];

function raport(lista) {

}

console.log(JSON.stringify(raport(uczniowie)));
```

```js solution
const uczniowie = [
  { imie: 'Ania', klasa: '3a', srednia: 4.5 },
  { imie: 'Bartek', klasa: '3b', srednia: 3.4 },
  { imie: 'Celina', klasa: '3a', srednia: 5.2 },
  { imie: 'Darek', klasa: '3b', srednia: 3.7 },
];

function raport(lista) {
  const suma = lista.reduce((acc, u) => acc + u.srednia, 0);
  let najlepszy = lista[0];
  const klasy = {};
  for (const u of lista) {
    if (u.srednia > najlepszy.srednia) najlepszy = u;
    klasy[u.klasa] = (klasy[u.klasa] || 0) + 1;
  }
  return {
    liczba: lista.length,
    srednia: Math.round((suma / lista.length) * 10) / 10,
    najlepszy: najlepszy.imie,
    klasy,
  };
}

console.log(JSON.stringify(raport(uczniowie)));
```
hint: Zliczanie: klasy[u.klasa] = (klasy[u.klasa] || 0) + 1. Najlepszego znajdziesz pętlą, porównując srednia.
:::
