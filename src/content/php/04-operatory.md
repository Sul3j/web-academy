---
id: php-operatory
title: Operatory
summary: Arytmetyka, konkatenacja, porównania (== i ===), spaceship <=>, operatory logiczne i ??.
icon: Calculator
---
## Operatory arytmetyczne i przypisania

| Operator | Działanie | Przykład | Wynik |
|---|---|---|---|
| `+ - * /` | podstawowe działania | `7 / 2` | `3.5` |
| `%` | reszta z dzielenia | `7 % 2` | `1` |
| `**` | potęgowanie | `2 ** 5` | `32` |
| `intdiv(a, b)` | dzielenie całkowite (funkcja) | `intdiv(7, 2)` | `3` |
| `+= -= *= /= %=` | działanie z przypisaniem | `$x += 5` | |
| `++ --` | inkrementacja / dekrementacja | `$i++` | |

## Konkatenacja — operator kropki

W PHP teksty łączymy **kropką** `.`, a nie plusem! Operator `.=` dopisuje tekst do zmiennej.

```php example="Kropka a plus"
<?php
$a = "10";
$b = "5";
echo $a . $b, "<br>";   // "105" — sklejenie tekstów
echo $a + $b, "<br>";   // 15   — dodawanie (teksty zamienione na liczby)

$html = "<ul>";
$html .= "<li>Pierwszy</li>";
$html .= "<li>Drugi</li>";
$html .= "</ul>";
echo $html;
```

## Operatory porównania

| Operator | Znaczenie |
|---|---|
| `==` | równe po konwersji typów |
| `===` | identyczne: ta sama wartość **i typ** |
| `!=`, `<>` | różne |
| `!==` | nieidentyczne |
| `< > <= >=` | mniejsze, większe… |
| `<=>` | „statek kosmiczny”: zwraca `-1`, `0` lub `1` |

```php example="== kontra ==="
<pre>
<?php
var_dump(5 == "5");      // true  — wartość taka sama
var_dump(5 === "5");     // false — różne typy
var_dump(0 == "");       // false (od PHP 8)
var_dump(null == false); // true
var_dump(1.0 === 1);     // false — float i int
var_dump(3 <=> 7, 7 <=> 7, 9 <=> 7);
?>
</pre>
```

> [!TIP]
> Domyślnie używaj `===`. Szczególnie ważne przy funkcjach, które mogą zwrócić `0` lub `false` — np. `strpos()` zwraca `0`, gdy tekst jest na samym początku, a `false`, gdy go nie ma.

## Operatory logiczne

| Operator | Znaczenie |
|---|---|
| `&&` lub `and` | i (oba warunki) |
| `\|\|` lub `or` | lub (co najmniej jeden) |
| `!` | negacja |
| `xor` | dokładnie jeden z dwóch |

## Operator ?? (null coalescing)

`$a ?? $b` zwraca `$a`, jeśli istnieje i nie jest `null`, w przeciwnym razie `$b`. Nie generuje ostrzeżenia o nieistniejącej zmiennej — to bardzo przydatne przy formularzach:

```php example="?? i operator trójargumentowy"
<?php
$nick = $_GET['nick'] ?? 'Gość';
echo "Witaj, $nick!<br>";

$wiek = 16;
echo $wiek >= 18 ? "dorosły" : "niepełnoletni", "<br>";

$punkty = 0;
echo $punkty ?: "brak punktów";   // ?: — skrót, gdy wartość jest „pusta”
```

:::task id=php-04-1 title="Kalkulator czasu"
Zmienna `$sekundy` zawiera liczbę sekund. Oblicz, ile to pełnych **godzin**, **minut** i pozostałych **sekund** (użyj `intdiv` i `%`), a następnie wypisz wynik w formacie:

`3725 s = 1 h 2 min 5 s`

Sprawdzarka przetestuje kod dla różnych wartości `$sekundy`.

```php starter
<?php
$sekundy = 3725;

```

```php solution
<?php
$sekundy = 3725;
$h = intdiv($sekundy, 3600);
$min = intdiv($sekundy % 3600, 60);
$s = $sekundy % 60;
echo "$sekundy s = $h h $min min $s s";
```
hint: Godziny: intdiv($sekundy, 3600). Minuty: intdiv($sekundy % 3600, 60). Sekundy: $sekundy % 60.
:::

:::task id=php-04-2 title="Porównywarka cen"
Zmienne `$cenaA` i `$cenaB` zawierają ceny dwóch sklepów. Wypisz akapit `<p>`:

- `Taniej w sklepie A o 15 zł` — gdy A jest tańszy,
- `Taniej w sklepie B o 15 zł` — gdy B jest tańszy,
- `Ceny są równe` — gdy są takie same.

Wynik porównania uzyskaj operatorem `<=>` i obsłuż go instrukcją `match`. Różnicę cen podaj jako wartość dodatnią (`abs`).

```php starter
<?php
$cenaA = 120;
$cenaB = 135;

```

```php solution
<?php
$cenaA = 120;
$cenaB = 135;
$roznica = abs($cenaA - $cenaB);
echo match ($cenaA <=> $cenaB) {
    -1 => "<p>Taniej w sklepie A o $roznica zł</p>",
    1 => "<p>Taniej w sklepie B o $roznica zł</p>",
    0 => "<p>Ceny są równe</p>",
};
```
hint: $cenaA <=> $cenaB zwraca -1, 0 lub 1 — te trzy wartości wpisz jako gałęzie match.
:::
