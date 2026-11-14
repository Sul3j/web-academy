---
id: php-funkcje
title: Funkcje
summary: Definiowanie funkcji, argumenty domyślne, typy, przekazywanie przez referencję i zasięg zmiennych.
icon: FunctionSquare
---
## Definicja i wywołanie

```php
function nazwaFunkcji($parametr1, $parametr2) {
    // ciało funkcji
    return $wynik;
}
```

Funkcje w PHP można wywołać **przed** miejscem definicji w pliku (są „podnoszone”). Nazwy funkcji nie rozróżniają wielkości liter, ale dobrą praktyką jest konsekwentny zapis.

```php example="Pierwsze funkcje"
<?php
function powitanie($imie) {
    return "Cześć, $imie!";
}

function poleProstokata($a, $b) {
    return $a * $b;
}

echo powitanie("Wiktoria"), "<br>";
echo "Pole: ", poleProstokata(4, 7), "<br>";
echo strtoupper(powitanie("Tomek")); // wynik funkcji jako argument innej
```

## Argumenty domyślne i nazwane

```php example="Wartości domyślne i argumenty nazwane (PHP 8)"
<?php
function cenaBrutto($netto, $vat = 0.23, $waluta = "zł") {
    return round($netto * (1 + $vat), 2) . " $waluta";
}
echo cenaBrutto(100), "<br>";                 // domyślny VAT
echo cenaBrutto(100, 0.08), "<br>";           // VAT 8%
echo cenaBrutto(100, waluta: "EUR"), "<br>";  // argument nazwany — pomijamy $vat
```

## Deklaracje typów

PHP pozwala określić typy parametrów i wartości zwracanej. Dzięki temu błędy wychodzą szybciej:

```php example="Typy parametrów"
<?php
function srednia(array $liczby): float {
    if (count($liczby) === 0) {
        return 0;
    }
    return array_sum($liczby) / count($liczby);
}

function czyPelnoletni(int $wiek): bool {
    return $wiek >= 18;
}

echo srednia([5, 4, 6, 3]), "<br>";
var_dump(czyPelnoletni(20));
echo "<br>";
echo czyPelnoletni("abc"); // TypeError — tekst to nie liczba
```

## Przekazywanie przez referencję &

Domyślnie funkcja dostaje **kopię** wartości — zmiany wewnątrz nie wpływają na zmienną na zewnątrz. Znak `&` przed parametrem sprawia, że funkcja pracuje na **oryginalnej zmiennej**:

```php example="Wartość vs referencja"
<?php
function podwojKopie($x) { $x = $x * 2; }
function podwojOryginal(&$x) { $x = $x * 2; }

$a = 5;
podwojKopie($a);
echo "Po podwojKopie: $a<br>";      // 5

podwojOryginal($a);
echo "Po podwojOryginal: $a<br>";   // 10

function dodajOcene(array &$oceny, int $nowa) {
    $oceny[] = $nowa;
}
$moje = [4, 5];
dodajOcene($moje, 6);
echo "Oceny: ", implode(", ", $moje);
```

## Zasięg zmiennych

Funkcja **nie widzi** zmiennych globalnych (inaczej niż w JS)! Trzeba je przekazać jako argument (zalecane) albo użyć słowa `global`:

```php example="Zasięg i static"
<?php
$szkola = "ZSE";
function pokaz() {
    // echo $szkola;  // Warning: Undefined variable
    global $szkola;
    return "Szkoła: $szkola";
}
echo pokaz(), "<br>";

function licznik() {
    static $n = 0;   // zmienna statyczna pamięta wartość między wywołaniami
    $n++;
    return $n;
}
licznik(); licznik();
echo "Licznik wywołań: ", licznik(), "<br>";

$kwadrat = fn($x) => $x * $x;       // funkcja strzałkowa
$razy = function ($x) use ($szkola) { return "$szkola: " . $x * 3; }; // domknięcie
echo $kwadrat(9), " | ", $razy(4);
```

:::task id=php-08-1 title="Funkcja BMI"
Napisz funkcję `bmi(float $waga, float $wzrost): float`, która zwraca wskaźnik BMI = waga / wzrost², **zaokrąglony do 1 miejsca** po przecinku (`round`).

Następnie napisz funkcję `opisBmi(float $bmi): string`, która zwraca:
- `niedowaga` — gdy BMI < 18.5,
- `norma` — gdy BMI < 25,
- `nadwaga` — w pozostałych przypadkach.

Na końcu wypisz: `BMI: 22.9 (norma)` dla wagi 70 kg i wzrostu 1.75 m.

```php starter
<?php

```

```php solution
<?php
function bmi(float $waga, float $wzrost): float {
    return round($waga / ($wzrost ** 2), 1);
}

function opisBmi(float $bmi): string {
    if ($bmi < 18.5) return "niedowaga";
    if ($bmi < 25) return "norma";
    return "nadwaga";
}

$wynik = bmi(70, 1.75);
echo "BMI: $wynik (" . opisBmi($wynik) . ")";
```
hint: return round($waga / ($wzrost ** 2), 1); Potem echo "BMI: $wynik (" . opisBmi($wynik) . ")";
:::

:::task id=php-08-2 title="Zamiana przez referencję"
Napisz funkcję `zamien(&$a, &$b)`, która **zamienia miejscami** wartości dwóch zmiennych (nic nie zwraca). Kod testujący jest już w edytorze — po wywołaniu powinno się wyświetlić `x=2, y=1`.

```php starter
<?php
// funkcja zamien:


$x = 1;
$y = 2;
zamien($x, $y);
echo "x=$x, y=$y";
```

```php solution
<?php
function zamien(&$a, &$b) {
    $tmp = $a;
    $a = $b;
    $b = $tmp;
}

$x = 1;
$y = 2;
zamien($x, $y);
echo "x=$x, y=$y";
```
hint: Użyj zmiennej pomocniczej $tmp. Parametry muszą mieć znak & przed nazwą.
:::
