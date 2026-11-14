---
id: php-pdo
title: Biblioteka PDO i SQL Injection
summary: Połączenie PDO, zapytania przygotowane (prepared statements), tryby pobierania i ochrona przed SQL Injection.
icon: ShieldCheck
---
## Dlaczego PDO?

**PDO** (*PHP Data Objects*) to obiektowy interfejs do baz danych. Zalety:

- jeden sposób pracy z wieloma bazami (MySQL, PostgreSQL, SQLite…),
- wygodne **zapytania przygotowane** (*prepared statements*) chroniące przed SQL Injection,
- obsługa błędów przez **wyjątki** (`PDOException`).

## Połączenie

```php
$dsn = "mysql:host=localhost;dbname=szkola;charset=utf8mb4";
$pdo = new PDO($dsn, "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,       // błędy jako wyjątki
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,  // wiersze jako tablice asocjacyjne
]);
```

## Atak SQL Injection

Najgroźniejszy błąd w aplikacjach z bazą danych to **wklejanie danych od użytkownika bezpośrednio do zapytania SQL**. Atakujący może wtedy zmienić sens zapytania:

```php example="SQL Injection — tak NIE robić!"
<?php
$pdo = new PDO("mysql:host=localhost;dbname=szkola;charset=utf8mb4", "root", "");
$login = $_GET['login'] ?? "' OR '1'='1";   // „sprytny” login wpisany przez atakującego
$haslo = $_GET['haslo'] ?? "' OR '1'='1";

$sql = "SELECT login FROM uzytkownicy WHERE login = '$login' AND haslo = '$haslo'";
echo "<p>Wykonane zapytanie:<br><code>" . htmlspecialchars($sql) . "</code></p>";

$wynik = $pdo->query($sql)->fetchAll();
if ($wynik) {
    echo "<p style='color:red'><b>Zalogowano bez znajomości hasła!</b> Zwrócono kont: " . count($wynik) . "</p>";
}
```
```sql seed
CREATE TABLE uzytkownicy (id INT PRIMARY KEY AUTO_INCREMENT, login VARCHAR(30), haslo VARCHAR(255));
INSERT INTO uzytkownicy (login, haslo) VALUES ('admin', 'Sup3rTajne!'), ('ola', 'kotek123');
```

Warunek `'1'='1'` jest zawsze prawdziwy, więc zapytanie zwraca **wszystkich** użytkowników. W gorszym przypadku atakujący może odczytać lub usunąć dane.

## Zapytania przygotowane (prepared statements)

Rozwiązaniem jest oddzielenie **treści zapytania** od **danych**. W zapytaniu umieszczamy znaczniki `?` lub `:nazwa`, a wartości przekazujemy osobno w `execute()`. Baza traktuje je zawsze jako dane — nigdy jako kod SQL:

```php example="Prepared statements — bezpiecznie"
<?php
$pdo = new PDO("mysql:host=localhost;dbname=szkola;charset=utf8mb4", "root", "", [
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$login = "' OR '1'='1";

$stmt = $pdo->prepare("SELECT login FROM uzytkownicy WHERE login = ?");
$stmt->execute([$login]);
echo "<p>Znaleziono kont dla podejrzanego loginu: " . count($stmt->fetchAll()) . "</p>";

$stmt = $pdo->prepare("SELECT id, login FROM uzytkownicy WHERE login = :login");
$stmt->execute(['login' => 'ola']);
$user = $stmt->fetch();
echo "<p>Konto ola ma id = {$user['id']}</p>";
```
```sql seed
CREATE TABLE uzytkownicy (id INT PRIMARY KEY AUTO_INCREMENT, login VARCHAR(30), haslo VARCHAR(255));
INSERT INTO uzytkownicy (login, haslo) VALUES ('admin', 'Sup3rTajne!'), ('ola', 'kotek123');
```

> [!TIP]
> Zasada jest prosta: **każda** wartość pochodząca od użytkownika (`$_GET`, `$_POST`, `$_COOKIE`…) trafia do zapytania wyłącznie przez parametry `?` / `:nazwa`. Nigdy przez sklejanie tekstów.

## Pobieranie wyników

| Metoda | Zwraca |
|---|---|
| `$stmt->fetch()` | jeden (kolejny) wiersz albo `false` |
| `$stmt->fetchAll()` | tablicę wszystkich wierszy |
| `$stmt->fetchColumn()` | wartość pierwszej kolumny kolejnego wiersza (np. wynik `COUNT(*)`) |
| `$stmt->rowCount()` | liczbę wierszy zmienionych przez INSERT/UPDATE/DELETE |
| `$pdo->lastInsertId()` | id ostatnio dodanego wiersza |

Tryby: `PDO::FETCH_ASSOC` (klucze to nazwy kolumn), `PDO::FETCH_NUM` (indeksy), `PDO::FETCH_OBJ` (obiekty: `$w->imie`).

## Pełny CRUD z formularzem

```php example="Lista zadań (CRUD)"
<?php
$pdo = new PDO("mysql:host=localhost;dbname=todo;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);

if ($_SERVER['REQUEST_METHOD'] === 'POST' && trim($_POST['tresc'] ?? '') !== '') {
    $stmt = $pdo->prepare("INSERT INTO zadania (tresc) VALUES (?)");
    $stmt->execute([trim($_POST['tresc'])]);
}
if (isset($_GET['zrobione'])) {
    $pdo->prepare("UPDATE zadania SET zrobione = 1 WHERE id = ?")->execute([$_GET['zrobione']]);
}
if (isset($_GET['usun'])) {
    $pdo->prepare("DELETE FROM zadania WHERE id = ?")->execute([$_GET['usun']]);
}
$zadania = $pdo->query("SELECT * FROM zadania ORDER BY zrobione, id")->fetchAll();
?>
<form method="post"><input name="tresc" placeholder="Nowe zadanie"> <button>Dodaj</button></form>
<ul>
<?php foreach ($zadania as $z): ?>
  <li style="<?= $z['zrobione'] ? 'text-decoration:line-through;color:#999' : '' ?>">
    <?= htmlspecialchars($z['tresc']) ?>
    <?php if (!$z['zrobione']): ?><a href="?zrobione=<?= $z['id'] ?>">✔</a><?php endif; ?>
    <a href="?usun=<?= $z['id'] ?>">✖</a>
  </li>
<?php endforeach; ?>
</ul>
```
```sql seed
CREATE TABLE zadania (id INT PRIMARY KEY AUTO_INCREMENT, tresc VARCHAR(200) NOT NULL, zrobione TINYINT DEFAULT 0);
INSERT INTO zadania (tresc) VALUES ('Nauczyć się PDO'), ('Zrobić projekt na informatykę');
```

## Obsługa błędów

```php
try {
    $pdo = new PDO($dsn, $user, $pass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $pdo->query("SELECT * FROM nieistniejaca_tabela");
} catch (PDOException $e) {
    error_log($e->getMessage());          // szczegóły do logu serwera
    echo "Wystąpił błąd bazy danych.";    // użytkownikowi — ogólny komunikat
}
```

:::task id=php-15-1 title="Bezpieczna wyszukiwarka produktów"
W bazie jest tabela `produkty` (`id`, `nazwa`, `cena`). Napisz wyszukiwarkę:

1. formularz **GET** z polem `q` i przyciskiem,
2. jeśli `q` jest podane, wyszukaj produkty, których nazwa **zawiera** frazę (`LIKE`), korzystając z **zapytania przygotowanego** PDO (`prepare` + `execute`),
3. wyświetl wyniki jako `<li>nazwa — cena zł</li>` w liście `<ul>`, a gdy nic nie znaleziono — `<p>Brak wyników</p>`.

Sprawdzarka wyśle także frazę z próbą SQL Injection.

```php starter
<?php
$pdo = new PDO("mysql:host=localhost;dbname=sklep;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);

```

```sql seed
CREATE TABLE produkty (id INT PRIMARY KEY AUTO_INCREMENT, nazwa VARCHAR(100), cena DECIMAL(8,2));
INSERT INTO produkty (nazwa, cena) VALUES ('Klawiatura mechaniczna', 249.00), ('Mysz bezprzewodowa', 89.99),
 ('Monitor 24 cale', 699.00), ('Podkładka pod mysz', 29.90), ('Kamera internetowa', 159.00);
```

```php solution
<?php
$pdo = new PDO("mysql:host=localhost;dbname=sklep;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$q = $_GET['q'] ?? '';
?>
<form method="get">
  <input name="q" value="<?= htmlspecialchars($q) ?>">
  <button>Szukaj</button>
</form>
<?php
if ($q !== '') {
    $stmt = $pdo->prepare("SELECT nazwa, cena FROM produkty WHERE nazwa LIKE ?");
    $stmt->execute(['%' . $q . '%']);
    $wyniki = $stmt->fetchAll();
    if ($wyniki) {
        echo "<ul>";
        foreach ($wyniki as $p) {
            echo "<li>" . htmlspecialchars($p['nazwa']) . " — {$p['cena']} zł</li>";
        }
        echo "</ul>";
    } else {
        echo "<p>Brak wyników</p>";
    }
}
```
hint: $stmt = $pdo->prepare("SELECT nazwa, cena FROM produkty WHERE nazwa LIKE ?"); $stmt->execute(['%' . $q . '%']);
:::

## Transakcje

Gdy kilka zapytań musi wykonać się **razem albo wcale** (np. przelew: odjąć z jednego konta i dodać do drugiego), używamy **transakcji**. Jeśli coś pójdzie nie tak, `rollBack()` cofa wszystkie zmiany:

```php example="Przelew w transakcji"
<?php
$pdo = new PDO("mysql:host=localhost;dbname=bank;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);

function przelew(PDO $pdo, int $z, int $do, float $kwota): void {
    $pdo->beginTransaction();
    try {
        $pdo->prepare("UPDATE konta SET saldo = saldo - ? WHERE id = ?")->execute([$kwota, $z]);
        $saldo = $pdo->prepare("SELECT saldo FROM konta WHERE id = ?");
        $saldo->execute([$z]);
        if ($saldo->fetchColumn() < 0) throw new RuntimeException("Brak środków");
        $pdo->prepare("UPDATE konta SET saldo = saldo + ? WHERE id = ?")->execute([$kwota, $do]);
        $pdo->commit();
        echo "<p style='color:green'>Przelano $kwota zł</p>";
    } catch (Exception $e) {
        $pdo->rollBack();
        echo "<p style='color:red'>Przelew anulowany: {$e->getMessage()}</p>";
    }
}

przelew($pdo, 1, 2, 100);
przelew($pdo, 1, 2, 5000);
foreach ($pdo->query("SELECT * FROM konta") as $k) {
    echo "{$k['wlasciciel']}: {$k['saldo']} zł<br>";
}
```
```sql seed
CREATE TABLE konta (id INT PRIMARY KEY AUTO_INCREMENT, wlasciciel VARCHAR(30), saldo DECIMAL(10,2));
INSERT INTO konta (wlasciciel, saldo) VALUES ('Ala', 500), ('Olek', 50);
```

:::task id=php-pdo-2 title="Edycja ceny produktu"
Napisz skrypt, który obsługuje formularz **POST** z polami `id` i `cena`:

1. sprawdź, czy `cena` jest liczbą większą od 0 (`is_numeric`) — jeśli nie, wyświetl `<p class="blad">Niepoprawna cena</p>`,
2. w przeciwnym razie zaktualizuj cenę produktu zapytaniem przygotowanym z **parametrami nazwanymi** (`:cena`, `:id`), a następnie wyświetl `<p class="ok">Zmieniono: 1</p>` — liczba zmienionych wierszy z `rowCount()`,
3. **zawsze** wyświetl tabelę `<table>` z produktami (wiersze `<tr><td>nazwa</td><td>cena</td></tr>`, sortowane po `id`).

```php starter
<?php
$pdo = new PDO("mysql:host=localhost;dbname=sklep;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);

?>
<form method="post">
  <input name="id" placeholder="id produktu">
  <input name="cena" placeholder="nowa cena">
  <button>Zmień</button>
</form>
```

```sql seed
CREATE TABLE produkty (id INT PRIMARY KEY AUTO_INCREMENT, nazwa VARCHAR(100), cena DECIMAL(8,2));
INSERT INTO produkty (nazwa, cena) VALUES ('Zeszyt', 4.50), ('Plecak', 149.00), ('Piórnik', 25.00);
```

```php solution
<?php
$pdo = new PDO("mysql:host=localhost;dbname=sklep;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $cena = $_POST['cena'] ?? '';
    if (!is_numeric($cena) || $cena <= 0) {
        echo '<p class="blad">Niepoprawna cena</p>';
    } else {
        $stmt = $pdo->prepare("UPDATE produkty SET cena = :cena WHERE id = :id");
        $stmt->execute(['cena' => $cena, 'id' => $_POST['id'] ?? 0]);
        echo '<p class="ok">Zmieniono: ' . $stmt->rowCount() . '</p>';
    }
}
?>
<form method="post">
  <input name="id" placeholder="id produktu">
  <input name="cena" placeholder="nowa cena">
  <button>Zmień</button>
</form>
<table>
<?php foreach ($pdo->query("SELECT nazwa, cena FROM produkty ORDER BY id") as $p): ?>
  <tr><td><?= htmlspecialchars($p['nazwa']) ?></td><td><?= $p['cena'] ?></td></tr>
<?php endforeach; ?>
</table>
```
hint: $stmt = $pdo->prepare("UPDATE produkty SET cena = :cena WHERE id = :id"); $stmt->execute(['cena' => $cena, 'id' => $_POST['id']]);
:::
