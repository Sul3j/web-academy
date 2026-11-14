---
id: php-include
title: include, require i struktura projektu
summary: Dzielenie aplikacji na pliki — wspólny nagłówek i stopka, plik konfiguracyjny i biblioteka funkcji.
icon: FolderTree
---
## Po co dzielić kod na pliki?

Strona szkoły ma kilkanaście podstron, a każda z nich ma ten sam **nagłówek z menu** i tę samą **stopkę**. Kopiowanie tego HTML-a do każdego pliku to proszenie się o kłopoty — przy zmianie menu trzeba by poprawić wszystkie pliki. PHP pozwala **dołączyć** zawartość innego pliku:

| Instrukcja | Gdy pliku brakuje | Ponowne dołączenie |
|---|---|---|
| `include 'plik.php';` | ostrzeżenie (**Warning**), skrypt działa dalej | tak |
| `require 'plik.php';` | błąd krytyczny (**Fatal error**), koniec | tak |
| `include_once` | Warning | **nie** — tylko raz |
| `require_once` | Fatal error | **nie** — tylko raz |

> [!TIP]
> Pliki niezbędne do działania (konfiguracja, połączenie z bazą, funkcje) dołączaj przez `require_once`. Fragmenty wyglądu (nagłówek, stopka) — przez `include` lub `require`.

## Wspólny układ strony

Dołączony plik działa tak, jakby jego treść była wklejona w miejscu `include` — ma dostęp do tych samych zmiennych. Przełączaj zakładki plików nad edytorem i klikaj w menu na podglądzie:

```php example="Strona z nagłówkiem i stopką" file=index.php
<?php
$tytul = "Strona główna";
require 'naglowek.php';
?>
<h1>Witaj w naszej szkole!</h1>
<p>Aktualności, plan lekcji i kontakt — wszystko w jednym miejscu.</p>
<?php require 'stopka.php'; ?>
```
```php file=kontakt.php
<?php
$tytul = "Kontakt";
require 'naglowek.php';
?>
<h1>Kontakt</h1>
<p>Sekretariat: <?= TELEFON ?></p>
<?php require 'stopka.php'; ?>
```
```php file=naglowek.php
<?php require_once 'config.php'; ?>
<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title><?= $tytul ?> — <?= NAZWA_SZKOLY ?></title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
<nav>
  <a href="index.php">Start</a>
  <a href="kontakt.php">Kontakt</a>
</nav>
<main>
```
```php file=stopka.php
</main>
<footer>&copy; <?= date('Y') ?> <?= NAZWA_SZKOLY ?></footer>
</body>
</html>
```
```php file=config.php
<?php
const NAZWA_SZKOLY = 'Technikum Informatyczne';
const TELEFON = '12 345 67 89';
```
```css file=style.css
body { font-family: system-ui; margin: 0; }
nav { background: #4f46e5; padding: 10px; }
nav a { color: white; margin-right: 14px; text-decoration: none; font-weight: 600; }
main { padding: 16px; }
footer { padding: 10px 16px; color: #64748b; border-top: 1px solid #e2e8f0; }
```

## Biblioteka funkcji

Funkcje używane w wielu miejscach trzymamy w osobnym pliku, np. `funkcje.php`. Dzięki `require_once` funkcje nie zostaną zadeklarowane dwa razy (co skończyłoby się błędem `Cannot redeclare function`):

```php example="Plik z funkcjami" file=index.php
<?php
require_once 'funkcje.php';
require_once 'funkcje.php';   // drugi raz zostanie pominięty
echo e("<b>Tekst bezpieczny</b>"), "<br>";
echo formatujCene(1234.5), "<br>";
echo slug("Zażółć gęślą jaźń — Lekcja 7!");
```
```php file=funkcje.php
<?php
/** Skrót do htmlspecialchars */
function e(string $tekst): string {
    return htmlspecialchars($tekst, ENT_QUOTES);
}

function formatujCene(float $kwota): string {
    return number_format($kwota, 2, ',', ' ') . ' zł';
}

/** Zamienia tytuł na fragment adresu URL */
function slug(string $tekst): string {
    $tekst = mb_strtolower($tekst);
    $tekst = strtr($tekst, ['ą'=>'a','ć'=>'c','ę'=>'e','ł'=>'l','ń'=>'n','ó'=>'o','ś'=>'s','ź'=>'z','ż'=>'z']);
    return trim(preg_replace('/[^a-z0-9]+/', '-', $tekst), '-');
}
```

## Plik zwracający wartość

Dołączany plik może zwrócić wartość instrukcją `return` — to wygodny sposób przechowywania **ustawień**:

```php example="Konfiguracja w tablicy" file=index.php
<?php
$config = require 'ustawienia.php';
echo "Łączę z bazą <b>{$config['db']['nazwa']}</b> jako {$config['db']['user']}<br>";
echo "Tryb debugowania: ", $config['debug'] ? 'włączony' : 'wyłączony';
```
```php file=ustawienia.php
<?php
return [
    'db' => ['host' => 'localhost', 'nazwa' => 'szkola', 'user' => 'root', 'haslo' => ''],
    'debug' => true,
];
```

> [!WARN]
> Ścieżki w `include` są liczone względem katalogu bieżącego skryptu. W większych projektach używa się stałej `__DIR__`, np. `require __DIR__ . '/config.php';`, która zawsze wskazuje katalog pliku, w którym ją użyto.

:::task id=php-include-1 title="Wspólny szablon strony"
Projekt ma pliki `index.php`, `o-nas.php`, `naglowek.php` i `stopka.php`. Uzupełnij **szablony**:

1. `naglowek.php` ma wypisać `<header><h1>Moja Strona</h1></header>` oraz menu `<nav>` z linkami do `index.php` i `o-nas.php`, a następnie `<h2>` z wartością zmiennej `$tytul` (ustawianej w każdej podstronie przed dołączeniem nagłówka),
2. `stopka.php` ma wypisać `<footer>Kontakt: kontakt@moja-strona.pl</footer>`.

Pliki `index.php` i `o-nas.php` są już gotowe — dołączają szablony przez `require`.

```php starter file=index.php
<?php
$tytul = "Strona główna";
require 'naglowek.php';
?>
<p>Witaj na mojej stronie!</p>
<?php require 'stopka.php'; ?>
```

```php file=o-nas.php
<?php
$tytul = "O nas";
require 'naglowek.php';
?>
<p>Jesteśmy klasą 3B.</p>
<?php require 'stopka.php'; ?>
```

```php file=naglowek.php
<?php
// nagłówek strony:

```

```php file=stopka.php
<?php
// stopka strony:

```

```php solution file=naglowek.php
<header><h1>Moja Strona</h1></header>
<nav>
  <a href="index.php">Start</a>
  <a href="o-nas.php">O nas</a>
</nav>
<h2><?= $tytul ?></h2>
```

```php solution file=stopka.php
<footer>Kontakt: kontakt@moja-strona.pl</footer>
```
hint: Szablon może być zwykłym HTML-em z jedną wstawką <?= $tytul ?>. Zmienna $tytul jest dostępna, bo dołączony plik działa w tym samym zakresie.
:::
