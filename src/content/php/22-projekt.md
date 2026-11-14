---
id: php-projekt
title: Projekt końcowy — notatnik z logowaniem
summary: Kompletna aplikacja — rejestracja i logowanie (sesje, password_hash), notatki w bazie (PDO), szablony i ochrona przed XSS / SQL Injection.
icon: Trophy
---
## Cel projektu

Zbudujemy **notatnik online** — małą, ale kompletną aplikację webową, która łączy wszystko z kursu:

| Element | Lekcja |
|---|---|
| podział na pliki: `db.php`, `naglowek.php`… | include / require |
| rejestracja i logowanie, `password_hash` | sesje, formularze |
| notatki w bazie danych | PDO, prepared statements |
| ochrona stron przed niezalogowanymi | sesje, `header('Location')` |
| bezpieczne wyświetlanie danych | `htmlspecialchars` (XSS) |
| wzorzec Post/Redirect/Get | formularze |

## Architektura

```text
db.php         — połączenie PDO + utworzenie tabel (wspólne dla wszystkich stron)
naglowek.php   — session_start, menu, funkcja e() do bezpiecznego wypisywania
index.php      — lista notatek zalogowanego użytkownika + formularz dodawania
rejestracja.php, logowanie.php, wyloguj.php
```

**Baza danych** ma dwie tabele połączone relacją: każda notatka ma `uzytkownik_id` wskazujące właściciela.

```sql
CREATE TABLE uzytkownicy (id INT PRIMARY KEY AUTO_INCREMENT, login VARCHAR(30) UNIQUE, haslo VARCHAR(255));
CREATE TABLE notatki (id INT PRIMARY KEY AUTO_INCREMENT, uzytkownik_id INT, tresc TEXT, utworzono DATETIME DEFAULT CURRENT_TIMESTAMP);
```

## Gotowa aplikacja

Uruchom projekt, **zarejestruj się**, zaloguj, dodaj kilka notatek, a potem wyloguj się. Zajrzyj do zakładki **Serwer**: zobaczysz sesję, ciasteczko `PHPSESSID` i obie tabele — hasło zapisane jest jako skrót, nie jawnym tekstem. Spróbuj też dodać notatkę `<script>alert(1)</script>` — zostanie bezpiecznie wyświetlona jako tekst.

```php example="Notatnik" file=index.php
<?php
require 'naglowek.php';
wymagajLogowania();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $tresc = trim($_POST['tresc'] ?? '');
    if ($tresc !== '') {
        $stmt = $pdo->prepare('INSERT INTO notatki (uzytkownik_id, tresc) VALUES (?, ?)');
        $stmt->execute([$_SESSION['id'], $tresc]);
    }
    header('Location: index.php');   // PRG — odświeżenie nie doda notatki drugi raz
    exit;
}

$stmt = $pdo->prepare('SELECT id, tresc, utworzono FROM notatki WHERE uzytkownik_id = ? ORDER BY id DESC');
$stmt->execute([$_SESSION['id']]);
$notatki = $stmt->fetchAll();
?>
<h2>Twoje notatki (<?= count($notatki) ?>)</h2>
<form method="post">
  <textarea name="tresc" rows="2" cols="40" placeholder="Nowa notatka..."></textarea><br>
  <button>Zapisz</button>
</form>
<?php foreach ($notatki as $n): ?>
  <div class="notatka">
    <small><?= e($n['utworzono']) ?></small>
    <p><?= nl2br(e($n['tresc'])) ?></p>
  </div>
<?php endforeach; ?>
<?php require 'stopka.php'; ?>
```
```php file=naglowek.php
<?php
require_once 'db.php';
session_start();

function e(string $t): string { return htmlspecialchars($t, ENT_QUOTES); }

function wymagajLogowania(): void {
    if (!isset($_SESSION['id'])) {
        header('Location: logowanie.php');
        exit;
    }
}
?>
<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>Notatnik</title>
<style>
  body { font-family: system-ui; max-width: 560px; margin: 0 auto; padding: 0 12px; }
  nav { display: flex; gap: 12px; padding: 10px 0; border-bottom: 2px solid #4f46e5; margin-bottom: 12px; }
  .notatka { border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px 10px; margin: 8px 0; }
  .blad { color: #dc2626; } .ok { color: #16a34a; }
</style>
</head>
<body>
<nav>
  <b>📒 Notatnik</b>
  <?php if (isset($_SESSION['login'])): ?>
    <span>Zalogowano: <?= e($_SESSION['login']) ?></span>
    <a href="wyloguj.php">Wyloguj</a>
  <?php else: ?>
    <a href="logowanie.php">Logowanie</a>
    <a href="rejestracja.php">Rejestracja</a>
  <?php endif; ?>
</nav>
```
```php file=stopka.php
<footer><small>Projekt końcowy — Web Academy</small></footer>
</body>
</html>
```
```php file=db.php
<?php
$pdo = new PDO('mysql:host=localhost;dbname=notatnik;charset=utf8mb4', 'root', '', [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$pdo->exec('CREATE TABLE IF NOT EXISTS uzytkownicy (id INT PRIMARY KEY AUTO_INCREMENT, login VARCHAR(30) UNIQUE, haslo VARCHAR(255))');
$pdo->exec('CREATE TABLE IF NOT EXISTS notatki (id INT PRIMARY KEY AUTO_INCREMENT, uzytkownik_id INT, tresc TEXT, utworzono DATETIME DEFAULT CURRENT_TIMESTAMP)');
```
```php file=rejestracja.php
<?php
require 'naglowek.php';
$komunikat = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $login = trim($_POST['login'] ?? '');
    $haslo = $_POST['haslo'] ?? '';
    if (!preg_match('/^[a-z0-9_]{3,30}$/i', $login)) {
        $komunikat = '<p class="blad">Login: 3–30 liter, cyfr lub _</p>';
    } elseif (strlen($haslo) < 6) {
        $komunikat = '<p class="blad">Hasło musi mieć co najmniej 6 znaków</p>';
    } else {
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM uzytkownicy WHERE login = ?');
        $stmt->execute([$login]);
        if ($stmt->fetchColumn() > 0) {
            $komunikat = '<p class="blad">Taki login jest już zajęty</p>';
        } else {
            $stmt = $pdo->prepare('INSERT INTO uzytkownicy (login, haslo) VALUES (?, ?)');
            $stmt->execute([$login, password_hash($haslo, PASSWORD_DEFAULT)]);
            $komunikat = '<p class="ok">Konto utworzone! Możesz się <a href="logowanie.php">zalogować</a>.</p>';
        }
    }
}
?>
<h2>Rejestracja</h2>
<?= $komunikat ?>
<form method="post">
  <p><input name="login" placeholder="login"></p>
  <p><input name="haslo" type="password" placeholder="hasło (min. 6 znaków)"></p>
  <button>Załóż konto</button>
</form>
<?php require 'stopka.php'; ?>
```
```php file=logowanie.php
<?php
require 'naglowek.php';
$blad = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $stmt = $pdo->prepare('SELECT id, login, haslo FROM uzytkownicy WHERE login = ?');
    $stmt->execute([$_POST['login'] ?? '']);
    $user = $stmt->fetch();
    if ($user && password_verify($_POST['haslo'] ?? '', $user['haslo'])) {
        session_regenerate_id(true);
        $_SESSION['id'] = $user['id'];
        $_SESSION['login'] = $user['login'];
        header('Location: index.php');
        exit;
    }
    $blad = 'Nieprawidłowy login lub hasło';
}
?>
<h2>Logowanie</h2>
<?php if ($blad): ?><p class="blad"><?= $blad ?></p><?php endif; ?>
<form method="post">
  <p><input name="login" placeholder="login"></p>
  <p><input name="haslo" type="password" placeholder="hasło"></p>
  <button>Zaloguj</button>
</form>
<p>Nie masz konta? <a href="rejestracja.php">Zarejestruj się</a></p>
<?php require 'stopka.php'; ?>
```
```php file=wyloguj.php
<?php
session_start();
session_unset();
session_destroy();
header('Location: logowanie.php');
exit;
```

## Na co zwrócić uwagę w kodzie?

- **Każde** zapytanie z danymi użytkownika używa `prepare` + `execute` — brak SQL Injection.
- Notatki pobieramy z warunkiem `WHERE uzytkownik_id = ?` — użytkownik widzi **tylko swoje** dane. Zapomnienie o takim warunku to częsty i groźny błąd (tzw. *IDOR*).
- Wszystko, co wpisał użytkownik, wypisujemy przez `e()` — brak XSS.
- Po zalogowaniu `session_regenerate_id(true)` zapobiega przejęciu sesji (*session fixation*).
- Po każdym udanym POST — przekierowanie (wzorzec PRG).

## Pomysły na rozbudowę

1. edycja notatki (`edytuj.php?id=…` z formularzem wypełnionym starą treścią),
2. wyszukiwarka notatek (`LIKE` + parametr),
3. kategorie notatek (nowa tabela + `JOIN`),
4. API JSON z notatkami i interfejs w JavaScripcie (`fetch`) — połączenie z kursem JS.

:::task id=php-projekt-1 title="Usuwanie notatek"
Projekt notatnika (uproszczony) ma już działające logowanie użytkowników **ola / haslo123** oraz **jan / haslo456** i listę notatek. Uzupełnij plik **`usun.php`**, który:

1. dołącza `naglowek.php` i wywołuje `wymagajLogowania()`,
2. usuwa notatkę o identyfikatorze z parametru GET `id` — **ale tylko, jeśli należy do zalogowanego użytkownika** (`WHERE id = ? AND uzytkownik_id = ?`, zapytanie przygotowane),
3. przekierowuje na `index.php` (`header` + `exit`).

Na liście notatek (`index.php`) jest już link „usuń” prowadzący do `usun.php?id=…`. Sprawdzarka zaloguje się jako Ola, usunie jej notatkę i spróbuje usunąć notatkę Jana — ta ma pozostać!

```php starter file=usun.php
<?php

```

```php file=index.php
<?php
require 'naglowek.php';
wymagajLogowania();
$stmt = $pdo->prepare('SELECT id, tresc FROM notatki WHERE uzytkownik_id = ? ORDER BY id');
$stmt->execute([$_SESSION['id']]);
?>
<h2>Notatki użytkownika <?= e($_SESSION['login']) ?></h2>
<ul>
<?php foreach ($stmt->fetchAll() as $n): ?>
  <li><?= e($n['tresc']) ?> <a href="usun.php?id=<?= $n['id'] ?>">usuń</a></li>
<?php endforeach; ?>
</ul>
<a href="wyloguj.php">Wyloguj</a>
```

```php file=naglowek.php
<?php
require_once 'db.php';
session_start();

function e(string $t): string { return htmlspecialchars($t, ENT_QUOTES); }

function wymagajLogowania(): void {
    if (!isset($_SESSION['id'])) {
        header('Location: logowanie.php');
        exit;
    }
}
```

```php file=db.php
<?php
$pdo = new PDO('mysql:host=localhost;dbname=notatnik;charset=utf8mb4', 'root', '', [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
```

```php file=logowanie.php
<?php
require 'naglowek.php';
$konta = ['ola' => [1, 'haslo123'], 'jan' => [2, 'haslo456']];
$login = $_POST['login'] ?? '';
if (isset($konta[$login]) && ($_POST['haslo'] ?? '') === $konta[$login][1]) {
    $_SESSION['id'] = $konta[$login][0];
    $_SESSION['login'] = $login;
    header('Location: index.php');
    exit;
}
?>
<h2>Logowanie</h2>
<form method="post">
  <input name="login" placeholder="login">
  <input name="haslo" type="password" placeholder="hasło">
  <button>Zaloguj</button>
</form>
```

```php file=wyloguj.php
<?php
session_start();
session_destroy();
header('Location: logowanie.php');
exit;
```

```sql seed
CREATE TABLE notatki (id INT PRIMARY KEY AUTO_INCREMENT, uzytkownik_id INT, tresc TEXT);
INSERT INTO notatki (uzytkownik_id, tresc) VALUES (1, 'Kupić zeszyt'), (1, 'Projekt z PHP na piątek'), (2, 'Notatka Jana — tajna');
```

```text request
GET /index.php
```

```php solution file=usun.php
<?php
require 'naglowek.php';
wymagajLogowania();
$stmt = $pdo->prepare('DELETE FROM notatki WHERE id = ? AND uzytkownik_id = ?');
$stmt->execute([$_GET['id'] ?? 0, $_SESSION['id']]);
header('Location: index.php');
exit;
```
hint: $stmt = $pdo->prepare('DELETE FROM notatki WHERE id = ? AND uzytkownik_id = ?'); $stmt->execute([$_GET['id'] ?? 0, $_SESSION['id']]);
:::
