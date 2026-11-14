---
id: php-wbudowane
title: Funkcje wbudowane
summary: Najważniejsze funkcje dla tekstów, tablic, liczb i dat w PHP.
icon: Wrench
---
PHP ma **tysiące** gotowych funkcji. Nie trzeba ich pamiętać — warto znać najczęstsze i umieć szukać w dokumentacji [php.net](https://www.php.net/manual/pl/).

## Funkcje tekstowe

| Funkcja | Działanie | Przykład → wynik |
|---|---|---|
| `strlen($s)` | długość w **bajtach** | `strlen("kot")` → `3` |
| `mb_strlen($s)` | długość w znakach (polskie litery!) | `mb_strlen("żółw")` → `4` |
| `strtoupper` / `strtolower` | wielkie / małe litery (ASCII) | |
| `mb_strtoupper` | wielkie litery z polskimi znakami | `"żółw"` → `"ŻÓŁW"` |
| `ucfirst`, `ucwords` | wielka pierwsza litera / każdego słowa | |
| `trim($s)` | usuwa białe znaki z brzegów | |
| `str_replace($a, $b, $s)` | zamiana fragmentów | |
| `substr($s, $od, $ile)` | wycinek tekstu | `substr("Warszawa", 0, 4)` → `"Wars"` |
| `strpos($s, $szukany)` | pozycja lub `false` | |
| `str_contains`, `str_starts_with` | czy zawiera / zaczyna się od (PHP 8) | |
| `explode($sep, $s)` | tekst → tablica | `explode(",", "a,b")` → `["a","b"]` |
| `implode($sep, $tab)` | tablica → tekst | |
| `str_repeat`, `str_pad`, `strrev` | powtarzanie, dopełnianie, odwracanie | |
| `sprintf`, `number_format` | formatowanie liczb i tekstów | |

```php example="Funkcje tekstowe"
<pre>
<?php
$tekst = "  programowanie w PHP jest super  ";
echo trim($tekst), "\n";
echo ucwords(trim($tekst)), "\n";
echo strlen("żółw"), " bajtów, ", mb_strlen("żółw"), " znaki\n";
echo mb_strtoupper("zażółć gęślą jaźń"), "\n";
echo str_replace("super", "fajne", $tekst), "\n";
echo substr("Kraków", 0, 3), "\n";
var_dump(strpos("Ala ma kota", "kot"));
var_dump(str_contains("Ala ma kota", "pies"));
echo sprintf("%05.2f | %-8s| %03d", 3.14159, "PHP", 7), "\n";
echo number_format(1234567.891, 2, ",", " "), " zł\n";
print_r(explode(" ", "Ala ma kota"));
```

> [!WARN]
> Funkcje bez przedrostka `mb_` liczą **bajty**, a polskie litery w UTF-8 zajmują 2 bajty. Dlatego `strlen("żółw")` to `7`! Dla polskich tekstów używaj `mb_strlen`, `mb_substr`, `mb_strtoupper`.

## Funkcje tablicowe

| Funkcja | Działanie |
|---|---|
| `count($t)` | liczba elementów |
| `array_push($t, $x)` / `$t[] = $x` | dodanie na koniec |
| `array_pop`, `array_shift`, `array_unshift` | usuwanie / dodawanie na brzegach |
| `in_array($x, $t)` | czy element istnieje |
| `array_search($x, $t)` | klucz elementu lub `false` |
| `sort`, `rsort` | sortowanie wartości (rosnąco / malejąco) |
| `asort`, `arsort`, `ksort` | sortowanie z zachowaniem kluczy / po kluczach |
| `array_sum`, `max`, `min` | suma, największa, najmniejsza |
| `array_map`, `array_filter` | przekształcanie / filtrowanie |
| `array_keys`, `array_values` | lista kluczy / wartości |
| `array_merge`, `array_slice`, `array_unique` | łączenie, wycinanie, usuwanie duplikatów |
| `range(1, 10)` | tablica liczb z zakresu |

```php example="Funkcje tablicowe"
<pre>
<?php
$oceny = [4, 5, 3, 6, 5, 2];
echo "Liczba ocen: ", count($oceny), "\n";
echo "Średnia: ", round(array_sum($oceny) / count($oceny), 2), "\n";
echo "Najlepsza: ", max($oceny), ", najgorsza: ", min($oceny), "\n";
sort($oceny);
echo "Posortowane: ", implode(", ", $oceny), "\n";
$dobre = array_filter($oceny, fn($o) => $o >= 5);
echo "Piątki i szóstki: ", implode(", ", $dobre), "\n";
$plus = array_map(fn($o) => $o + 0.5, $oceny);
echo "Z plusem: ", implode(" ", $plus), "\n";

$wyniki = ["Ola" => 88, "Jan" => 95, "Ewa" => 72];
arsort($wyniki);   // malejąco po wartości, klucze zostają
print_r($wyniki);
var_dump(in_array(95, $wyniki), array_search(72, $wyniki));
```

## Funkcje matematyczne i daty

```php example="Matematyka i daty"
<?php
echo "Pierwiastek: ", sqrt(144), "<br>";
echo "Zaokrąglenia: ", round(3.456, 2), " | ", floor(3.9), " | ", ceil(3.1), "<br>";
echo "Potęga: ", pow(2, 8), " | Moduł: ", abs(-15), "<br>";
echo "Losowa kostka: ", rand(1, 6), " | ", random_int(1, 100), "<br>";
echo "π ≈ ", round(M_PI, 4), "<br><br>";

echo "Dziś: ", date("d.m.Y"), ", godzina ", date("H:i"), "<br>";
echo "Dzień tygodnia (1-7): ", date("N"), "<br>";
$wakacje = mktime(0, 0, 0, 6, 27, (int)date("Y"));
echo "Wakacje: ", date("d.m.Y", $wakacje), "<br>";
echo "Za tydzień: ", date("Y-m-d", strtotime("+1 week"));
```

:::task id=php-09-1 title="Analiza zdania"
Zmienna `$zdanie` zawiera tekst. Wypisz (każdą informację w osobnym akapicie `<p>`):

1. `Słów: 5` — liczba słów (użyj `explode` i `count`),
2. `Wielkimi: ...` — całe zdanie wielkimi literami z polskimi znakami (`mb_strtoupper`),
3. `Najdłuższe: ...` — najdłuższe słowo w zdaniu (gdy kilka ma tę samą długość — pierwsze z nich),
4. `Posortowane: ...` — słowa posortowane alfabetycznie (`sort`), połączone przecinkiem i spacją.

Sprawdzarka przetestuje też inne zdania.

```php starter
<?php
$zdanie = "żaba skacze po zielonej łące";

```

```php solution
<?php
$zdanie = "żaba skacze po zielonej łące";
$slowa = explode(" ", $zdanie);
echo "<p>Słów: " . count($slowa) . "</p>";
echo "<p>Wielkimi: " . mb_strtoupper($zdanie) . "</p>";
$najdluzsze = "";
foreach ($slowa as $s) {
    if (mb_strlen($s) > mb_strlen($najdluzsze)) {
        $najdluzsze = $s;
    }
}
echo "<p>Najdłuższe: $najdluzsze</p>";
sort($slowa);
echo "<p>Posortowane: " . implode(", ", $slowa) . "</p>";
```
hint: $slowa = explode(" ", $zdanie); Najdłuższe słowo znajdziesz pętlą foreach porównując mb_strlen().
:::

## Wyrażenia regularne w PHP

Funkcje `preg_*` korzystają z tej samej składni wzorców co JavaScript (wzorzec zapisujemy w ukośnikach, np. `"/^\d{2}-\d{3}$/"`):

| Funkcja | Działanie |
|---|---|
| `preg_match($wzorzec, $tekst, $dopasowania)` | czy tekst pasuje (1 / 0) |
| `preg_match_all(...)` | liczba i lista wszystkich dopasowań |
| `preg_replace($wzorzec, $zamiana, $tekst)` | zamiana dopasowań |
| `preg_split($wzorzec, $tekst)` | podział tekstu wzorcem |

```php example="preg_match i preg_replace"
<pre>
<?php
var_dump(preg_match('/^\d{2}-\d{3}$/', '30-001'));
preg_match('/(\d{4})-(\d{2})-(\d{2})/', 'Data: 2024-06-27', $m);
echo "Rok: $m[1], miesiąc: $m[2], dzień: $m[3]\n";
preg_match_all('/\d+/', 'Mam 3 koty, 12 rybek i 1 psa', $liczby);
echo "Liczby: ", implode(", ", $liczby[0]), "\n";
echo preg_replace('/\s+/', ' ', "za    dużo     spacji"), "\n";
echo preg_replace('/(\d{3})(\d{3})(\d{3})/', '$1-$2-$3', '600700800'), "\n";
print_r(preg_split('/[,;]\s*/', 'jabłka, gruszki;śliwki'));
?>
</pre>
```

:::task id=php-wbudowane-2 title="Formatowanie danych klienta"
Dane klienta są „brudne”. Używając funkcji wbudowanych, wypisz trzy akapity `<p>`:

1. `Imię: Jan Kowalski` — z `$nazwa`: usuń zbędne spacje na brzegach (`trim`) i ustaw wielkie pierwsze litery słów, a resztę małe (`ucwords` + `strtolower`),
2. `Telefon: 600-700-800` — z `$telefon` usuń wszystko, co nie jest cyfrą (`preg_replace`), a następnie wstaw myślniki co 3 cyfry,
3. `Saldo: 1 234,50 zł` — sformatuj `$saldo` funkcją `number_format` (2 miejsca, przecinek dziesiętny, spacja jako separator tysięcy).

Sprawdzarka zmieni dane wejściowe.

```php starter
<?php
$nazwa = "   jAN kowALSKI ";
$telefon = "+48 600 700 800";
$saldo = 1234.5;

```

```php solution
<?php
$nazwa = "   jAN kowALSKI ";
$telefon = "+48 600 700 800";
$saldo = 1234.5;

echo "<p>Imię: " . ucwords(strtolower(trim($nazwa))) . "</p>";
$cyfry = preg_replace('/\D/', '', $telefon);
$cyfry = substr($cyfry, -9);
echo "<p>Telefon: " . implode("-", str_split($cyfry, 3)) . "</p>";
echo "<p>Saldo: " . number_format($saldo, 2, ",", " ") . " zł</p>";
```
hint: preg_replace('/\D/', '', $telefon) zostawia same cyfry. Weź ostatnie 9 (substr($cyfry, -9)), podziel str_split($cyfry, 3) i połącz implode("-", ...).
:::
