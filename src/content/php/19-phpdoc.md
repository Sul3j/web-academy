---
id: php-phpdoc
title: Komentarze i dokumentacja (PHPDoc)
summary: Dobre komentarze, bloki dokumentujące /** */ i najważniejsze znaczniki @param, @return, @throws.
icon: NotebookPen
---
## Po co komentarze?

Kod czytamy znacznie częściej, niż go piszemy. Komentarze pomagają innym (i Tobie za pół roku) zrozumieć **dlaczego** kod działa w określony sposób.

```php
<?php
// Zły komentarz — powtarza kod:
$i++; // zwiększ i o 1

// Dobry komentarz — wyjaśnia powód:
$cena = $cena * 1.23; // ceny w bazie są netto, klient widzi brutto (VAT 23%)
```

> [!TIP]
> Najlepszy kod „dokumentuje się sam”: zamiast `$x` pisz `$liczbaUczniow`, zamiast `f()` — `obliczSrednia()`. Komentarze zostaw na wyjaśnienia, których nie da się zawrzeć w nazwach.

## PHPDoc — bloki dokumentujące

**PHPDoc** to standard opisywania funkcji, klas i właściwości specjalnymi komentarzami zaczynającymi się od `/**`. Rozumieją je edytory (podpowiedzi w VS Code, PhpStorm) i narzędzia generujące dokumentację (phpDocumentor).

```php
/**
 * Krótki opis w jednym zdaniu.
 *
 * Dłuższy opis (opcjonalny) — szczegóły działania,
 * przykłady użycia, ograniczenia.
 *
 * @param typ $nazwa Opis parametru
 * @return typ Opis zwracanej wartości
 * @throws KlasaWyjatku Kiedy wyjątek jest rzucany
 */
```

| Znacznik | Znaczenie |
|---|---|
| `@param typ $nazwa opis` | parametr funkcji |
| `@return typ opis` | zwracana wartość (`void`, gdy nic) |
| `@throws Klasa opis` | rzucany wyjątek |
| `@var typ` | typ zmiennej lub właściwości klasy |
| `@author`, `@version`, `@since` | autor, wersja |
| `@deprecated` | element przestarzały, nie używać |
| `@see`, `@link` | odnośniki |
| `@todo` | rzecz do zrobienia |

Typy można łączyć: `int|float`, `string|null` (lub `?string`), `array<int, string>`, `Uczen[]`.

```php example="Udokumentowany kod"
<?php
/**
 * Plik z narzędziami do obsługi ocen.
 *
 * @author Klasa 3B
 * @version 1.0
 */

/**
 * Oblicza średnią ważoną ocen.
 *
 * @param array<int, int> $oceny Lista ocen (1–6)
 * @param array<int, int> $wagi  Wagi kolejnych ocen
 * @return float Średnia zaokrąglona do dwóch miejsc
 * @throws InvalidArgumentException Gdy liczba ocen i wag się różni
 */
function sredniaWazona(array $oceny, array $wagi): float
{
    if (count($oceny) !== count($wagi)) {
        throw new InvalidArgumentException("Liczba ocen i wag musi być taka sama");
    }
    $suma = 0;
    foreach ($oceny as $i => $ocena) {
        $suma += $ocena * $wagi[$i];
    }
    return round($suma / array_sum($wagi), 2);
}

/**
 * Uczeń w dzienniku elektronicznym.
 */
class Uczen
{
    /** @var string Imię i nazwisko */
    public string $nazwa;

    /** @var int[] Oceny cząstkowe */
    private array $oceny = [];

    /**
     * @param string $nazwa Imię i nazwisko ucznia
     */
    public function __construct(string $nazwa)
    {
        $this->nazwa = $nazwa;
    }

    /**
     * Dodaje ocenę.
     *
     * @param int $ocena Ocena od 1 do 6
     * @return void
     */
    public function dodajOcene(int $ocena): void
    {
        $this->oceny[] = $ocena;
    }
}

echo "Średnia ważona: ", sredniaWazona([5, 3, 6], [3, 1, 2]);
```

> [!INFO]
> Od PHP 7/8 wiele informacji podajemy w samym kodzie (typy parametrów, `: float`). PHPDoc nadal jest przydatny: dodaje **opisy**, informuje o wyjątkach i pozwala zapisać typy, których PHP nie wyrazi (np. „tablica liczb” `int[]`).

:::task id=php-17-1 title="Udokumentuj funkcję"
Funkcja `cenaPoRabacie` działa poprawnie, ale nie ma dokumentacji. Dodaj nad nią blok **PHPDoc**, który zawiera:

- krótki opis funkcji,
- `@param` dla **obu** parametrów (`$cena` i `$rabat`) z typami `float` i `int`,
- `@return` z typem `float`,
- `@throws` dla `InvalidArgumentException`.

```php starter
<?php

function cenaPoRabacie(float $cena, int $rabat): float
{
    if ($rabat < 0 || $rabat > 100) {
        throw new InvalidArgumentException("Rabat musi być w zakresie 0-100");
    }
    return round($cena * (100 - $rabat) / 100, 2);
}

echo cenaPoRabacie(200, 15);
```

```php solution
<?php
/**
 * Oblicza cenę po udzieleniu rabatu procentowego.
 *
 * @param float $cena  Cena przed rabatem
 * @param int   $rabat Rabat w procentach (0-100)
 * @return float Cena po rabacie zaokrąglona do groszy
 * @throws InvalidArgumentException Gdy rabat jest spoza zakresu 0-100
 */
function cenaPoRabacie(float $cena, int $rabat): float
{
    if ($rabat < 0 || $rabat > 100) {
        throw new InvalidArgumentException("Rabat musi być w zakresie 0-100");
    }
    return round($cena * (100 - $rabat) / 100, 2);
}

echo cenaPoRabacie(200, 15);
```
hint: Blok zaczyna się od /** i kończy */, każda linia zaczyna się od *. Np. * @param float $cena Cena przed rabatem
:::

## Standard kodowania PSR-12

Oprócz komentarzy czytelność zapewnia **jednolity styl**. W świecie PHP obowiązuje standard **PSR-12**:

- wcięcia: 4 spacje,
- klasy w `PascalCase` (`KontoBankowe`), metody i zmienne w `camelCase` (`obliczSaldo`), stałe w `WIELKICH_LITERACH`,
- nawias klamrowy klasy i metody — w **nowej** linii; instrukcji `if`, `for` — w tej samej,
- spacje wokół operatorów: `$a = $b + 1;`,
- jeden plik — jedna klasa; pliki z samym PHP bez zamykającego `?>`.

Narzędzia takie jak **PHP_CodeSniffer** czy **PHP-CS-Fixer** sprawdzają i poprawiają styl automatycznie.

:::task id=php-phpdoc-2 title="Dokumentacja klasy"
Udokumentuj klasę `Termometr` blokami PHPDoc:

- nad klasą: blok z opisem klasy,
- nad właściwością `$odczyty`: blok ze znacznikiem `@var float[]`,
- nad metodą `dodaj`: `@param float $stopnie` i `@return void`,
- nad metodą `srednia`: `@return float` oraz `@throws LogicException`.

```php starter
<?php

class Termometr
{
    private array $odczyty = [];

    public function dodaj(float $stopnie): void
    {
        $this->odczyty[] = $stopnie;
    }

    public function srednia(): float
    {
        if (!$this->odczyty) {
            throw new LogicException("Brak odczytów");
        }
        return array_sum($this->odczyty) / count($this->odczyty);
    }
}

$t = new Termometr();
$t->dodaj(20);
$t->dodaj(23);
echo $t->srednia();
```

```php solution
<?php
/**
 * Przechowuje odczyty temperatury i liczy ich średnią.
 */
class Termometr
{
    /** @var float[] Zapisane odczyty w stopniach Celsjusza */
    private array $odczyty = [];

    /**
     * Dodaje nowy odczyt.
     *
     * @param float $stopnie Temperatura w °C
     * @return void
     */
    public function dodaj(float $stopnie): void
    {
        $this->odczyty[] = $stopnie;
    }

    /**
     * Oblicza średnią temperaturę.
     *
     * @return float Średnia ze wszystkich odczytów
     * @throws LogicException Gdy nie ma żadnych odczytów
     */
    public function srednia(): float
    {
        if (!$this->odczyty) {
            throw new LogicException("Brak odczytów");
        }
        return array_sum($this->odczyty) / count($this->odczyty);
    }
}

$t = new Termometr();
$t->dodaj(20);
$t->dodaj(23);
echo $t->srednia();
```
hint: Blok nad właściwością może być jednoliniowy: /** @var float[] Odczyty */
:::
