---
id: php-api
title: JSON, API i wysyłanie e-maili
summary: json_encode i json_decode, budowa własnego API dla JavaScriptu (fetch), kody odpowiedzi HTTP oraz funkcja mail().
icon: Webhook
---
## JSON w PHP

JSON to wspólny język PHP i JavaScriptu. W PHP służą do niego dwie funkcje:

| Funkcja | Działanie |
|---|---|
| `json_encode($dane)` | tablica / obiekt PHP → tekst JSON |
| `json_decode($tekst, true)` | tekst JSON → tablica asocjacyjna (bez `true` — obiekt `stdClass`) |

Przydatne flagi `json_encode`: `JSON_PRETTY_PRINT` (wcięcia), `JSON_UNESCAPED_UNICODE` (polskie litery bez `ą`), `JSON_UNESCAPED_SLASHES`.

```php example="json_encode i json_decode"
<pre>
<?php
$uczen = ["imie" => "Łucja", "klasa" => "3a", "oceny" => [5, 6], "aktywna" => true];
echo json_encode($uczen), "\n\n";
echo json_encode($uczen, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), "\n\n";

$tekst = '{"produkt": "Kubek", "cena": 25.5, "tagi": ["dom", "kuchnia"]}';
$dane = json_decode($tekst, true);
echo $dane["produkt"], " kosztuje ", $dane["cena"], " zł, tagi: ", implode(", ", $dane["tagi"]), "\n";

$obiekt = json_decode($tekst);
echo "Jako obiekt: ", $obiekt->produkt, "\n";

var_dump(json_decode("{zepsuty"));    // NULL przy błędzie
echo json_last_error_msg();
?>
</pre>
```

## Własne API — PHP zwraca dane, a nie HTML

**API** (Application Programming Interface) to adres, pod którym serwer zwraca **dane** (zwykle JSON) zamiast strony. Korzysta z niego JavaScript (`fetch`), aplikacja mobilna albo inny serwer. Endpoint API powinien:

1. ustawić nagłówek `Content-Type: application/json`,
2. ustawić odpowiedni **kod HTTP** (`http_response_code`),
3. wypisać `json_encode(...)` — i nic więcej.

| Kod | Znaczenie |
|---|---|
| `200 OK` | sukces |
| `201 Created` | utworzono zasób (np. po POST) |
| `400 Bad Request` | błędne dane od klienta |
| `401` / `403` | brak logowania / brak uprawnień |
| `404 Not Found` | nie ma takiego zasobu |
| `405 Method Not Allowed` | zła metoda HTTP |
| `500 Internal Server Error` | błąd po stronie serwera |

```php example="Endpoint API z parametrem"
<?php
header('Content-Type: application/json; charset=utf-8');

$produkty = [
    1 => ["id" => 1, "nazwa" => "Klawiatura", "cena" => 199],
    2 => ["id" => 2, "nazwa" => "Mysz", "cena" => 89],
    3 => ["id" => 3, "nazwa" => "Monitor", "cena" => 799],
];

if (isset($_GET['id'])) {
    $id = (int) $_GET['id'];
    if (!isset($produkty[$id])) {
        http_response_code(404);
        echo json_encode(["blad" => "Nie ma produktu o id $id"]);
        exit;
    }
    echo json_encode($produkty[$id], JSON_UNESCAPED_UNICODE);
    exit;
}
echo json_encode(array_values($produkty), JSON_UNESCAPED_UNICODE);
```

Uruchom przykład, a potem wpisz w pasku adresu `/index.php?id=2` oraz `/index.php?id=9` — sprawdź w zakładce **HTTP** nagłówek `Content-Type` i kod odpowiedzi.

## Fullstack: JavaScript + PHP

Teraz połączymy oba kursy! Strona `index.php` zawiera JavaScript, który przez `fetch` pobiera i wysyła dane do `api.php` — **bez przeładowania strony**. W symulatorze takie żądania obsługuje wirtualny serwer PHP, a każde z nich zobaczysz w zakładce **HTTP** jako „Żądanie fetch() z JavaScriptu”.

```php example="Księga gości AJAX" file=index.php
<!doctype html>
<html lang="pl">
<body>
  <h2>Księga gości (AJAX)</h2>
  <form id="form">
    <input name="autor" placeholder="Imię" required>
    <input name="tresc" placeholder="Wpis" required>
    <button>Dodaj</button>
  </form>
  <p id="blad" style="color:#c00"></p>
  <ul id="wpisy"></ul>

  <script>
    const lista = document.querySelector('#wpisy');

    async function wczytaj() {
      const res = await fetch('api.php');
      const wpisy = await res.json();
      lista.innerHTML = '';
      for (const w of wpisy) {
        const li = document.createElement('li');
        li.textContent = `${w.autor}: ${w.tresc}`;
        lista.appendChild(li);
      }
    }

    document.querySelector('#form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const dane = Object.fromEntries(new FormData(e.target));
      const res = await fetch('api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dane),
      });
      const wynik = await res.json();
      document.querySelector('#blad').textContent = res.ok ? '' : wynik.blad;
      if (res.ok) { e.target.reset(); wczytaj(); }
    });

    wczytaj();
  </script>
</body>
</html>
```
```php file=api.php
<?php
header('Content-Type: application/json; charset=utf-8');
$plik = 'wpisy.json';
$wpisy = file_exists($plik) ? json_decode(file_get_contents($plik), true) : [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // dane JSON nie trafiają do $_POST — czytamy surową treść żądania
    $dane = json_decode(file_get_contents('php://input'), true);
    $autor = trim($dane['autor'] ?? '');
    $tresc = trim($dane['tresc'] ?? '');
    if ($autor === '' || $tresc === '') {
        http_response_code(400);
        echo json_encode(['blad' => 'Uzupełnij oba pola'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $wpisy[] = ['autor' => $autor, 'tresc' => $tresc, 'data' => date('Y-m-d H:i')];
    file_put_contents($plik, json_encode($wpisy, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    http_response_code(201);
    echo json_encode(['ok' => true]);
    exit;
}
echo json_encode($wpisy, JSON_UNESCAPED_UNICODE);
```
```json file=wpisy.json
[{"autor": "Pani dyrektor", "tresc": "Witamy w nowej księdze gości!", "data": "2024-09-01 08:00"}]
```

> [!INFO]
> Gdy JavaScript wysyła JSON (`Content-Type: application/json`), PHP **nie wypełnia** tablicy `$_POST` — działa ona tylko dla zwykłych formularzy. Surową treść żądania odczytujemy przez `file_get_contents('php://input')`.

> [!WARN]
> API też musi być bezpieczne: waliduj dane, używaj zapytań przygotowanych przy bazie danych, a dane wyświetlane w przeglądarce wstawiaj przez `textContent` (lub `htmlspecialchars` w PHP), żeby nie dopuścić do XSS.

## Wysyłanie e-maili — mail()

Funkcja `mail($do, $temat, $tresc, $naglowki)` przekazuje wiadomość do serwera pocztowego skonfigurowanego w PHP. Zwraca `true`, jeśli wiadomość została **przyjęta do wysłania** (nie gwarantuje dostarczenia).

```php example="Formularz kontaktowy z mail()"
<?php
$wyslano = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = filter_var($_POST['email'] ?? '', FILTER_VALIDATE_EMAIL);
    $tresc = trim($_POST['tresc'] ?? '');
    if ($email && $tresc !== '') {
        $naglowki = "From: formularz@szkola.pl\r\n" .
                    "Reply-To: $email\r\n" .
                    "Content-Type: text/plain; charset=UTF-8";
        $wyslano = mail("sekretariat@szkola.pl", "Wiadomość ze strony", $tresc, $naglowki);
    }
}
?>
<?php if ($wyslano): ?>
  <p style="color:green">Dziękujemy! Wiadomość została wysłana (zobacz: Serwer → Skrzynka pocztowa).</p>
<?php endif; ?>
<form method="post">
  <p><input name="email" placeholder="Twój e-mail"></p>
  <p><textarea name="tresc" placeholder="Treść wiadomości"></textarea></p>
  <button>Wyślij</button>
</form>
```

> [!INFO]
> W XAMPP `mail()` domyślnie nie wysyła prawdziwych wiadomości — trzeba skonfigurować serwer SMTP. W praktyce używa się biblioteki **PHPMailer** lub **Symfony Mailer** (SMTP, załączniki, HTML). Symulator zapisuje wiadomości w wirtualnej skrzynce.

> [!WARN]
> Nigdy nie wstawiaj danych z formularza do nagłówków bez walidacji — atakujący mógłby dopisać własne nagłówki (np. `Bcc:`) i wysyłać spam z Twojego serwera (*email header injection*).

:::task id=php-api-1 title="API kalkulatora"
Napisz endpoint API, który:

1. ustawia nagłówek `Content-Type: application/json`,
2. odczytuje parametry GET `a`, `b` i `op` (`dodaj`, `odejmij`, `pomnoz`, `podziel`),
3. zwraca JSON `{"wynik": 12}` z wynikiem działania na liczbach `a` i `b`,
4. jeśli brakuje parametru, operacja jest nieznana albo następuje dzielenie przez zero — ustawia kod **400** i zwraca `{"blad": "..."}` (dowolny opis).

Przykład: `/index.php?a=8&b=4&op=pomnoz` → `{"wynik":32}`.

```php starter
<?php

```

```php solution
<?php
header('Content-Type: application/json');
$a = $_GET['a'] ?? null;
$b = $_GET['b'] ?? null;
$op = $_GET['op'] ?? '';

function blad(string $tekst): void {
    http_response_code(400);
    echo json_encode(['blad' => $tekst]);
    exit;
}

if (!is_numeric($a) || !is_numeric($b)) blad('Podaj liczby a i b');
$a = (float) $a;
$b = (float) $b;
$wynik = match ($op) {
    'dodaj' => $a + $b,
    'odejmij' => $a - $b,
    'pomnoz' => $a * $b,
    'podziel' => $b == 0 ? blad('Dzielenie przez zero') : $a / $b,
    default => blad('Nieznana operacja'),
};
echo json_encode(['wynik' => $wynik]);
```
hint: Na początku header('Content-Type: application/json'). Błąd: http_response_code(400); echo json_encode(['blad' => '...']); exit;
:::

:::task id=php-18-2 title="Powiadomienie e-mail"
Napisz formularz **POST** z polami `email` i `temat`. Po wysłaniu:

- jeśli e-mail jest niepoprawny (`filter_var` z `FILTER_VALIDATE_EMAIL`) — wypisz `<p class="blad">Niepoprawny e-mail</p>`,
- w przeciwnym razie wyślij funkcją `mail()` wiadomość **na podany adres**, z podanym tematem i treścią `Dziękujemy za kontakt!`, a następnie wypisz `<p class="ok">Wysłano</p>`.

```php starter
<?php

?>
<form method="post">
  <input name="email" placeholder="e-mail">
  <input name="temat" placeholder="temat">
  <button>Wyślij</button>
</form>
```

```php solution
<?php
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = $_POST['email'] ?? '';
    $temat = $_POST['temat'] ?? '';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo '<p class="blad">Niepoprawny e-mail</p>';
    } else {
        mail($email, $temat, "Dziękujemy za kontakt!");
        echo '<p class="ok">Wysłano</p>';
    }
}
?>
<form method="post">
  <input name="email" placeholder="e-mail">
  <input name="temat" placeholder="temat">
  <button>Wyślij</button>
</form>
```
hint: mail($email, $temat, "Dziękujemy za kontakt!"); — pierwszy argument to adresat.
:::
