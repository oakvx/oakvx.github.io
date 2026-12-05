# Fuori orario personale: ventaglio giochi e disco nel Magazzino. Piano di realizzazione

> **Per chi esegue:** SOTTO-SKILL OBBLIGATORIA: usa superpowers:subagent-driven-development (consigliato) o superpowers:executing-plans per eseguire il piano un task alla volta. I passi usano la sintassi a caselle (`- [ ]`).

**Obiettivo:** Fuori orario mostra i giochi del cuore come un ventaglio di carte in una scena three.js, e il Magazzino ha un disco 3D (three.js) che gira in basso a sinistra con l'ultimo brano ascoltato (Spotify, letto da Last.fm).

**Architettura:** come le altre scene del sito (`assets/magazzino/magazzino3d.js`, `assets/muro/home.js`), ogni elemento ha uno script classico con le funzioni pure testate in node (`ventaglio.js`, `disco.js`) e un modulo ES con la scena three.js (`ventaglio3d.js`, `disco3d.js`) che le usa. three.js è già in `gioco/vendor/three/` e ogni pagina ha l'import map `three`: nessuna dipendenza nuova. Il DOM resta la fonte di verità (pulsanti, testi, accessibilità); la scena li disegna. Senza WebGL, con movimento ridotto o con "Ferma animazioni" resta una versione piatta in CSS. Il disco legge Last.fm dal browser e, se non risponde, il file di ripiego `assets/magazzino/ascolti.json`. Le pagine italiane si generano da `scripts/pagine/corpi/*.html` con `scripts/genera_pagine.py`; quelle inglesi con `scripts/build_static.py`.

**Stack:** HTML/CSS/JS vanilla, three.js (vendorizzato), Node 22 (`node --test`), Python 3 (generatori e controlli), Playwright preinstallato per il controllo a occhio.

**Progetto:** `docs/superpowers/specs/2026-12-05-fuori-orario-personale-design.md`. Bozzetti di riferimento: canvas "oakvx: Fuori orario, ventaglio giochi e musica" (https://claude.ai/artifact/1V3aZQ8HBDXXiuMXbVRiFj), cioè "Ventaglio A: arco di carte" e "Musica B: disco in ascolto".

## Vincoli globali

- Solo HTML, CSS e JS vanilla, nessun bundler. three.js solo dal pacchetto vendorizzato tramite l'import map (`import * as THREE from 'three'`), come `assets/magazzino/nastro3d.js`. Le scene seguono il modello di `magazzino3d.js`: `WebGLRenderer` con `setPixelRatio(min(devicePixelRatio, 1.5))`, ciclo con `requestAnimationFrame` che si ferma quando la scena è fuori vista (`IntersectionObserver`) o la scheda è nascosta, e una funzione `distruggi()` che chiama `renderer.dispose()` e libera geometrie e texture.
- Non modificare a mano `fuori-orario/index.html`, `magazzino/index.html` e `en/**`: si modificano `scripts/pagine/corpi/fuori-orario.html`, `scripts/pagine/corpi/magazzino.html`, l'elenco `PAGES` in `scripts/genera_pagine.py`, e si rigenera. Le pagine generate (italiane, `en/`, `sitemap.xml`) vanno committate.
- Ogni testo nuovo ha una chiave `data-i18n` e la sua traduzione in `assets/nero/i18n-en.js`.
- Nei testi l'utente si presenta come "oakvx". Tono cinico ma simpatico, ironia solo su di sé; etichette, menu e metadati restano asciutti, senza battute.
- Vietati: Steam, nomi di familiari o del loro lavoro, marchi di auto veri.
- Con `prefers-reduced-motion`, o con il comando "Ferma animazioni" (classe `calm` su `<html>`), niente rotazione, niente inclinazione, niente apertura animata: la scena si disegna una volta sola, ferma. Senza WebGL (stessa verifica di `webgl()` in `assets/muro/home.js`) non si crea nessuna scena e resta la versione piatta in CSS.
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
2. Rete assente, risposta non valida, CORS o CSP che bloccano la richiesta, e copertina Last.fm che non si carica come texture (CORS): il disco gira lo stesso con l'etichetta rossa, mostra il ripiego (o niente testo), nessun errore ripetuto in console. Test nel task 1; controllo CSP e texture nel task 2.
3. Modalità calma e assenza di WebGL (o contesto WebGL perso): niente rotazione né inclinazione, ventaglio già aperto, versione piatta leggibile, nessuna scena che resta viva in background. Test delle pose nei task 1 e 3; controllo nel task 6.
4. Touch e tastiera, dove non c'è hover: i `<button>` del DOM restano gli elementi accessibili (tap, Tab, frecce, Invio); la scena mostra il focus sollevando la carta. Il disco apre il pannello con un `<button>`. Test nel task 4.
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
  - `poseDisco(stato: { sopra: boolean, calma: boolean }): { inclina: number, braccio: number }`, angoli in radianti: a riposo `{ inclina: 0.95, braccio: 0.1 }`; con `sopra` `{ inclina: 0.5, braccio: 0.42 }`; con `calma` sempre la posa a riposo, anche con `sopra`.
- `ascolti.json`: stessa forma di `leggiAscolti`, `{"inAscolto": false, "brani": []}`.

- [ ] **Step 1: Scrivi i test che falliscono** in `test/sito/magazzino-disco.test.mjs`, caricando lo script con `carica('assets/magazzino/disco.js')` come in `test/sito/magazzino-corsia.test.mjs`. Verifica:
  - `urlLastfm('u','k')` contiene `method=user.getrecenttracks`, `user=u`, `api_key=k`, `format=json`, `limit=6`; con `limite` 3 contiene `limit=3`; il nome utente con spazi o `&` viene codificato.
  - `leggiAscolti` su una risposta con tre brani, il primo con `@attr.nowplaying: "true"` e senza `date`: `inAscolto === true`, tre brani, `brani[0].ts === null`, `brani[1].ts` uguale a `Number(date.uts)`, `artista` letto da `artist['#text']`, `copertina` presa dall'immagine di taglia `large` (o `null` se il testo è vuoto).
  - Risposta con un solo `track` come oggetto (non array): `brani.length === 1`.
  - Risposta con `track: []`, risposta `{}`, `null` e `{ error: 6 }`: `{ inAscolto: false, brani: [] }`, senza lanciare eccezioni.
  - Nessun brano in corso: `inAscolto === false` e `brani[0].ts` è un numero.
  - `poseDisco({sopra:false, calma:false})` → `{inclina:0.95, braccio:0.1}`; `({sopra:true, calma:false})` → `{inclina:0.5, braccio:0.42}`; `({sopra:true, calma:true})` → la posa a riposo.
  - `quandoFa(1000, 1030, 'it') === 'adesso'`; `(1000, 1000 + 5*60, 'it') === '5 min fa'`; `(1000, 1000 + 3*3600, 'it') === '3 h fa'`; `(1000, 1000 + 2*86400, 'it') === '2 g fa'`; `'en'`: `'just now'`, `'5 min ago'`, `'3 h ago'`, `'2 d ago'`.

- [ ] **Step 2: Esegui il test e verifica che fallisca**
  Esegui: `node --test test/sito/magazzino-disco.test.mjs`
  Atteso: FAIL, `disco.js` non esiste.

- [ ] **Step 3: Implementa** le quattro funzioni in `assets/magazzino/disco.js`, esposte su `window.OAKVX.disco` (creare `window.OAKVX` se manca). `leggiAscolti` normalizza `track` con `[].concat(...)` e ignora i brani senza titolo. Crea `assets/magazzino/ascolti.json` con il contenuto indicato sopra.

- [ ] **Step 4: Esegui il test e verifica che passi**
  Esegui: `node --test test/sito/magazzino-disco.test.mjs`
  Atteso: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add assets/magazzino/disco.js assets/magazzino/ascolti.json test/sito/magazzino-disco.test.mjs
  git commit -m "Magazzino: lettura degli ascolti da Last.fm"
  ```

---

### Task 2: Il disco 3D nel Magazzino

**Files:**
- Modify: `assets/magazzino/disco.js` (aggiunge `avvia(radice: HTMLElement): void`, chiamata al `DOMContentLoaded`)
- Create: `assets/magazzino/disco3d.js` (modulo ES con la scena three.js), `assets/magazzino/disco.css` (posizione, pannello e versione piatta di ripiego)
- Modify: `scripts/pagine/corpi/magazzino.html` (markup del disco), `scripts/genera_pagine.py` (riga `magazzino/index.html` in `PAGES`: aggiungere `magazzino/disco.css`, `magazzino/disco.js` e, per ultimo, `module:magazzino/disco3d.js`), `assets/nero/i18n-en.js` (chiavi `disco.*`)
- Regenerate: `magazzino/index.html`, `en/magazzino/index.html`, `sitemap.xml` se cambia
- Test: `test/sito/magazzino-disco.test.mjs` (aggiunge test sul markup, come `test/sito/magazzino-pagina.test.mjs`)

**Interfaces:**
- Consumes: `urlLastfm`, `leggiAscolti`, `quandoFa`, `poseDisco` dal task 1.
- Markup (attributi usati da test, CSS e scena): un `<aside class="disco" data-disco data-lastfm-user="" data-lastfm-key="" data-ripiego="../assets/magazzino/ascolti.json" aria-label>` con dentro: `<button class="disco__piatto" data-disco-apri aria-expanded="false" aria-controls="disco-pannello">`, dentro al pulsante `<div class="disco__tela" data-disco-tela>` (qui la scena mette il `<canvas>`) e `<div class="disco__vinile">` (versione piatta con `<img class="disco__copertina" alt="">` e `<span class="disco__braccio">`); poi un `<div class="disco__pannello" id="disco-pannello" hidden>` con `<p data-disco-titolo>`, `<p data-disco-artista>`, `<p data-disco-quando>`, `<ol data-disco-lista>`, un `<button data-disco-ferma>` e un `<a href="wrapped/">`.
- Evento: `disco.js` lancia su `radice` un `CustomEvent('oakvx:disco', { detail: { copertina: string | null, inAscolto: boolean } })` a ogni aggiornamento dei dati. `disco3d.js` lo ascolta (e ne legge il valore iniziale da `radice.dataset.copertina` se è arrivato prima), e quando la scena è pronta mette `data-3d` su `radice`: da quel momento il CSS nasconde `.disco__vinile`.

- [ ] **Step 1: Scrivi il test sul markup che fallisce.** Per `magazzino/index.html` e `en/magazzino/index.html`: contiene `data-disco`, `data-disco-apri`, `data-disco-tela`, `aria-controls="disco-pannello"`, `magazzino/disco.js`, `magazzino/disco.css`, `data-ripiego=`, e `<script type="module" src="../assets/magazzino/disco3d.js"` (`../../assets/...` per la pagina inglese, segui il percorso che genera lo script); il `<button>` ha `aria-expanded="false"`; il pannello ha `hidden`; la pagina inglese non contiene testo italiano del disco (chiavi tradotte).

- [ ] **Step 2: Esegui il test e verifica che fallisca**
  Esegui: `node --test test/sito/magazzino-disco.test.mjs`
  Atteso: FAIL sul markup.

- [ ] **Step 3: Aggiungi il markup** al corpo `scripts/pagine/corpi/magazzino.html`, fuori dalle schede, dentro `<main>`. Testi asciutti con `data-i18n` (`disco.aria` per il nome dell'area, `disco.playing` "In ascolto adesso", `disco.last` "Ultimo ascolto", `disco.prev` "Prima di questo", `disco.wrapped` "Wrapped, il tuo anno in musica", `disco.stop` "Ferma il disco"). Traduzioni in `i18n-en.js`.

- [ ] **Step 4: Scrivi `disco.css`.**
  - Posizione: `position: fixed; left: clamp(.75rem, 2vw, 1.5rem); bottom: clamp(.75rem, 2vw, 1.5rem); z-index: 2800` (sotto il `2900` della barra in basso).
  - `.disco__piatto`: quadrato di lato `clamp(6rem, 13vw, 9rem)`, senza bordo né sfondo, `cursor: pointer`, focus visibile con l'anello cremisi del sito.
  - Versione piatta di ripiego (visibile finché `data-3d` non c'è): `.disco__vinile` tondo con solchi `repeating-radial-gradient` nero/`#1a1a1a`, etichetta `--cremisi`, copertina ritagliata a cerchio, rotazione `@keyframes gira` a 6 s lineare, braccio come barra ruotata; `html.calm .disco__vinile, .disco--fermo .disco__vinile { animation: none }`.
  - Pannello: sopra al disco, larghezza `min(22rem, calc(100vw - 1.5rem))`, sfondo `--superficie`, bordo `--linea-forte`, lista degli ultimi brani.

- [ ] **Step 5: Scrivi la scena in `disco3d.js`** (`import * as THREE from 'three';`, un solo `export` non richiesto: il modulo si avvia da solo se trova `[data-disco]` e `webgl()` è vero e non c'è `html.calm`):
  - Scena: `PerspectiveCamera` (fov 28°), canvas trasparente (`alpha: true`) nel `[data-disco-tela]`, dimensione letta dal contenitore con `ResizeObserver`.
  - Vinile: `CylinderGeometry(1, 1, 0.045, 96)` in un gruppo `disco`; faccia superiore con `CanvasTexture` disegnata a 1024 px (solchi concentrici a bassa opacità, anello liscio, etichetta cremisi al centro con la copertina ritagliata a cerchio se c'è); materiale `MeshStandardMaterial` con `roughness: .38`, `metalness: .25`; foro centrale come cilindretto chiaro. Luci: `AmbientLight` bassa e una `DirectionalLight` che gira lenta per il riflesso sui solchi.
  - Braccio: gruppo con un cilindro sottile e una testina, imperniato fuori dal bordo; la sua rotazione Z usa `poseDisco(...).braccio`.
  - Posa e moto: `disco.rotation.x` verso `poseDisco(...).inclina` con interpolazione esponenziale (`1 - Math.exp(-dt * 6)`); rotazione propria `1.05 rad/s` (circa 6 s a giro) solo se non `disco--fermo`; piccola inclinazione extra verso il puntatore quando il mouse è sul pulsante (max 0.12 rad).
  - Copertina: al `oakvx:disco` carica `detail.copertina` con `THREE.TextureLoader` e `crossOrigin = 'anonymous'`; se il caricamento fallisce (CORS) lascia l'etichetta cremisi, senza errori in console oltre al primo.
  - Ciclo: `requestAnimationFrame` che si ferma con `IntersectionObserver`/`document.hidden` e riparte al ritorno; `devicePixelRatio` limitato a 1.5; `webglcontextlost` → rimuove il canvas e toglie `data-3d` (torna la versione piatta); `distruggi()` chiama `renderer.dispose()`, libera geometrie e texture e disconnette gli observer.
  - Quando `html.calm` diventa vero a pagina aperta (ascolta il cambio di classe con un `MutationObserver` su `<html>`): una sola resa ferma nella posa a riposo e ciclo spento.

- [ ] **Step 6: Implementa `avvia(radice)` in `disco.js`.** Legge `data-lastfm-user`/`data-lastfm-key`; se entrambi presenti prova `fetch(urlLastfm(...))` con timeout di 6 s; in caso di errore, risposta non `ok` o `leggiAscolti(...).brani.length === 0` usa `fetch(radice.dataset.ripiego)`; se anche questo fallisce non mostra testo e il disco continua a girare. Aggiorna `data-disco-titolo/artista/quando`, la copertina e la lista; lancia `oakvx:disco` e scrive `radice.dataset.copertina`. `aria-expanded` e `hidden` del pannello seguono il pulsante; Esc chiude il pannello e restituisce il focus al pulsante. Rilegge Last.fm ogni 60 s solo se la scheda è visibile. Il pulsante `data-disco-ferma` aggiunge/toglie `disco--fermo` su `radice` e ricorda la scelta in `localStorage` (`oakvx-disco`).

- [ ] **Step 7: Controlla la CSP.** Esegui `grep -n "Content-Security-Policy" scripts/pagine/*.html scripts/pagine/corpi/magazzino.html scripts/genera_pagine.py`. Se esiste una `connect-src` o `img-src` ristretta, aggiungi `https://ws.audioscrobbler.com` e `https://lastfm.freetls.fastly.net`; se non esiste, non fare nulla.

- [ ] **Step 8: Rigenera ed esegui i controlli**
  Esegui: `python3 scripts/genera_pagine.py && python3 scripts/build_static.py && node --test 'test/sito/*.test.mjs' && python3 scripts/check_site.py`
  Atteso: tutto verde, e `git status` mostra solo i file elencati più le pagine generate.

- [ ] **Step 9: Commit**
  ```bash
  git add assets/magazzino scripts assets/nero/i18n-en.js magazzino en sitemap.xml test/sito/magazzino-disco.test.mjs
  git commit -m "Magazzino: disco 3D che gira in basso a sinistra con l'ultimo ascolto"
  ```

---

### Task 3: Geometria del ventaglio (funzioni pure)

**Files:**
- Create: `assets/nero/ventaglio.js`
- Test: `test/sito/ventaglio.test.mjs`

**Interfaces:**
- Produces, in `window.OAKVX.ventaglio` (script classico, come `corsia.js`):
  - `angoli(n: number, passo: number): number[]`: `n` angoli in gradi, simmetrici attorno a 0, passo costante; `n = 0` → `[]`; `n = 1` → `[0]`.
  - `inclinazione(x: number, y: number, rect: { left: number, top: number, width: number, height: number }, max: number): { rx: number, ry: number }`: puntatore al centro → `{ rx: 0, ry: 0 }`; bordo destro → `ry = max`; bordo alto → `rx = max`; fuori dal rettangolo, il valore viene limitato a `±max`; larghezza o altezza 0 → `{ rx: 0, ry: 0 }`.
  - `posaCarta(i: number, n: number, scelta: number, apertura: number, opz?: { passo?: number, raggio?: number, alzata?: number }): { angolo: number, su: number, z: number }`: `angolo` in gradi è `angoli(n, passo)[i] * apertura` (con `apertura` da 0 a 1); `su` è `alzata` (predefinita 0.28, in unità di scena) per la carta `scelta` moltiplicata per `apertura`, altrimenti 0; `z` cresce con `i` di 0.02 a carta e aggiunge 0.3 alla carta scelta (la scelta sta davanti a tutte). `passo` predefinito 14, `raggio` predefinito 3.2 (serve solo alla scena).
  - `avvia(radice: HTMLElement): void`, chiamata al `DOMContentLoaded` per ogni `[data-ventaglio]`: imposta `--a` (gradi, da `angoli(n, passo)`, passo 14 o 9 sotto gli 820 px) su ogni `[data-gioco]`; sceglie la carta centrale; al click di un `[data-gioco]` mette `aria-pressed="true"` solo su quello e il testo della sua nota in `[data-ventaglio-nota]` (vuoto se la carta non ha nota, mai "undefined"); lancia su `radice` `CustomEvent('oakvx:gioco', { detail: { indice: number } })`. È l'unico punto che decide la selezione, con o senza scena 3D.

- [ ] **Step 1: Scrivi i test che falliscono** in `test/sito/ventaglio.test.mjs` (con `carica('assets/nero/ventaglio.js')`):
  - `angoli(5, 14)` uguale a `[-28, -14, 0, 14, 28]`; `angoli(4, 10)` uguale a `[-15, -5, 5, 15]`; `angoli(1, 14)` → `[0]`; `angoli(0, 14)` → `[]`.
  - `inclinazione(50, 50, {left:0, top:0, width:100, height:100}, 8)` → `{rx:0, ry:0}`; `(100, 50, …)` → `ry === 8`; `(0, 50, …)` → `ry === -8`; `(50, 0, …)` → `rx === 8`; `(50, 100, …)` → `rx === -8`; `(500, 50, …)` → `ry === 8`; `rect` con larghezza 0 → `{rx:0, ry:0}` senza `NaN`.
  - `posaCarta(0, 5, 2, 1).angolo === -28`; `posaCarta(2, 5, 2, 1)` ha `su === 0.28`; `posaCarta(3, 5, 2, 1).su === 0`; `posaCarta(2, 5, 2, 1).z` maggiore di `posaCarta(4, 5, 2, 1).z`; con `apertura` 0 tutti gli `angolo` valgono 0 e `su` 0; con `apertura` 0.5 `posaCarta(0, 5, 2, 0.5).angolo === -14`.

- [ ] **Step 2: Esegui il test e verifica che fallisca**
  Esegui: `node --test test/sito/ventaglio.test.mjs`
  Atteso: FAIL.

- [ ] **Step 3b: Aggiungi i test di `avvia`** con `dom-finto.mjs`: cinque `[data-gioco]` e una nota; dopo `avvia(radice)` ogni carta ha `--a` uguale a `angoli(5, 14)[i]`; il click sulla carta 3 imposta `aria-pressed="true"` solo su di lei, scrive la sua nota e lancia `oakvx:gioco` con `indice: 3`; una carta senza nota svuota la nota; la carta iniziale è la centrale.

- [ ] **Step 3c: Implementa `angoli`, `inclinazione`, `posaCarta` e `avvia`** in `assets/nero/ventaglio.js`, in una IIFE che espone `window.OAKVX.ventaglio`. Solo `avvia` tocca il DOM.

- [ ] **Step 4: Esegui il test e verifica che passi**
  Esegui: `node --test test/sito/ventaglio.test.mjs`
  Atteso: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add assets/nero/ventaglio.js test/sito/ventaglio.test.mjs
  git commit -m "Fuori orario: geometria del ventaglio"
  ```

---

### Task 4: Il ventaglio 3D dei giochi in Fuori orario

**Files:**
- Create: `assets/nero/ventaglio3d.js` (modulo ES con la scena three.js)
- Modify: `scripts/pagine/corpi/fuori-orario.html` (sezione "Giochi del cuore"), `assets/nero/nero.css` (regole `.giochi`/`.gioco` alle righe ~1778-1787 e `.pagina.orizzontale .giochi` alle righe ~1230-1241), `scripts/genera_pagine.py` (riga `fuori-orario/index.html`: aggiungere `nero/ventaglio.js` e, dopo, `module:nero/ventaglio3d.js` agli extra), `assets/nero/i18n-en.js` (`fo.g4`, `fo.g5` e alt delle copertine solo se esistono)
- Regenerate: `fuori-orario/index.html`, `en/fuori-orario/index.html`
- Test: `test/sito/ventaglio.test.mjs` (markup)

**Interfaces:**
- Consumes: `angoli`, `inclinazione`, `posaCarta` dal task 3 (da `window.OAKVX.ventaglio`; lo script classico si carica prima del modulo, nell'ordine dell'elenco extra).
- Markup: `<div class="giochi ventaglio" data-ventaglio>` con un `<button class="gioco" type="button" aria-pressed="false" data-gioco data-titolo="…" data-copertina="percorso o vuoto">` per carta (dentro `<span class="t-meta">0N</span>`, `<span class="gioco__copertina">` con `<img>` o la copertina tipografica, `<h3>`), un `<div class="ventaglio__tela" data-ventaglio-tela>` per il canvas e un `<p class="ventaglio__nota" data-ventaglio-nota aria-live="polite">` con la nota della carta scelta. La carta scelta ha `aria-pressed="true"`.
- La scena non crea elementi interattivi nuovi: i `<button>` restano gli unici elementi accessibili. Quando la scena è pronta mette `data-3d` su `[data-ventaglio]`: da quel momento il CSS nasconde le copertine dei `<button>` in modo accessibile (visually-hidden, non `display: none`) e il canvas le disegna.

- [ ] **Step 1: Scrivi il test sul markup che fallisce.** `fuori-orario/index.html` ed `en/fuori-orario/index.html` contengono `data-ventaglio`, `data-ventaglio-tela`, `data-ventaglio-nota`, cinque `data-gioco` (con `Fran Bow` e `Sally Face`), `nero/ventaglio.js` e `type="module"` verso `nero/ventaglio3d.js`, e ogni `data-gioco` è un `<button`; non c'è più nessun `<article class="gioco"`.

- [ ] **Step 2: Esegui il test e verifica che fallisca**
  Esegui: `node --test test/sito/ventaglio.test.mjs`
  Atteso: FAIL.

- [ ] **Step 3: Riscrivi la sezione nel corpo `fuori-orario.html`** con i cinque giochi: Rayman Legends, Yo-kai Watch 2, Just Dance 2017 (copertine e note già presenti, stesse chiavi `fo.g1`-`fo.g3` e `fo.g1alt`-`fo.g3alt`), poi Fran Bow e Sally Face. Titolo di sezione e `fo.gamesTitle` aggiornati dal numero "Tre giochi" a un titolo che regga cinque, in tono asciutto e ironico su di sé (tradotto). Le note di Fran Bow e Sally Face non vengono scritte da te: restano assenti finché oakvx non le fornisce. Se le copertine non esistono in `assets/fuori-orario/`, `data-copertina` resta vuoto e la carta usa la copertina tipografica.

- [ ] **Step 4: Scrivi la scena in `ventaglio3d.js`** (`import * as THREE from 'three';`; si avvia da sola se trova `[data-ventaglio]`, `webgl()` è vero e non c'è `html.calm`; altrimenti non fa niente e resta il layout piatto del CSS):
  - Carte: ogni carta è un gruppo con perno in basso, a distanza `raggio` sotto la carta, così ruotare il gruppo attorno a Z apre l'arco; la carta è un piano a spigoli arrotondati (`ShapeGeometry`) con `CanvasTexture` a 512×720 px disegnata come nel bozzetto "Ventaglio A": sfondo (cremisi scuro `#B3132A`, osso `#E8E6E1`, grafite `#292929`, nero `#0c0c0c`, in rotazione), numero in mono, copertina (immagine, o riquadro tipografico), titolo in Archivo 900. I font si attendono con `document.fonts.load` prima di disegnare, come in `magazzino3d.js`.
  - Posa: ogni frame applica `posaCarta(i, n, scelta, apertura)`; `apertura` va da 0 a 1 in 0,9 s con `easeOutExpo` quando `[data-ventaglio]` entra in vista al 40% (`IntersectionObserver`), poi resta 1.
  - Profondità e luce: `PerspectiveCamera` fov 32°; ogni carta ha un'ombra a macchia (piano scuro sfumato sotto) e la scelta un riflesso: piano con `radial-gradient` additivo (`blending: THREE.AdditiveBlending`) che segue il puntatore sulla carta.
  - Interazione: `Raycaster` sul canvas per capire quale carta sta sotto il mouse; `pointermove` del mouse (non del tocco) e click chiamano `.click()` sul `<button>` corrispondente (la selezione e la nota le gestisce `avvia` del task 3); la scena ascolta `oakvx:gioco` per sapere quale carta è la scelta. Sulla carta scelta, `inclinazione(x, y, rect, 8)` (gradi) orienta `rotation.x/y` con interpolazione esponenziale. Frecce sinistra/destra spostano la scelta e il focus sul `<button>` vicino; lo stato `:focus-visible` dei `<button>` solleva la carta come l'hover.
  - Ciclo e pulizia: come `disco3d.js` (si ferma fuori vista o con la scheda nascosta, `devicePixelRatio` limitato a 1.5, `ResizeObserver`, `webglcontextlost` → toglie il canvas e `data-3d`, `distruggi()` libera tutto). Quando `html.calm` diventa vero a pagina aperta: una resa ferma con `apertura` 1 e ciclo spento.

- [ ] **Step 5: CSS.** Contenitore del ventaglio alto `clamp(20rem, 62vh, 34rem)`, canvas che riempie `[data-ventaglio-tela]`. Versione piatta (visibile se non c'è `data-3d`): le cinque carte come `<button>` in arco con `rotate(var(--a))`, con `--a` già impostato da `avvia` del task 3, nessun movimento in `html.calm`. Nel nastro orizzontale (`.pagina.orizzontale .giochi`): il ventaglio sta a destra della testa di sezione, larghezza `min(56vw, 52rem)`. Sotto gli 820 px: il ventaglio resta, più piccolo (passo 9°), con la nota sotto.

- [ ] **Step 6: Rigenera ed esegui i controlli**
  Esegui: `python3 scripts/genera_pagine.py && python3 scripts/build_static.py && node --test 'test/sito/*.test.mjs' && python3 scripts/check_site.py && python3 scripts/controlla_testi.py`
  Atteso: tutto verde.

- [ ] **Step 7: Commit**
  ```bash
  git add assets/nero scripts fuori-orario en test/sito/ventaglio.test.mjs
  git commit -m "Fuori orario: giochi del cuore a ventaglio in three.js, cinque carte"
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
  - in modalità calma niente gira né si inclina, e il ciclo di resa è spento (nessun `requestAnimationFrame` attivo);
  - con WebGL disattivato (`--disable-gpu --use-gl=disabled` o `chromium.launch({ args: ['--disable-webgl'] })`) si vedono le versioni piatte, complete e leggibili;
  - con la scheda in secondo piano o la scena fuori vista la CPU/GPU non lavora (controlla con `performance` o contando i frame renderizzati in 2 secondi);
  - a rete bloccata (intercetta `ws.audioscrobbler.com` con `route.abort()`) il disco gira e non compaiono errori ripetuti in console.

- [ ] **Step 3: Esegui tutta la verifica della CI** in locale
  Esegui: `node --test 'test/sito/*.test.mjs' && node --test 'gioco/test/unit/*.test.mjs' && python3 scripts/genera_pagine.py && python3 scripts/build_static.py && python3 scripts/check_site.py && python3 scripts/controlla_testi.py && test -z "$(git status --porcelain -- en sitemap.xml)"`
  Atteso: tutto verde, nessuna differenza nei file generati.

- [ ] **Step 4: Spingi e aggiorna la PR** #49 (bozza): `git push`, poi aggiorna la descrizione con l'elenco delle schermate controllate. Niente firme di Claude. Chiedi a oakvx utente e chiave Last.fm, le due note e le due copertine, se non sono ancora arrivati.
