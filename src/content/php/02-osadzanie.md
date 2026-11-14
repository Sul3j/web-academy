---
id: php-osadzanie
title: Osadzanie PHP w HTML
summary: Znaczniki <?php ?> i <?= ?>, mieszanie PHP z HTML oraz komentarze.
icon: Code2
---
## Znaczniki PHP

Plik `.php` może zawierać zwykły HTML. Serwer wysyła go bez zmian, a wykonuje tylko kod umieszczony między znacznikami PHP:

| Zapis | Znaczenie |
|---|---|
| `<?php ... ?>` | blok kodu PHP |
| `<?= wyrażenie ?>` | skrót od `<?php echo wyrażenie; ?>` — wypisuje wartość |

```php example="HTML i PHP w jednym pliku"
<?php
$tytul = "Szkolna gazetka";
$autor = "Klasa 3B";
$rok = date("Y");
?>
<!doctype html>
<html lang="pl">
<head><title><?= $tytul ?></title></head>
<body>
  <h1><?= $tytul ?></h1>
  <p>Przygotowała: <strong><?= $autor ?></strong></p>
  <footer>&copy; <?php echo $rok; ?></footer>
</body>
</html>
```

Kliknij **Uruchom** i porównaj zakładki **Przeglądarka** oraz **Źródło HTML** — w źródle nie ma śladu PHP, są tylko wstawione wartości.

> [!TIP]
> Jeśli plik zawiera **wyłącznie** kod PHP, zamykający znacznik `?>` na końcu pliku najlepiej **pominąć**. Zapobiega to przypadkowemu wysłaniu pustych linii, które potrafią zepsuć np. nagłówki HTTP.

## Kilka bloków PHP

Bloki PHP można przeplatać z HTML-em dowolnie wiele razy. Zmienne utworzone w jednym bloku są dostępne w kolejnych:

```php example="Wiele bloków"
<?php $produkt = "Zeszyt w kratkę"; $cena = 4.5; ?>
<h2>Oferta dnia</h2>
<p>Produkt: <?= $produkt ?></p>
<?php $cenaPromo = $cena * 0.8; ?>
<p>Cena: <s><?= $cena ?> zł</s> <b><?= $cenaPromo ?> zł</b></p>
```

## echo vs print vs <?=

- `echo` może przyjąć kilka argumentów po przecinku: `echo "a", "b";`
- `print` przyjmuje jeden argument i zwraca `1` (rzadko używany),
- `<?= ?>` to najwygodniejszy sposób wstawiania pojedynczych wartości w HTML.

## Komentarze

```php
<?php
// komentarz jednoliniowy
# też komentarz jednoliniowy (styl powłoki)
/*
   komentarz wieloliniowy
*/
echo "Komentarze nie trafiają do przeglądarki";
?>
<!-- a to komentarz HTML: JEST widoczny w źródle strony! -->
```

> [!WARN]
> Komentarze HTML `<!-- -->` są wysyłane do przeglądarki — każdy może je zobaczyć w źródle strony. Nie umieszczaj w nich haseł ani notatek „tylko dla siebie”. Komentarze PHP nigdy nie opuszczają serwera.

:::task id=php-02-1 title="Wizytówka ucznia"
Na początku pliku w bloku PHP są zmienne `$imie`, `$klasa` i `$hobby`. Uzupełnij szablon HTML tak, aby:

- w `<h1>` wyświetliło się imię,
- w akapicie `<p class="klasa">` wyświetlił się tekst `Klasa: ` i wartość zmiennej `$klasa`,
- w akapicie `<p class="hobby">` — tekst `Hobby: ` i wartość `$hobby`.

Użyj skróconego zapisu `<?= ?>`. Sprawdzarka zmieni wartości zmiennych, więc nie wpisuj ich ręcznie.

```php starter
<?php
$imie = "Ola";
$klasa = "2C";
$hobby = "programowanie";
?>
<!doctype html>
<html lang="pl">
<body>
  <h1>...</h1>
  <p class="klasa">Klasa: ...</p>
  <p class="hobby">Hobby: ...</p>
</body>
</html>
```

```php solution
<?php
$imie = "Ola";
$klasa = "2C";
$hobby = "programowanie";
?>
<!doctype html>
<html lang="pl">
<body>
  <h1><?= $imie ?></h1>
  <p class="klasa">Klasa: <?= $klasa ?></p>
  <p class="hobby">Hobby: <?= $hobby ?></p>
</body>
</html>
```
hint: W miejsce kropek wstaw <?= $imie ?>, <?= $klasa ?> i <?= $hobby ?>.
:::

## PHP może generować wszystko — także atrybuty i CSS

Wstawki `<?= ?>` działają w **dowolnym** miejscu dokumentu: w treści, w atrybutach HTML, w stylach, a nawet w kodzie JavaScript. Dla przeglądarki to po prostu zwykły tekst, który przyszedł z serwera.

```php example="Wstawki w atrybutach i stylach"
<?php
$kolor = "#4f46e5";
$szerokosc = 65;
$link = "https://www.php.net";
$godzina = (int) date("H");
$powitanie = $godzina < 12 ? "Dzień dobry" : "Miłego popołudnia";
?>
<h2 style="color: <?= $kolor ?>"><?= $powitanie ?>!</h2>
<div style="background:#e2e8f0;border-radius:6px">
  <div style="width: <?= $szerokosc ?>%; background: <?= $kolor ?>; color:white; padding:4px; border-radius:6px">
    Postęp: <?= $szerokosc ?>%
  </div>
</div>
<p><a href="<?= $link ?>">Dokumentacja PHP</a></p>
<script>
  console.log("Serwer przekazał JS-owi liczbę: <?= $szerokosc ?>");
</script>
```

:::task id=php-02-2 title="Pasek postępu"
Zmienna `$procent` zawiera liczbę 0–100. Wygeneruj `<div class="pasek">` z atrybutem `style` ustawiającym **szerokość** na `$procent%` (np. `style="width: 40%"`) oraz z tekstem w środku: `40%`.

Dodatkowo `<div>` ma mieć **klasę** zależną od wartości: `pasek niski` (poniżej 50) albo `pasek wysoki` (50 i więcej) — użyj operatora `?:` wewnątrz `<?= ?>`.

```php starter
<?php
$procent = 40;
?>
<style>.pasek{background:#4f46e5;color:white;padding:4px}.niski{background:#f97316}</style>

```

```php solution
<?php
$procent = 40;
?>
<style>.pasek{background:#4f46e5;color:white;padding:4px}.niski{background:#f97316}</style>
<div class="pasek <?= $procent < 50 ? 'niski' : 'wysoki' ?>" style="width: <?= $procent ?>%"><?= $procent ?>%</div>
```
hint: <div class="pasek <?= $procent < 50 ? 'niski' : 'wysoki' ?>" style="width: <?= $procent ?>%"><?= $procent ?>%</div>
:::
