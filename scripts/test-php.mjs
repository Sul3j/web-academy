// Testy symulatora PHP: node scripts/test-php.mjs
import { runPhp, PhpServer } from '../src/php/server.js';

let pass = 0;
let fail = 0;
function t(name, code, expected, opts) {
  let out;
  try {
    out = runPhp(code, opts).body;
  } catch (e) {
    out = 'JS EXCEPTION: ' + e.stack;
  }
  const ok = typeof expected === 'function' ? expected(out) : out === expected;
  if (ok) pass++;
  else {
    fail++;
    console.log(`\n✗ ${name}\n--- oczekiwano:\n${typeof expected === 'function' ? expected.toString() : expected}\n--- otrzymano:\n${out}`);
  }
}

t('echo', '<?php echo "Hello";', 'Hello');
t('html mix', '<h1><?= 2+3 ?></h1>\n<p>x</p>', '<h1>5</h1>\n<p>x</p>');
t('vars interp', '<?php $imie = "Ala"; $t = ["a" => 5]; echo "Hej $imie, {$t[\'a\']} i $t[a]";', 'Hej Ala, 5 i 5');
t('single quotes', "<?php $x=1; echo 'x=$x\\n';", 'x=$x\\n');
t('concat', '<?php echo "a" . 1 + 2;', 'a3');
t('int/float', '<?php var_dump(7/2, 6/2, 0.1+0.2, 10 % 3, 2**10, "5" + 3, 1.0);', 'float(3.5)\nint(3)\nfloat(0.30000000000000004)\nint(1)\nint(1024)\nint(8)\nfloat(1)\n');
t('echo float', '<?php echo 0.1+0.2, " ", 1/3, " ", 1e20, " ", 2.50;', '0.3 0.33333333333333 1.0E+20 2.5');
t('compare', '<?php var_dump(0 == "a", "1" == "01", "10" == "1e1", 100 == "1e2", null == false, [] == false, "abc" == 0, 1 <=> 2);', 'bool(false)\nbool(true)\nbool(true)\nbool(true)\nbool(true)\nbool(true)\nbool(false)\nint(-1)\n');
t('if/elseif', '<?php $o=4; if ($o>=5) { echo "bdb"; } elseif ($o >= 4) { echo "db"; } else { echo "inna"; }', 'db');
t('switch', '<?php $d=3; switch($d){ case 1: echo "pn"; break; case 3: case 4: echo "sr/cz"; break; default: echo "?"; }', 'sr/cz');
t('match', '<?php echo match(true) { 5 > 3 => "tak", default => "nie" };', 'tak');
t('for', '<?php for ($i=1;$i<=5;$i++) echo $i;', '12345');
t('while/do', '<?php $i=0; while($i<3){ echo $i++; } do { echo "x"; } while(false);', '012x');
t('foreach kv', '<?php $a=["x"=>1,"y"=>2]; foreach($a as $k=>$v) echo "$k=$v;";', 'x=1;y=2;');
t('foreach ref', '<?php $a=[1,2,3]; foreach($a as &$v) $v*=2; unset($v); print_r($a);', 'Array\n(\n    [0] => 2\n    [1] => 4\n    [2] => 6\n)\n');
t('break/continue', '<?php for($i=0;$i<10;$i++){ if($i%2) continue; if($i>6) break; echo $i; }', '0246');
t('alt syntax', '<?php $l=[1,2]; ?><ul><?php foreach($l as $x): ?><li><?= $x ?></li><?php endforeach; ?></ul><?php if(count($l)>1): ?>dużo<?php else: ?>mało<?php endif; ?>', '<ul><li>1</li><li>2</li></ul>dużo');
t('functions', '<?php function suma(int $a, int $b = 10): int { return $a + $b; } echo suma(5), " ", suma(1,2);', '15 3');
t('hoisting', '<?php echo f(); function f(){ return "ok"; }', 'ok');
t('by ref', '<?php function inc(&$x){ $x++; } $n=5; inc($n); echo $n;', '6');
t('array copy semantics', '<?php $a=[1,2]; $b=$a; $b[]=3; echo count($a), count($b);', '23');
t('nested arrays', '<?php $m=[]; $m["a"]["b"][]=1; $m["a"]["b"][]=2; echo json_encode($m);', '{"a":{"b":[1,2]}}');
t('closures', '<?php $k=3; $f=function($x) use ($k){ return $x*$k; }; $g = fn($x) => $x + $k; echo $f(2), $g(2);', '65');
t('array funcs', '<?php $a=[3,1,2]; sort($a); echo implode(",", $a), "|", implode(",", array_map(fn($x)=>$x*2, $a)), "|", implode(",", array_filter([1,2,3,4], fn($x)=>$x%2==0)), "|", array_sum($a), "|", max($a);', '1,2,3|2,4,6|2,4|6|3');
t('usort', '<?php $u=[["n"=>"B","w"=>30],["n"=>"A","w"=>20]]; usort($u, fn($a,$b)=>$a["w"] <=> $b["w"]); echo $u[0]["n"];', 'A');
t('string funcs', '<?php echo strtoupper("abc"), strlen("zażółć"), mb_strlen("zażółć"), ucfirst("ala"), str_repeat("-",3), substr("Hello",1,3), strpos("abc","c"), str_replace("a","o","banan"), trim("  x  "), ucwords("ala ma kota");', 'ABC106Ala---ell2bononxAla Ma Kota');
t('sprintf', '<?php printf("%05.2f|%-5s|%5s|%03d|%x|%b|%\'*8s|%+d", 3.14159, "ab", "cd", 7, 255, 5, "x", 5);', '03.14|ab   |   cd|007|ff|101|*******x|+5');
t('number_format', '<?php echo number_format(1234567.891, 2, ",", " "), " ", number_format(0.5), " ", round(2.5), " ", round(3.14159, 2);', '1 234 567,89 1 3 3.14');
t('print_r nested', '<?php print_r(["a"=>1,"b"=>[1,2]]);', 'Array\n(\n    [a] => 1\n    [b] => Array\n        (\n            [0] => 1\n            [1] => 2\n        )\n\n)\n');
t('var_dump arr', '<?php var_dump(["x"=>true, 0=>null, "s"=>"ąb"]);', 'array(3) {\n  ["x"]=>\n  bool(true)\n  [0]=>\n  NULL\n  ["s"]=>\n  string(3) "ąb"\n}\n');
t('undefined var warning', '<?php echo $nie;', (o) => o.includes('<b>Warning</b>:  Undefined variable $nie'));
t('undefined key', '<?php $a=[]; echo $a["x"] ?? "brak";', 'brak');
t('isset/empty', '<?php $a=["k"=>0]; var_dump(isset($a["k"]), empty($a["k"]), isset($b), empty($c));', 'bool(true)\nbool(true)\nbool(false)\nbool(true)\n');
t('constants', '<?php define("PI2", 6.28); const MAX = 10; echo PI2, MAX, PHP_EOL === "\\n" ? "ok" : "no";', '6.2810ok');
t('class', `<?php
class Osoba {
  private static int $licznik = 0;
  public function __construct(public string $imie, protected int $wiek = 18) { self::$licznik++; }
  public function przedstaw(): string { return "Jestem {$this->imie}, mam {$this->wiek} lat."; }
  public static function ile(): int { return self::$licznik; }
}
class Uczen extends Osoba {
  public function __construct(string $imie, private string $klasa) { parent::__construct($imie, 16); }
  public function przedstaw(): string { return parent::przedstaw() . " Klasa: $this->klasa"; }
}
$u = new Uczen("Ola", "3a"); $o = new Osoba("Jan");
echo $u->przedstaw(), "|", Osoba::ile(), "|", $u instanceof Osoba ? "tak" : "nie";`, 'Jestem Ola, mam 16 lat. Klasa: 3a|2|tak');
t('private access', '<?php class A { private $x = 1; } $a = new A; echo $a->x;', (o) => o.includes('Cannot access private property A::$x'));
t('interface/abstract', `<?php
interface Ksztalt { public function pole(): float; }
abstract class Baza implements Ksztalt { public function opis() { return static::class . ": " . round($this->pole(), 2); } }
class Kolo extends Baza { public function __construct(private float $r) {} public function pole(): float { return M_PI * $this->r ** 2; } }
echo (new Kolo(2))->opis();`, 'Kolo: 12.57');
t('exceptions', `<?php
function dziel($a, $b) { if ($b == 0) throw new InvalidArgumentException("Nie dziel przez zero!"); return $a / $b; }
try { echo dziel(4, 2), " "; echo dziel(1, 0); } catch (InvalidArgumentException $e) { echo "Błąd: ", $e->getMessage(); } finally { echo " koniec"; }`, '2 Błąd: Nie dziel przez zero! koniec');
t('uncaught', '<?php throw new Exception("ups");', (o) => o.includes('Uncaught Exception: ups'));
t('div zero', '<?php try { echo 1 % 0; } catch (DivisionByZeroError $e) { echo get_class($e), ": ", $e->getMessage(); }', 'DivisionByZeroError: Modulo by zero');
t('type error', '<?php function f(int $x) {} f("abc");', (o) => o.includes('must be of type int, string given'));
t('heredoc', '<?php $n="X"; echo <<<EOT\n  Ala $n\n  ma {$n}\n  EOT;', 'Ala X\nma X');
t('static var', '<?php function c(){ static $n=0; return ++$n; } c(); c(); echo c();', '3');
t('global', '<?php $g=5; function f(){ global $g; $g++; } f(); echo $g;', '6');
t('recursion', '<?php function silnia($n){ return $n<=1?1:$n*silnia($n-1); } echo silnia(10);', '3628800');
t('list destructure', '<?php [$a, $b] = [1, 2]; [$a, $b] = [$b, $a]; ["x"=>$x] = ["x"=>9]; list(, $c) = [7,8]; echo $a,$b,$x,$c;', '2198');
t('json', '<?php $d = json_decode(\'{"a":1,"b":[1,2],"c":{"d":"ż"}}\', true); echo $d["c"]["d"], json_encode(["ż"=>1.5, "l"=>[1,2]]), json_encode("a/b", JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE);', 'ż{"\\u017c":1.5,"l":[1,2]}"a/b"');
t('json pretty', '<?php echo json_encode(["a"=>1,"b"=>[]], JSON_PRETTY_PRINT);', '{\n    "a": 1,\n    "b": []\n}');
t('date', '<?php echo date("Y") >= 2024 ? "ok" : "no", " ", date("d.m.Y", mktime(0,0,0,12,24,2024)), " ", date("D", strtotime("2024-01-01"));', 'ok 24.12.2024 Mon');
t('regex', '<?php preg_match("/(\\d+)-(\\d+)/", "tel 12-34", $m); echo $m[1]+$m[2], preg_replace("/\\s+/", " ", "a   b"), preg_match("/^[a-z]+@[a-z]+\\.pl$/", "jan@wp.pl");', '46a b1');
t('files', '<?php file_put_contents("dane.txt", "Linia1\\n"); file_put_contents("dane.txt", "Linia2\\n", FILE_APPEND); echo file_get_contents("dane.txt"); $f = fopen("dane.txt","r"); while(($l = fgets($f)) !== false) echo "> ", trim($l); fclose($f); echo count(file("dane.txt"));', 'Linia1\nLinia2\n> Linia1> Linia22');
t('missing file', '<?php $x = @file_get_contents("brak.txt"); var_dump($x); echo file_exists("brak.txt") ? "jest" : "brak";', 'bool(false)\nbrak');
t('get', '<?php echo "Witaj, " . htmlspecialchars($_GET["imie"] ?? "gość");', 'Witaj, &lt;b&gt;', { url: '/index.php?imie=%3Cb%3E' });
t('post', '<?php if ($_SERVER["REQUEST_METHOD"] === "POST") { echo $_POST["a"] + $_POST["b"]; }', '5', { method: 'POST', post: { a: '2', b: '3' } });
t('post nested', '<?php echo implode(",", $_POST["hobby"]);', 'a,b', { method: 'POST', post: [['hobby[]', 'a'], ['hobby[]', 'b']] });
t('filter_var', '<?php var_dump(filter_var("jan@example.com", FILTER_VALIDATE_EMAIL), filter_var("abc", FILTER_VALIDATE_INT), filter_var("15", FILTER_VALIDATE_INT, ["options"=>["min_range"=>1,"max_range"=>10]]));', 'string(15) "jan@example.com"\nbool(false)\nbool(false)\n');
t('password', '<?php $h = password_hash("tajne", PASSWORD_DEFAULT); var_dump(password_verify("tajne", $h), password_verify("zle", $h), strlen($h));', 'bool(true)\nbool(false)\nint(60)\n');
t('md5', '<?php echo md5("abc"), " ", sha1("abc"), " ", hash("sha256", "abc");', '900150983cd24fb0d6963f7d28e17f72 a9993e364706816aba3e25717850c26c9cd0d89d ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
t('infinite loop', '<?php while(true) {}', (o) => o.includes('Maximum execution time'));
t('parse error', '<?php echo "a"\necho "b";', (o) => o.includes('Parse error') && o.includes('line <b>2</b>'));
t('missing semicolon eof', '<?php echo 1', (o) => o.includes('Parse error'));
t('count null', '<?php count(null);', (o) => o.includes('count(): Argument #1 ($value) must be of type Countable|array, null given'));
t('include', '<?php include "naglowek.php"; echo $tytul;', 'NAGŁÓWEKStrona', { files: { 'naglowek.php': '<?php $tytul = "Strona"; ?>NAGŁÓWEK' } });
t('static/self', '<?php class A { const X = 1; public static function make() { return new static(); } } class B extends A {} echo get_class(B::make()), A::X;', 'B1');
t('__toString', '<?php class P { function __construct(private $n){} function __toString(){ return "P(".$this->n.")"; } } echo new P(3), " " . new P(4);', 'P(3) P(4)');
t('string inc/ops', '<?php $s = "a"; $s++; echo $s, " ", "5" * "4", " ", 7 <=> 7, " ", intdiv(7, 2), " ", 7 % -3, " ", -7 % 3;', 'b 20 0 3 1 -1');
t('null coalesce assign', '<?php $a = null; $a ??= "def"; $b["x"] ??= 5; echo $a, $b["x"];', 'def5');
t('range/compact', '<?php $x=1; $y=2; echo implode(",", range(1,5)), implode("", range("a","e")), json_encode(compact("x","y"));', '1,2,3,4,5abcde{"x":1,"y":2}');
t('str_pad', '<?php echo str_pad("5", 3, "0", STR_PAD_LEFT), "|", str_pad("ab", 6, "-", STR_PAD_BOTH);', '005|--ab--');
t('explode limit', '<?php print_r(explode(",", "a,b,c", 2));', 'Array\n(\n    [0] => a\n    [1] => b,c\n)\n');
t('printf return', '<?php $n = printf("ab"); echo $n;', 'ab2');
t('array_key_exists vs isset', '<?php $a=["k"=>null]; var_dump(isset($a["k"]), array_key_exists("k", $a));', 'bool(false)\nbool(true)\n');
t('nullsafe', '<?php $o = null; var_dump($o?->x);', 'NULL\n');
t('spread/variadic', '<?php function s(...$n){ return array_sum($n); } echo s(1,2,3), s(...[4,5]);', '69');
t('named args', '<?php function p($a, $b = 2, $c = 3){ return "$a$b$c"; } echo p(1, c: 9);', '129');
t('var_export', '<?php var_export([1, "a"=>[true, null], "s"=>\'x\']);', "array (\n  0 => 1,\n  'a' => \n  array (\n    0 => true,\n    1 => NULL,\n  ),\n  's' => 'x',\n)");
t('object var_dump', '<?php class K { public $a = 1; protected $b = 2; private $c = 3; } var_dump(new K);', (o) => o.includes('["b":protected]=>') && o.includes('["c":"K":private]=>') && o.startsWith('object(K)#'));
t('ob', '<?php ob_start(); echo "x"; $s = ob_get_clean(); echo strtoupper($s);', 'X');
t('exit', '<?php echo "a"; exit("b"); echo "c";', 'ab');
t('readonly', '<?php class R { public function __construct(public readonly int $x) {} } $r = new R(1); try { $r->x = 2; } catch (Error $e) { echo $e->getMessage(); }', 'Cannot modify readonly property R::$x');
t('traits', '<?php trait Hello { public function hi() { return "hi " . $this->n; } } class X { use Hello; public $n = "X"; } echo (new X)->hi();', 'hi X');
t('iterator agg', '<?php class C implements IteratorAggregate { public function getIterator(): Iterator { return new ArrayIterator([1,2]); } } foreach (new C as $v) echo $v;', '12');
t('setcookie', '<?php setcookie("motyw", "ciemny", time()+3600); echo $_COOKIE["motyw"] ?? "brak";', 'brak');

// PDO
const seed = `CREATE TABLE uczniowie (id INT PRIMARY KEY AUTO_INCREMENT, imie VARCHAR(50) NOT NULL, nazwisko VARCHAR(50), klasa VARCHAR(5), srednia DECIMAL(3,2));
INSERT INTO uczniowie (imie, nazwisko, klasa, srednia) VALUES ('Anna','Nowak','3a',4.75), ('Piotr','Kowalski','3b',3.80), ('Ola','Wiśniewska','3a',5.10);
CREATE TABLE oceny (id INT PRIMARY KEY AUTO_INCREMENT, uczen_id INT, ocena INT);
INSERT INTO oceny (uczen_id, ocena) VALUES (1,5),(1,4),(2,3),(3,6);`;
t('pdo select', `<?php
$pdo = new PDO('mysql:host=localhost;dbname=szkola;charset=utf8mb4', 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
$stmt = $pdo->prepare('SELECT imie, srednia FROM uczniowie WHERE klasa = ? ORDER BY srednia DESC');
$stmt->execute(['3a']);
foreach ($stmt->fetchAll() as $r) echo $r['imie'], ':', $r['srednia'], ';';
$s = $pdo->prepare('SELECT COUNT(*) AS ile FROM uczniowie WHERE imie LIKE :p');
$s->execute([':p' => '%a%']);
echo $s->fetchColumn();
$pdo->prepare('INSERT INTO uczniowie (imie, klasa) VALUES (:i, :k)')->execute(['i' => 'Ewa', 'k' => '1c']);
echo ' id=', $pdo->lastInsertId();
echo ' n=', $pdo->query('SELECT * FROM uczniowie')->rowCount();
$j = $pdo->query('SELECT u.imie, AVG(o.ocena) AS sr, COUNT(*) AS n FROM uczniowie u JOIN oceny o ON o.uczen_id = u.id GROUP BY u.id HAVING n > 1')->fetch();
echo ' ', $j['imie'], round($j['sr'], 1);
`, 'Ola:5.10;Anna:4.75;2 id=4 n=4 Anna4.5', { seedSql: seed });
t('pdo injection', `<?php
$pdo = new PDO('mysql:host=localhost;dbname=szkola', 'root', '');
$login = "' OR '1'='1";
$rows = $pdo->query("SELECT * FROM uczniowie WHERE imie = '$login'")->fetchAll();
echo count($rows);
$st = $pdo->prepare("SELECT * FROM uczniowie WHERE imie = ?"); $st->execute([$login]); echo count($st->fetchAll());
`, '30', { seedSql: seed });
t('pdo error', `<?php
$pdo = new PDO('mysql:host=localhost;dbname=szkola', 'root', '');
try { $pdo->query('SELECT * FROM brak'); } catch (PDOException $e) { echo $e->getMessage(); }`, "SQLSTATE[42S02]: Base table or view not found: 1146 Table 'szkola.brak' doesn't exist", { seedSql: seed });
t('mysqli', `<?php
$c = mysqli_connect('localhost', 'root', '', 'szkola');
$r = mysqli_query($c, "SELECT imie FROM uczniowie ORDER BY imie");
echo mysqli_num_rows($r), ':';
while ($w = mysqli_fetch_assoc($r)) echo $w['imie'], ',';
mysqli_query($c, "UPDATE uczniowie SET klasa='4a' WHERE klasa='3a'");
echo mysqli_affected_rows($c);
mysqli_close($c);`, '3:Anna,Ola,Piotr,2', { seedSql: seed });

// sesje między żądaniami
{
  const srv = new PhpServer({
    files: {
      'login.php': '<?php session_start(); if (($_POST["haslo"] ?? "") === "abc") { $_SESSION["user"] = $_POST["login"]; header("Location: panel.php"); exit; } echo "Błędne dane";',
      'panel.php': '<?php session_start(); if (!isset($_SESSION["user"])) { header("Location: login.php"); exit; } echo "Witaj " . $_SESSION["user"]; $_SESSION["wizyty"] = ($_SESSION["wizyty"] ?? 0) + 1; echo " " . $_SESSION["wizyty"];',
      'logout.php': '<?php session_start(); session_unset(); session_destroy(); echo "wylogowano";',
    },
  });
  const r0 = srv.request({ url: '/panel.php' });
  const r1 = srv.request({ method: 'POST', url: '/login.php', post: { login: 'ola', haslo: 'abc' } });
  const r2 = srv.request({ url: '/panel.php' });
  const r3 = srv.request({ url: '/panel.php' });
  srv.request({ url: '/logout.php' });
  const r4 = srv.request({ url: '/panel.php' });
  const ok = r0.status === 302 && r1.status === 302 && r1.location === 'panel.php' && r2.body === 'Witaj ola 1' && r3.body === 'Witaj ola 2' && r4.status === 302;
  if (ok) pass++; else { fail++; console.log('✗ sesje', r0.status, r1.status, r1.location, r2.body, r3.body, r4.status); }
}
// cookies między żądaniami
{
  const srv = new PhpServer({ files: { 'index.php': '<?php if (isset($_GET["ustaw"])) setcookie("kolor", "zielony", time()+3600); echo $_COOKIE["kolor"] ?? "brak";' } });
  const a = srv.request({ url: '/index.php?ustaw=1' }).body;
  const b = srv.request({ url: '/index.php' }).body;
  if (a === 'brak' && b === 'zielony') pass++; else { fail++; console.log('✗ cookies', a, b); }
}

console.log(`\nWynik: ${pass} OK, ${fail} błędów`);
process.exit(fail ? 1 : 0);
