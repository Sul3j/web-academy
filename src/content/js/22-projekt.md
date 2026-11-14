---
id: js-projekt
title: Projekt końcowy — lista zadań (To-Do)
summary: Łączymy wszystko — DOM, zdarzenia, tablice obiektów, filtrowanie i localStorage w jednej aplikacji.
icon: Trophy
---
## Cel projektu

Zbudujesz kompletną aplikację **To-Do**, która:

1. dodaje zadania z formularza,
2. pozwala oznaczać je jako wykonane i usuwać,
3. filtruje listę (wszystkie / aktywne / wykonane),
4. pokazuje licznik pozostałych zadań,
5. zapamiętuje wszystko w `localStorage`.

To typowa architektura małych aplikacji: **stan** (tablica obiektów) → **funkcja rysująca** (render) → **zdarzenia** zmieniające stan → zapis → ponowne rysowanie.

```js
// stan aplikacji — jedno źródło prawdy
let zadania = [
  { id: 1, tekst: 'Nauczyć się JS', zrobione: false },
];
```

> [!TIP]
> Zasada „stan → render” bardzo upraszcza kod: nie zmieniasz ręcznie pojedynczych elementów DOM, tylko aktualizujesz tablicę i rysujesz listę od nowa. Tak (w bardziej wydajny sposób) działają biblioteki React czy Vue — w tym ta aplikacja!

## Gotowa aplikacja — przeanalizuj kod

Uruchom przykład, dodaj kilka zadań, poprzełączaj filtry i uruchom przykład ponownie — dane zostaną.

```js example="Aplikacja To-Do" preview
const KLUCZ = 'todo-demo';
let zadania = JSON.parse(localStorage.getItem(KLUCZ) || '[]');
let filtr = 'wszystkie';

const form = document.querySelector('#nowe');
const lista = document.querySelector('#lista');
const licznik = document.querySelector('#licznik');

function zapisz() {
  localStorage.setItem(KLUCZ, JSON.stringify(zadania));
}

function widoczne() {
  if (filtr === 'aktywne') return zadania.filter(z => !z.zrobione);
  if (filtr === 'wykonane') return zadania.filter(z => z.zrobione);
  return zadania;
}

function render() {
  lista.innerHTML = '';
  for (const z of widoczne()) {
    const li = document.createElement('li');
    li.dataset.id = z.id;
    li.className = z.zrobione ? 'zrobione' : '';
    li.innerHTML = `<label><input type="checkbox" ${z.zrobione ? 'checked' : ''}> <span></span></label><button class="usun">✕</button>`;
    li.querySelector('span').textContent = z.tekst;   // textContent — ochrona przed wstrzyknięciem HTML
    lista.appendChild(li);
  }
  const pozostalo = zadania.filter(z => !z.zrobione).length;
  licznik.textContent = `Pozostało: ${pozostalo}`;
  document.querySelectorAll('[data-filtr]').forEach(b => b.classList.toggle('aktywny', b.dataset.filtr === filtr));
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const tekst = form.tekst.value.trim();
  if (!tekst) return;
  zadania.push({ id: Date.now(), tekst, zrobione: false });
  form.reset();
  zapisz();
  render();
});

lista.addEventListener('click', (e) => {          // delegacja zdarzeń
  const li = e.target.closest('li');
  if (!li) return;
  const id = Number(li.dataset.id);
  if (e.target.matches('.usun')) zadania = zadania.filter(z => z.id !== id);
  if (e.target.matches('input')) {
    const z = zadania.find(z => z.id === id);
    z.zrobione = !z.zrobione;
  }
  zapisz();
  render();
});

document.querySelector('#filtry').addEventListener('click', (e) => {
  if (!e.target.dataset.filtr) return;
  filtr = e.target.dataset.filtr;
  render();
});

render();
console.log('Zadania w pamięci:', zadania.length);
```
```html setup
<style>
  #app { max-width: 380px; }
  #lista { list-style: none; padding: 0; }
  #lista li { display: flex; justify-content: space-between; padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
  #lista li.zrobione span { text-decoration: line-through; color: #94a3b8; }
  .usun { border: none; background: none; color: #dc2626; padding: 0 6px; }
  #filtry button.aktywny { background: #4f46e5; color: white; }
</style>
<div id="app">
  <h2>📝 Moje zadania</h2>
  <form id="nowe"><input name="tekst" placeholder="Co trzeba zrobić?"> <button>Dodaj</button></form>
  <ul id="lista"></ul>
  <p id="licznik"></p>
  <div id="filtry">
    <button data-filtr="wszystkie">Wszystkie</button>
    <button data-filtr="aktywne">Aktywne</button>
    <button data-filtr="wykonane">Wykonane</button>
  </div>
</div>
```

## Nowe elementy w kodzie

- `element.dataset.id` — odczyt atrybutu `data-id` (własne dane w HTML),
- `e.target.closest('li')` — najbliższy przodek pasujący do selektora,
- `e.target.matches('.usun')` — czy element pasuje do selektora,
- `form.reset()` — czyści wszystkie pola formularza,
- `Date.now()` — liczba milisekund od 1970 r., wygodna jako unikalny identyfikator.

## Pomysły na rozbudowę

- edycja zadania po dwukliku (`dblclick`),
- termin wykonania (`<input type="date">`) i sortowanie po dacie,
- przycisk „Usuń wykonane”,
- licznik z poprawną odmianą: *1 zadanie, 2 zadania, 5 zadań*,
- przeciąganie zadań (Drag & Drop API).

:::task id=js-projekt-1 title="Mini lista zakupów"
Zbuduj uproszczoną listę zakupów. W HTML jest formularz `#form` (pola `nazwa` i `ilosc`), lista `#lista` i akapit `#suma`.

1. Stan aplikacji trzymaj w tablicy obiektów `{ nazwa, ilosc }`.
2. Po wysłaniu formularza (gdy nazwa nie jest pusta) dodaj produkt (`ilosc` jako liczba, domyślnie 1) i narysuj listę od nowa: każdy produkt to `<li>` z tekstem `nazwa × ilosc` oraz przyciskiem `<button class="usun">usuń</button>`.
3. Kliknięcie „usuń” (użyj **delegacji zdarzeń** na `#lista`) usuwa produkt.
4. `#suma` pokazuje łączną liczbę sztuk: `Razem sztuk: 5`.

Sprawdzarka doda dwa produkty, usunie jeden i sprawdzi listę oraz sumę.

```js starter
const form = document.querySelector('#form');
const lista = document.querySelector('#lista');
const suma = document.querySelector('#suma');
let produkty = [];

```

```html setup
<form id="form">
  <input name="nazwa" placeholder="produkt">
  <input name="ilosc" type="number" min="1" value="1" style="width:60px">
  <button>Dodaj</button>
</form>
<ul id="lista"></ul>
<p id="suma">Razem sztuk: 0</p>
```

```js solution
const form = document.querySelector('#form');
const lista = document.querySelector('#lista');
const suma = document.querySelector('#suma');
let produkty = [];

function render() {
  lista.innerHTML = '';
  produkty.forEach((p, i) => {
    const li = document.createElement('li');
    li.dataset.index = i;
    li.textContent = `${p.nazwa} × ${p.ilosc} `;
    const btn = document.createElement('button');
    btn.className = 'usun';
    btn.textContent = 'usuń';
    li.appendChild(btn);
    lista.appendChild(li);
  });
  const razem = produkty.reduce((s, p) => s + p.ilosc, 0);
  suma.textContent = `Razem sztuk: ${razem}`;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const nazwa = form.nazwa.value.trim();
  if (!nazwa) return;
  produkty.push({ nazwa, ilosc: Number(form.ilosc.value) || 1 });
  form.reset();
  render();
});

lista.addEventListener('click', (e) => {
  if (!e.target.matches('.usun')) return;
  const i = Number(e.target.closest('li').dataset.index);
  produkty.splice(i, 1);
  render();
});
```
hint: Napisz funkcję render(), która czyści lista.innerHTML i tworzy <li> dla każdego produktu. W obsłudze kliknięcia sprawdź e.target.matches('.usun').
:::
