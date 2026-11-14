---
id: php-zaawansowane
title: Programowanie obiektowe (OOP)
summary: Klasy i obiekty, konstruktor, hermetyzacja, dziedziczenie, klasy abstrakcyjne, interfejsy, elementy statyczne i traity.
icon: Boxes
---
## Klasa i obiekt

**Klasa** to szablon (projekt), a **obiekt** to konkretny egzemplarz utworzony z klasy słowem `new`. Klasa łączy dane (**właściwości**) i operacje na nich (**metody**). Do elementów obiektu odwołujemy się strzałką `->`.

```php example="Pierwsza klasa"
<?php
class Samochod
{
    public string $marka;
    public int $predkosc = 0;

    public function __construct(string $marka)   // konstruktor — wywoływany przy new
    {
        $this->marka = $marka;                    // $this — bieżący obiekt
    }

    public function przyspiesz(int $o): void
    {
        $this->predkosc += $o;
    }

    public function opis(): string
    {
        return "{$this->marka} jedzie {$this->predkosc} km/h";
    }
}

$auto1 = new Samochod("Fiat");
$auto2 = new Samochod("Toyota");
$auto1->przyspiesz(50);
$auto2->przyspiesz(30);
$auto2->przyspiesz(40);
echo $auto1->opis(), "<br>", $auto2->opis(), "<br>";
var_dump($auto1 instanceof Samochod);
```

> [!INFO]
> Obiekty w PHP są przekazywane przez **uchwyt** (podobnie jak w JS): po `$b = $a;` obie zmienne wskazują ten sam obiekt. Niezależną kopię tworzy `$b = clone $a;`.

## Hermetyzacja — modyfikatory dostępu

| Modyfikator | Dostęp |
|---|---|
| `public` | z każdego miejsca |
| `protected` | wewnątrz klasy i klas dziedziczących |
| `private` | tylko wewnątrz tej klasy |
| `readonly` (PHP 8.1) | można ustawić tylko raz (zwykle w konstruktorze) |

Właściwości zwykle są `private`, a dostęp do nich odbywa się przez metody, które **pilnują poprawności danych**. PHP 8 pozwala też deklarować właściwości bezpośrednio w konstruktorze (**promocja właściwości**):

```php example="Konto bankowe — hermetyzacja"
<?php
class KontoBankowe
{
    private float $saldo = 0;

    public function __construct(public readonly string $numer, private string $wlasciciel) {}

    public function wplac(float $kwota): void
    {
        if ($kwota <= 0) throw new InvalidArgumentException("Kwota musi być dodatnia");
        $this->saldo += $kwota;
    }

    public function wyplac(float $kwota): void
    {
        if ($kwota > $this->saldo) throw new RuntimeException("Brak środków");
        $this->saldo -= $kwota;
    }

    public function getSaldo(): float { return $this->saldo; }
}

$konto = new KontoBankowe("PL61 1090", "Jan");
$konto->wplac(500);
$konto->wyplac(120);
echo "Konto {$konto->numer}, saldo: ", $konto->getSaldo(), " zł<br>";
try {
    $konto->wyplac(1000);
} catch (RuntimeException $e) {
    echo "Błąd: ", $e->getMessage(), "<br>";
}
try {
    $konto->numer = "inny";       // readonly
} catch (Error $e) {
    echo "Błąd: ", $e->getMessage(), "<br>";
}
echo $konto->saldo;               // Error: Cannot access private property
```

## Dziedziczenie i klasy abstrakcyjne

Klasa potomna (`extends`) dziedziczy właściwości i metody rodzica, może je **nadpisywać**, a przez `parent::` wywołać wersję rodzica. Klasa `abstract` nie może mieć obiektów — służy jako wspólna baza; jej metody `abstract` **muszą** zostać zaimplementowane w klasach potomnych.

```php example="Figury — dziedziczenie i polimorfizm"
<?php
abstract class Figura
{
    abstract public function pole(): float;

    public function opis(): string
    {
        return static::class . " o polu " . round($this->pole(), 2);
    }
}

class Prostokat extends Figura
{
    public function __construct(protected float $a, protected float $b) {}
    public function pole(): float { return $this->a * $this->b; }
}

class Kwadrat extends Prostokat
{
    public function __construct(float $a) { parent::__construct($a, $a); }
    public function opis(): string { return parent::opis() . " (bok {$this->a})"; }
}

class Kolo extends Figura
{
    public function __construct(private float $r) {}
    public function pole(): float { return M_PI * $this->r ** 2; }
}

$figury = [new Prostokat(2, 5), new Kwadrat(3), new Kolo(1)];
foreach ($figury as $f) {
    echo $f->opis(), "<br>";        // ta sama metoda, różne zachowanie
}
$suma = array_sum(array_map(fn(Figura $f) => $f->pole(), $figury));
echo "Łączne pole: ", round($suma, 2), "<br>";
new Figura();                       // Error: nie można utworzyć obiektu klasy abstrakcyjnej
```

## Interfejsy

**Interfejs** to umowa: lista metod, które klasa obiecuje zapewnić (`implements`). Klasa może implementować **wiele** interfejsów, a dziedziczyć tylko po jednej klasie.

```php example="Interfejsy"
<?php
interface Platnosc
{
    public function zaplac(float $kwota): string;
}

class Blik implements Platnosc
{
    public function __construct(private string $kod) {}
    public function zaplac(float $kwota): string { return "BLIK ($this->kod): zapłacono $kwota zł"; }
}

class Karta implements Platnosc
{
    public function __construct(private string $numer) {}
    public function zaplac(float $kwota): string { return "Karta **" . substr($this->numer, -4) . ": zapłacono $kwota zł"; }
}

function finalizuj(Platnosc $metoda, float $kwota): void   // przyjmie DOWOLNĄ płatność
{
    echo $metoda->zaplac($kwota), "<br>";
}

finalizuj(new Blik("123456"), 49.99);
finalizuj(new Karta("4111111111111111"), 120);
```

## Elementy statyczne i stałe klasy

Właściwości i metody `static` należą do **klasy**, a nie do obiektu. Odwołujemy się do nich operatorem `::` (`self::` wewnątrz klasy). Stałe klasy deklarujemy słowem `const`.

```php example="static i const"
<?php
class Uzytkownik
{
    public const MIN_HASLO = 8;
    private static int $licznik = 0;

    public function __construct(public string $login)
    {
        self::$licznik++;
    }

    public static function ile(): int { return self::$licznik; }

    public static function czyHasloOk(string $haslo): bool
    {
        return strlen($haslo) >= self::MIN_HASLO;
    }
}

new Uzytkownik("ola"); new Uzytkownik("jan"); new Uzytkownik("ewa");
echo "Utworzono użytkowników: ", Uzytkownik::ile(), "<br>";
echo "Minimalna długość hasła: ", Uzytkownik::MIN_HASLO, "<br>";
var_dump(Uzytkownik::czyHasloOk("abc"), Uzytkownik::czyHasloOk("bezpieczne1"));
```

## Traity

**Trait** to zestaw metod, który można „wkleić” do wielu niezwiązanych klas (`use`). To sposób na współdzielenie kodu bez dziedziczenia:

```php example="Trait"
<?php
trait Znacznik
{
    public function znacznikCzasu(): string { return static::class . " @ " . date("H:i"); }
}

class Artykul { use Znacznik; }
class Komentarz { use Znacznik; }

echo (new Artykul)->znacznikCzasu(), "<br>", (new Komentarz)->znacznikCzasu();
```

## Metody magiczne

Metody zaczynające się od `__` PHP wywołuje automatycznie: `__construct` (tworzenie), `__toString` (zamiana na tekst, np. w `echo`), `__get`/`__set` (dostęp do nieistniejących właściwości), `__call` (wywołanie nieistniejącej metody), `__clone` (klonowanie).

> [!TIP]
> W prawdziwych projektach klasy umieszcza się w osobnych plikach (jedna klasa = jeden plik), grupuje w **przestrzenie nazw** (`namespace App\Models;`) i ładuje automatycznie przez **Composer** (autoloading PSR-4). Tak zbudowane są frameworki Laravel i Symfony.

:::task id=php-18-1 title="Klasa Uczen"
Napisz klasę `Uczen` z:

- **prywatnymi** właściwościami `$imie` (string) i `$oceny` (tablica, domyślnie pusta),
- konstruktorem przyjmującym imię,
- metodą `dodajOcene(int $ocena): void`, która dodaje ocenę tylko wtedy, gdy jest w zakresie **1–6** (w przeciwnym razie rzuca `InvalidArgumentException`),
- metodą `srednia(): float` zwracającą średnią ocen zaokrągloną do 2 miejsc (dla braku ocen — `0`),
- metodą `__toString()` zwracającą tekst `Imię (średnia: X)`.

Kod testujący jest już w edytorze.

```php starter
<?php
// klasa Uczen:


$u = new Uczen("Marta");
$u->dodajOcene(5);
$u->dodajOcene(4);
$u->dodajOcene(6);
echo "<p>$u</p>";
```

```php solution
<?php
class Uczen
{
    private string $imie;
    private array $oceny = [];

    public function __construct(string $imie)
    {
        $this->imie = $imie;
    }

    public function dodajOcene(int $ocena): void
    {
        if ($ocena < 1 || $ocena > 6) {
            throw new InvalidArgumentException("Ocena spoza zakresu 1-6");
        }
        $this->oceny[] = $ocena;
    }

    public function srednia(): float
    {
        if (count($this->oceny) === 0) return 0;
        return round(array_sum($this->oceny) / count($this->oceny), 2);
    }

    public function __toString(): string
    {
        return "{$this->imie} (średnia: {$this->srednia()})";
    }
}

$u = new Uczen("Marta");
$u->dodajOcene(5);
$u->dodajOcene(4);
$u->dodajOcene(6);
echo "<p>$u</p>";
```
hint: W __toString możesz użyć "{$this->imie} (średnia: {$this->srednia()})". Średnia: round(array_sum(...) / count(...), 2).
:::

:::task id=php-oop-2 title="Pojazdy — interfejs i dziedziczenie"
1. Utwórz interfejs `MaKoszt` z metodą `koszt(int $km): float`.
2. Utwórz klasę abstrakcyjną `Pojazd` implementującą `MaKoszt`, z chronioną (`protected`) właściwością `$nazwa` ustawianą w konstruktorze i metodą `opis(int $km): string`, zwracającą tekst `Rower: 10 km = 0 zł` (nazwa, kilometry i koszt z metody `koszt`).
3. Utwórz klasy `Rower` (koszt zawsze `0`) i `Taxi` (koszt `8 + 3.5 * $km`), dziedziczące po `Pojazd`. Nazwa ustawiana jest w konstruktorze rodzica przez `parent::__construct("Rower")` / `"Taxi"`.

Kod testujący wypisuje opis dla 10 km.

```php starter
<?php
// interfejs i klasy:


foreach ([new Rower(), new Taxi()] as $p) {
    echo "<p>" . $p->opis(10) . "</p>";
}
```

```php solution
<?php
interface MaKoszt
{
    public function koszt(int $km): float;
}

abstract class Pojazd implements MaKoszt
{
    public function __construct(protected string $nazwa) {}

    public function opis(int $km): string
    {
        return "{$this->nazwa}: $km km = " . $this->koszt($km) . " zł";
    }
}

class Rower extends Pojazd
{
    public function __construct() { parent::__construct("Rower"); }
    public function koszt(int $km): float { return 0; }
}

class Taxi extends Pojazd
{
    public function __construct() { parent::__construct("Taxi"); }
    public function koszt(int $km): float { return 8 + 3.5 * $km; }
}

foreach ([new Rower(), new Taxi()] as $p) {
    echo "<p>" . $p->opis(10) . "</p>";
}
```
hint: abstract class Pojazd implements MaKoszt { public function __construct(protected string $nazwa) {} ... }, a w Rower: public function __construct() { parent::__construct("Rower"); }
:::
