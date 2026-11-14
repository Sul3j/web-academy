---
id: php-pliki
title: Obsługa plików
summary: file_get_contents, file_put_contents, file(), fopen/fgets/fwrite, dopisywanie i pliki CSV.
icon: FileText
---
## Szybki odczyt i zapis

Najprostsze funkcje działają na **całym pliku naraz**:

| Funkcja | Działanie |
|---|---|
| `file_get_contents($plik)` | zwraca całą zawartość jako tekst (`false`, gdy plik nie istnieje) |
| `file_put_contents($plik, $dane)` | zapisuje (nadpisuje!) plik, zwraca liczbę bajtów |
| `file_put_contents($plik, $dane, FILE_APPEND)` | dopisuje na końcu pliku |
| `file($plik)` | zwraca **tablicę linii** |
| `file_exists($plik)` | czy plik istnieje |
| `unlink($plik)` | usuwa plik |
| `filesize($plik)` | rozmiar w bajtach |

> [!INFO]
> Symulator ma wirtualny dysk serwera. Pliki tworzone przez skrypty zobaczysz w zakładce **Serwer → Pliki na serwerze**, a jeśli plik jest też otwarty w edytorze — jego zakładka zaktualizuje się automatycznie.

```php example="Zapis, dopisywanie i odczyt"
<?php
file_put_contents("notatki.txt", "Pierwsza linia\n");
file_put_contents("notatki.txt", "Druga linia\n", FILE_APPEND);
file_put_contents("notatki.txt", "Trzecia linia\n", FILE_APPEND);

echo "<h3>Cała zawartość:</h3><pre>", file_get_contents("notatki.txt"), "</pre>";

$linie = file("notatki.txt", FILE_IGNORE_NEW_LINES);
echo "<h3>Linie (", count($linie), "):</h3><ol>";
foreach ($linie as $l) echo "<li>$l</li>";
echo "</ol>Rozmiar: ", filesize("notatki.txt"), " B";
```

## Odczyt pliku z danymi

Plik może być częścią projektu — tak jak `uczniowie.txt` poniżej (zobacz zakładki nad edytorem):

```php example="Przetwarzanie pliku z danymi"
<?php
if (!file_exists("uczniowie.txt")) {
    die("Brak pliku z danymi!");
}
$linie = file("uczniowie.txt", FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
echo "<table border='1' cellpadding='4'><tr><th>Imię</th><th>Klasa</th><th>Średnia</th></tr>";
foreach ($linie as $linia) {
    [$imie, $klasa, $srednia] = explode(";", $linia);
    echo "<tr><td>$imie</td><td>$klasa</td><td>$srednia</td></tr>";
}
echo "</table>";
```
```text file=uczniowie.txt
Anna;3a;4.85
Bartosz;2b;3.70
Celina;3a;5.20
```

## Praca ze strumieniem: fopen, fgets, fwrite, fclose

Przy dużych plikach lepiej czytać je **linia po linii**. Otwieramy plik funkcją `fopen()` z trybem:

| Tryb | Znaczenie |
|---|---|
| `"r"` | tylko odczyt (plik musi istnieć) |
| `"w"` | zapis — **czyści** plik lub tworzy nowy |
| `"a"` | dopisywanie na końcu (tworzy, jeśli brak) |
| `"x"` | tworzy nowy plik — błąd, jeśli już istnieje |
| `"r+"`, `"w+"`, `"a+"` | odczyt i zapis |

```php example="fopen i pętla while"
<?php
$f = fopen("log.txt", "w");
for ($i = 1; $i <= 3; $i++) {
    fwrite($f, date("H:i:s") . " — zdarzenie nr $i\n");
}
fclose($f);

$f = fopen("log.txt", "r");
$nr = 0;
while (($linia = fgets($f)) !== false) {
    $nr++;
    echo "Linia $nr: " . htmlspecialchars(trim($linia)) . "<br>";
}
fclose($f);
```

> [!TIP]
> Zawsze zamykaj pliki funkcją `fclose()`. Pętla `while (($linia = fgets($f)) !== false)` to standardowy wzorzec odczytu — `fgets` zwraca `false` na końcu pliku.

## Pliki CSV

Do arkuszy w formacie CSV są gotowe funkcje `fputcsv()` i `fgetcsv()`:

```php example="Zapis i odczyt CSV"
<?php
$dane = [["Produkt", "Cena"], ["Kawa", 12.5], ["Herbata", 8]];
$f = fopen("cennik.csv", "w");
foreach ($dane as $wiersz) fputcsv($f, $wiersz, ";");
fclose($f);

echo "<pre>", file_get_contents("cennik.csv"), "</pre>";
$f = fopen("cennik.csv", "r");
while (($w = fgetcsv($f, 0, ";")) !== false) {
    echo $w[0], " → ", $w[1], "<br>";
}
fclose($f);
```

:::task id=php-10-1 title="Licznik odwiedzin w pliku"
Napisz licznik odwiedzin strony przechowywany w pliku `licznik.txt`:

1. jeśli plik istnieje — odczytaj z niego liczbę, w przeciwnym razie przyjmij `0`,
2. zwiększ liczbę o 1 i **zapisz** ją z powrotem do pliku,
3. wypisz `<p>Odwiedzin: X</p>`.

Każde odświeżenie strony (przycisk ⟳ w przeglądarce symulatora) powinno zwiększać licznik.

```php starter
<?php
$plik = "licznik.txt";

```

```php solution
<?php
$plik = "licznik.txt";
$liczba = file_exists($plik) ? (int) file_get_contents($plik) : 0;
$liczba++;
file_put_contents($plik, $liczba);
echo "<p>Odwiedzin: $liczba</p>";
```
hint: $liczba = file_exists($plik) ? (int) file_get_contents($plik) : 0; potem $liczba++ i file_put_contents($plik, $liczba);
:::

:::task id=php-10-2 title="Księga gości"
Plik `goscie.txt` zawiera wpisy w formacie `imię|wiadomość` (po jednym w linii). Napisz skrypt, który:

1. **dopisze** na koniec pliku nowy wpis `Zuzia|Super strona!` (użyj `FILE_APPEND`, pamiętaj o `\n`),
2. wczyta wszystkie wpisy (funkcją `file`) i wyświetli każdy jako `<li><b>imię</b>: wiadomość</li>` w liście `<ul>`.

```php starter
<?php

```

```text file=goscie.txt
Marek|Cześć wszystkim
Ola|Pozdrawiam klasę 3B
```

```php solution
<?php
file_put_contents("goscie.txt", "Zuzia|Super strona!\n", FILE_APPEND);
$wpisy = file("goscie.txt", FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
echo "<ul>";
foreach ($wpisy as $wpis) {
    [$imie, $tekst] = explode("|", $wpis);
    echo "<li><b>$imie</b>: $tekst</li>";
}
echo "</ul>";
```
hint: Pamiętaj, że plik goscie.txt kończy się znakiem nowej linii — dopisuj "Zuzia|Super strona!\n". Każdą linię rozbij explode("|", $wpis).
:::
