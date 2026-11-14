---
id: php-debugowanie
title: Testy i debugowanie
summary: var_dump, print_r, rodzaje błędów PHP, wyjątki try/catch, error_log i proste testy asercjami.
icon: Bug
---
## Podglądanie zmiennych

| Funkcja | Kiedy używać |
|---|---|
| `var_dump($x)` | dokładny **typ i wartość** — najlepsza do szukania błędów |
| `print_r($x)` | czytelny podgląd tablic i obiektów |
| `var_export($x)` | wynik jako poprawny kod PHP |
| `echo "<pre>"; ... echo "</pre>";` | zachowuje wcięcia w przeglądarce |
| `gettype($x)`, `get_debug_type($x)` | sam typ |

```php example="var_dump vs print_r"
<pre>
<?php
$uczen = ["imie" => "Ola", "oceny" => [5, 4], "aktywny" => true, "telefon" => null];
print_r($uczen);
echo "\n";
var_dump($uczen);
echo "\n";
var_export($uczen);
?>
</pre>
```

> [!TIP]
> `print_r` nie odróżnia `false`, `null` i pustego tekstu (wszystkie wyświetla jako nic). Gdy coś „dziwnie” działa — użyj `var_dump`.

## Rodzaje błędów PHP

| Poziom | Przykład | Czy skrypt działa dalej? |
|---|---|---|
| **Parse error** | brak średnika, nawiasu | ❌ skrypt w ogóle się nie uruchamia |
| **Fatal error** | wywołanie nieistniejącej funkcji, nieobsłużony wyjątek | ❌ przerywa działanie |
| **Warning** | nieistniejąca zmienna lub klucz tablicy, brak pliku | ✅ tak |
| **Notice / Deprecated** | przestarzała funkcja, drobne problemy | ✅ tak |

```php example="Ostrzeżenia i błąd krytyczny"
<?php
echo "Start<br>";
echo $niezdefiniowana;             // Warning: Undefined variable
$tab = ["a" => 1];
echo $tab["b"];                    // Warning: Undefined array key
echo strlen(null);                 // Deprecated: Passing null...
echo "<br>Ten tekst się wyświetli<br>";
nieistniejacaFunkcja();            // Fatal error — koniec
echo "A ten już nie";
```

Zwróć uwagę na żółty pasek pod podglądem — symulator zbiera tam wszystkie ostrzeżenia z numerami linii.

> [!INFO]
> Na serwerze deweloperskim błędy powinny być **widoczne** (`display_errors = On`, `error_reporting(E_ALL)`). Na serwerze produkcyjnym wyłączamy ich wyświetlanie (zdradzają szczegóły aplikacji) i zapisujemy je do pliku logów.

## Wyjątki — try / catch / finally

Wyjątek to obiekt opisujący błąd, który można **złapać** i obsłużyć. Własne wyjątki rzucamy instrukcją `throw`:

```php example="Własne wyjątki"
<?php
function pobierzCene(array $cennik, string $produkt): float {
    if (!array_key_exists($produkt, $cennik)) {
        throw new InvalidArgumentException("Nie ma produktu: $produkt");
    }
    if ($cennik[$produkt] < 0) {
        throw new RangeException("Ujemna cena produktu $produkt");
    }
    return $cennik[$produkt];
}

$cennik = ["kawa" => 9.5, "sok" => -2];
foreach (["kawa", "herbata", "sok"] as $p) {
    try {
        echo "$p: ", pobierzCene($cennik, $p), " zł<br>";
    } catch (InvalidArgumentException $e) {
        echo "⚠ Błąd danych: ", $e->getMessage(), "<br>";
    } catch (Exception $e) {
        echo "⚠ Inny błąd (", get_class($e), "): ", $e->getMessage(), "<br>";
    } finally {
        echo "<small>— sprawdzono $p</small><br>";
    }
}

try {
    echo intdiv(10, 0);
} catch (DivisionByZeroError $e) {
    echo "Złapano błąd silnika PHP: ", $e->getMessage();
}
```

## Proste testy

Zanim użyjesz funkcji w aplikacji, warto sprawdzić ją kilkoma przypadkami testowymi. Prosty „framework testowy” można napisać samemu:

```php example="Mini testy jednostkowe"
<?php
function czyPalindrom(string $s): bool {
    $s = mb_strtolower(str_replace(" ", "", $s));
    return $s === implode("", array_reverse(mb_str_split($s)));
}

function testuj(string $opis, $wynik, $oczekiwany): void {
    $ok = $wynik === $oczekiwany;
    echo ($ok ? "✅" : "❌") . " $opis";
    if (!$ok) echo " — oczekiwano " . var_export($oczekiwany, true) . ", jest " . var_export($wynik, true);
    echo "<br>";
}

testuj("kajak to palindrom", czyPalindrom("kajak"), true);
testuj("Kobyła ma mały bok", czyPalindrom("Kobyła ma mały bok"), true);
testuj("php nie jest palindromem", czyPalindrom("php7"), false);
testuj("pusty tekst", czyPalindrom(""), true);
```

W profesjonalnych projektach używa się narzędzia **PHPUnit** i debuggera **Xdebug** (pozwala zatrzymać program w wybranej linii i podejrzeć zmienne).

:::task id=php-16-1 title="Znajdź i popraw błędy"
Poniższy skrypt ma obliczyć średnią ocen i wypisać `<p>Średnia: 4.5</p>`, ale zawiera **trzy błędy** (zobacz komunikaty i ostrzeżenia po uruchomieniu). Popraw je tak, aby skrypt działał **bez żadnych ostrzeżeń**.

```php starter
<?php
$oceny = [5, 4, 6, 3];
$suma = 0;
foreach ($oceny as $ocena) {
    $suma += $ocena
}
$srednia = $suma / count($ocena);
echo "<p>Średnia: $srednie</p>";
```

```php solution
<?php
$oceny = [5, 4, 6, 3];
$suma = 0;
foreach ($oceny as $ocena) {
    $suma += $ocena;
}
$srednia = $suma / count($oceny);
echo "<p>Średnia: $srednia</p>";
```
hint: Brakuje średnika w pętli, count() powinien liczyć tablicę $oceny (nie $ocena), a w echo jest literówka w nazwie zmiennej.
:::

:::task id=php-16-2 title="Bezpieczne dzielenie"
Napisz funkcję `podziel(float $a, float $b): float`, która rzuca wyjątek `InvalidArgumentException` z komunikatem `Dzielenie przez zero`, gdy `$b` jest równe 0, a w przeciwnym razie zwraca iloraz.

Następnie wywołaj ją w bloku `try/catch` dla `10` i `0`. W `catch` wypisz `<p class="blad">Błąd: Dzielenie przez zero</p>` (użyj `getMessage()`).

```php starter
<?php

```

```php solution
<?php
function podziel(float $a, float $b): float {
    if ($b == 0) {
        throw new InvalidArgumentException("Dzielenie przez zero");
    }
    return $a / $b;
}

try {
    echo podziel(10, 0);
} catch (InvalidArgumentException $e) {
    echo '<p class="blad">Błąd: ' . $e->getMessage() . '</p>';
}
```
hint: throw new InvalidArgumentException("Dzielenie przez zero"); a w catch: echo '<p class="blad">Błąd: ' . $e->getMessage() . '</p>';
:::
