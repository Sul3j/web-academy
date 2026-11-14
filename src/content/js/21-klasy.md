---
id: js-klasy
title: Klasy i programowanie obiektowe
summary: class, constructor, metody, gettery i settery, pola prywatne, dziedziczenie extends/super i metody statyczne.
icon: Boxes
---
## Klasa — szablon obiektów

Gdy potrzebujemy wielu obiektów o tej samej budowie (np. wielu uczniów), zamiast pisać je ręcznie tworzymy **klasę** — szablon, z którego słowem `new` powstają **instancje**:

```js example="Pierwsza klasa"
class Uczen {
  constructor(imie, klasa) {     // wywoływany przy new
    this.imie = imie;            // właściwości obiektu
    this.klasa = klasa;
    this.oceny = [];
  }

  dodajOcene(ocena) {            // metoda
    this.oceny.push(ocena);
    return this;                 // pozwala łączyć wywołania
  }

  srednia() {
    if (!this.oceny.length) return 0;
    return this.oceny.reduce((a, b) => a + b, 0) / this.oceny.length;
  }
}

const ola = new Uczen('Ola', '2a');
ola.dodajOcene(5).dodajOcene(4).dodajOcene(6);
const jan = new Uczen('Jan', '2b').dodajOcene(3);

console.log(ola.imie, ola.srednia());
console.log(jan.imie, jan.srednia());
console.log(ola instanceof Uczen, typeof Uczen);
```

## Gettery, settery i pola prywatne

- **getter** (`get nazwa()`) — metoda czytana jak właściwość (bez nawiasów),
- **setter** (`set nazwa(v)`) — wywoływany przy przypisaniu; dobry do walidacji,
- **pole prywatne** `#nazwa` — dostępne tylko wewnątrz klasy (hermetyzacja).

```js example="Hermetyzacja — konto bankowe"
class Konto {
  #saldo = 0;                    // pole prywatne
  constructor(wlasciciel) {
    this.wlasciciel = wlasciciel;
  }
  get saldo() { return this.#saldo; }
  wplac(kwota) {
    if (kwota <= 0) throw new Error('Kwota musi być dodatnia');
    this.#saldo += kwota;
  }
  wyplac(kwota) {
    if (kwota > this.#saldo) throw new Error('Brak środków');
    this.#saldo -= kwota;
  }
}

const k = new Konto('Ania');
k.wplac(200);
k.wyplac(50);
console.log(k.wlasciciel, 'ma', k.saldo, 'zł');
try { k.wyplac(1000); } catch (e) { console.warn(e.message); }
k.saldo = 1000000;               // getter bez settera — przypisanie ignorowane
console.log('Nadal:', k.saldo);
// console.log(k.#saldo);        // SyntaxError — pole prywatne
```

## Dziedziczenie — extends i super

Klasa może **rozszerzać** inną klasę: dziedziczy jej właściwości i metody, może dodawać nowe i **nadpisywać** istniejące. `super(...)` wywołuje konstruktor rodzica, a `super.metoda()` — jego metodę.

```js example="Zwierzęta — dziedziczenie i polimorfizm"
class Zwierze {
  constructor(imie) { this.imie = imie; }
  dzwiek() { return '...'; }
  przedstaw() { return `${this.imie} mówi: ${this.dzwiek()}`; }
}

class Pies extends Zwierze {
  constructor(imie, rasa) {
    super(imie);                 // najpierw konstruktor rodzica!
    this.rasa = rasa;
  }
  dzwiek() { return 'Hau!'; }
  aport() { return `${this.imie} przynosi patyk`; }
}

class Kot extends Zwierze {
  dzwiek() { return 'Miau'; }
  przedstaw() { return super.przedstaw() + ' (i ignoruje Cię)'; }
}

const zwierzeta = [new Pies('Burek', 'kundel'), new Kot('Mruczek'), new Zwierze('Ryba')];
zwierzeta.forEach(z => console.log(z.przedstaw()));
console.log(zwierzeta[0].aport(), zwierzeta[0] instanceof Zwierze);
```

## Metody i pola statyczne

Elementy `static` należą do **klasy**, a nie do pojedynczego obiektu — wywołujemy je przez nazwę klasy:

```js example="static"
class Temperatura {
  static ZERO_ABSOLUTNE = -273.15;
  static naFahrenheita(c) { return c * 9 / 5 + 32; }
  static zKelwinow(k) { return k + Temperatura.ZERO_ABSOLUTNE; }
}
console.log(Temperatura.naFahrenheita(100));
console.log(Temperatura.zKelwinow(300).toFixed(2));
console.log(Math.max(1, 5), Number.isInteger(4)); // Math i Number też mają metody statyczne!
```

> [!INFO]
> Klasy w JS to „nakładka” na mechanizm **prototypów**. `typeof Uczen` zwraca `"function"`, a metody są zapisane w `Uczen.prototype`. Na co dzień wystarczy jednak składnia `class`.

:::task id=js-klasy-1 title="Klasa Prostokat"
Napisz klasę `Prostokat` z:
- konstruktorem przyjmującym `a` i `b`,
- metodami `pole()` i `obwod()`,
- getterem `czyKwadrat` zwracającym `true`, gdy boki są równe.

Następnie napisz klasę `Kwadrat`, która **dziedziczy** po `Prostokat`, a jej konstruktor przyjmuje tylko jeden bok (użyj `super`).

Kod testujący jest gotowy.

```js starter
// klasy Prostokat i Kwadrat:


const p = new Prostokat(3, 5);
const k = new Kwadrat(4);
console.log(p.pole(), p.obwod(), p.czyKwadrat);
console.log(k.pole(), k.obwod(), k.czyKwadrat, k instanceof Prostokat);
```

```js solution
class Prostokat {
  constructor(a, b) {
    this.a = a;
    this.b = b;
  }
  pole() { return this.a * this.b; }
  obwod() { return 2 * (this.a + this.b); }
  get czyKwadrat() { return this.a === this.b; }
}

class Kwadrat extends Prostokat {
  constructor(a) {
    super(a, a);
  }
}

const p = new Prostokat(3, 5);
const k = new Kwadrat(4);
console.log(p.pole(), p.obwod(), p.czyKwadrat);
console.log(k.pole(), k.obwod(), k.czyKwadrat, k instanceof Prostokat);
```
hint: Getter: get czyKwadrat() { return this.a === this.b; }. W Kwadrat: constructor(a) { super(a, a); }
:::

:::task id=js-klasy-2 title="Licznik z limitem"
Napisz klasę `Licznik` z **prywatnym** polem `#wartosc` (start: 0) i polem `max` ustawianym w konstruktorze. Metody:
- `zwieksz()` — zwiększa o 1, ale **nie powyżej** `max`; zwraca `this`,
- `zeruj()` — ustawia 0; zwraca `this`,
- getter `wartosc` — zwraca aktualną wartość.

Wypisz `new Licznik(3).zwieksz().zwieksz().zwieksz().zwieksz().wartosc` (powinno być `3`).

```js starter
// klasa Licznik:

```

```js solution
class Licznik {
  #wartosc = 0;
  constructor(max) {
    this.max = max;
  }
  zwieksz() {
    if (this.#wartosc < this.max) this.#wartosc++;
    return this;
  }
  zeruj() {
    this.#wartosc = 0;
    return this;
  }
  get wartosc() {
    return this.#wartosc;
  }
}

console.log(new Licznik(3).zwieksz().zwieksz().zwieksz().zwieksz().wartosc);
```
hint: Pole prywatne deklarujesz w ciele klasy: #wartosc = 0; Metody zwracające this pozwalają na łańcuch wywołań.
:::
