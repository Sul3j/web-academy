---
id: js-async
title: Asynchroniczność i fetch
summary: Pętla zdarzeń, callbacki, Promise, async/await oraz pobieranie i wysyłanie danych do API za pomocą fetch.
icon: CloudDownload
---
## Kod synchroniczny i asynchroniczny

JavaScript w przeglądarce wykonuje kod w **jednym wątku**. Gdyby czekał na odpowiedź serwera (czasem kilka sekund), cała strona by „zamarzła”. Dlatego długie operacje są **asynchroniczne**: zlecamy je, program idzie dalej, a wynik dostajemy później.

```js example="Kolejność wykonania"
console.log('1. Start');
setTimeout(() => console.log('3. Timer (0 ms!)'), 0);
Promise.resolve().then(() => console.log('2b. Obietnica'));
console.log('2. Koniec kodu synchronicznego');
```

Nawet timer z czasem `0` wykona się **po** zakończeniu bieżącego kodu — trafia do kolejki zadań (tzw. **pętla zdarzeń**, *event loop*).

## Promise — obietnica wyniku

`Promise` to obiekt reprezentujący wynik, który pojawi się w przyszłości. Może być w stanie:

- **pending** — oczekuje,
- **fulfilled** — spełniona (sukces, wywołano `resolve`),
- **rejected** — odrzucona (błąd, wywołano `reject`).

```js example="Tworzenie i obsługa Promise"
function rzutMoneta() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      Math.random() < 0.5 ? resolve('orzeł') : reject(new Error('reszka — przegrana'));
    }, 500);
  });
}

rzutMoneta()
  .then(wynik => console.log('Wygrana:', wynik))
  .catch(blad => console.warn('Błąd:', blad.message))
  .finally(() => console.log('Koniec rzutu'));
```

## async / await — czytelniejszy zapis

Słowo `await` „czeka” na wynik obietnicy, a funkcja oznaczona `async` zawsze zwraca obietnicę. Błędy łapiemy zwykłym `try…catch`:

```js example="async/await i Promise.all"
const czekaj = (ms) => new Promise(r => setTimeout(r, ms));

async function pobierzDane(nazwa, ms) {
  await czekaj(ms);
  return `${nazwa} (po ${ms} ms)`;
}

async function program() {
  console.time('kolejno');
  const a = await pobierzDane('A', 400);
  const b = await pobierzDane('B', 400);
  console.timeEnd('kolejno');
  console.log(a, b);

  console.time('równolegle');
  const wyniki = await Promise.all([pobierzDane('C', 400), pobierzDane('D', 400)]);
  console.timeEnd('równolegle');
  console.log(wyniki);
}
program();
```

> [!TIP]
> Jeśli zapytania nie zależą od siebie, uruchom je równolegle przez `Promise.all` — strona będzie szybsza.

## fetch — komunikacja z serwerem

`fetch(adres, opcje)` wysyła żądanie HTTP i zwraca obietnicę obiektu **Response**:

| Właściwość / metoda | Znaczenie |
|---|---|
| `res.ok` | `true` dla statusów 200–299 |
| `res.status` | kod odpowiedzi (200, 404, 500…) |
| `await res.json()` | treść odpowiedzi zamieniona z JSON na obiekt |
| `await res.text()` | treść jako tekst |

> [!WARN]
> `fetch` **nie rzuca błędu** dla odpowiedzi 404 czy 500 — trzeba samodzielnie sprawdzić `res.ok`. Błąd (`catch`) pojawi się tylko przy problemach z siecią.

```js example="GET — pobranie listy z API" preview
const lista = document.querySelector('#posty');
const status = document.querySelector('#status');

async function wczytajPosty() {
  status.textContent = 'Ładowanie…';
  try {
    const res = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=5');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const posty = await res.json();
    lista.innerHTML = '';
    for (const p of posty) {
      const li = document.createElement('li');
      li.textContent = p.title;
      lista.appendChild(li);
    }
    status.textContent = `Pobrano ${posty.length} wpisów`;
  } catch (e) {
    status.textContent = 'Błąd: ' + e.message + ' (sprawdź połączenie z internetem)';
  }
}
wczytajPosty();
```
```html setup
<h3>Najnowsze wpisy</h3><p id="status"></p><ol id="posty"></ol>
```

## Wysyłanie danych — POST z JSON

```js example="POST — wysłanie danych"
async function dodajWpis() {
  try {
    const res = await fetch('https://jsonplaceholder.typicode.com/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Mój wpis', body: 'Treść', userId: 1 }),
    });
    const dane = await res.json();
    console.log('Status:', res.status, 'Odpowiedź serwera:', dane);
  } catch (e) {
    console.error('Brak połączenia:', e.message);
  }
}
dodajWpis();
```

> [!INFO]
> W kursie PHP (lekcja o JSON i API) zbudujesz **własny** serwer zwracający JSON — dokładnie taki, z jakim komunikuje się `fetch`.

:::task id=js-async-1 title="Odliczanie z async/await"
Napisz funkcję `czekaj(ms)` zwracającą obietnicę, która spełnia się po `ms` milisekundach (użyj `setTimeout`). Następnie napisz **asynchroniczną** funkcję `odliczanie()`, która wypisze kolejno `3`, `2`, `1` (z przerwą 200 ms między liczbami, użyj `await czekaj(200)`), a na końcu `Start!`. Wywołaj ją.

```js starter
// Twój kod:

```

```js solution
const czekaj = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function odliczanie() {
  for (let i = 3; i >= 1; i--) {
    console.log(i);
    await czekaj(200);
  }
  console.log('Start!');
}
odliczanie();
```
hint: const czekaj = ms => new Promise(resolve => setTimeout(resolve, ms)); W pętli for wypisuj liczbę i wykonuj await czekaj(200).
wait: 1100
:::

:::task id=js-async-2 title="Bezpieczne pobieranie JSON"
Napisz asynchroniczną funkcję `pobierzJSON(url)`, która:

1. wywoła `fetch(url)`,
2. jeśli `res.ok` jest fałszywe — **rzuci** błąd `new Error('HTTP ' + res.status)`,
3. w przeciwnym razie zwróci `await res.json()`.

Sprawdzarka podstawi testowy (sztuczny) `fetch`, więc zadanie działa także bez internetu.

```js starter
async function pobierzJSON(url) {

}
```

```js solution
async function pobierzJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return await res.json();
}
```
hint: const res = await fetch(url); if (!res.ok) throw new Error('HTTP ' + res.status); return await res.json();
:::
