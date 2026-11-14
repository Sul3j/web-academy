import { FlaskConical } from 'lucide-react';
import JsRunner from './JsRunner.jsx';
import PhpRunner from './PhpRunner.jsx';

const JS_CODE = `// Piaskownica JavaScript — pisz, eksperymentuj, uruchamiaj (Ctrl+Enter)
const licznik = document.querySelector('#licznik');
const przycisk = document.querySelector('#plus');
let n = 0;

przycisk.addEventListener('click', () => {
  n++;
  licznik.textContent = n;
  console.log('Kliknięto', n, 'raz(y)');
});

console.log('Gotowe! Kliknij przycisk w podglądzie.');
`;
const JS_HTML = `<h2>Mój licznik</h2>
<p>Wartość: <strong id="licznik">0</strong></p>
<button id="plus">+1</button>`;

const PHP_FILES = {
  'index.php': `<?php
// Piaskownica PHP — możesz dodawać pliki (+), wysyłać formularze i korzystać z bazy.
$imie = $_GET['imie'] ?? 'nieznajomy';
$godzina = (int) date('H');
$powitanie = $godzina < 18 ? 'Dzień dobry' : 'Dobry wieczór';
?>
<!doctype html>
<html lang="pl">
<head><title>Piaskownica</title><link rel="stylesheet" href="style.css"></head>
<body>
  <h1><?= $powitanie ?>, <?= htmlspecialchars($imie) ?>!</h1>
  <form method="get">
    <input name="imie" placeholder="Twoje imię">
    <button>Przywitaj</button>
  </form>
  <h2>Uczniowie z bazy danych</h2>
  <ul>
  <?php
  $pdo = new PDO('mysql:host=localhost;dbname=szkola;charset=utf8mb4', 'root', '');
  foreach ($pdo->query('SELECT imie, klasa FROM uczniowie ORDER BY imie') as $u): ?>
    <li><?= $u['imie'] ?> (<?= $u['klasa'] ?>)</li>
  <?php endforeach; ?>
  </ul>
</body>
</html>
`,
  'style.css': `body { font-family: system-ui; max-width: 600px; margin: 20px auto; }
h1 { color: #4f46e5; }
input, button { padding: 6px 10px; }`,
};
const PHP_SEED = `CREATE TABLE uczniowie (id INT PRIMARY KEY AUTO_INCREMENT, imie VARCHAR(50), klasa VARCHAR(5));
INSERT INTO uczniowie (imie, klasa) VALUES ('Anna', '3a'), ('Bartek', '2b'), ('Celina', '3a'), ('Daniel', '1c');`;

export default function Playground({ track }) {
  const isJs = track === 'js';
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
      <div className="mb-6 flex items-center gap-3">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white ${isJs ? 'bg-gradient-to-br from-amber-400 to-orange-500' : 'bg-gradient-to-br from-indigo-500 to-violet-600'}`}>
          <FlaskConical className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">Piaskownica {isJs ? 'JavaScript' : 'PHP'}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isJs
              ? 'Wolny edytor: zakładka script.js to kod, a index.html to treść strony. Twój kod zapisuje się automatycznie.'
              : 'Symulowany serwer Apache + PHP 8 + MySQL. Dodawaj pliki (+), wysyłaj formularze, podglądaj nagłówki HTTP, sesje i bazę w zakładce „Serwer”.'}
          </p>
        </div>
      </div>
      {isJs
        ? <JsRunner title="playground.js" initialCode={JS_CODE} html={JS_HTML} editableHtml storageKey="playground-js" tall />
        : <PhpRunner title="localhost — projekt" files={PHP_FILES} seed={PHP_SEED} storageKey="playground-php" playground tall />}
    </div>
  );
}
