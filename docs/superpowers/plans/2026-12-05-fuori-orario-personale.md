# Fuori orario personale: ventaglio giochi e disco nel Magazzino. Piano di realizzazione

> **Per chi esegue:** SOTTO-SKILL OBBLIGATORIA: usa superpowers:subagent-driven-development (consigliato) o superpowers:executing-plans per eseguire il piano un task alla volta. I passi usano la sintassi a caselle (`- [ ]`).

**Obiettivo:** Fuori orario mostra i giochi del cuore come un ventaglio di carte in 3D con CSS, e il Magazzino ha un disco che gira in basso a sinistra con l'ultimo brano ascoltato (Spotify, letto da Last.fm).

**Architettura:** due piccoli script classici (`assets/nero/ventaglio.js`, `assets/magazzino/disco.js`) con funzioni pure testate in node e un sottile strato di DOM. 3D solo con CSS (`perspective`, `rotateX/Y`), nessuna libreria nuova. Il disco legge Last.fm dal browser e, se non risponde, il file di ripiego `assets/magazzino/ascolti.json`. Le pagine italiane si generano da `scripts/pagine/corpi/*.html` con `scripts/genera_pagine.py`; quelle inglesi con `scripts/build_static.py`.

**Stack:** HTML/CSS/JS vanilla, Node 22 (`node --test`), Python 3 (generatori e controlli), Playwright preinstallato per il controllo a occhio.

**Progetto:** `docs/superpowers/specs/2026-12-05-fuori-orario-personale-design.md`. Bozzetti di riferimento: canvas "oakvx: Fuori orario, ventaglio giochi e musica" (https://claude.ai/artifact/1V3aZQ8HBDXXiuMXbVRiFj), cioè "Ventaglio A: arco di carte" e "Musica B: disco in ascolto".

## Vincoli globali

- Solo HTML, CSS e JS vanilla, nessuna dipendenza nuova, nessun bundler. Three.js non serve: il 3D è CSS.
- Non modificare a mano `fuori-orario/index.html`, `magazzino/index.html` e `en/**`: si modificano `scripts/pagine/corpi/fuori-orario.html`, `scripts/pagine/corpi/magazzino.html`, l'elenco `PAGES` in `scripts/genera_pagine.py`, e si rigenera. Le pagine generate (italiane, `en/`, `sitemap.xml`) vanno committate.
- Ogni testo nuovo ha una chiave `data-i18n` e la sua traduzione in `assets/nero/i18n-en.js`.
- Nei testi l'utente si presenta come "oakvx". Tono cinico ma simpatico, ironia solo su di sé; etichette, menu e metadati restano asciutti, senza battute.
- Vietati: Steam, nomi di familiari o del loro lavoro, marchi di auto veri.
- Con `prefers-reduced-motion`, o con il comando "Ferma animazioni" (classe `calm` su `<html>`), niente rotazione, niente inclinazione, niente apertura animata: tutto resta fermo ma leggibile.
- Commit: autore e committer `oakvx <oakvx7@gmail.com>` (`git config user.name oakvx; git config user.email oakvx7@gmail.com`), nessuna riga `Co-Authored-By` né `Claude-Session`, niente branch `claude/`. Branch di lavoro: `oakvx/zealous-galileo-y8cd87`.
- Comandi di verifica del repository (gli stessi della CI):
  `node --test 'test/sito/*.test.mjs'` · `python3 scripts/genera_pagine.py && python3 scripts/build_static.py` · `python3 scripts/check_site.py` · `python3 scripts/controlla_testi.py`.

## Cosa serve da oakvx (prima del task 2, ma non blocca gli altri)

1. Nome utente Last.fm, e collegamento di Spotify a Last.fm (last.fm/settings/applications).
2. Una chiave API Last.fm in sola lettura (last.fm/api/account/create). È pubblica per natura e finisce nell'HTML.
3. Le righe di nota per Fran Bow e Sally Face, e le due copertine (`fran-bow.jpg`, `sally-face.jpg` in `assets/fuori-orario/`).

Finché mancano: utente e chiave restano vuoti (il disco usa il file di ripiego), le due carte si mostrano senza nota e, senza immagine, con la copertina tipografica. Non inventare né chiavi né note.

## Rischi da tenere d'occhio (Review Focus)

1. Last.fm con `limit=1` restituisce `track` come oggetto invece che come array; senza ascolti restituisce una lista vuota. Il brano in corso ha `@attr.nowplaying === "true"` e nessuna `date`. Test nel task 1.
2. Rete assente, risposta non valida, CORS o CSP che bloccano la richiesta: il disco gira lo stesso, mostra il ripiego (o niente testo), nessun errore ripetuto in console. Test nel task 1; controllo CSP nel task 2.
3. Modalità calma: niente rotazione né inclinazione, ventaglio già aperto. Test nel task 3 e controllo nel task 6.
4. Touch e tastiera, dove non c'è hover: ogni carta è un `<button>` selezionabile con tap, Tab ed Enter; il disco apre il pannello con un `<button>`. Test nel task 3.
5. Il disco copre altri elementi fissi del Magazzino (barra in basso al centro `z-index: 2900` in `mgp.css:440`, avvisi di `presenza.js`, telefono stretto). Controllo nel task 6 a 390, 820 e 1440 px.

---

### Task 1: Lettura dei dati di Last.fm (funzioni pure)

**Files:**
- Create: `assets/magazzino/disco.js`
- Create: `assets/magazzino/ascolti.json`
- Test: `test/sito/magazzino-disco.test.mjs`

**Interfaces:**
- Produces, in `window.OAKVX.disco` (script classico in IIFE, come `assets/magazzino/corsia.js`):
  - `urlLastfm(utente: string, chiave: string, limite?: number): string` (limite predefinito 6).
  - `leggiAscolti(risposta: object): { inAscolto: boolean, brani: Array<{ titolo: string, artista: string, copertina: string | null, ts: number | null }> }`. Il primo brano è quello in corso (con `ts: null`) o l'ultimo ascoltato.
  - `quandoFa(ts: number, ora: number, lingua: 'it' | 'en'): string`, con `ts` e `ora` in secondi.
- `ascolti.json`: stessa forma di `leggiAscolti`, `{"inAscolto": false, "brani": []}`.

- [ ] **Step 1: Scrivi i test che falliscono** in `test/sito/magazzino-disco.test.mjs`, caricando lo script con `carica('assets/magazzino/disco.js')` come in `test/sito/magazzino-corsia.test.mjs`. Verifica:
  - `urlLastfm('u','k')` contiene `method=user.getrecenttracks`, `user=u`, `api_key=k`, `format=json`, `limit=6`; con `limite` 3 contiene `limit=3`; il nome utente con spazi o `&` viene codificato.
  - `leggiAscolti` su una risposta con tre brani, il primo con `@attr.nowplaying: "true"` e senza `date`: `inAscolto === true`, tre brani, `brani[0].ts === null`, `brani[1].ts` uguale a `Number(date.uts)`, `artista` letto da `artist['#text']`, `copertina` presa dall'immagine di taglia `large` (o `null` se il testo è vuoto).
  - Risposta con un solo `track` come oggetto (non array): `brani.length === 1`.
  - Risposta con `track: []`, risposta `{}`, `null` e `{ error: 6 }`: `{ inAscolto: false, brani: [] }`, senza lanciare eccezioni.
  - Nessun brano in corso: `inAscolto === false` e `brani[0].ts` è un numero.
  - `quandoFa(1000, 1030, 'it') === 'adesso'`; `(1000, 1000 + 5*60, 'it') === '5 min fa'`; `(1000, 1000 + 3*3600, 'it') === '3 h fa'`; `(1000, 1000 + 2*86400, 'it') === '2 g fa'`; `'en'`: `'just now'`, `'5 min ago'`, `'3 h ago'`, `'2 d ago'`.

- [ ] **Step 2: Esegui il test e verifica che fallisca**
  Esegui: `node --test test/sito/magazzino-disco.test.mjs`
  Atteso: FAIL, `disco.js` non esiste.

- [ ] **Step 3: Implementa** le tre funzioni in `assets/magazzino/disco.js`, esposte su `window.OAKVX.disco` (creare `window.OAKVX` se manca). `leggiAscolti` normalizza `track` con `[].concat(...)` e ignora i brani senza titolo. Crea `assets/magazzino/ascolti.json` con il contenuto indicato sopra.

- [ ] **Step 4: Esegui il test e verifica che passi**
  Esegui: `node --test test/sito/magazzino-disco.test.mjs`
  Atteso: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add assets/magazzino/disco.js assets/magazzino/ascolti.json test/sito/magazzino-disco.test.mjs
  git commit -m "Magazzino: lettura degli ascolti da Last.fm"
  ```

---

### Task 2: Il disco nel Magazzino

**Files:**
- Modify: `assets/magazzino/disco.js` (aggiunge `avvia(radice: HTMLElement): void`, chiamata al `DOMContentLoaded`)
- Create: `assets/magazzino/disco.css`
- Modify: `scripts/pagine/corpi/magazzino.html` (markup del disco), `scripts/genera_pagine.py` (riga `magazzino/index.html` in `PAGES`: aggiungere `magazzino/disco.css` e `magazzino/disco.js` all'elenco degli extra), `assets/nero/i18n-en.js` (chiavi `disco.*`)
- Regenerate: `magazzino/index.html`, `en/magazzino/index.html`, `sitemap.xml` se cambia
- Test: `test/sito/magazzino-disco.test.mjs` (aggiunge test sul markup, come `test/sito/magazzino-pagina.test.mjs`)

**Interfaces:**
- Consumes: `urlLastfm`, `leggiAscolti`, `quandoFa` dal task 1.
- Markup prodotto (attributi che il test e il CSS usano): un `<aside class="disco" data-disco data-lastfm-user="" data-lastfm-key="" data-ripiego="../assets/magazzino/ascolti.json" aria-label>` con dentro: `<button class="disco__piatto" data-disco-apri aria-expanded="false" aria-controls="disco-pannello">`, un `<div class="disco__vinile">` con `<img class="disco__copertina" alt="">`, un `<span class="disco__braccio">`, e un `<div class="disco__pannello" id="disco-pannello" hidden>` con `<p data-disco-titolo>`, `<p data-disco-artista>`, `<p data-disco-quando>`, `<ol data-disco-lista>` e `<a href="wrapped/">` verso Wrapped.

- [ ] **Step 1: Scrivi il test sul markup che fallisce.** Per `magazzino/index.html` e `en/magazzino/index.html`: contiene `data-disco`, `data-disco-apri`, `aria-controls="disco-pannello"`, `magazzino/disco.js`, `magazzino/disco.css`, `data-ripiego=`; il `<button>` ha `aria-expanded="false"`; il pannello ha `hidden`; la pagina inglese non contiene testo italiano del disco (chiavi tradotte).

- [ ] **Step 2: Esegui il test e verifica che fallisca**
  Esegui: `node --test test/sito/magazzino-disco.test.mjs`
  Atteso: FAIL sul markup.

- [ ] **Step 3: Aggiungi il markup** al corpo `scripts/pagine/corpi/magazzino.html`, fuori dalle schede, dentro `<main>`. Testi asciutti con `data-i18n` (`disco.aria` per il nome dell'area, `disco.playing` "In ascolto adesso", `disco.last` "Ultimo ascolto", `disco.prev` "Prima di questo", `disco.wrapped` "Wrapped, il tuo anno in musica", `disco.stop` "Ferma il disco"). Traduzioni in `i18n-en.js`.

- [ ] **Step 4: Scrivi `disco.css`** con questi valori (si possono tarare a occhio):
  - Posizione: `position: fixed; left: clamp(.75rem, 2vw, 1.5rem); bottom: clamp(.75rem, 2vw, 1.5rem); z-index: 2800` (sotto il `2900` della barra in basso).
  - Scena 3D: `.disco__piatto` con `perspective: 600px`, lato `clamp(5.5rem, 12vw, 8.25rem)`; `.disco__vinile` tondo, solchi con `repeating-radial-gradient` nero/`#1a1a1a`, etichetta centrale con `--cremisi` e la copertina ritagliata a cerchio; riflesso con `conic-gradient` semitrasparente.
  - Posa: `transform: rotateX(58deg)`; rotazione continua su un figlio con `@keyframes gira { to { transform: rotate(360deg) } }` a 6 s lineare; al `:hover` e `:focus-visible` il disco si raddrizza fino a `rotateX(28deg)`, `scale(1.06)`, e il braccio (`.disco__braccio`) ruota di 24° verso il disco.
  - `html.calm .disco__vinile, html.calm .disco__vinile * { animation: none }` e nessuna transizione di posa.
  - Pannello: sopra al disco, larghezza `min(22rem, calc(100vw - 1.5rem))`, sfondo `--superficie`, bordo `--linea-forte`, lista degli ultimi brani con dischetti da 2.5rem che si aprono a ventaglio con `rotateY` lieve (stessa regola calma).

- [ ] **Step 5: Implementa `avvia(radice)`.** Legge `data-lastfm-user`/`data-lastfm-key`; se entrambi presenti prova `fetch(urlLastfm(...))` con timeout di 6 s; in caso di errore, risposta non `ok` o `leggiAscolti(...).brani.length === 0` usa `fetch(radice.dataset.ripiego)`; se anche questo fallisce non mostra testo e il disco continua a girare. Aggiorna `data-disco-titolo/artista/quando`, la copertina (`null` → etichetta rossa senza immagine) e la lista; `aria-expanded` e `hidden` del pannello seguono il pulsante; Esc chiude il pannello e restituisce il focus al pulsante. Rilegge Last.fm ogni 60 s solo se la scheda è visibile (`document.visibilityState`). Il pulsante `data-disco-ferma` ferma la rotazione aggiungendo la classe `disco--fermo` e ricorda la scelta in `localStorage` (`oakvx-disco`).

- [ ] **Step 6: Controlla la CSP.** Esegui `grep -n "Content-Security-Policy" scripts/pagine/*.html scripts/pagine/corpi/magazzino.html scripts/genera_pagine.py`. Se esiste una `connect-src` ristretta, aggiungi `https://ws.audioscrobbler.com` e `https://lastfm.freetls.fastly.net` (copertine); se non esiste, non fare nulla.

- [ ] **Step 7: Rigenera ed esegui i controlli**
  Esegui: `python3 scripts/genera_pagine.py && python3 scripts/build_static.py && node --test 'test/sito/*.test.mjs' && python3 scripts/check_site.py`
  Atteso: tutto verde, e `git status` mostra solo i file elencati più le pagine generate.

- [ ] **Step 8: Commit**
  ```bash
  git add assets/magazzino scripts assets/nero/i18n-en.js magazzino en sitemap.xml test/sito/magazzino-disco.test.mjs
  git commit -m "Magazzino: disco che gira in basso a sinistra con l'ultimo ascolto"
  ```

---

### Task 3: Geometria e inclinazione del ventaglio (funzioni pure)

**Files:**
- Create: `assets/nero/ventaglio.js`
- Test: `test/sito/ventaglio.test.mjs`

**Interfaces:**
- Produces, in `window.OAKVX.ventaglio`:
  - `angoli(n: number, passo: number): number[]`: `n` angoli in gradi, simmetrici attorno a 0, passo costante; `n = 0` → `[]`; `n = 1` → `[0]`.
  - `inclinazione(x: number, y: number, rect: { left: number, top: number, width: number, height: number }, max: number): { rx: number, ry: number }`: puntatore al centro → `{ rx: 0, ry: 0 }`; bordo destro → `ry = max`; bordo alto → `rx = max`; fuori dal rettangolo, il valore viene limitato a `±max`.
  - `avvia(radice: HTMLElement): void` (nel task 4).

- [ ] **Step 1: Scrivi i test che falliscono** in `test/sito/ventaglio.test.mjs` (con `carica('assets/nero/ventaglio.js')`):
  - `angoli(5, 14)` uguale a `[-28, -14, 0, 14, 28]`; `angoli(4, 10)` uguale a `[-15, -5, 5, 15]`; `angoli(1, 14)` → `[0]`; `angoli(0, 14)` → `[]`.
  - `inclinazione(50, 50, {left:0, top:0, width:100, height:100}, 8)` → `{rx:0, ry:0}`; `(100, 50, …)` → `ry === 8`; `(0, 50, …)` → `ry === -8`; `(50, 0, …)` → `rx === 8`; `(50, 100, …)` → `rx === -8`; `(500, 50, …)` → `ry === 8` (limitato); `rect` con larghezza 0 → `{rx:0, ry:0}` senza `NaN`.

- [ ] **Step 2: Esegui il test e verifica che fallisca**
  Esegui: `node --test test/sito/ventaglio.test.mjs`
  Atteso: FAIL.

- [ ] **Step 3: Implementa `angoli` e `inclinazione`** in `assets/nero/ventaglio.js`, in una IIFE che espone `window.OAKVX.ventaglio` come `corsia.js`. Nessun accesso al DOM fuori da `avvia`.

- [ ] **Step 4: Esegui il test e verifica che passi**
  Esegui: `node --test test/sito/ventaglio.test.mjs`
  Atteso: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add assets/nero/ventaglio.js test/sito/ventaglio.test.mjs
  git commit -m "Fuori orario: geometria e inclinazione del ventaglio"
  ```

---

### Task 4: Il ventaglio dei giochi in Fuori orario

**Files:**
- Modify: `assets/nero/ventaglio.js` (aggiunge `avvia`), `scripts/pagine/corpi/fuori-orario.html` (sezione "Giochi del cuore"), `assets/nero/nero.css` (regole `.giochi`/`.gioco` alle righe ~1778-1787 e `.pagina.orizzontale .giochi` alle righe ~1230-1241), `scripts/genera_pagine.py` (riga `fuori-orario/index.html`: aggiungere `nero/ventaglio.js` agli extra), `assets/nero/i18n-en.js` (`fo.g4`, `fo.g5` e alt delle copertine solo se esistono)
- Regenerate: `fuori-orario/index.html`, `en/fuori-orario/index.html`
- Test: `test/sito/ventaglio.test.mjs` (markup e comportamento con `dom-finto.mjs`)

**Interfaces:**
- Consumes: `angoli`, `inclinazione` dal task 3.
- Markup: `<div class="giochi ventaglio" data-ventaglio>` con una `<button class="gioco" type="button" aria-pressed="false" data-gioco>` per carta, dentro `<span class="t-meta">0N</span>`, `<span class="gioco__copertina">` (con `<img>` oppure, se manca, una copertina tipografica con il titolo), `<h3>`. Una sola nota visibile alla volta in `<p class="ventaglio__nota" data-ventaglio-nota aria-live="polite">`. La carta attiva ha `aria-pressed="true"` e `data-attiva`.
- CSS: ogni carta riceve `--a` (angolo in gradi) e `--n` (indice) da `avvia`; `transform: rotate(var(--a)) translateY(var(--su, 0))` con `transform-origin: 50% 190%`; l'inclinazione 3D usa `--rx`/`--ry` su un figlio interno con `perspective: 900px`.

- [ ] **Step 1: Scrivi i test che falliscono.** Con `dom-finto.mjs`, costruisci una radice con 5 `[data-gioco]` e una nota; chiama `avvia(radice)`:
  - ogni carta riceve `--a` uguale a `angoli(5, 14)[i]` (via `style.setProperty` o controllo dell'attributo);
  - il click su una carta imposta `aria-pressed="true"` solo su quella, mette il suo testo in `data-ventaglio-nota` e toglie l'attributo alle altre;
  - una carta senza nota svuota la nota (nessun "undefined");
  - Invio e Spazio su una carta attivano la stessa selezione (via `click()` dei `<button>`, quindi nessun gestore di tastiera extra);
  - markup: `fuori-orario/index.html` ed `en/fuori-orario/index.html` contengono `data-ventaglio`, cinque `data-gioco` (con `Fran Bow` e `Sally Face`), `nero/ventaglio.js`, e non contengono più `class="gioco"` come `<article>`.

- [ ] **Step 2: Esegui il test e verifica che fallisca**
  Esegui: `node --test test/sito/ventaglio.test.mjs`
  Atteso: FAIL.

- [ ] **Step 3: Implementa `avvia(radice)`.** Calcola gli angoli (`passo` 14°, 9° sotto i 820 px) e li imposta come `--a`; la carta predefinita è quella centrale. Selezione al click e al `pointerenter` (solo mouse: `pointerType === 'mouse'`). Inclinazione: su `pointermove` della carta attiva imposta `--rx`/`--ry` con `inclinazione(..., 8)` e `--mx`/`--my` in percentuale per il riflesso; al `pointerleave` li azzera. Apertura: ventaglio chiuso (angoli 0) finché la radice non entra in vista al 40% (`IntersectionObserver`), poi `data-aperto` e le carte si aprono con transizione 0,9 s `var(--entra)`. Se `html.calm` (o `IntersectionObserver` assente) parte già aperto, senza transizioni né inclinazione.

- [ ] **Step 4: Riscrivi la sezione nel corpo `fuori-orario.html`** con i cinque giochi: Rayman Legends, Yo-kai Watch 2, Just Dance 2017 (copertine e note già presenti, stesse chiavi `fo.g1`-`fo.g3` e `fo.g1alt`-`fo.g3alt`), poi Fran Bow e Sally Face. Titolo di sezione e `fo.gamesTitle` aggiornati dal numero "Tre giochi" a un titolo che regga cinque, in tono asciutto e ironico su di sé (tradotto). Le note di Fran Bow e Sally Face non vengono scritte da te: restano assenti finché oakvx non le fornisce. Se le copertine non esistono in `assets/fuori-orario/`, usa la copertina tipografica (niente `<img>` rotta).

- [ ] **Step 5: CSS.** Rimpiazza le regole del vecchio layout a tre colonne con il ventaglio: contenitore alto `clamp(20rem, 62vh, 34rem)`, carte larghe `clamp(9rem, 17vw, 14rem)` con rapporto 3/4, ombra che cresce con la profondità, riflesso `radial-gradient` che segue `--mx/--my`. Nel nastro orizzontale (`.pagina.orizzontale .giochi`): il ventaglio sta a destra della testa di sezione, larghezza `min(56vw, 52rem)`. Sotto gli 820 px: il ventaglio resta, più piccolo, con la nota sotto. `html.calm .gioco { transition: none; transform: rotate(var(--a)); }` e nessun riflesso mobile.

- [ ] **Step 6: Rigenera ed esegui i controlli**
  Esegui: `python3 scripts/genera_pagine.py && python3 scripts/build_static.py && node --test 'test/sito/*.test.mjs' && python3 scripts/check_site.py && python3 scripts/controlla_testi.py`
  Atteso: tutto verde.

- [ ] **Step 7: Commit**
  ```bash
  git add assets/nero scripts fuori-orario en test/sito/ventaglio.test.mjs
  git commit -m "Fuori orario: giochi del cuore a ventaglio, cinque carte"
  ```

---

### Task 5: Il blocco "Adesso" in Fuori orario

**Files:**
- Modify: `scripts/pagine/corpi/fuori-orario.html`, `assets/nero/nero.css` (stile del blocco), `assets/nero/i18n-en.js`
- Regenerate: `fuori-orario/index.html`, `en/fuori-orario/index.html`
- Test: `test/sito/ventaglio.test.mjs` (aggiunge un test sul markup)

**Interfaces:**
- Produces: una sezione `<section class="sezione adesso" aria-labelledby="adesso-titolo">` con un `<a class="filo" href="../magazzino/" data-i18n="fo.nowLink">` verso il Magazzino. Nessuna lettura di rete nella pagina: il disco vive solo nel Magazzino.

- [ ] **Step 1: Scrivi il test che fallisce.** Le due pagine `fuori-orario` contengono `id="adesso-titolo"`, un link a `../magazzino/` dentro la sezione, e la versione inglese ha il testo tradotto (nessun testo italiano della sezione).

- [ ] **Step 2: Esegui il test e verifica che fallisca**
  Esegui: `node --test test/sito/ventaglio.test.mjs`
  Atteso: FAIL.

- [ ] **Step 3: Aggiungi la sezione** subito prima dei Giochi del cuore, con etichetta `(iii) Adesso` e rinumerando in modo coerente le etichette successive della pagina. Testo breve in tono asciutto: cosa ascolti sta nel Magazzino, in basso a sinistra, e il link ci porta. Titolo con l'ironia sul fatto di non scrivere a mano il brano, senza battute sulle etichette. Stile coerente con `.sezione`; nel nastro orizzontale occupa una colonna stretta. Tutte le stringhe con `data-i18n` e traduzione.

- [ ] **Step 3b: Il mix di luoghi.** Nell'introduzione della pagina (`fo.intro`) aggiungi una frase breve in cui oakvx dice di essere siciliano di nascita e di aver vissuto nella Motor Valley, usando solo i nomi dei luoghi. Niente familiari, niente aziende, niente marchi di auto; tono asciutto, ironia solo su di sé. Aggiungi anche il test: il testo italiano e quello inglese della pagina non contengono "Ferrari" né "genitori"/"parents" nella nuova frase (l'unica menzione di TecnoFerrari già presente nei dati strutturati non si tocca).

- [ ] **Step 4: Rigenera ed esegui i controlli**
  Esegui: `python3 scripts/genera_pagine.py && python3 scripts/build_static.py && node --test 'test/sito/*.test.mjs' && python3 scripts/check_site.py && python3 scripts/controlla_testi.py`
  Atteso: tutto verde.

- [ ] **Step 5: Commit**
  ```bash
  git add scripts assets/nero fuori-orario en test/sito/ventaglio.test.mjs
  git commit -m "Fuori orario: blocco Adesso con il link al Magazzino"
  ```

---

### Task 6: Verifica a occhio e consegna

**Files:**
- Modify: nessuno (solo correzioni emerse dalla verifica, ognuna con il suo test se è una regola).

- [ ] **Step 1: Avvia il sito in locale** (`python3 -m http.server 8000` dalla radice, in background) e, con Playwright preinstallato, fai gli screenshot a 390, 820 e 1440 px di `/fuori-orario/` e `/magazzino/`, in tre stati: normale, `prefers-reduced-motion: reduce`, e con `localStorage.motion = 'paused'`. Salva le immagini nella cartella temporanea della sessione, non nel repository.

- [ ] **Step 2: Controlla a occhio**, e correggi solo quello che si rompe davvero:
  - il ventaglio è leggibile a 390 px e non esce dallo schermo; nel nastro orizzontale a 1440 px non sovrappone la testa di sezione;
  - il disco non copre la barra in basso al centro, né gli avvisi di presenza, né i comandi dei giochi; il pannello si apre e si chiude da tastiera;
  - in modalità calma niente gira né si inclina;
  - a rete bloccata (intercetta `ws.audioscrobbler.com` con `route.abort()`) il disco gira e non compaiono errori ripetuti in console.

- [ ] **Step 3: Esegui tutta la verifica della CI** in locale
  Esegui: `node --test 'test/sito/*.test.mjs' && node --test 'gioco/test/unit/*.test.mjs' && python3 scripts/genera_pagine.py && python3 scripts/build_static.py && python3 scripts/check_site.py && python3 scripts/controlla_testi.py && test -z "$(git status --porcelain -- en sitemap.xml)"`
  Atteso: tutto verde, nessuna differenza nei file generati.

- [ ] **Step 4: Spingi e aggiorna la PR** #49 (bozza): `git push`, poi aggiorna la descrizione con l'elenco delle schermate controllate. Niente firme di Claude. Chiedi a oakvx utente e chiave Last.fm, le due note e le due copertine, se non sono ancora arrivati.
