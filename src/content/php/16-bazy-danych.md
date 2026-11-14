---
id: php-bazy
title: Bazy danych — wprowadzenie
summary: Relacyjne bazy danych, tabele, klucze, podstawy SQL oraz pierwsze połączenie z MySQL (mysqli).
icon: Database
---
## Relacyjna baza danych

Gdy danych jest dużo i są ze sobą powiązane, pliki tekstowe przestają wystarczać. Używamy **systemu zarządzania bazą danych** (np. MySQL / MariaDB w XAMPP). Relacyjna baza danych przechowuje dane w **tabelach**:

- **tabela** — zbiór danych jednego rodzaju (np. `uczniowie`),
- **kolumna (pole)** — cecha o określonym typie (`imie VARCHAR(50)`, `rok INT`),
- **wiersz (rekord)** — jeden obiekt (jeden uczeń),
- **klucz główny** (`PRIMARY KEY`) — unikalny identyfikator wiersza, zwykle `id` z `AUTO_INCREMENT`,
- **klucz obcy** — kolumna wskazująca na wiersz w innej tabeli (np. `oceny.uczen_id → uczniowie.id`). To właśnie **relacja**.

## Podstawy SQL

SQL to język zapytań do baz danych. Najważniejsze polecenia (tzw. **CRUD**):

| Operacja | SQL | Przykład |
|---|---|---|
| **C**reate — dodaj | `INSERT` | `INSERT INTO uczniowie (imie, klasa) VALUES ('Ola', '2a');` |
| **R**ead — odczytaj | `SELECT` | `SELECT imie, klasa FROM uczniowie WHERE klasa = '2a' ORDER BY imie;` |
| **U**pdate — zmień | `UPDATE` | `UPDATE uczniowie SET klasa = '3a' WHERE id = 5;` |
| **D**elete — usuń | `DELETE` | `DELETE FROM uczniowie WHERE id = 5;` |

Przydatne elementy `SELECT`: `WHERE` (warunek, także `LIKE 'A%'`, `BETWEEN`, `IN`), `ORDER BY ... DESC`, `LIMIT 5`, funkcje agregujące `COUNT(*)`, `AVG()`, `SUM()`, `MIN()`, `MAX()` z `GROUP BY`, oraz łączenie tabel `JOIN ... ON`.

> [!WARN]
> `UPDATE` i `DELETE` **bez `WHERE`** zmienią lub usuną **wszystkie** wiersze tabeli!

> [!INFO]
> Symulator ma wbudowaną bazę danych zgodną z podstawami MySQL. W zakładce **Serwer → Baza danych** możesz oglądać tabele i wpisywać własne zapytania SQL w polu „Wykonaj SQL”.

## Połączenie z bazą — mysqli

PHP łączy się z MySQL przez rozszerzenie **mysqli** (często używane w szkołach i na egzaminie INF.03) lub **PDO** (następna lekcja). Typowy schemat w stylu proceduralnym:

1. `mysqli_connect(host, użytkownik, hasło, baza)` — połączenie,
2. `mysqli_query($polaczenie, $sql)` — wysłanie zapytania,
3. `mysqli_fetch_assoc($wynik)` — pobieranie kolejnych wierszy jako tablic asocjacyjnych,
4. `mysqli_close($polaczenie)` — zamknięcie połączenia.

```php example="Lista uczniów z bazy (mysqli)"
<?php
$conn = mysqli_connect("localhost", "root", "", "szkola");
$wynik = mysqli_query($conn, "SELECT imie, nazwisko, klasa FROM uczniowie ORDER BY nazwisko");
echo "<p>Znaleziono uczniów: " . mysqli_num_rows($wynik) . "</p>";
?>
<table border="1" cellpadding="5">
  <tr><th>Imię</th><th>Nazwisko</th><th>Klasa</th></tr>
  <?php while ($wiersz = mysqli_fetch_assoc($wynik)): ?>
  <tr>
    <td><?= $wiersz['imie'] ?></td>
    <td><?= $wiersz['nazwisko'] ?></td>
    <td><?= $wiersz['klasa'] ?></td>
  </tr>
  <?php endwhile; ?>
</table>
<?php mysqli_close($conn); ?>
```
```sql seed
CREATE TABLE uczniowie (
  id INT PRIMARY KEY AUTO_INCREMENT,
  imie VARCHAR(50) NOT NULL,
  nazwisko VARCHAR(50) NOT NULL,
  klasa VARCHAR(5)
);
INSERT INTO uczniowie (imie, nazwisko, klasa) VALUES
 ('Anna', 'Nowak', '3a'), ('Piotr', 'Kowalski', '2b'), ('Zofia', 'Wiśniewska', '3a'), ('Jakub', 'Lewandowski', '1c');
```

## Agregacja i łączenie tabel

```php example="JOIN i GROUP BY"
<?php
$conn = mysqli_connect("localhost", "root", "", "szkola");
$sql = "SELECT u.imie, COUNT(o.id) AS liczba, AVG(o.ocena) AS srednia
        FROM uczniowie u
        JOIN oceny o ON o.uczen_id = u.id
        GROUP BY u.id
        ORDER BY srednia DESC";
$wynik = mysqli_query($conn, $sql);
while ($w = mysqli_fetch_assoc($wynik)) {
    echo "{$w['imie']}: {$w['liczba']} ocen, średnia " . round($w['srednia'], 2) . "<br>";
}

mysqli_query($conn, "INSERT INTO oceny (uczen_id, ocena) VALUES (2, 6)");
echo "<p>Dodano ocenę, id nowego wiersza: " . mysqli_insert_id($conn) . "</p>";
```
```sql seed
CREATE TABLE uczniowie (id INT PRIMARY KEY AUTO_INCREMENT, imie VARCHAR(50));
CREATE TABLE oceny (id INT PRIMARY KEY AUTO_INCREMENT, uczen_id INT, ocena INT);
INSERT INTO uczniowie (imie) VALUES ('Anna'), ('Piotr'), ('Zofia');
INSERT INTO oceny (uczen_id, ocena) VALUES (1,5),(1,4),(1,6),(2,3),(2,4),(3,5),(3,5);
```

:::task id=php-14-1 title="Najtańsze książki"
W bazie jest tabela `ksiazki` (kolumny: `id`, `tytul`, `autor`, `cena`). Za pomocą **mysqli** wyświetl **3 najtańsze** książki (użyj `ORDER BY` i `LIMIT` w zapytaniu SQL) jako listę `<ol>`, gdzie każdy element ma format `<li>Tytuł — Autor (cena zł)</li>`.

```php starter
<?php
$conn = mysqli_connect("localhost", "root", "", "biblioteka");

```

```sql seed
CREATE TABLE ksiazki (id INT PRIMARY KEY AUTO_INCREMENT, tytul VARCHAR(100), autor VARCHAR(100), cena DECIMAL(6,2));
INSERT INTO ksiazki (tytul, autor, cena) VALUES
 ('Lalka', 'Bolesław Prus', 34.99), ('Pan Tadeusz', 'Adam Mickiewicz', 19.90), ('Wiedźmin', 'Andrzej Sapkowski', 49.00),
 ('Solaris', 'Stanisław Lem', 27.50), ('Quo vadis', 'Henryk Sienkiewicz', 22.00), ('Ferdydurke', 'Witold Gombrowicz', 31.00);
```

```php solution
<?php
$conn = mysqli_connect("localhost", "root", "", "biblioteka");
$wynik = mysqli_query($conn, "SELECT tytul, autor, cena FROM ksiazki ORDER BY cena ASC LIMIT 3");
echo "<ol>";
while ($k = mysqli_fetch_assoc($wynik)) {
    echo "<li>{$k['tytul']} — {$k['autor']} ({$k['cena']} zł)</li>";
}
echo "</ol>";
mysqli_close($conn);
```
hint: SELECT tytul, autor, cena FROM ksiazki ORDER BY cena LIMIT 3, a potem pętla while ($k = mysqli_fetch_assoc($wynik)).
:::

## Projektowanie bazy — normalizacja w pigułce

Dobra baza danych **nie powtarza informacji**. Zamiast w każdym wierszu ocen wpisywać imię, nazwisko i klasę ucznia, trzymamy uczniów w osobnej tabeli, a w ocenach zapisujemy tylko `uczen_id`. Zasady:

- każda tabela opisuje **jeden rodzaj** obiektów,
- każdy wiersz ma **klucz główny**,
- powiązania realizujemy **kluczami obcymi** (relacja jeden-do-wielu: jeden uczeń → wiele ocen),
- relację wiele-do-wielu (uczniowie ↔ kółka zainteresowań) zapisujemy w **tabeli łączącej** (`uczen_id`, `kolko_id`).

```php example="Relacja wiele-do-wielu i LEFT JOIN"
<?php
$conn = mysqli_connect("localhost", "root", "", "szkola");
$sql = "SELECT k.nazwa, COUNT(z.uczen_id) AS liczba
        FROM kolka k
        LEFT JOIN zapisy z ON z.kolko_id = k.id
        GROUP BY k.id
        ORDER BY liczba DESC";
$wynik = mysqli_query($conn, $sql);
echo "<h3>Kółka zainteresowań</h3><ul>";
while ($w = mysqli_fetch_assoc($wynik)) {
    echo "<li>{$w['nazwa']}: {$w['liczba']} os.</li>";
}
echo "</ul>";

$sql = "SELECT u.imie, k.nazwa FROM zapisy z
        JOIN uczniowie u ON u.id = z.uczen_id
        JOIN kolka k ON k.id = z.kolko_id
        WHERE u.imie = 'Ania'";
$wynik = mysqli_query($conn, $sql);
$kolka = array_column(mysqli_fetch_all($wynik, MYSQLI_ASSOC), 'nazwa');
echo "<p>Ania chodzi na: " . implode(", ", $kolka) . "</p>";
```
```sql seed
CREATE TABLE uczniowie (id INT PRIMARY KEY AUTO_INCREMENT, imie VARCHAR(50));
CREATE TABLE kolka (id INT PRIMARY KEY AUTO_INCREMENT, nazwa VARCHAR(50));
CREATE TABLE zapisy (uczen_id INT, kolko_id INT);
INSERT INTO uczniowie (imie) VALUES ('Ania'), ('Bartek'), ('Celina');
INSERT INTO kolka (nazwa) VALUES ('Robotyka'), ('Szachy'), ('Teatr');
INSERT INTO zapisy VALUES (1,1),(1,2),(2,1),(3,1);
```

:::task id=php-bazy-2 title="Dodawanie rekordu formularzem"
W bazie jest tabela `uczniowie` (`id`, `imie`, `klasa`). Napisz skrypt z formularzem **POST** (pola `imie` i `klasa`), który po wysłaniu:

1. sprawdza, czy oba pola są niepuste — jeśli nie, wyświetla `<p class="blad">Uzupełnij wszystkie pola</p>`,
2. w przeciwnym razie dodaje ucznia zapytaniem `INSERT` przez **mysqli**; dane zabezpiecz funkcją `mysqli_real_escape_string`,
3. **zawsze** pod formularzem wyświetla `<p>Liczba uczniów: N</p>` (wynik `SELECT COUNT(*)`).

```php starter
<?php
$conn = mysqli_connect("localhost", "root", "", "szkola");

?>
<form method="post">
  <input name="imie" placeholder="imię">
  <input name="klasa" placeholder="klasa">
  <button>Dodaj</button>
</form>
```

```sql seed
CREATE TABLE uczniowie (id INT PRIMARY KEY AUTO_INCREMENT, imie VARCHAR(50) NOT NULL, klasa VARCHAR(5) NOT NULL);
INSERT INTO uczniowie (imie, klasa) VALUES ('Anna', '3a'), ('Piotr', '2b');
```

```php solution
<?php
$conn = mysqli_connect("localhost", "root", "", "szkola");
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $imie = trim($_POST['imie'] ?? '');
    $klasa = trim($_POST['klasa'] ?? '');
    if ($imie === '' || $klasa === '') {
        echo '<p class="blad">Uzupełnij wszystkie pola</p>';
    } else {
        $imie = mysqli_real_escape_string($conn, $imie);
        $klasa = mysqli_real_escape_string($conn, $klasa);
        mysqli_query($conn, "INSERT INTO uczniowie (imie, klasa) VALUES ('$imie', '$klasa')");
    }
}
?>
<form method="post">
  <input name="imie" placeholder="imię">
  <input name="klasa" placeholder="klasa">
  <button>Dodaj</button>
</form>
<?php
$wynik = mysqli_query($conn, "SELECT COUNT(*) AS ile FROM uczniowie");
$ile = mysqli_fetch_assoc($wynik)['ile'];
echo "<p>Liczba uczniów: $ile</p>";
```
hint: Po wstawieniu rekordu policz uczniów: SELECT COUNT(*) AS ile FROM uczniowie, a wynik odczytaj mysqli_fetch_assoc($wynik)['ile'].
:::
