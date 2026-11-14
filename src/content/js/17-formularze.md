---
id: js-formularze
title: Formularze i wyrażenia regularne
summary: Odczyt pól formularza, walidacja w przeglądarce, komunikaty błędów oraz podstawy wyrażeń regularnych (RegExp).
icon: FormInput
---
## Odczyt wartości z formularza

| Pole | Jak odczytać |
|---|---|
| `<input>`, `<textarea>`, `<select>` | `pole.value` (zawsze **tekst**!) |
| `<input type="number">` | `pole.valueAsNumber` lub `Number(pole.value)` |
| `<input type="checkbox">` | `pole.checked` (`true`/`false`) |
| grupa `radio` | `form.querySelector('input[name=plec]:checked')?.value` |
| cały formularz | `new FormData(form)` → `Object.fromEntries(...)` |

```js example="Odczyt różnych pól" preview
const form = document.querySelector('form');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const imie = form.imie.value.trim();             // pole po atrybucie name
  const wiek = form.wiek.valueAsNumber;
  const regulamin = form.regulamin.checked;
  const klasa = form.querySelector('input[name=klasa]:checked')?.value ?? 'brak';
  console.log({ imie, wiek, regulamin, klasa });

  const dane = Object.fromEntries(new FormData(form)); // wszystko naraz
  console.log('FormData:', dane);
});
```
```html setup
<form>
  <p><input name="imie" placeholder="Imię" value="Kasia"></p>
  <p><input name="wiek" type="number" value="16"></p>
  <p>Klasa: <label><input type="radio" name="klasa" value="1"> 1</label>
     <label><input type="radio" name="klasa" value="2" checked> 2</label></p>
  <p><label><input type="checkbox" name="regulamin" checked> Akceptuję regulamin</label></p>
  <button>Wyślij</button>
</form>
```

## Walidacja HTML5 i walidacja w JS

HTML sam potrafi sprawdzać dane: atrybuty `required`, `minlength`, `maxlength`, `min`, `max`, `type="email"`, `pattern`. Jednak własna walidacja w JS pozwala pokazać **czytelne komunikaty** i sprawdzić bardziej złożone reguły (np. czy hasła są takie same).

> [!WARN]
> Walidacja w przeglądarce służy **wygodzie użytkownika**, a nie bezpieczeństwu! Można ją łatwo obejść, dlatego serwer (PHP) **zawsze** musi sprawdzić dane ponownie.

```js example="Formularz z komunikatami błędów" preview
const form = document.querySelector('form');

function pokazBlad(pole, tekst) {
  const p = pole.nextElementSibling;
  p.textContent = tekst;
  pole.classList.toggle('zle', tekst !== '');
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  let ok = true;
  const { login, haslo, haslo2 } = form;

  if (login.value.trim().length < 3) { pokazBlad(login, 'Login: min. 3 znaki'); ok = false; }
  else pokazBlad(login, '');

  if (haslo.value.length < 8) { pokazBlad(haslo, 'Hasło: min. 8 znaków'); ok = false; }
  else pokazBlad(haslo, '');

  if (haslo2.value !== haslo.value) { pokazBlad(haslo2, 'Hasła się różnią'); ok = false; }
  else pokazBlad(haslo2, '');

  console.log(ok ? 'Formularz poprawny ✔' : 'Popraw błędy ✖');
});
```
```html setup
<style>.zle{border-color:#dc2626;background:#fef2f2}.b{color:#dc2626;font-size:13px;margin:2px 0 8px;min-height:1em}</style>
<form novalidate>
  <input name="login" placeholder="login"><p class="b"></p>
  <input name="haslo" type="password" placeholder="hasło"><p class="b"></p>
  <input name="haslo2" type="password" placeholder="powtórz hasło"><p class="b"></p>
  <button>Zarejestruj</button>
</form>
```

## Wyrażenia regularne (RegExp)

Wyrażenie regularne to **wzorzec** opisujący tekst. Zapisujemy go między ukośnikami: `/wzorzec/flagi`. Służy do sprawdzania formatu (kod pocztowy, telefon, e-mail), wyszukiwania i zamiany.

| Element | Znaczenie | Przykład |
|---|---|---|
| `^` i `$` | początek i koniec tekstu | `/^abc$/` — dokładnie „abc” |
| `\d` | cyfra | `/\d\d/` — dwie cyfry |
| `\w` | litera łacińska, cyfra lub `_` | |
| `\s` | biały znak (spacja, tabulator) | |
| `.` | dowolny znak | |
| `[abc]`, `[a-z]` | jeden znak z zestawu / zakresu | `/[0-9A-F]/` |
| `[^abc]` | dowolny znak **poza** zestawem | |
| `+` `*` `?` | 1 lub więcej / 0 lub więcej / 0 lub 1 | `/\d+/` |
| `{n}`, `{n,m}` | dokładnie n / od n do m powtórzeń | `/\d{2}-\d{3}/` |
| `(a\|b)` | alternatywa, grupa | `/(jpg\|png)$/` |
| flaga `i`, `g` | bez rozróżniania wielkości liter / wszystkie wystąpienia | `/ala/gi` |

```js example="RegExp w praktyce"
const kodPocztowy = /^\d{2}-\d{3}$/;
console.log(kodPocztowy.test('30-001'), kodPocztowy.test('30001'));

const telefon = /^(\+48)?\s?\d{3}[\s-]?\d{3}[\s-]?\d{3}$/;
['600 700 800', '+48600700800', '12345'].forEach(t => console.log(t, telefon.test(t)));

const email = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
console.log(email.test('ola@szkola.pl'), email.test('ola@szkola'));

const tekst = 'Zamówienia: 12 szt., 7 szt. i 150 szt.';
console.log(tekst.match(/\d+/g));                   // wszystkie liczby
console.log(tekst.replace(/\d+/g, n => n * 2));     // zamiana z funkcją
console.log('2024-05-17'.match(/(\d{4})-(\d{2})-(\d{2})/).slice(1)); // grupy
```

> [!TIP]
> Wyrażenia regularne łatwo przetestować w serwisach takich jak regex101.com. Zaczynaj od prostych wzorców i dopisuj kolejne elementy krok po kroku.

:::task id=js-formularze-1 title="Walidator kodu pocztowego i PESEL-u"
Napisz dwie funkcje zwracające `true` lub `false`:

1. `czyKodPocztowy(kod)` — poprawny format to **dwie cyfry, myślnik, trzy cyfry** (np. `30-001`),
2. `czyPesel(pesel)` — poprawny PESEL to **dokładnie 11 cyfr** (bez sprawdzania sumy kontrolnej).

Użyj wyrażeń regularnych i metody `test`. Sprawdzarka przetestuje wiele przypadków.

```js starter
function czyKodPocztowy(kod) {

}

function czyPesel(pesel) {

}

console.log(czyKodPocztowy('30-001'), czyPesel('05211512345'));
```

```js solution
function czyKodPocztowy(kod) {
  return /^\d{2}-\d{3}$/.test(kod);
}

function czyPesel(pesel) {
  return /^\d{11}$/.test(pesel);
}

console.log(czyKodPocztowy('30-001'), czyPesel('05211512345'));
```
hint: Pamiętaj o ^ i $, inaczej wzorzec dopasuje się też do fragmentu dłuższego tekstu. Kod: /^\d{2}-\d{3}$/
:::

:::task id=js-formularze-2 title="Formularz zapisu na zajęcia"
Obsłuż formularz zapisu (`submit` + `preventDefault`). Sprawdź pola i wpisz komunikat do akapitu `#wynik`:

- gdy **imię** (`name="imie"`) ma mniej niż 2 znaki (po `trim`) → `Podaj imię`,
- gdy **e-mail** (`name="email"`) nie pasuje do wzorca `/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i` → `Niepoprawny e-mail`,
- gdy **nie zaznaczono** checkboksa `name="zgoda"` → `Zaznacz zgodę`,
- w przeciwnym razie → `Zapisano: Ola (ola@szkola.pl)` (z wpisanymi danymi).

Akapit `#wynik` ma dostać klasę `ok` przy sukcesie i `blad` przy błędzie (tylko jedną z nich).

```js starter
const form = document.querySelector('#zapis');
const wynik = document.querySelector('#wynik');

```

```html setup
<style>.ok{color:#16a34a}.blad{color:#dc2626}</style>
<form id="zapis" novalidate>
  <p><input name="imie" placeholder="Imię"></p>
  <p><input name="email" placeholder="E-mail"></p>
  <p><label><input type="checkbox" name="zgoda"> Zgoda rodzica</label></p>
  <button>Zapisz</button>
</form>
<p id="wynik"></p>
```

```js solution
const form = document.querySelector('#zapis');
const wynik = document.querySelector('#wynik');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const imie = form.imie.value.trim();
  const email = form.email.value.trim();
  let komunikat = '';
  if (imie.length < 2) komunikat = 'Podaj imię';
  else if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) komunikat = 'Niepoprawny e-mail';
  else if (!form.zgoda.checked) komunikat = 'Zaznacz zgodę';
  const ok = komunikat === '';
  wynik.textContent = ok ? `Zapisano: ${imie} (${email})` : komunikat;
  wynik.className = ok ? 'ok' : 'blad';
});
```
hint: Sprawdzaj warunki po kolei w if / else if. Klasę ustawisz najprościej przez wynik.className = ok ? 'ok' : 'blad'.
:::
