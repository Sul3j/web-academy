---
id: php-petle
title: Pętle
summary: for, while, do…while i foreach — generowanie list i tabel HTML.
icon: Repeat
---
## for, while, do…while

Pętle w PHP działają tak samo jak w JavaScripcie — różnią się tylko zmiennymi z `$`:

```php example="Trzy rodzaje pętli"
<?php
echo "<b>for:</b> ";
for ($i = 1; $i <= 5; $i++) {
    echo $i, " ";
}

echo "<br><b>while:</b> ";
$n = 1;
while ($n < 100) {
    echo $n, " ";
    $n *= 2;
}

echo "<br><b>do...while:</b> ";
$x = 10;
do {
    echo "wykonano dla x=$x";
    $x++;
} while ($x < 5);
```

## foreach — pętla po tablicach

`foreach` to najczęściej używana pętla w PHP. Przechodzi po wszystkich elementach tablicy:

```php
foreach ($tablica as $wartosc) { ... }
foreach ($tablica as $klucz => $wartosc) { ... }
```

```php example="foreach z kluczami"
<?php
$owoce = ["jabłko", "gruszka", "śliwka"];
echo "<ol>";
foreach ($owoce as $owoc) {
    echo "<li>$owoc</li>";
}
echo "</ol>";

$stolice = ["Polska" => "Warszawa", "Niemcy" => "Berlin", "Czechy" => "Praga"];
foreach ($stolice as $kraj => $miasto) {
    echo "Stolicą kraju $kraj jest $miasto.<br>";
}
```

## Generowanie tabel HTML

Pętle zagnieżdżone świetnie nadają się do budowania tabel:

```php example="Tabliczka mnożenia"
<style>td{border:1px solid #ccc;padding:4px 8px;text-align:right} .p{background:#eef2ff}</style>
<table>
<?php
for ($w = 1; $w <= 6; $w++) {
    echo "<tr>";
    for ($k = 1; $k <= 6; $k++) {
        $klasa = ($w == $k) ? ' class="p"' : '';
        echo "<td$klasa>" . ($w * $k) . "</td>";
    }
    echo "</tr>";
}
?>
</table>
```

## break i continue

`break` przerywa pętlę, `continue` przechodzi do kolejnego obiegu. W PHP można podać liczbę poziomów: `break 2;` wychodzi z dwóch zagnieżdżonych pętli.

> [!WARN]
> Pętla nieskończona w PHP zablokuje serwer do momentu przekroczenia limitu czasu (`max_execution_time`, domyślnie 30 s). Symulator przerwie ją wcześniej i pokaże błąd `Maximum execution time exceeded`.

:::task id=php-06-1 title="Lista parzystych liczb"
Za pomocą pętli **for** wygeneruj listę wypunktowaną `<ul>` z liczbami **parzystymi od 2 do 20**, każda w osobnym `<li>`:

```html
<ul><li>2</li><li>4</li> ... <li>20</li></ul>
```

```php starter
<?php

```

```php solution
<?php
echo "<ul>";
for ($i = 2; $i <= 20; $i += 2) {
    echo "<li>$i</li>";
}
echo "</ul>";
```
hint: Zacznij od $i = 2 i zwiększaj o 2 ($i += 2). Przed pętlą wypisz <ul>, po pętli </ul>.
:::

:::task id=php-06-2 title="Cennik z tablicy"
W tablicy asocjacyjnej `$cennik` klucze to nazwy produktów, a wartości to ceny. Za pomocą **foreach** wygeneruj tabelę `<table>`, w której każdy wiersz `<tr>` ma dwie komórki `<td>`: nazwę i cenę z dopiskiem ` zł` (np. `<td>Kawa</td><td>9 zł</td>`).

```php starter
<?php
$cennik = ["Kawa" => 9, "Herbata" => 6, "Sok" => 7, "Ciastko" => 5];

```

```php solution
<?php
$cennik = ["Kawa" => 9, "Herbata" => 6, "Sok" => 7, "Ciastko" => 5];
echo "<table>";
foreach ($cennik as $nazwa => $cena) {
    echo "<tr><td>$nazwa</td><td>$cena zł</td></tr>";
}
echo "</table>";
```
hint: foreach ($cennik as $nazwa => $cena) { echo "<tr><td>$nazwa</td><td>$cena zł</td></tr>"; }
:::
