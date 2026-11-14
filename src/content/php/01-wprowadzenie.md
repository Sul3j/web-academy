---
id: php-wprowadzenie
title: Wprowadzenie — jak działa serwer
summary: Model klient–serwer, cykl żądanie → PHP → odpowiedź HTML i różnice między PHP a JavaScript.
icon: Server
---
## Klient i serwer

Gdy wpisujesz adres strony w przeglądarce, dzieje się tak:

1. **Przeglądarka (klient)** wysyła do serwera **żądanie HTTP**, np. `GET /index.php`.
2. **Serwer WWW** (np. Apache lub Nginx) odbiera żądanie i widzi, że chodzi o plik `.php`.
3. Serwer przekazuje plik **interpreterowi PHP**, który wykonuje kod.
4. Wynik działania skryptu (najczęściej **gotowy HTML**) wraca do przeglądarki jako **odpowiedź HTTP**.
5. Przeglądarka wyświetla otrzymany HTML — **nie widzi ani linijki kodu PHP**.

> [!INFO]
> To dlatego w PHP możesz bezpiecznie trzymać np. hasło do bazy danych — kod nigdy nie trafia do użytkownika. W JavaScript wszystko, co napiszesz, jest widoczne w przeglądarce.

## PHP a JavaScript

| Cecha | JavaScript (frontend) | PHP (backend) |
|---|---|---|
| Gdzie działa? | w przeglądarce użytkownika | na serwerze |
| Kiedy działa? | po załadowaniu strony, reaguje na kliknięcia | zanim strona zostanie wysłana |
| Dostęp do bazy danych | nie (bezpośrednio) | tak |
| Kod widoczny dla użytkownika | tak | nie — widać tylko wynik |
| Typowe zadania | animacje, walidacja na żywo, DOM | logowanie, formularze, sesje, zapis danych |

## Jak korzystać z symulatora?

Prawdziwy PHP potrzebuje serwera (np. **XAMPP** na Twoim komputerze). W tej aplikacji działa **symulator serwera PHP 8** napisany w JavaScript. Po kliknięciu **Uruchom**:

- zakładka **Przeglądarka** pokazuje stronę wygenerowaną przez PHP (formularze i linki działają!),
- **Źródło HTML** pokazuje dokładnie to, co serwer odesłał — porównaj je z kodem PHP,
- **HTTP** pokazuje żądanie przeglądarki i odpowiedź serwera z nagłówkami,
- **Serwer** pokazuje sesje, ciasteczka, pliki i bazę danych.

```php example="Pierwszy skrypt PHP"
<!doctype html>
<html lang="pl">
<body>
  <h1>Witaj na mojej stronie!</h1>
  <p>Ten akapit to zwykły HTML.</p>
  <p>A ten tekst wygenerował PHP: <?php echo "Dzisiaj jest " . date("d.m.Y"); ?></p>
  <p>2 + 2 = <?php echo 2 + 2; ?></p>
</body>
</html>
```

Otwórz zakładkę **Źródło HTML** — zamiast `<?php echo 2 + 2; ?>` zobaczysz po prostu `4`. Serwer wykonał kod i wstawił wynik.

## Instrukcja echo

`echo` wysyła tekst do odpowiedzi (do przeglądarki). Instrukcje PHP kończymy średnikiem `;`, a teksty zapisujemy w cudzysłowach lub apostrofach:

```php
<?php
echo "Witaj!";
echo '<p>Możesz też wypisywać znaczniki HTML</p>';
echo "Wynik: ", 10 * 3;   // kilka wartości po przecinku
print "print działa podobnie jak echo";
```

> [!WARN]
> Brak średnika to najczęstszy błąd początkujących. PHP zgłosi wtedy `Parse error: syntax error` i wskaże numer linii — często **następnej** po tej, w której brakuje średnika.

```php example="Błąd składni — brak średnika"
<?php
echo "Pierwsza linia"
echo "Druga linia";
```

:::task id=php-01-1 title="Pierwsza strona z PHP"
Napisz skrypt, który wygeneruje stronę z:

- nagłówkiem `<h1>` zawierającym tekst `Moja pierwsza strona`,
- akapitem `<p>`, w którym PHP wypisze wynik działania `15 * 4` (czyli `60`) — **wynik ma obliczyć PHP**, nie wpisuj liczby ręcznie.

```php starter
<!doctype html>
<html lang="pl">
<body>
  <!-- Twój kod tutaj -->

</body>
</html>
```

```php solution
<!doctype html>
<html lang="pl">
<body>
  <h1>Moja pierwsza strona</h1>
  <p>Wynik: <?php echo 15 * 4; ?></p>
</body>
</html>
```
hint: Nagłówek to zwykły HTML. W akapicie wstaw <?php echo 15 * 4; ?>.
:::

## Jak uruchomić PHP na własnym komputerze?

Gdy będziesz chciał pracować poza symulatorem, zainstaluj pakiet **XAMPP** (Apache + PHP + MySQL):

1. pobierz XAMPP ze strony apachefriends.org i zainstaluj,
2. w panelu XAMPP uruchom moduły **Apache** (i **MySQL**, gdy potrzebujesz bazy),
3. pliki projektu umieść w katalogu `C:\xampp\htdocs\moj-projekt\`,
4. otwórz w przeglądarce adres `http://localhost/moj-projekt/index.php`.

> [!WARN]
> Plik PHP otwarty bezpośrednio z dysku (`file:///C:/...`) **nie zadziała** — przeglądarka pokaże surowy kod albo nic. PHP zawsze musi przejść przez serwer, czyli adres `http://localhost/...`.

Alternatywa bez instalacji Apache: w katalogu projektu uruchom w terminalu `php -S localhost:8000` — PHP ma wbudowany prosty serwer deweloperski.

:::task id=php-01-2 title="Informacje o serwerze"
Wygeneruj stronę z listą `<ul>`, w której PHP wypisze trzy informacje:

1. `<li>Wersja PHP: ...</li>` — użyj stałej `PHP_VERSION`,
2. `<li>Data: ...</li>` — dzisiejsza data w formacie `dd.mm.rrrr`, czyli `date("d.m.Y")`,
3. `<li>Wynik: ...</li>` — wynik działania `2 ** 10` obliczony przez PHP.

```php starter
<!doctype html>
<html lang="pl">
<body>
  <ul>

  </ul>
</body>
</html>
```

```php solution
<!doctype html>
<html lang="pl">
<body>
  <ul>
    <li>Wersja PHP: <?php echo PHP_VERSION; ?></li>
    <li>Data: <?php echo date("d.m.Y"); ?></li>
    <li>Wynik: <?php echo 2 ** 10; ?></li>
  </ul>
</body>
</html>
```
hint: <li>Wersja PHP: <?php echo PHP_VERSION; ?></li> — analogicznie z date("d.m.Y") i 2 ** 10.
:::
