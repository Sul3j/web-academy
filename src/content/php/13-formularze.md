---
id: php-formularze
title: Obsługa formularzy
summary: $_GET i $_POST, isset, walidacja danych, htmlspecialchars i wzorzec PRG.
icon: FormInput
---
## Jak formularz trafia do PHP?

Formularz HTML wysyła dane pod adres z atrybutu `action` (pusty = ten sam plik), metodą z atrybutu `method`. PHP odbiera je w **tablicach superglobalnych**:

| Tablica | Skąd dane | Gdzie je widać |
|---|---|---|
| `$_GET` | parametry w adresie: `strona.php?imie=Ola&wiek=16` | w pasku adresu |
| `$_POST` | treść żądania (metoda POST) | niewidoczne w adresie |
| `$_REQUEST` | połączenie GET + POST (+ cookies) | — |
| `$_SERVER['REQUEST_METHOD']` | `"GET"` lub `"POST"` | — |

Kluczem w tablicy jest **atrybut `name`** pola formularza.

| GET | POST |
|---|---|
| dane w adresie URL (można zapisać zakładkę, udostępnić link) | dane w treści żądania |
| ograniczona długość | brak praktycznego limitu, pliki |
| do **pobierania** danych: wyszukiwarki, filtry, paginacja | do **zmiany** danych: logowanie, rejestracja, zapis |

```php example="Formularz GET — wyszukiwarka"
<form method="get">
  <input name="fraza" placeholder="Czego szukasz?" value="<?= htmlspecialchars($_GET['fraza'] ?? '') ?>">
  <button>Szukaj</button>
</form>
<?php
if (isset($_GET['fraza']) && $_GET['fraza'] !== '') {
    $fraza = htmlspecialchars($_GET['fraza']);
    echo "<p>Wyniki wyszukiwania dla: <b>$fraza</b></p>";
} else {
    echo "<p>Wpisz frazę i kliknij Szukaj. Zobacz, jak zmieni się adres w pasku!</p>";
}
```

## Formularz POST i sprawdzanie metody

```php example="Formularz POST — kalkulator"
<?php
$wynik = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $a = (float) ($_POST['a'] ?? 0);
    $b = (float) ($_POST['b'] ?? 0);
    $wynik = $a + $b;
}
?>
<form method="post">
  <input name="a" type="number" step="any" required> +
  <input name="b" type="number" step="any" required>
  <button>Oblicz</button>
</form>
<?php if ($wynik !== null): ?>
  <p>Wynik: <strong><?= $wynik ?></strong></p>
<?php endif; ?>
```

Wyślij formularz i zajrzyj do zakładki **HTTP** — zobaczysz, że dane `a=...&b=...` są w treści żądania, a nie w adresie.

## Bezpieczeństwo: nigdy nie ufaj danym od użytkownika

1. **Sprawdzaj, czy pole istnieje** — `isset($_POST['pole'])` lub `$_POST['pole'] ?? ''`. Inaczej PHP zgłosi `Warning: Undefined array key`.
2. **Waliduj** — czy wartość ma właściwy format (liczba, e-mail, długość).
3. **Escapuj przy wypisywaniu** — `htmlspecialchars()` zamienia `<` na `&lt;` itd. Bez tego użytkownik może wstrzyknąć na stronę własny kod JavaScript (atak **XSS**).

```php example="Atak XSS i ochrona" 
<?php
$komentarz = $_GET['k'] ?? '<b style="color:red">pogrubienie</b><script>document.write("Wstrzyknięty skrypt!")</script>';
echo "<p>Bez ochrony: ", $komentarz, "</p>";
echo "<p>Z htmlspecialchars: ", htmlspecialchars($komentarz), "</p>";
```

## Walidacja z filter_var

```php example="Formularz rejestracji z walidacją"
<?php
$bledy = [];
$email = trim($_POST['email'] ?? '');
$wiek = $_POST['wiek'] ?? '';
$nick = trim($_POST['nick'] ?? '');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (mb_strlen($nick) < 3) $bledy[] = "Nick musi mieć co najmniej 3 znaki.";
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $bledy[] = "Niepoprawny adres e-mail.";
    if (filter_var($wiek, FILTER_VALIDATE_INT, ["options" => ["min_range" => 13, "max_range" => 120]]) === false) {
        $bledy[] = "Wiek musi być liczbą od 13 do 120.";
    }
    if (!$bledy) {
        echo "<p style='color:green'>Zarejestrowano: " . htmlspecialchars($nick) . "</p>";
    }
}
?>
<?php foreach ($bledy as $b): ?>
  <p style="color:#c00">⚠ <?= $b ?></p>
<?php endforeach; ?>
<form method="post">
  <p><input name="nick" placeholder="nick" value="<?= htmlspecialchars($nick) ?>"></p>
  <p><input name="email" placeholder="e-mail" value="<?= htmlspecialchars($email) ?>"></p>
  <p><input name="wiek" placeholder="wiek" value="<?= htmlspecialchars($wiek) ?>"></p>
  <button>Zarejestruj</button>
</form>
```

> [!TIP]
> **Wzorzec PRG** (Post/Redirect/Get): po poprawnym przetworzeniu formularza POST wykonaj przekierowanie `header("Location: dziekujemy.php"); exit;`. Dzięki temu odświeżenie strony nie wyśle formularza ponownie.

## Pola wielokrotnego wyboru

Jeśli nazwa pola kończy się na `[]`, PHP utworzy z niego tablicę — np. dla checkboxów:

```php example="Checkboxy jako tablica"
<form method="post">
  <label><input type="checkbox" name="jezyki[]" value="PHP"> PHP</label>
  <label><input type="checkbox" name="jezyki[]" value="JavaScript"> JavaScript</label>
  <label><input type="checkbox" name="jezyki[]" value="Python"> Python</label>
  <button>Wyślij</button>
</form>
<?php
$jezyki = $_POST['jezyki'] ?? [];
echo "<p>Wybrano: ", count($jezyki) ? implode(", ", $jezyki) : "nic", "</p>";
```

:::task id=php-11-1 title="Formularz powitalny (GET)"
Utwórz formularz metodą **GET** z polem tekstowym o nazwie `imie` i przyciskiem. Po wysłaniu formularza skrypt ma wyświetlić `<h2>Witaj, Ola!</h2>` (z wpisanym imieniem). Jeśli parametru nie ma lub jest pusty, wyświetl `<h2>Witaj, nieznajomy!</h2>`.

Pamiętaj o **htmlspecialchars** — sprawdzarka spróbuje wpisać jako imię kod HTML.

```php starter
<?php

```

```php solution
<?php
$imie = trim($_GET['imie'] ?? '');
?>
<form method="get">
  <input name="imie" placeholder="Twoje imię">
  <button>Wyślij</button>
</form>
<h2>Witaj, <?= $imie !== '' ? htmlspecialchars($imie) : 'nieznajomy' ?>!</h2>
```
hint: $imie = $_GET['imie'] ?? ''; i w nagłówku htmlspecialchars($imie). Formularz: <form method="get"><input name="imie">...
:::

:::task id=php-11-2 title="Walidacja hasła (POST)"
Napisz skrypt z formularzem **POST** (pola `haslo` i `powtorz`), który po wysłaniu sprawdzi hasło i wyświetli **pierwszy** napotkany błąd w znaczniku `<p class="blad">`:

1. `Hasło musi mieć co najmniej 8 znaków`,
2. `Hasło musi zawierać cyfrę` (podpowiedź: `preg_match('/\d/', $haslo)`),
3. `Hasła nie są identyczne`.

Gdy wszystko jest poprawne — wyświetl `<p class="ok">Hasło poprawne</p>`. Przy pierwszym wejściu na stronę (GET) nie wyświetlaj żadnego komunikatu.

```php starter
<?php

?>
<form method="post">
  <input type="password" name="haslo" placeholder="hasło">
  <input type="password" name="powtorz" placeholder="powtórz hasło">
  <button>Sprawdź</button>
</form>
```

```php solution
<?php
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $haslo = $_POST['haslo'] ?? '';
    $powtorz = $_POST['powtorz'] ?? '';
    if (strlen($haslo) < 8) {
        echo '<p class="blad">Hasło musi mieć co najmniej 8 znaków</p>';
    } elseif (!preg_match('/\d/', $haslo)) {
        echo '<p class="blad">Hasło musi zawierać cyfrę</p>';
    } elseif ($haslo !== $powtorz) {
        echo '<p class="blad">Hasła nie są identyczne</p>';
    } else {
        echo '<p class="ok">Hasło poprawne</p>';
    }
}
?>
<form method="post">
  <input type="password" name="haslo" placeholder="hasło">
  <input type="password" name="powtorz" placeholder="powtórz hasło">
  <button>Sprawdź</button>
</form>
```
hint: Sprawdź najpierw $_SERVER['REQUEST_METHOD'] === 'POST', potem warunki po kolei w if / elseif / else.
:::
