---
id: php-warunki
title: Instrukcje warunkowe
summary: if, elseif, else, switch oraz nowoczesne wyrażenie match z PHP 8.
icon: GitBranch
---
## if, elseif, else

Składnia jest bardzo podobna do JavaScriptu. Uwaga: w PHP `elseif` piszemy zwykle **razem** (choć `else if` też działa).

```php example="Ocena z kartkówki"
<?php
$punkty = 17;
$max = 20;
$procent = $punkty / $max * 100;

if ($procent >= 90) {
    $ocena = 5;
} elseif ($procent >= 70) {
    $ocena = 4;
} elseif ($procent >= 50) {
    $ocena = 3;
} elseif ($procent >= 30) {
    $ocena = 2;
} else {
    $ocena = 1;
}
echo "<p>Wynik: $procent% → ocena <b>$ocena</b></p>";

if ($ocena >= 4 && $punkty !== $max) {
    echo "<p>Bardzo dobrze, ale zabrakło do kompletu!</p>";
}
```

## switch

`switch` porównuje wartość z kolejnymi `case` (luźno, jak `==`). Pamiętaj o `break`!

```php example="switch z wieloma przypadkami"
<?php
$miesiac = 7;
switch ($miesiac) {
    case 12:
    case 1:
    case 2:
        $pora = "zima";
        break;
    case 3: case 4: case 5:
        $pora = "wiosna";
        break;
    case 6: case 7: case 8:
        $pora = "lato";
        break;
    default:
        $pora = "jesień";
}
echo "Miesiąc $miesiac to $pora.";
```

## match (PHP 8)

`match` to nowocześniejsza alternatywa dla `switch`:

- **zwraca wartość** (można ją przypisać do zmiennej),
- porównuje **ściśle** (`===`),
- nie potrzebuje `break`,
- gdy nic nie pasuje i nie ma `default` — zgłasza błąd `UnhandledMatchError`.

```php example="match"
<?php
$kod = 404;
$opis = match ($kod) {
    200 => "OK",
    301, 302 => "Przekierowanie",
    404 => "Nie znaleziono",
    500 => "Błąd serwera",
    default => "Inny kod",
};
echo "HTTP $kod: $opis<br>";

$wiek = 15;
$kategoria = match (true) {
    $wiek < 13 => "dziecko",
    $wiek < 18 => "nastolatek",
    default => "dorosły",
};
echo "Kategoria: $kategoria";
```

> [!TIP]
> Konstrukcja `match (true)` pozwala używać w gałęziach dowolnych warunków — to czytelna alternatywa dla długiego łańcucha `elseif`.

:::task id=php-05-1 title="Kategoria wiekowa biletu"
Na podstawie zmiennej `$wiek` ustal cenę biletu i wypisz ją w znaczniku `<p>` w formacie `Bilet: 15 zł`:

| Wiek | Cena |
|---|---|
| poniżej 4 lat | `0 zł` |
| 4–17 lat | `15 zł` |
| 18–64 lata | `30 zł` |
| 65 lat i więcej | `12 zł` |

Możesz użyć `if/elseif/else` albo `match(true)`. Sprawdzarka przetestuje różne wartości.

```php starter
<?php
$wiek = 16;

```

```php solution
<?php
$wiek = 16;
$cena = match (true) {
    $wiek < 4 => 0,
    $wiek < 18 => 15,
    $wiek < 65 => 30,
    default => 12,
};
echo "<p>Bilet: $cena zł</p>";
```
hint: Sprawdzaj progi po kolei: < 4, < 18, < 65, a w pozostałych przypadkach 12 zł.
:::

:::task id=php-05-2 title="Nazwa dnia tygodnia"
Zmienna `$dzien` zawiera numer dnia tygodnia (1 = poniedziałek … 7 = niedziela). Za pomocą wyrażenia **match** wypisz `<p>` z nazwą dnia po polsku i informacją, czy to weekend, np.:

- `<p>sobota (weekend)</p>`,
- `<p>środa (dzień roboczy)</p>`.

Dla wartości spoza zakresu 1–7 wypisz `<p>błędny numer</p>` (gałąź `default`).

```php starter
<?php
$dzien = 6;

```

```php solution
<?php
$dzien = 6;
$nazwa = match ($dzien) {
    1 => "poniedziałek",
    2 => "wtorek",
    3 => "środa",
    4 => "czwartek",
    5 => "piątek",
    6 => "sobota",
    7 => "niedziela",
    default => null,
};
if ($nazwa === null) {
    echo "<p>błędny numer</p>";
} else {
    $typ = $dzien >= 6 ? "weekend" : "dzień roboczy";
    echo "<p>$nazwa ($typ)</p>";
}
```
hint: Najpierw match zwracający nazwę (default => null), potem osobno sprawdź, czy $dzien >= 6.
:::
