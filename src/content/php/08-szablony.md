---
id: php-szablony
title: Naprzemienne bloki PHP i HTML
summary: Składnia alternatywna if:/endif, foreach:/endforeach — czytelne szablony HTML.
icon: LayoutTemplate
---
## Problem: echo z dużą ilością HTML

Generowanie dużych fragmentów HTML przez `echo` jest niewygodne — trzeba pilnować cudzysłowów, a edytor nie podświetla HTML-a w tekstach:

```php
<?php
foreach ($produkty as $p) {
    echo "<div class=\"karta\"><h3>" . $p['nazwa'] . "</h3><p class=\"cena\">" . $p['cena'] . " zł</p></div>";
}
```

## Rozwiązanie: przeplatanie bloków

Możemy **zamknąć** PHP w środku pętli lub warunku, napisać zwykły HTML i znów **otworzyć** PHP. Dla czytelności PHP oferuje **składnię alternatywną** — zamiast klamr używamy dwukropka i słów kończących:

| Klasyczna | Alternatywna |
|---|---|
| `if (...) { ... } else { ... }` | `if (...): ... else: ... endif;` |
| `foreach (...) { ... }` | `foreach (...): ... endforeach;` |
| `for (...) { ... }` | `for (...): ... endfor;` |
| `while (...) { ... }` | `while (...): ... endwhile;` |
| `switch (...) { ... }` | `switch (...): ... endswitch;` |

```php example="Szablon listy produktów"
<?php
$produkty = [
    ["nazwa" => "Kubek", "cena" => 25, "dostepny" => true],
    ["nazwa" => "Koszulka", "cena" => 59, "dostepny" => false],
    ["nazwa" => "Długopis", "cena" => 4, "dostepny" => true],
];
$zalogowany = true;
?>
<style>.karta{border:1px solid #ddd;border-radius:8px;padding:8px 12px;margin:6px 0}.brak{color:#999}</style>

<?php if ($zalogowany): ?>
    <p>Witaj ponownie! Oto nasza oferta:</p>
<?php else: ?>
    <p><a href="#">Zaloguj się</a>, aby kupować.</p>
<?php endif; ?>

<?php foreach ($produkty as $p): ?>
    <div class="karta <?= $p['dostepny'] ? '' : 'brak' ?>">
        <h3><?= $p['nazwa'] ?></h3>
        <?php if ($p['dostepny']): ?>
            <p>Cena: <b><?= $p['cena'] ?> zł</b></p>
        <?php else: ?>
            <p>Chwilowo niedostępny</p>
        <?php endif; ?>
    </div>
<?php endforeach; ?>
```

> [!TIP]
> To podejście jest podstawą **szablonów (widoków)**: logika (pobranie danych) jest na górze pliku, a niżej czysty HTML z małymi wstawkami `<?= ?>`. Tak działają też systemy szablonów we frameworkach, np. Blade w Laravelu.

## Pętla for w tabeli

```php example="Kalendarz miesiąca"
<?php $dni = cal_days_in_month(CAL_GREGORIAN, 2, 2024); ?>
<h3>Luty 2024 ma <?= $dni ?> dni</h3>
<table border="1" cellpadding="4">
  <tr>
  <?php for ($d = 1; $d <= $dni; $d++): ?>
    <td><?= $d ?></td>
    <?php if ($d % 7 === 0): ?></tr><tr><?php endif; ?>
  <?php endfor; ?>
  </tr>
</table>
```

:::task id=php-07-1 title="Lista uczniów z wyróżnieniem"
Mając tablicę `$uczniowie` (imię => średnia), wygeneruj listę `<ul>` korzystając ze **składni alternatywnej** (`foreach: ... endforeach;` i `if: ... endif;`). Każdy uczeń to `<li>` w formacie `Imię: średnia`. Uczniowie ze średnią **co najmniej 4.75** mają mieć `<li class="pasek">`, pozostali — zwykłe `<li>`.

```php starter
<?php
$uczniowie = ["Ania" => 5.2, "Bartek" => 3.9, "Celina" => 4.75, "Dawid" => 4.1];
?>
<ul>

</ul>
```

```php solution
<?php
$uczniowie = ["Ania" => 5.2, "Bartek" => 3.9, "Celina" => 4.75, "Dawid" => 4.1];
?>
<ul>
<?php foreach ($uczniowie as $imie => $srednia): ?>
    <?php if ($srednia >= 4.75): ?>
        <li class="pasek"><?= $imie ?>: <?= $srednia ?></li>
    <?php else: ?>
        <li><?= $imie ?>: <?= $srednia ?></li>
    <?php endif; ?>
<?php endforeach; ?>
</ul>
```
hint: <?php foreach ($uczniowie as $imie => $srednia): ?> ... <?php endforeach; ?>, a w środku <?php if ($srednia >= 4.75): ?> ... <?php else: ?> ... <?php endif; ?>
:::

## Dynamiczne listy rozwijane i zaznaczanie opcji

Szablony świetnie sprawdzają się w formularzach — np. lista `<select>` budowana z tablicy, z automatycznie zaznaczoną wybraną wcześniej opcją:

```php example="Select z tablicy"
<?php
$klasy = ["1a" => "Klasa 1A", "2b" => "Klasa 2B", "3c" => "Klasa 3C"];
$wybrana = $_GET['klasa'] ?? '2b';
?>
<form method="get">
  <select name="klasa">
    <?php foreach ($klasy as $kod => $nazwa): ?>
      <option value="<?= $kod ?>" <?= $kod === $wybrana ? 'selected' : '' ?>><?= $nazwa ?></option>
    <?php endforeach; ?>
  </select>
  <button>Pokaż</button>
</form>
<p>Wybrano: <b><?= $klasy[$wybrana] ?? 'nieznana klasa' ?></b></p>
```

:::task id=php-szablony-2 title="Plan lekcji"
Tablica `$plan` zawiera numery lekcji i przedmioty. Zbuduj tabelę `<table>` używając **składni alternatywnej** pętli `for: … endfor;` (od 1 do liczby lekcji). Każdy wiersz to `<tr><td>numer</td><td>przedmiot</td></tr>`.

Wiersz z przedmiotem `informatyka` ma mieć klasę `ulubiona` (`<tr class="ulubiona">`) — użyj `if: … else: … endif;` lub wstawki z `?:`.

```php starter
<?php
$plan = [1 => "matematyka", 2 => "język polski", 3 => "informatyka", 4 => "fizyka", 5 => "informatyka"];
?>
<table>

</table>
```

```php solution
<?php
$plan = [1 => "matematyka", 2 => "język polski", 3 => "informatyka", 4 => "fizyka", 5 => "informatyka"];
?>
<table>
<?php for ($i = 1; $i <= count($plan); $i++): ?>
  <tr<?= $plan[$i] === 'informatyka' ? ' class="ulubiona"' : '' ?>>
    <td><?= $i ?></td>
    <td><?= $plan[$i] ?></td>
  </tr>
<?php endfor; ?>
</table>
```
hint: <?php for ($i = 1; $i <= count($plan); $i++): ?> ... <?php endfor; ?>
:::
