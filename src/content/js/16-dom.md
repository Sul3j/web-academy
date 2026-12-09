---
id: js-dom
title: DOM — Document Object Model
summary: Wyszukiwanie elementów, zmiana treści, stylów i klas, tworzenie nowych elementów.
icon: Network
---
## Czym jest DOM?

Gdy przeglądarka wczytuje HTML, buduje z niego **drzewo obiektów** — DOM. Każdy znacznik staje się obiektem, który JavaScript może odczytać i zmienić. Dzięki temu strona może się zmieniać **bez przeładowania**.

```html
<body>
  <h1 id="tytul">Witaj</h1>
  <ul class="lista">
    <li>Pierwszy</li>
    <li>Drugi</li>
  </ul>
</body>
```

## Wyszukiwanie elementów

| Metoda | Zwraca |
|---|---|
| `document.querySelector('selektor')` | **pierwszy** pasujący element lub `null` |
| `document.querySelectorAll('selektor')` | **wszystkie** pasujące (NodeList) |
| `document.getElementById('id')` | element o danym id |
| `document.getElementsByClassName('klasa')` | kolekcję elementów |

Selektory są takie same jak w CSS: `'#tytul'`, `'.lista li'`, `'input[type=email]'`.

## Zmiana treści i atrybutów

- `el.textContent = 'tekst'` — ustawia sam tekst (bezpieczne),
- `el.innerHTML = '<b>HTML</b>'` — wstawia kod HTML (uwaga na dane od użytkownika!),
- `el.value` — wartość pola formularza,
- `el.setAttribute('href', '...')`, `el.getAttribute(...)`, lub bezpośrednio `img.src = '...'`.

```js example="Zmiana treści i stylów" preview
const tytul = document.querySelector('#tytul');
tytul.textContent = 'Zmieniono z JavaScriptu!';
tytul.style.color = 'crimson';
tytul.style.fontSize = '28px';

const elementy = document.querySelectorAll('.lista li');
console.log('Liczba elementów listy:', elementy.length);
elementy.forEach((li, i) => {
  li.textContent = `Element nr ${i + 1}`;
});

document.querySelector('.info').innerHTML = 'Tekst <strong>pogrubiony</strong> przez innerHTML';
```
```html setup
<h1 id="tytul">Witaj</h1>
<ul class="lista">
  <li>Pierwszy</li>
  <li>Drugi</li>
  <li>Trzeci</li>
</ul>
<p class="info">...</p>
```

## Klasy CSS — classList

Zamiast ustawiać wiele stylów przez `style`, lepiej przełączać **klasy** zdefiniowane w CSS:

```js
el.classList.add('aktywny');
el.classList.remove('ukryty');
el.classList.toggle('ciemny');     // dodaj, jeśli nie ma; usuń, jeśli jest
el.classList.contains('aktywny');  // true / false
```

## Tworzenie i usuwanie elementów

```js example="Budowanie listy z tablicy" preview
const produkty = ['Klawiatura', 'Mysz', 'Monitor'];
const ul = document.querySelector('#produkty');

for (const p of produkty) {
  const li = document.createElement('li');   // nowy element
  li.textContent = p;
  li.classList.add('pozycja');
  ul.appendChild(li);                         // dołączenie do strony
}

document.querySelector('#stary').remove();    // usunięcie elementu
console.log('Na liście jest', ul.children.length, 'pozycji');
```
```html setup
<style>.pozycja { color: #4f46e5; font-weight: 600; }</style>
<h3>Sklep</h3>
<p id="stary">Ten akapit zostanie usunięty</p>
<ul id="produkty"></ul>
```

> [!WARN]
> `querySelector` zwraca `null`, gdy element nie istnieje. Próba `null.textContent = ...` kończy się błędem `TypeError: Cannot set properties of null`. Sprawdzaj selektory!

:::task id=js-13-1 title="Wizytówka"
Na stronie jest pusta wizytówka. Uzupełnij ją za pomocą JavaScriptu:

1. w elemencie `#imie` ustaw tekst `Jan Kowalski`,
2. w elemencie `#zawod` ustaw tekst `Programista`,
3. do elementu `.karta` dodaj klasę `aktywna` (zmieni kolor ramki),
4. do listy `#umiejetnosci` dodaj **trzy** elementy `<li>`: `HTML`, `CSS`, `JavaScript` (użyj `createElement`).

```js starter
// Twój kod:

```

```html setup
<style>
  .karta { border: 3px solid #cbd5e1; border-radius: 12px; padding: 12px 16px; max-width: 260px; }
  .karta.aktywna { border-color: #22c55e; }
  #imie { margin: 0; }
  #zawod { color: #64748b; margin: 0 0 8px; }
</style>
<div class="karta">
  <h2 id="imie">???</h2>
  <p id="zawod">???</p>
  <ul id="umiejetnosci"></ul>
</div>
```

```js solution
document.querySelector('#imie').textContent = 'Jan Kowalski';
document.querySelector('#zawod').textContent = 'Programista';
document.querySelector('.karta').classList.add('aktywna');
const lista = document.querySelector('#umiejetnosci');
for (const u of ['HTML', 'CSS', 'JavaScript']) {
  const li = document.createElement('li');
  li.textContent = u;
  lista.appendChild(li);
}
```
hint: document.querySelector('#imie').textContent = '...'; klasę dodasz przez classList.add('aktywna').
:::

## Nawigacja po drzewie DOM

Z każdego elementu można przejść do jego „krewnych”:

| Właściwość | Zwraca |
|---|---|
| `el.parentElement` | rodzica |
| `el.children` | dzieci (elementy) |
| `el.firstElementChild`, `el.lastElementChild` | pierwsze / ostatnie dziecko |
| `el.nextElementSibling`, `el.previousElementSibling` | sąsiada |
| `el.closest('selektor')` | najbliższego przodka pasującego do selektora |

```js example="Poruszanie się po drzewie" preview
const srodek = document.querySelector('#b');
console.log('Rodzic:', srodek.parentElement.id);
console.log('Poprzedni:', srodek.previousElementSibling.textContent);
console.log('Następny:', srodek.nextElementSibling.textContent);
srodek.parentElement.lastElementChild.style.fontWeight = 'bold';
srodek.insertAdjacentHTML('afterend', '<li>wstawiony po B</li>');
```
```html setup
<ul id="lista"><li id="a">A</li><li id="b">B</li><li id="c">C</li></ul>
```

> [!WARN]
> `innerHTML` z danymi wpisanymi przez użytkownika to furtka dla ataku **XSS** — ktoś może wstawić własny `<script>` lub `<img onerror=...>`. Do wstawiania tekstu używaj `textContent`.

:::task id=js-dom-2 title="Tabela z danych"
W tablicy `oceny` są obiekty `{ przedmiot, ocena }`. Wypełnij `<tbody>` tabeli `#tabela` wierszami `<tr>` z dwiema komórkami `<td>` (przedmiot, ocena). Komórka z oceną **1** ma dostać klasę `zagrozenie`. Na końcu w `#srednia` wpisz średnią z dokładnością do 2 miejsc: `Średnia: 3.80`.

```js starter
const oceny = [
  { przedmiot: 'Matematyka', ocena: 5 },
  { przedmiot: 'Fizyka', ocena: 1 },
  { przedmiot: 'Informatyka', ocena: 6 },
  { przedmiot: 'Chemia', ocena: 3 },
  { przedmiot: 'Historia', ocena: 4 },
];

```

```html setup
<style>td,th{border:1px solid #cbd5e1;padding:4px 10px}.zagrozenie{background:#fee2e2;color:#b91c1c;font-weight:700}</style>
<table id="tabela"><thead><tr><th>Przedmiot</th><th>Ocena</th></tr></thead><tbody></tbody></table>
<p id="srednia"></p>
```

```js solution
const oceny = [
  { przedmiot: 'Matematyka', ocena: 5 },
  { przedmiot: 'Fizyka', ocena: 1 },
  { przedmiot: 'Informatyka', ocena: 6 },
  { przedmiot: 'Chemia', ocena: 3 },
  { przedmiot: 'Historia', ocena: 4 },
];
const tbody = document.querySelector('#tabela tbody');
for (const o of oceny) {
  const tr = document.createElement('tr');
  const td1 = document.createElement('td');
  td1.textContent = o.przedmiot;
  const td2 = document.createElement('td');
  td2.textContent = o.ocena;
  if (o.ocena === 1) td2.classList.add('zagrozenie');
  tr.append(td1, td2);
  tbody.appendChild(tr);
}
const srednia = oceny.reduce((s, o) => s + o.ocena, 0) / oceny.length;
document.querySelector('#srednia').textContent = `Średnia: ${srednia.toFixed(2)}`;
```
hint: Dla każdej oceny utwórz tr i dwa td (createElement), a do tbody dołącz appendChild. Średnią sformatuj toFixed(2).
:::
