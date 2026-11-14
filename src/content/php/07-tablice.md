---
id: php-tablice
title: Tablice
summary: Tablice indeksowane, asocjacyjne i wielowymiarowe, dodawanie, usuwanie, sortowanie i przeglądanie danych.
icon: Layers
---
## Tablica w PHP

Tablica (`array`) to najważniejsza struktura danych w PHP. W jednej zmiennej przechowuje wiele wartości, z których każda ma swój **klucz**. W PHP jeden typ tablicy obsługuje zarówno listy, jak i „słowniki”.

```php
<?php
$owoce = ["jabłko", "banan", "śliwka"];            // nowy zapis (zalecany)
$owoce2 = array("jabłko", "banan", "śliwka");      // stary zapis — działa tak samo
$pusta = [];
```

## Tablice indeksowane

Klucze są numerowane automatycznie **od 0**:

```php example="Lista i jej indeksy"
<pre>
<?php
$miasta = ["Warszawa", "Kraków", "Gdańsk"];
echo $miasta[0], "\n";               // Warszawa
echo $miasta[count($miasta) - 1], "\n"; // ostatni element

$miasta[] = "Poznań";                // dodanie na koniec
$miasta[1] = "Wrocław";              // zmiana elementu
unset($miasta[0]);                   // usunięcie (indeksy NIE są przenumerowane!)
print_r($miasta);

$miasta = array_values($miasta);     // ponowne ponumerowanie od 0
print_r($miasta);
echo "Liczba miast: ", count($miasta);
?>
</pre>
```

> [!WARN]
> Odwołanie do nieistniejącego klucza powoduje ostrzeżenie `Warning: Undefined array key`. Sprawdzaj klucze funkcją `isset($tab[$k])` lub `array_key_exists($k, $tab)`, albo używaj operatora `??`.

## Tablice asocjacyjne

Kluczami mogą być **teksty** — wtedy tablica opisuje cechy obiektu, podobnie jak obiekt w JavaScripcie:

```php example="Tablica asocjacyjna"
<?php
$uczen = [
    "imie" => "Kasia",
    "nazwisko" => "Nowak",
    "klasa" => "3b",
    "srednia" => 4.85,
];
echo "<p>{$uczen['imie']} {$uczen['nazwisko']} ({$uczen['klasa']})</p>";

$uczen["email"] = "kasia@szkola.pl";   // nowy klucz
$uczen["srednia"] = 5.0;                // zmiana

foreach ($uczen as $klucz => $wartosc) {
    echo "<b>$klucz</b>: $wartosc<br>";
}
echo "<p>Klucze: " . implode(", ", array_keys($uczen)) . "</p>";
var_dump(isset($uczen["telefon"]), array_key_exists("email", $uczen));
```

## Tablice wielowymiarowe

Elementem tablicy może być inna tablica. Tak zwykle wyglądają dane z bazy danych — **lista rekordów**:

```php example="Lista uczniów (tablica tablic)"
<?php
$klasa = [
    ["imie" => "Ania", "oceny" => [5, 4, 6]],
    ["imie" => "Bartek", "oceny" => [3, 3, 4]],
    ["imie" => "Celina", "oceny" => [6, 5, 6]],
];
echo $klasa[2]["oceny"][0], "<br>";   // pierwsza ocena Celiny: 6
?>
<table border="1" cellpadding="5">
  <tr><th>Imię</th><th>Oceny</th><th>Średnia</th></tr>
  <?php foreach ($klasa as $u): ?>
    <?php $sr = round(array_sum($u['oceny']) / count($u['oceny']), 2); ?>
    <tr>
      <td><?= $u['imie'] ?></td>
      <td><?= implode(", ", $u['oceny']) ?></td>
      <td><?= $sr ?></td>
    </tr>
  <?php endforeach; ?>
</table>
```

## Sortowanie

| Funkcja | Sortuje | Klucze |
|---|---|---|
| `sort` / `rsort` | wartości rosnąco / malejąco | numeruje od nowa |
| `asort` / `arsort` | wartości rosnąco / malejąco | **zachowuje** |
| `ksort` / `krsort` | po kluczach | zachowuje |
| `usort($t, fn)` | według własnej funkcji porównującej | numeruje od nowa |

```php example="Sortowanie tablic"
<pre>
<?php
$wyniki = ["Ola" => 88, "Jan" => 95, "Ewa" => 72];
arsort($wyniki);
print_r($wyniki);       // ranking od najlepszego

ksort($wyniki);
print_r($wyniki);       // alfabetycznie po imieniu

$produkty = [
    ["nazwa" => "Kubek", "cena" => 25],
    ["nazwa" => "Długopis", "cena" => 4],
    ["nazwa" => "Plecak", "cena" => 149],
];
usort($produkty, fn($a, $b) => $a["cena"] <=> $b["cena"]);
echo implode(" < ", array_column($produkty, "nazwa"));
?>
</pre>
```

> [!TIP]
> Operator `<=>` („statek kosmiczny”) jest stworzony do funkcji porównujących: zwraca -1, 0 lub 1. Aby sortować malejąco, zamień miejscami: `$b["cena"] <=> $a["cena"]`.

## Przydatne operacje

```php example="Destrukturyzacja, spread i array_column"
<pre>
<?php
[$pierwszy, $drugi] = ["złoto", "srebro", "brąz"];
echo "$pierwszy, $drugi\n";

["imie" => $imie, "wiek" => $wiek] = ["imie" => "Tomek", "wiek" => 17];
echo "$imie ma $wiek lat\n";

$a = [1, 2];
$b = [3, 4];
print_r([...$a, ...$b, 5]);                    // łączenie tablic
print_r(array_merge(["x" => 1], ["y" => 2]));

$osoby = [["imie" => "Ala", "wiek" => 15], ["imie" => "Ola", "wiek" => 17]];
print_r(array_column($osoby, "wiek", "imie")); // imię => wiek
print_r(array_count_values(["a", "b", "a", "c", "a"]));
?>
</pre>
```

> [!INFO]
> W PHP tablice są przekazywane i przypisywane **przez wartość** (kopiowane), inaczej niż w JavaScripcie. Po `$b = $a; $b[] = 5;` tablica `$a` pozostaje bez zmian.

:::task id=php-tablice-1 title="Dziennik ocen"
W tablicy asocjacyjnej `$oceny` kluczami są przedmioty, a wartościami tablice ocen. Wygeneruj tabelę `<table>`, w której każdy wiersz `<tr>` ma trzy komórki `<td>`:

1. nazwa przedmiotu,
2. oceny połączone przecinkiem i spacją (`implode`),
3. średnia zaokrąglona do 2 miejsc (`round`).

Wiersze mają być posortowane **alfabetycznie po nazwie przedmiotu** (`ksort`).

```php starter
<?php
$oceny = [
    "matematyka" => [5, 4, 4],
    "biologia" => [6, 5],
    "fizyka" => [3, 4, 2, 3],
];

```

```php solution
<?php
$oceny = [
    "matematyka" => [5, 4, 4],
    "biologia" => [6, 5],
    "fizyka" => [3, 4, 2, 3],
];
ksort($oceny);
echo "<table>";
foreach ($oceny as $przedmiot => $lista) {
    $srednia = round(array_sum($lista) / count($lista), 2);
    echo "<tr><td>$przedmiot</td><td>" . implode(", ", $lista) . "</td><td>$srednia</td></tr>";
}
echo "</table>";
```
hint: ksort($oceny); a potem foreach ($oceny as $przedmiot => $lista). Średnia: round(array_sum($lista) / count($lista), 2).
:::

:::task id=php-tablice-2 title="Ranking graczy"
Tablica `$gracze` zawiera tablice asocjacyjne z kluczami `nick` i `punkty`. Wygeneruj listę numerowaną `<ol>` z **trzema najlepszymi** graczami (najwięcej punktów na górze), w formacie `<li>nick — 150 pkt</li>`.

Użyj `usort` z operatorem `<=>` i `array_slice`. Sprawdzarka zmieni dane graczy.

```php starter
<?php
$gracze = [
    ["nick" => "Kot99", "punkty" => 120],
    ["nick" => "Rakieta", "punkty" => 310],
    ["nick" => "Ninja", "punkty" => 95],
    ["nick" => "Smok", "punkty" => 150],
    ["nick" => "Zenek", "punkty" => 210],
];

```

```php solution
<?php
$gracze = [
    ["nick" => "Kot99", "punkty" => 120],
    ["nick" => "Rakieta", "punkty" => 310],
    ["nick" => "Ninja", "punkty" => 95],
    ["nick" => "Smok", "punkty" => 150],
    ["nick" => "Zenek", "punkty" => 210],
];
usort($gracze, fn($a, $b) => $b["punkty"] <=> $a["punkty"]);
echo "<ol>";
foreach (array_slice($gracze, 0, 3) as $g) {
    echo "<li>{$g['nick']} — {$g['punkty']} pkt</li>";
}
echo "</ol>";
```
hint: Sortowanie malejąco: usort($gracze, fn($a, $b) => $b["punkty"] <=> $a["punkty"]); potem array_slice($gracze, 0, 3).
:::
