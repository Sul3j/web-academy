---
id: js-wprowadzenie
title: Wprowadzenie do JavaScript
summary: Czym jest JavaScript, gdzie działa i jak korzystać z konsoli przeglądarki.
icon: Rocket
---
## Czym jest JavaScript?

**JavaScript (JS)** to język programowania, który działa bezpośrednio w przeglądarce internetowej. Razem z HTML (struktura strony) i CSS (wygląd) tworzy trójkę podstawowych technologii frontendu:

- **HTML** – *co* jest na stronie (nagłówki, akapity, przyciski),
- **CSS** – *jak* to wygląda (kolory, czcionki, układ),
- **JavaScript** – *co się dzieje* (reakcje na kliknięcia, obliczenia, zmiana treści bez przeładowania strony).

Kod JS jest pobierany razem ze stroną i wykonywany **na komputerze użytkownika** (po stronie klienta). To duża różnica w porównaniu z PHP, który działa na serwerze — wrócimy do tego w kursie PHP.

## Jak dołączyć JavaScript do strony?

Skrypt umieszczamy w znaczniku `<script>` — bezpośrednio w HTML albo w osobnym pliku:

```html
<!-- kod wewnątrz strony -->
<script>
  console.log('Cześć!');
</script>

<!-- kod w osobnym pliku (zalecane) -->
<script src="skrypt.js"></script>
```

> [!TIP]
> Znacznik `<script>` najczęściej umieszcza się tuż przed `</body>` albo w `<head>` z atrybutem `defer`. Dzięki temu skrypt uruchomi się dopiero, gdy elementy strony już istnieją.

## Konsola — Twoje najważniejsze narzędzie

Każda przeglądarka ma **narzędzia deweloperskie** (klawisz `F12`), a w nich zakładkę **Console**. Wypisujemy do niej informacje funkcją `console.log()`:

```js
console.log('Tekst');          // wypisuje tekst
console.log(2 + 3);            // wypisuje wynik działania: 5
console.log('Wynik:', 10 * 4); // kilka wartości naraz
console.warn('Ostrzeżenie');   // żółte ostrzeżenie
console.error('Błąd!');        // czerwony komunikat błędu
```

W tej aplikacji każdy edytor ma własną konsolę po prawej stronie. Kliknij **Uruchom** (lub naciśnij `Ctrl+Enter`), aby wykonać kod.

```js example="Pierwszy program"
console.log('Witaj w świecie JavaScript!');
console.log('2 + 2 =', 2 + 2);
console.info('Informacja');
console.warn('Uwaga, to jest ostrzeżenie');
console.error('A to wygląda jak błąd');
```

## Instrukcje, średniki i komentarze

Program to ciąg **instrukcji** wykonywanych od góry do dołu. Każdą instrukcję zwyczajowo kończymy średnikiem `;`. Komentarze są ignorowane przez przeglądarkę — służą do opisywania kodu:

```js
// komentarz jednoliniowy
/* komentarz
   wieloliniowy */
console.log('Ta linia się wykona');
// console.log('A ta nie, bo jest zakomentowana');
```

> [!WARN]
> JavaScript rozróżnia wielkość liter! `console.log` działa, ale `Console.Log` spowoduje błąd `ReferenceError`.

```js example="Co się stanie przy błędzie?"
console.log('Ta linia zadziała');
Console.log('A tu jest literówka – zobacz komunikat błędu w konsoli');
console.log('Ta linia już się nie wykona, bo program przerwał działanie');
```

:::task id=js-01-1 title="Przedstaw się konsoli"
Napisz program, który wypisze w konsoli **dwie linie**:

1. tekst `Cześć, mam na imię ...` (wstaw swoje imię),
2. wynik działania `7 * 6`.

```js starter
// Twój kod poniżej:

```

```js solution
console.log('Cześć, mam na imię Ala');
console.log(7 * 6);
```
hint: Użyj dwa razy funkcji console.log(). Działanie matematyczne wpisz bez cudzysłowów, np. console.log(7 * 6).
:::

## Jak czytać komunikaty o błędach?

Błąd w konsoli zawsze mówi **co** się stało i **gdzie**. Przykład:

```text
Uncaught ReferenceError: consol is not defined (linia 3)
```

- **ReferenceError** — rodzaj błędu: użyto nazwy, która nie istnieje (najczęściej literówka),
- **SyntaxError** — błąd składni: brakujący nawias, cudzysłów, przecinek,
- **TypeError** — operacja na niewłaściwej wartości, np. wywołanie czegoś, co nie jest funkcją,
- **linia 3** — numer linii, w której przeglądarka wykryła problem.

> [!TIP]
> Czytaj błędy uważnie, od pierwszego. Jeden błąd często powoduje kolejne — po naprawieniu pierwszego reszta potrafi zniknąć.

:::task id=js-01-2 title="Napraw program"
Ten program zawiera **dwa błędy** — literówkę w nazwie funkcji i brakujące cudzysłowy wokół tekstu. Popraw je tak, aby wypisał dwie linie: `Uczę się JavaScript` i `Dzień dobry`.

```js starter
consol.log('Uczę się JavaScript');
console.log(Dzień dobry);
```

```js solution
console.log('Uczę się JavaScript');
console.log('Dzień dobry');
```
hint: Pierwsza linia: brakuje litery „e” w słowie console. Druga: tekst musi być w apostrofach lub cudzysłowach.
:::
