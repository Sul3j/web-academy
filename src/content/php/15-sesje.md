---
id: php-sesje
title: Sesje — logowanie i wylogowanie
summary: session_start, $_SESSION, identyfikator PHPSESSID, system logowania i bezpieczne hasła.
icon: KeyRound
---
## Sesja — pamięć po stronie serwera

Sesja pozwala zapamiętać dane użytkownika **między kolejnymi stronami**, ale — w odróżnieniu od ciasteczek — dane są przechowywane **na serwerze**. Przeglądarka dostaje tylko losowy identyfikator w ciasteczku `PHPSESSID`.

| | Cookies | Sesja |
|---|---|---|
| gdzie dane? | w przeglądarce | na serwerze |
| użytkownik może zmienić? | tak | nie (tylko identyfikator) |
| pojemność | ~4 KB | praktycznie dowolna |
| czas życia | do daty wygaśnięcia | zwykle do zamknięcia przeglądarki / wylogowania |
| zastosowanie | preferencje | logowanie, koszyk, uprawnienia |

## Podstawowe funkcje

```php
session_start();                // MUSI być na początku każdej strony korzystającej z sesji
$_SESSION['user'] = 'ola';      // zapis
echo $_SESSION['user'];         // odczyt
unset($_SESSION['user']);       // usunięcie jednej wartości
session_unset();                // wyczyszczenie wszystkich danych
session_destroy();              // zniszczenie sesji (wylogowanie)
session_regenerate_id(true);    // nowy identyfikator — po zalogowaniu (bezpieczeństwo)
```

```php example="Licznik w sesji"
<?php
session_start();
$_SESSION['odslony'] = ($_SESSION['odslony'] ?? 0) + 1;
?>
<p>Wyświetlasz tę stronę po raz <b><?= $_SESSION['odslony'] ?></b> w tej sesji.</p>
<p>Identyfikator sesji: <code><?= session_id() ?></code></p>
<a href="index.php">Odśwież</a>
```

Odśwież kilka razy, a potem otwórz **Serwer → Sesje**: zobaczysz dane przechowywane przez serwer. W zakładce **HTTP** zobaczysz, że przeglądarka odsyła tylko `Cookie: PHPSESSID=...`.

## System logowania (kilka plików)

Prawdziwa aplikacja składa się z wielu plików. Przełączaj zakładki nad edytorem: `index.php` (formularz logowania), `panel.php` (strona chroniona) i `wyloguj.php`. Dane logowania: **admin / tajne123**.

```php example="Logowanie — formularz" file=index.php
<?php
session_start();
// użytkownicy: login => hash hasła (w praktyce: z bazy danych)
$uzytkownicy = [
    'admin' => password_hash('tajne123', PASSWORD_DEFAULT),
];
$blad = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $login = $_POST['login'] ?? '';
    $haslo = $_POST['haslo'] ?? '';
    if (isset($uzytkownicy[$login]) && password_verify($haslo, $uzytkownicy[$login])) {
        session_regenerate_id(true);
        $_SESSION['zalogowany'] = $login;
        header('Location: panel.php');
        exit;
    }
    $blad = 'Nieprawidłowy login lub hasło';
}
?>
<h2>Logowanie</h2>
<?php if ($blad): ?><p style="color:#c00"><?= $blad ?></p><?php endif; ?>
<form method="post">
  <p><input name="login" placeholder="login"></p>
  <p><input name="haslo" type="password" placeholder="hasło"></p>
  <button>Zaloguj</button>
</form>
```
```php file=panel.php
<?php
session_start();
if (!isset($_SESSION['zalogowany'])) {
    header('Location: index.php');   // brak dostępu — wróć do logowania
    exit;
}
?>
<h2>Panel użytkownika</h2>
<p>Zalogowano jako: <b><?= htmlspecialchars($_SESSION['zalogowany']) ?></b></p>
<a href="wyloguj.php">Wyloguj</a>
```
```php file=wyloguj.php
<?php
session_start();
session_unset();
session_destroy();
header('Location: index.php');
exit;
```

> [!WARN]
> **Nigdy** nie przechowuj haseł jako zwykłego tekstu ani skrótu `md5()`. Używaj `password_hash()` przy rejestracji i `password_verify()` przy logowaniu — to bezpieczne, solone skróty bcrypt.

> [!TIP]
> Po `header('Location: ...')` zawsze pisz `exit;`. Nagłówek tylko *prosi* przeglądarkę o przejście, ale skrypt wykonywałby się dalej — np. pokazałby chronioną treść!

:::task id=php-13-1 title="Koszyk w sesji"
Napisz prosty koszyk. Strona wyświetla linki `<a href="?dodaj=Jabłko">`, `<a href="?dodaj=Gruszka">` (możesz dodać więcej) oraz `<a href="?wyczysc=1">Wyczyść</a>`.

- Parametr `dodaj` dopisuje produkt do tablicy `$_SESSION['koszyk']`.
- Parametr `wyczysc` usuwa koszyk z sesji.
- Strona wyświetla `<p>Produktów w koszyku: N</p>` oraz listę `<ul>` z produktami (`<li>`).

Sprawdzarka doda dwa produkty, sprawdzi koszyk, a potem go wyczyści.

```php starter
<?php
session_start();

?>
<a href="?dodaj=Jabłko">Dodaj jabłko</a> |
<a href="?dodaj=Gruszka">Dodaj gruszkę</a> |
<a href="?wyczysc=1">Wyczyść</a>
```

```php solution
<?php
session_start();
if (isset($_GET['dodaj'])) {
    $_SESSION['koszyk'][] = $_GET['dodaj'];
}
if (isset($_GET['wyczysc'])) {
    unset($_SESSION['koszyk']);
}
$koszyk = $_SESSION['koszyk'] ?? [];
?>
<a href="?dodaj=Jabłko">Dodaj jabłko</a> |
<a href="?dodaj=Gruszka">Dodaj gruszkę</a> |
<a href="?wyczysc=1">Wyczyść</a>
<p>Produktów w koszyku: <?= count($koszyk) ?></p>
<ul>
<?php foreach ($koszyk as $p): ?>
  <li><?= htmlspecialchars($p) ?></li>
<?php endforeach; ?>
</ul>
```
hint: $_SESSION['koszyk'][] = $_GET['dodaj']; dopisuje element do tablicy w sesji. Do wyczyszczenia użyj unset($_SESSION['koszyk']).
:::

:::task id=php-13-2 title="Strona tylko dla zalogowanych"
Projekt ma dwa pliki. W `login.php` jest już gotowe logowanie (login: `uczen`, hasło: `php8`). Uzupełnij plik **`tajne.php`** tak, aby:

1. uruchamiał sesję,
2. jeśli w sesji **nie ma** klucza `user` — przekierował nagłówkiem `Location` na `login.php` i zakończył skrypt (`exit`),
3. dla zalogowanego wyświetlał `<h1>Tajne materiały</h1>` i `<p>Witaj, uczen</p>` (login z sesji).

Pamiętaj: uruchom stronę `tajne.php` wpisując ją w pasku adresu przeglądarki symulatora.

```php starter file=tajne.php
<?php

```

```php file=login.php
<?php
session_start();
if (($_POST['login'] ?? '') === 'uczen' && ($_POST['haslo'] ?? '') === 'php8') {
    $_SESSION['user'] = 'uczen';
    header('Location: tajne.php');
    exit;
}
?>
<h2>Zaloguj się</h2>
<form method="post">
  <input name="login" placeholder="login">
  <input name="haslo" type="password" placeholder="hasło">
  <button>Zaloguj</button>
</form>
```

```php solution file=tajne.php
<?php
session_start();
if (!isset($_SESSION['user'])) {
    header('Location: login.php');
    exit;
}
?>
<h1>Tajne materiały</h1>
<p>Witaj, <?= htmlspecialchars($_SESSION['user']) ?></p>
```
hint: if (!isset($_SESSION['user'])) { header('Location: login.php'); exit; }
:::
