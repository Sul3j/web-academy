---
id: php-cookies
title: Pliki cookies
summary: setcookie, $_COOKIE, czas ważności, usuwanie ciasteczek i ich ograniczenia.
icon: Cookie
---
## Czym są ciasteczka?

HTTP jest protokołem **bezstanowym** — serwer nie pamięta poprzednich żądań. **Cookie** to mały plik tekstowy (do ok. 4 KB), który serwer prosi przeglądarkę zapisać. Przeglądarka **odsyła go automatycznie przy każdym kolejnym żądaniu** do tej samej strony.

1. Serwer w odpowiedzi wysyła nagłówek `Set-Cookie: motyw=ciemny`.
2. Przeglądarka zapisuje ciasteczko.
3. Przy kolejnych żądaniach wysyła nagłówek `Cookie: motyw=ciemny`.
4. PHP udostępnia je w tablicy `$_COOKIE['motyw']`.

## setcookie()

```php
setcookie(nazwa, wartość, czas_wygaśnięcia, ścieżka);
setcookie("motyw", "ciemny", time() + 3600 * 24 * 30, "/");  // ważne 30 dni
setcookie("koszyk", "3", ["expires" => time() + 3600, "httponly" => true, "samesite" => "Lax"]);
```

- **czas wygaśnięcia** to znacznik czasu Unix: `time() + liczba_sekund`. Wartość `0` (domyślnie) oznacza **ciasteczko sesyjne** — znika po zamknięciu przeglądarki,
- `setcookie()` wysyła **nagłówek HTTP**, więc w prawdziwym PHP musi być wywołane **przed** wysłaniem jakiejkolwiek treści (inaczej: `Warning: Cannot modify header information - headers already sent`).

> [!WARN]
> Nowe ciasteczko **nie pojawia się w `$_COOKIE` od razu**! Tablica `$_COOKIE` zawiera tylko to, co przeglądarka przysłała w **bieżącym** żądaniu. Ustawione ciasteczko będzie dostępne dopiero po odświeżeniu strony. Sprawdź to w przykładzie poniżej.

```php example="Ustawianie i odczyt ciasteczka"
<?php
if (isset($_GET['motyw'])) {
    setcookie("motyw", $_GET['motyw'], time() + 3600);
    echo "<p>Ustawiono ciasteczko motyw = {$_GET['motyw']} (sprawdź zakładkę HTTP → Set-Cookie)</p>";
}
$motyw = $_COOKIE['motyw'] ?? 'jasny';
$tlo = $motyw === 'ciemny' ? '#1e293b' : '#ffffff';
$kolor = $motyw === 'ciemny' ? '#f1f5f9' : '#0f172a';
?>
<div style="background:<?= $tlo ?>;color:<?= $kolor ?>;padding:16px;border-radius:8px">
  <p>Motyw odczytany z $_COOKIE: <b><?= htmlspecialchars($motyw) ?></b></p>
  <a href="?motyw=ciemny" style="color:inherit">Ustaw ciemny</a> |
  <a href="?motyw=jasny" style="color:inherit">Ustaw jasny</a> |
  <a href="index.php" style="color:inherit">Odśwież (bez parametrów)</a>
</div>
```

Kliknij „Ustaw ciemny” — zauważ, że motyw zmieni się dopiero po kliknięciu „Odśwież”. W zakładce **Serwer → Ciasteczka** zobaczysz zapamiętane ciasteczka przeglądarki.

## Usuwanie ciasteczka

Nie ma funkcji „usuń cookie”. Ustawiamy je ponownie z **datą w przeszłości**:

```php
setcookie("motyw", "", time() - 3600);
```

## Typowe zastosowania i ograniczenia

- zapamiętanie preferencji (język, motyw), zgoda na cookies, „zapamiętaj mnie”, identyfikator sesji,
- użytkownik **może podejrzeć i zmienić** ciasteczka w przeglądarce — nie przechowuj w nich haseł ani danych, którym serwer ma ufać (np. `czy_admin=1`),
- ograniczony rozmiar (~4 KB) i liczba ciasteczek na domenę.

```php example="Licznik wizyt w ciasteczku"
<?php
$wizyty = (int) ($_COOKIE['wizyty'] ?? 0) + 1;
setcookie("wizyty", $wizyty, time() + 60 * 60 * 24 * 365);

if ($wizyty === 1) {
    echo "<h2>Witaj po raz pierwszy!</h2>";
} else {
    echo "<h2>Witaj ponownie! To Twoja wizyta nr $wizyty.</h2>";
}
echo '<p><a href="index.php">Odśwież stronę</a></p>';
```

:::task id=php-12-1 title="Wybór języka strony"
Utwórz stronę z dwoma linkami: `<a href="?lang=pl">Polski</a>` i `<a href="?lang=en">English</a>`.

- Gdy w adresie jest parametr `lang` (tylko `pl` lub `en`), zapisz go w ciasteczku `lang` ważnym **30 dni** i użyj od razu jako bieżącego języka.
- W przeciwnym razie użyj języka z ciasteczka `lang`, a gdy go nie ma — `pl`.
- Wyświetl nagłówek `<h1>`: `Dzień dobry!` dla `pl` albo `Good morning!` dla `en`.

Sprawdzarka kliknie link `?lang=en`, a potem wejdzie na stronę **bez parametru** — powinna pamiętać angielski.

```php starter
<?php

?>
<a href="?lang=pl">Polski</a> | <a href="?lang=en">English</a>
```

```php solution
<?php
$lang = $_COOKIE['lang'] ?? 'pl';
if (isset($_GET['lang']) && in_array($_GET['lang'], ['pl', 'en'])) {
    $lang = $_GET['lang'];
    setcookie('lang', $lang, time() + 60 * 60 * 24 * 30);
}
?>
<a href="?lang=pl">Polski</a> | <a href="?lang=en">English</a>
<h1><?= $lang === 'en' ? 'Good morning!' : 'Dzień dobry!' ?></h1>
```
hint: Czas ważności: time() + 60 * 60 * 24 * 30. Pamiętaj, że po setcookie() wartość nie trafia od razu do $_COOKIE — użyj zmiennej $lang.
:::

## Baner zgody na cookies

Prawo (RODO, dyrektywa ePrivacy) wymaga zgody użytkownika na ciasteczka, które nie są niezbędne do działania strony (np. analityczne, reklamowe). Sam wybór użytkownika zapisuje się… oczywiście w ciasteczku:

```php example="Zgoda na cookies"
<?php
if (isset($_GET['zgoda'])) {
    setcookie('zgoda_cookies', $_GET['zgoda'] === 'tak' ? 'tak' : 'nie', time() + 365 * 24 * 3600);
    header('Location: index.php');
    exit;
}
$zgoda = $_COOKIE['zgoda_cookies'] ?? null;
?>
<h2>Moja strona</h2>
<?php if ($zgoda === null): ?>
  <div style="background:#1e293b;color:white;padding:12px;border-radius:8px">
    Ta strona używa ciasteczek. <a href="?zgoda=tak" style="color:#86efac">Akceptuję</a> |
    <a href="?zgoda=nie" style="color:#fca5a5">Tylko niezbędne</a>
  </div>
<?php else: ?>
  <p>Twój wybór: <b><?= $zgoda === 'tak' ? 'wszystkie ciasteczka' : 'tylko niezbędne' ?></b>.</p>
  <?php if ($zgoda === 'tak'): ?><p>📊 (tu załadowalibyśmy statystyki odwiedzin)</p><?php endif; ?>
<?php endif; ?>
```

:::task id=php-cookies-2 title="Ostatnio oglądany produkt"
Sklep ma zapamiętać, jaki produkt oglądałeś ostatnio. Napisz skrypt, który:

1. gdy w adresie jest parametr `produkt`, wyświetla `<h1>Oglądasz: Rower</h1>` (nazwa z parametru, przez `htmlspecialchars`) i zapisuje ją w ciasteczku `ostatni` ważnym **7 dni**,
2. **zawsze** wyświetla `<p>Ostatnio oglądany: Rower</p>` na podstawie **ciasteczka z bieżącego żądania** (`$_COOKIE`) — albo `<p>Ostatnio oglądany: brak</p>`, gdy ciasteczka nie ma.

Zwróć uwagę: przy pierwszym wejściu z `?produkt=Rower` akapit pokaże jeszcze `brak`, a dopiero przy następnym żądaniu — `Rower`.

```php starter
<?php

```

```php solution
<?php
$ostatni = $_COOKIE['ostatni'] ?? 'brak';
if (isset($_GET['produkt'])) {
    $produkt = $_GET['produkt'];
    setcookie('ostatni', $produkt, time() + 7 * 24 * 3600);
    echo "<h1>Oglądasz: " . htmlspecialchars($produkt) . "</h1>";
}
echo "<p>Ostatnio oglądany: " . htmlspecialchars($ostatni) . "</p>";
```
hint: Odczytaj $_COOKIE['ostatni'] ?? 'brak' przed setcookie(). Ważność: time() + 7 * 24 * 3600.
:::
