---
id: php-zmienne
title: Zmienne i stałe
summary: Składnia $zmienna, typy danych, var_dump, interpolacja w cudzysłowach, define i const.
icon: Variable
---
## Zmienne w PHP

Nazwa zmiennej zawsze zaczyna się od znaku **`$`**. Zmiennej nie trzeba deklarować — powstaje przy pierwszym przypisaniu. PHP jest językiem **dynamicznie typowanym**: typ wynika z wartości.

```php
<?php
$imie = "Kuba";       // string
$wiek = 17;           // int
$wzrost = 1.82;       // float
$uczen = true;        // bool
$oceny = [5, 4, 6];   // array
$nic = null;          // null
```

Zasady nazewnictwa: litery, cyfry i `_`, nie można zaczynać od cyfry, **wielkość liter ma znaczenie** (`$Wiek` ≠ `$wiek`). Popularne style: `$liczbaUczniow` (camelCase) lub `$liczba_uczniow` (snake_case).

## Typy danych i var_dump

| Typ | Przykład | `gettype()` |
|---|---|---|
| `int` | `42`, `-7`, `0x1A` | integer |
| `float` | `3.14`, `1.5e3` | double |
| `string` | `"tekst"`, `'tekst'` | string |
| `bool` | `true`, `false` | boolean |
| `array` | `[1, 2]`, `["a" => 1]` | array |
| `null` | `null` | NULL |
| `object` | `new DateTime()` | object |

Funkcja `var_dump()` pokazuje **typ i wartość** — to podstawowe narzędzie do sprawdzania zmiennych:

```php example="var_dump i typy"
<pre>
<?php
$wiek = 17;
$srednia = 4.75;
$imie = "Zosia";
$zdal = true;
var_dump($wiek, $srednia, $imie, $zdal, null);
echo gettype($srednia), "\n";
var_dump(10 / 4, 10 / 5, "5" + 5, "3.5" * 2);
?>
</pre>
```

> [!INFO]
> Zwróć uwagę: `10 / 5` daje `int(2)`, ale `10 / 4` daje `float(2.5)`. PHP sam dobiera typ wyniku. Tekst `"5"` w działaniu matematycznym zostaje zamieniony na liczbę.

## Cudzysłowy " " a apostrofy ' '

To ważna różnica w PHP:

- w **cudzysłowach** `"..."` zmienne są **podstawiane** (interpolacja), działają też `\n`, `\t`,
- w **apostrofach** `'...'` tekst jest dosłowny — `$imie` zostaje napisem `$imie`.

```php example="Interpolacja i konkatenacja"
<?php
$imie = "Kamil";
$punkty = ["mat" => 95, "pol" => 80];

echo "Cześć, $imie!<br>";               // podstawienie
echo 'Cześć, $imie!<br>';               // dosłownie
echo "Matematyka: {$punkty['mat']} pkt<br>"; // tablica w klamrach
echo 'Łączenie ' . $imie . ' kropką<br>';    // konkatenacja operatorem .
$tekst = "Ala";
$tekst .= " ma kota";                    // dopisanie do zmiennej
echo $tekst;
```

## Stałe

Stała to wartość, której **nie można zmienić**. Nazwy stałych piszemy wielkimi literami **bez** znaku `$`:

```php example="define i const"
<?php
define("SZKOLA", "Technikum nr 1");
const VAT = 0.23;
const MAX_UCZNIOW = 30;

echo SZKOLA, "<br>";
echo "Cena brutto: ", 100 * (1 + VAT), " zł<br>";
echo "Limit miejsc: " . MAX_UCZNIOW . "<br>";
echo "Wersja PHP: ", PHP_VERSION;   // stała wbudowana
```

> [!WARN]
> Stałych nie podstawia się w cudzysłowach: `"Limit: MAX_UCZNIOW"` wypisze dosłownie `MAX_UCZNIOW`. Używaj konkatenacji: `"Limit: " . MAX_UCZNIOW`.

:::task id=php-03-1 title="Paragon"
Utwórz:

- stałą `VAT` o wartości `0.23` (za pomocą `const` lub `define`),
- zmienne `$produkt` (wartość `"Plecak"`) i `$cenaNetto` (wartość `120`),
- zmienną `$cenaBrutto` obliczoną jako netto powiększone o VAT.

Następnie wypisz akapit dokładnie w formacie (użyj interpolacji w cudzysłowach):

`<p>Produkt: Plecak, cena brutto: 147.6 zł</p>`

```php starter
<?php
// Twój kod:

```

```php solution
<?php
const VAT = 0.23;
$produkt = "Plecak";
$cenaNetto = 120;
$cenaBrutto = $cenaNetto * (1 + VAT);
echo "<p>Produkt: $produkt, cena brutto: $cenaBrutto zł</p>";
```
hint: $cenaBrutto = $cenaNetto * (1 + VAT); a potem echo "<p>Produkt: $produkt, cena brutto: $cenaBrutto zł</p>";
:::

## Rzutowanie typów

Typ wartości można zmienić jawnie, pisząc nazwę typu w nawiasie — to **rzutowanie** (*casting*). Przydaje się szczególnie przy danych z formularzy, które zawsze są tekstami:

```php example="Rzutowanie i sprawdzanie typów"
<pre>
<?php
$tekst = "42 jabłka";
var_dump((int) $tekst);       // int(42)
var_dump((float) "3.99");     // float(3.99)
var_dump((bool) "0");         // bool(false) — "0" jest fałszywe!
var_dump((bool) "false");     // bool(true)  — niepusty tekst
var_dump((string) 15);        // string(2) "15"
var_dump((array) "a");        // array(1) { [0]=> "a" }
var_dump(intval("0x1A", 16), is_numeric("12.5"), is_numeric("12abc"));
?>
</pre>
```

> [!TIP]
> Wartości „fałszywe” w PHP to: `false`, `0`, `0.0`, `""`, `"0"`, `[]` (pusta tablica) i `null`. Uwaga: w przeciwieństwie do JavaScriptu `"0"` jest w PHP fałszywe!

:::task id=php-03-2 title="Rzutowanie danych z formularza"
Zmienna `$dane` zawiera tekst `"17.5"` pochodzący z formularza. Wypisz w `<pre>` wynik `var_dump` dla czterech wartości (w tej kolejności):

1. `$dane` bez zmian,
2. `$dane` rzutowanego na `int`,
3. `$dane` rzutowanego na `float`,
4. `$dane` rzutowanego na `bool`.

Użyj **jednego** wywołania `var_dump` z czterema argumentami.

```php starter
<?php
$dane = "17.5";
?>
<pre>

</pre>
```

```php solution
<?php
$dane = "17.5";
?>
<pre>
<?php var_dump($dane, (int) $dane, (float) $dane, (bool) $dane); ?>
</pre>
```
hint: var_dump($dane, (int) $dane, (float) $dane, (bool) $dane);
:::
