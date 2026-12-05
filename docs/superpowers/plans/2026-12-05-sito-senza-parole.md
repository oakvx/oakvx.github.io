# Un sito che lascia senza parole. Piano di realizzazione (tutte le pagine)

> **Per chi esegue:** SOTTO-SKILL OBBLIGATORIA: usa superpowers:subagent-driven-development (consigliato) o superpowers:executing-plans, un task alla volta. I passi usano caselle (`- [ ]`). Prima di ogni ondata rileggi i vincoli globali.

**Obiettivo:** ogni pagina del sito ha un momento forte, in CSS, canvas o three.js, legato a quello che racconta; l'interfaccia ha un tratto a matita vero; i pezzi 3D hanno un contorno a inchiostro comune.

**Architettura:** tre strati. (1) Fondamenta condivise in `assets/nero/`: `calcoli.js` (funzioni pure), `scena.js` (modulo three.js: ciclo, calma, ripiego), `matita.js` (tratto a matita), `scia.js` e `menu-destro.js`. (2) Pezzi di pagina: uno script per pagina, con funzioni pure in uno script classico testato in node e, dove serve, una scena in un modulo ES. (3) Verifica: contatore di fotogrammi e controlli nel browser. Come in tutto il sito, il DOM resta la fonte di verità e la scena lo disegna; senza WebGL, con movimento ridotto o con "Ferma animazioni" resta una versione piatta.

**Stack:** HTML/CSS/JS vanilla, three.js vendorizzato (`gioco/vendor/three/`, import map `three` già in ogni pagina), Canvas 2D, SVG, Node 22 (`node --test`), Python 3, Playwright preinstallato.

**Progetto:** `docs/superpowers/specs/2026-12-05-sito-senza-parole-design.md`. Ondata 1 di Fuori orario e Magazzino: `docs/superpowers/plans/2026-12-05-fuori-orario-personale.md` (stesso lavoro già pianificato: leggilo, non lo duplico qui; vedi "Ondata 1").

## Vincoli globali

- Solo vanilla. three.js solo dal pacchetto vendorizzato via import map (`import * as THREE from 'three'`). Nessuna libreria nuova, nemmeno di fisica.
- Non modificare a mano le pagine generate (`*/index.html`, `index.html`, `404.html`, `en/**`, `sitemap.xml`): si modificano `scripts/pagine/corpi/<pagina>.html`, `scripts/pagine/testata.html`, `scripts/genera_pagine.py` (elenco `PAGES`, colonna degli extra: `module:percorso` per i moduli, `.css` per gli stili, altro per gli script classici; l'ordine conta) e si rigenera. Le pagine generate si committano.
- Ogni testo nuovo ha `data-i18n` e traduzione in `assets/nero/i18n-en.js`.
- Tono: cinico ma simpatico, ironia solo su di sé; etichette, menu e metadati asciutti, senza battute. Nei testi l'utente è "oakvx". `python3 scripts/controlla_testi.py` deve restare verde.
- Vietati: Steam, nomi di familiari o del loro lavoro, marchi di auto veri, e frasi sulla zona o sul lavoro che non siano già nel sito.
- Calma: con `prefers-reduced-motion` o con "Ferma animazioni" (classe `calm` su `<html>`) niente movimento continuo; le scene si disegnano una sola volta e ferme. Senza WebGL si usa la versione piatta.
- Prestazioni: al massimo una scena WebGL viva per pagina (il Magazzino ha la sua più il disco, vedi il piano dell'ondata 1), `devicePixelRatio` limitato a 1.5, ciclo fermo fuori vista e con la scheda nascosta, `distruggi()` che libera tutto.
- Accessibilità: i disegni sono `aria-hidden`, il testo resta DOM e resta leggibile (contrasto 4,5:1 per il testo piccolo, anche per la scrittura a matita); nessun testo viene mai oscurato da effetti; ogni comando nuovo è un `<button>` o un `<a>` raggiungibile da tastiera.
- Commit: autore e committer `oakvx <oakvx7@gmail.com>` (`git config user.name oakvx; git config user.email oakvx7@gmail.com`), nessuna riga `Co-Authored-By` né `Claude-Session`, niente branch `claude/`. Branch: `oakvx/zealous-galileo-y8cd87`, PR #49 (bozza), senza firme di Claude.

**Ciclo standard (CS)**, valido per ogni task che lo cita:
1. Scrivi i test indicati nel task in `test/sito/<nome>.test.mjs` (script classici con `carica('assets/...')` da `test/sito/carica.mjs`; DOM con `test/sito/dom-finto.mjs`).
2. Esegui `node --test test/sito/<nome>.test.mjs`: deve fallire.
3. Implementa quanto descritto.
4. Esegui `node --test test/sito/<nome>.test.mjs`: deve passare.
5. Rigenera e controlla tutto: `python3 scripts/genera_pagine.py && python3 scripts/build_static.py && node --test 'test/sito/*.test.mjs' && python3 scripts/check_site.py && python3 scripts/controlla_testi.py`: tutto verde.
6. Commit con il messaggio indicato, includendo le pagine generate.

## Cosa serve da oakvx (non blocca, ma sblocca)

- Ondata 1: utente e chiave API Last.fm; righe di nota e copertine di Fran Bow e Sally Face (dettagli nel piano dell'ondata 1).
- Matita: va bene il carattere a mano Reenie Beanie (licenza SIL OFL) per le annotazioni? Il piano lo prevede, con voce nei Crediti.
- Cursori condivisi (task 3.15): servono la sua approvazione e il testo aggiornato della pagina Privacy.

## Rischi da tenere d'occhio (Review Focus)

1. WebGL assente, contesto perso o modalità calma: ogni scena si ferma, si disegna una volta o lascia la versione piatta; nessun ciclo vivo in background. Test: contatore `data-frames` (task F1) e controllo nel browser (task V).
2. Più scene WebGL nello stesso momento (Magazzino con disco, pagine con scena più scia): memoria e batteria su telefono. Regola: una scena per pagina, ciclo fermo fuori vista; controllo a 390 px nel task V.
3. Accessibilità: matita e annotazioni `aria-hidden` ma con testo equivalente nel DOM; il menu col tasto destro non ruba il menu del browser su campi di testo né con Maiusc; torcia e maschere non nascondono mai testo; il pulsante di stop è raggiungibile da tastiera. Test di markup e controlli in V.
4. Ridisegno dopo cambi di dimensione: la matita e le scene devono ridisegnarsi al cambio lingua (IT/EN hanno lunghezze diverse), al caricamento dei font e nel nastro orizzontale della pagina. Test: `percorso` per larghezze diverse; controllo in V a 390, 820 e 1440 px.
5. Deriva dei file generati e del tono: dimenticare di rigenerare (CI rossa su `en/` e `sitemap.xml`), frasi ripetute fra pagine (`controlla_testi.py`), traduzioni mancanti. Il CS controlla tutto a ogni task.

---

## Ondata 0: fondamenta (prima di tutto il resto)

### Task F1: Calcoli puri e scena condivisa

**Files:**
- Create: `assets/nero/calcoli.js` (script classico), `assets/nero/scena.js` (modulo ES), `test/sito/calcoli.test.mjs`
- Modify: `scripts/genera_pagine.py` (aggiungi `<script src="{a}nero/calcoli.js" defer></script>` nell'elenco base, prima di `nero/nero.js`)

**Interfaces:**
- Produces, in `window.OAKVX.calcoli`:
  - `smorza(attuale: number, meta: number, dt: number, k: number): number` = `attuale + (meta - attuale) * (1 - Math.exp(-dt * k))`.
  - `progresso(top: number, altezza: number, vh: number): number`: 0 quando `top >= vh`, 1 quando `top + altezza <= 0`, lineare in mezzo.
  - `rumore(seme: number, t: number): number`: rumore morbido deterministico in [-1, 1] (valori casuali sui numeri interi, interpolazione a coseno).
  - `seme(testo: string): number`: intero senza segno a 32 bit, stabile, diverso per testi diversi.
- Produces, in `assets/nero/scena.js` (ES, `import * as THREE from 'three'`):
  - `export const webgl: () => boolean` (stessa verifica di `webgl()` in `assets/muro/home.js`), `export const calmo: () => boolean` (classe `calm` su `<html>`).
  - `export function creaScena(contenitore: HTMLElement, opz?: { fov?: number, alpha?: boolean }): { THREE, renderer: THREE.WebGLRenderer, scena: THREE.Scene, camera: THREE.PerspectiveCamera, ciclo(fn: (dt: number, t: number) => void): void, ridisegna(): void, distruggi(): void } | null`. Restituisce `null` se `!webgl()`: il chiamante lascia la versione piatta.
  - `export function inchiostro(THREE, colore: string, opz?: { contorno?: string, spessore?: number }): { materiale: THREE.MeshToonMaterial, contorno(mesh: THREE.Mesh): THREE.Mesh }`: `MeshToonMaterial` con una `gradientMap` a 3 toni (`DataTexture`) e un contorno ottenuto con una copia del mesh in `BackSide`, materiale `MeshBasicMaterial` `opz.contorno` (predefinito `#050505`), scalata di `1 + opz.spessore` (predefinito 0.035).

- [ ] **Step 1: Scrivi i test dei calcoli** (`test/sito/calcoli.test.mjs`):
  - `smorza(0, 10, 0, 6) === 0`; `smorza(0, 10, 100, 6)` è circa 10 (differenza minore di 1e-6); `smorza(0, 10, .1, 6) < smorza(0, 10, .2, 6)`.
  - `progresso(900, 300, 900) === 0`; `progresso(-300, 300, 900) === 1`; `progresso(300, 300, 900)` è 0.5 entro 0.01 quando l'elemento di altezza 300 e `vh` 900 è a metà (usa il valore che la tua formula dà e fissalo, ma deve restare in [0, 1] e crescere al diminuire di `top`); valori fuori scala limitati a 0 e 1.
  - `rumore(7, 1.3) === rumore(7, 1.3)`; per `t` da 0 a 20 a passi di 0.37 il valore sta in [-1, 1]; `Math.abs(rumore(7, 2) - rumore(7, 2.001)) < 0.01`; `rumore(7, 2) !== rumore(8, 2)`.
  - `seme('a') === seme('a')`; `seme('a') !== seme('b')`; `seme('')` è un intero senza segno.

- [ ] **Step 2: Esegui il test:** `node --test test/sito/calcoli.test.mjs`. Atteso: FAIL.

- [ ] **Step 3: Implementa `calcoli.js`** (IIFE, espone `window.OAKVX.calcoli`, nessun accesso al DOM) e `scena.js`. In `creaScena`: renderer con `antialias: true`, `alpha` come da opzione, `setPixelRatio(Math.min(devicePixelRatio || 1, 1.5))`; canvas inserito nel contenitore con `aria-hidden="true"`; `ResizeObserver` sul contenitore; `IntersectionObserver` che ferma e riavvia il ciclo; `visibilitychange`; `webglcontextlost` → `distruggi()` e evento `oakvx:scena-persa` sul contenitore; `MutationObserver` sulla classe di `<html>`: quando compare `calm` ferma il ciclo e disegna una volta, quando sparisce riparte. `ciclo(fn)` registra la funzione e avvia `requestAnimationFrame` (con `dt` in secondi, limitato a 0.05); in modalità calma non parte e `ridisegna()` disegna un solo fotogramma. A ogni fotogramma disegnato incrementa `contenitore.dataset.frames` (numero): è il gancio di verifica del task V. `distruggi()` ferma tutto, scollega gli observer, chiama `renderer.dispose()`, libera geometrie, materiali e texture della scena e toglie il canvas.

- [ ] **Step 4: Esegui il test:** `node --test test/sito/calcoli.test.mjs`. Atteso: PASS. Esegui il CS, passo 5.

- [ ] **Step 5: Commit:** «Fondamenta: calcoli puri e scena three.js condivisa».

### Task F2: Il tratto a matita (navbar, sottolineature, annotazioni)

**Files:**
- Create: `assets/nero/matita.js` (script classico, dopo `calcoli.js`), `assets/nero/fonts/ReenieBeanie.woff2` (SIL OFL, autoospitato; aggiungi la licenza accanto, come per `Archivo-OFL.txt`), `test/sito/matita.test.mjs`
- Modify: `scripts/pagine/testata.html` (attributi `data-matita` sugli elementi), `assets/nero/nero.css` (nuova sezione "Matita", e `@font-face` del carattere a mano), `scripts/genera_pagine.py` (elenco base: `nero/matita.js` dopo `nero/calcoli.js`), `scripts/pagine/corpi/crediti.html` e `assets/CREDITS.html` (voce per il carattere), `assets/nero/i18n-en.js` (voce dei crediti)
- Regenerate: tutte le pagine, `en/**`

**Interfaces:**
- Consumes: `window.OAKVX.calcoli.rumore`, `.seme`.
- Produces, in `window.OAKVX.matita`:
  - `percorso(w: number, h: number, opz?: { raggio?: number, seme?: number, passate?: number, tremore?: number }): string[]`: una stringa `d` di path SVG per passata (predefinito 2 passate). Il contorno è un rettangolo arrotondato (raggio predefinito `Math.min(w, h) / 2`, cioè una pillola) disegnato come curva con un piccolo scarto casuale (`tremore` predefinito 1.1 px) tratto da `rumore`; ogni passata parte da un punto diverso e le estremità si incrociano con un'eccedenza di 4-7 px come fa la matita vera. Tutte le coordinate stanno in [-8, w + 8] × [-8, h + 8].
  - `sottolinea(w: number, opz?: { seme?: number, tremore?: number }): string`: una linea leggermente ondulata da 0 a `w` (path `d`).
  - `freccia(da: [number, number], a: [number, number], opz?: { seme?: number }): string`: curva dolce da `da` a `a` con punta fatta di due brevi tratti; il path contiene 3 sottopercorsi (3 volte `M`).
  - `avvia(radice?: ParentNode): void`: per ogni `[data-matita]` (contorno), `[data-matita-sotto]` (sottolineatura), `[data-matita-nota]` con `data-matita-freccia="x1,y1,x2,y2"` (annotazione con freccia), inserisce come primo figlio un `<svg class="matita" aria-hidden="true" focusable="false">` posizionato in modo assoluto con i `<path>` (`fill: none`, `stroke: var(--matita-colore, rgb(232 230 225 / .72))`, `stroke-width: 1.2`, `stroke-linecap: round`, `vector-effect: non-scaling-stroke`). Il seme viene da `data-matita-seme` o da `seme(textContent + indice)`. Ridisegna con `ResizeObserver` (rinvio di 120 ms) e dopo `document.fonts.ready`, quindi anche al cambio lingua.
- Resa: un filtro SVG `#matita-grana` definito una volta nel `<body>` (`feTurbulence` `baseFrequency` 0.8, `numOctaves` 2, `feColorMatrix` che porta l'alfa sopra la soglia 0.55, `feComposite operator="in"`) applicato ai path per dare la grana della grafite. Animazione di disegno con `stroke-dasharray` e `stroke-dashoffset` (0.7 s, curva `var(--entra)`): parte al caricamento per la testata, con 60 ms di ritardo fra un elemento e l'altro, entra in vista (`IntersectionObserver`) per sottolineature e note, e riparte su `:hover` e `:focus-visible` dell'elemento. In `html.calm` il disegno è già completo, senza animazione.
- Dove si applica: nella testata `.testata__marchio`, `.testata__magazzino`, `.lingue` e `.testata__indice` hanno `data-matita` (contorno a pillola); nell'indice `.indice__nome` ha `data-matita-sotto` (si disegna al passaggio); in `.sezione-titolo em` una sottolineatura ondulata disegnata quando entra in vista; due annotazioni scritte a mano con freccia, in Reenie Beanie 1.4rem, colore `--cremisi-testo` (6:1 su nero): una in home vicino al nome che dice che oakvx è anche Gabriele Lucia, una in Chi sono vicino all'inizio. I testi li scrivi tu in tono asciutto, brevi (massimo 8 parole), con traduzione, e li fai notare a oakvx nella PR.

- [ ] **Step 1: Scrivi i test** (`test/sito/matita.test.mjs`, caricando prima `assets/nero/calcoli.js` e poi `assets/nero/matita.js` nello stesso contesto): `percorso(200, 44, { seme: 1 })` restituisce 2 stringhe che iniziano con `M`; stesso seme → stesse stringhe, seme diverso → stringhe diverse; con `passate: 3` ne restituisce 3; tutti i numeri estratti con una espressione regolare stanno in [-8, w + 8] per le x e in [-8, h + 8] per le y (verifica a larghezze 40, 200 e 900); `sottolinea(120, { seme: 2 })` parte da `M` e l'ultima x è circa 120 (entro 4); `freccia([0, 0], [80, 30], { seme: 3 })` contiene esattamente 3 volte `M`; markup: le pagine generate `index.html`, `chi-sono/index.html`, `en/index.html` contengono `data-matita` sul marchio, sul Magazzino, sulle lingue e sull'indice.
- [ ] **Step 2: Esegui il test:** `node --test test/sito/matita.test.mjs`. Atteso: FAIL.
- [ ] **Step 3: Implementa** `matita.js`, la sezione di CSS, il filtro, il carattere e le voci dei crediti.
- [ ] **Step 4: Esegui il test:** deve passare. Poi il CS, passo 5.
- [ ] **Step 5: Commit:** «Interfaccia a matita: contorni, sottolineature, annotazioni».

### Task F3: Scia di luce dietro al cursore

**Files:**
- Create: `assets/nero/scia.js` (script classico), `test/sito/scia.test.mjs`
- Modify: `scripts/genera_pagine.py` (elenco base), `assets/nero/nero.css` (canvas fisso, `pointer-events: none`, `z-index` sotto la testata)

**Interfaces:**
- Produces, in `window.OAKVX.scia`:
  - `punti(storia: Array<{ x: number, y: number, t: number }>, ora: number, durata: number): Array<{ x: number, y: number, a: number }>`: tiene solo i punti non scaduti (`ora - t < durata`), con `a = 1 - (ora - t) / durata`, in ordine di tempo.
  - `avvia(): void`: crea un `<canvas class="scia" aria-hidden="true">` a tutto schermo e disegna con Canvas 2D una striscia cremisi (`rgb(229 36 59)`, opacità massima 0.55, larghezza che si assottiglia da 6 a 0.5 px verso la coda, durata 650 ms) dietro al puntatore; ha un solo ciclo, fermo dopo 1.2 s senza movimento.
- Regole: attiva solo con `(pointer: fine)` e senza `calm`; mai sopra testo (il canvas è dietro al contenuto, non lo copre) e non cambia il cursore esistente (`data-cursore`).

- [ ] **Step 1: Test** (`scia.test.mjs`): con storia di 3 punti ai tempi 0, 400, 800 e `ora` 900, `durata` 650: restituisce 2 punti con `a` uguali a `1 - 500/650` e `1 - 100/650` (entro 1e-9); con storia vuota restituisce `[]`; `a` sta sempre in (0, 1].
- [ ] **Step 2:** `node --test test/sito/scia.test.mjs`: FAIL. **Step 3:** implementa. **Step 4:** PASS e CS, passo 5.
- [ ] **Step 5: Commit:** «Scia di luce dietro al cursore».

### Task F4: Menu col tasto destro

**Files:**
- Create: `assets/nero/menu-destro.js` (script classico), `test/sito/menu-destro.test.mjs`
- Modify: `scripts/genera_pagine.py` (elenco base), `assets/nero/nero.css` (stile del menu), `assets/nero/i18n-en.js` (etichette)

**Interfaces:**
- Produces, in `window.OAKVX.menuDestro`:
  - `posto(x: number, y: number, w: number, h: number, vw: number, vh: number): { x: number, y: number }`: porta il menu dentro la finestra con 8 px di margine (se non entra a destra o in basso lo sposta a sinistra o in alto del punto di clic).
  - `voci(lingua: 'it' | 'en', calmo: boolean): Array<{ id: string, etichetta: string }>`: nell'ordine `copia-email`, `cv`, `magazzino`, `lingua`, `animazioni`; l'etichetta di `lingua` mostra la lingua opposta ("English" o "Italiano"), quella di `animazioni` dice "Ferma animazioni" o "Riavvia animazioni" a seconda di `calmo`.
  - `avvia(): void`.
- Comportamento di `avvia`: sul `contextmenu` del documento, solo con `(pointer: fine)`, mostra un `<div role="menu">` con `<button role="menuitem">`; non interviene se il bersaglio è `input`, `textarea`, `select`, un elemento modificabile o se `shiftKey` è premuto (resta il menu del browser). Frecce su e giù spostano il focus, Invio attiva, Esc e il clic fuori chiudono, chiude anche con scroll e ridimensionamento. Azioni: copia l'email dell'utente (leggila dal markup già presente in contatti o nel colophon, non scriverla nel codice), scarica `assets/cv/gabriele-lucia-cv.pdf`, vai a `magazzino/`, cambia lingua (stesso meccanismo dei `[data-lang-switch]`), ferma o riavvia le animazioni (clic sul `[data-motion-toggle]` esistente).

- [ ] **Step 1: Test** (`menu-destro.test.mjs`): `posto(100, 100, 200, 150, 1000, 800)` → `{ x: 100, y: 100 }`; `posto(900, 100, 200, 150, 1000, 800).x === 700` (spostato a sinistra, 8 px di margine rispettati: `<= 1000 - 200 - 8`); `posto(100, 750, 200, 150, 1000, 800).y <= 800 - 150 - 8`; `voci('it', false).map(v => v.id)` uguale a `['copia-email', 'cv', 'magazzino', 'lingua', 'animazioni']`; `voci('it', false)[3].etichetta === 'English'`, `voci('en', false)[3].etichetta === 'Italiano'`; `voci('it', true)[4].etichetta` contiene "Riavvia".
- [ ] **Step 2:** FAIL. **Step 3:** implementa. **Step 4:** PASS e CS, passo 5.
- [ ] **Step 5: Commit:** «Menu col tasto destro».

---

## Ondata 1: Fuori orario e Magazzino

Esegui i task 1-6 di `docs/superpowers/plans/2026-12-05-fuori-orario-personale.md` (disco 3D nel Magazzino, ventaglio 3D, blocco "Adesso", verifica). Differenze da applicare dopo le fondamenta: le scene del disco e del ventaglio usano `creaScena` e `inchiostro` di `assets/nero/scena.js` (per il Magazzino, `../nero/scena.js` dal modulo in `assets/magazzino/`) al posto della base scritta a mano in quel piano, e i contorni a inchiostro delle carte e del disco usano `inchiostro(...).contorno`. Il resto del piano non cambia.

---

## Ondata 2: i momenti forti (3D e interazione)

### Task 2.1: Home, lo skyline dei commit

**Files:** Create `assets/nero/skyline.js` (modulo ES), `assets/nero/skyline-calcoli.js` (classico), `test/sito/skyline.test.mjs`. Modify `scripts/pagine/corpi/index.html` (sezione del cantiere, riga ~194), `scripts/genera_pagine.py` (riga `index.html`: `nero/skyline-calcoli.js`, poi `module:nero/skyline.js`), `assets/nero/nero.css`.
**Interfaces:** `window.OAKVX.skylineCalcoli.altezze(conteggi: number[], hMax: number): number[]` con `h = hMax * Math.sqrt(c / max)` (0 per `c = 0`, `max` è il massimo dell'array, array vuoto → `[]`).
**Comportamento:** legge i conteggi per giorno dal JSON `#commit-sito-dati` (leggi il formato in `assets/nero/nero.js` righe ~950-990, dove si costruisce il grafico oggi). Scena `creaScena`: una griglia di colonne (7 righe per i giorni della settimana, una colonna per settimana), materiale `inchiostro` (cremisi per i giorni con commit, grafite per gli altri), camera obliqua dall'alto a 35°, le colonne salgono con un ritardo a cascata mentre la sezione entra in vista (`progresso` da `calcoli`); al passaggio del cursore (raycast) la colonna si alza di poco e `[data-commit-stato]` mostra data e numero. Il vecchio grafico a barre resta nel DOM (con `role="img"` e `aria-label`) e si nasconde in modo accessibile quando la scena è pronta (`data-3d`); senza WebGL o in calma resta quello.
**Test:** `altezze([0, 4, 16], 10)` uguale a `[0, 5, 10]`; `altezze([], 10)` uguale a `[]`; `altezze([0, 0], 10)` uguale a `[0, 0]` (nessun `NaN` quando il massimo è 0); markup: `index.html` ed `en/index.html` contengono il modulo `skyline.js`. Poi CS. Commit: «Home: skyline 3D dei commit».

### Task 2.2: Sicurezza, il lucchetto che si chiude

**Files:** Create `assets/nero/lucchetto.js` (modulo), `assets/nero/lucchetto-calcoli.js` (classico), `test/sito/lucchetto.test.mjs`. Modify `scripts/pagine/corpi/sicurezza.html`, `scripts/genera_pagine.py` (riga `sicurezza/index.html`), `assets/nero/nero.css`.
**Interfaces:** `window.OAKVX.lucchettoCalcoli.arco(p: number): number` restituisce l'angolo in radianti dell'arco: 0.9 per `p <= 0`, 0 per `p >= 1`, in mezzo con andamento `smoothstep` decrescente (cioè `0.9 * (1 - p * p * (3 - 2 * p))`).
**Comportamento:** scena `creaScena` fissa a sinistra del testo (sticky), corpo del lucchetto come scatola arrotondata (cremisi, `inchiostro`), arco come mezzo toro (grafite), buco della chiave come cilindro scuro. Il progresso è la porzione di elenco delle scelte già superata (`progresso` su `.sezione`); all'ultima scelta l'arco si chiude con un piccolo rimbalzo. Versione piatta: un lucchetto in SVG con l'arco chiuso, fisso.
**Test:** `arco(0) === 0.9`, `arco(1) === 0`, `arco(-1) === 0.9`, `arco(2) === 0`, `arco(0.5)` è circa 0.45 (entro 1e-9) e `arco` è decrescente su 10 valori in [0, 1]. Markup: `sicurezza/index.html` contiene `lucchetto.js`. Poi CS. Commit: «Sicurezza: lucchetto 3D che si chiude».

### Task 2.3: Spinotto Felice, la macchina nel garage

**Files:** Create `assets/nero/garage.js` (modulo), `assets/nero/garage-calcoli.js` (classico), `test/sito/garage.test.mjs`. Modify `scripts/pagine/corpi/autoofficina.html`, `scripts/genera_pagine.py` (riga `projects/autoofficina/index.html`), `assets/nero/nero.css`.
**Interfaces:** `window.OAKVX.garageCalcoli.fari(acceso: boolean): { intensita: number, emissivo: number }`: spento `{ intensita: 0, emissivo: 0 }`, acceso `{ intensita: 2.2, emissivo: 1.6 }`.
**Comportamento:** leggi come funzionano oggi `[data-interruttore]`, `[data-interruttore-testo]` e `[data-luce]` in `assets/nero/nero.js` e agganciati senza cambiare il loro effetto. Scena: auto low-poly senza nessun marchio (scatola per la carrozzeria, cuneo per l'abitacolo, quattro cilindri per le ruote, due piani emissivi per i fari), cremisi e nero con contorno `inchiostro`, su una pedana che gira a 0.4 rad/s e si inclina verso il cursore (`inclinazione` del task 3 dell'ondata 1, se già presente, altrimenti `smorza`); l'interruttore accende i fari (`fari(...)` per intensità ed emissivo, due `PointLight` davanti) e alza una serranda CSS (`.garage__serranda`, `translateY(-100%)` in 0.9 s) che scopre la scena. Versione piatta: serranda alzata e auto in SVG fissa.
**Test:** `fari(false)` e `fari(true)` con i valori sopra; markup: la pagina contiene `garage.js` e `.garage__serranda`. Poi CS. Commit: «Spinotto Felice: auto 3D e serranda».

### Task 2.4: Stile, il carattere che cambia larghezza e il rosso che compare

**Files:** Create `assets/nero/larghezza.js` (classico), `test/sito/larghezza.test.mjs`. Modify `scripts/pagine/corpi/stile.html`, `scripts/genera_pagine.py` (riga `stile/index.html`), `assets/nero/nero.css`.
**Interfaces:** in `window.OAKVX.larghezza`: `stretch(x: number, vw: number, min: number, max: number): number` (lineare da `min` a sinistra a `max` a destra, limitato); `vicinanza(px: number, py: number, rect: { left: number, top: number, width: number, height: number }, raggio: number): number` (1 al centro del rettangolo, 0 a distanza `raggio` o più, lineare); `avvia(): void`.
**Comportamento:** gli elementi `[data-larghezza]` (i campioni di carattere) cambiano `font-stretch` con la posizione del puntatore (asse reale di Archivo: leggi i limiti da `nero.css`, oggi il sito usa `expanded`/125%), con `smorza` per l'ammorbidimento; gli elementi `[data-rosso]` passano da `--bianco` a `--cremisi-testo` in base a `vicinanza(..., 160)`; su touch, il tocco imposta la larghezza e il rosso. In `calm` valori fissi.
**Test:** `stretch(0, 1000, 62, 125) === 62`, `stretch(1000, 1000, 62, 125) === 125`, `stretch(500, 1000, 62, 125) === 93.5`, valori fuori scala limitati; `vicinanza(50, 50, {left: 0, top: 0, width: 100, height: 100}, 160) === 1`, `vicinanza(1000, 50, …, 160) === 0`. Poi CS. Commit: «Stile: carattere che cambia larghezza, rosso che compare».

### Task 2.5: piko, il pulsante di stop e il passo che aspetta

**Files:** Create `assets/nero/stop.js` (classico), `test/sito/stop.test.mjs`. Modify `scripts/pagine/corpi/piko.html`, `scripts/genera_pagine.py` (riga `projects/piko/index.html`), `assets/nero/nero.css`.
**Interfaces:** in `window.OAKVX.stop`: `passo(stato: { attivo: number, attesa: number | null }, evento: 'scorri' | 'si', totale: number, tuo: number): { attivo: number, attesa: number | null }`: `scorri` avanza `attivo` di 1 fino a `totale - 1`, ma si ferma a `tuo` impostando `attesa: tuo` e non va oltre finché non arriva `si`; `si` con `attesa !== null` porta `attivo` a `tuo + 1` e azzera `attesa`; ogni altro `si` non cambia nulla. `avvia(): void`.
**Comportamento:** i cinque passaggi della pagina si accendono scorrendo (`passo(..., 'scorri', 5, 3)`: il quarto, indice 3, è "tuo" e mostra un pulsante "Dico sì" che sblocca il resto). Un grande pulsante rosso `[data-stop]` ferma davvero tutte le animazioni del sito: stessa azione del `[data-motion-toggle]` esistente (stato ricordato in `localStorage` come già fa `nero.js`), e cambia etichetta in "Riparti".
**Test:** da `{attivo: 0, attesa: null}`, tre `scorri` portano a `{attivo: 3, attesa: 3}`; un quarto `scorri` non cambia lo stato; `si` porta a `{attivo: 4, attesa: null}`; un `scorri` successivo porta a `{attivo: 4, attesa: null}` dopo il limite di `totale - 1 = 4` (non supera 4); `si` senza attesa non cambia. Poi CS. Commit: «piko: stop che ferma il sito e il passo che aspetta».

### Task 2.6: Servizi, quattro animazioni disegnate in CSS

**Files:** Modify `scripts/pagine/corpi/servizi.html`, `assets/nero/nero.css`. Test: `test/sito/servizi.test.mjs` (markup).
**Comportamento:** quattro disegni piccoli, ognuno in `<span class="servizi__segno servizi__segno--NOME" aria-hidden="true">` con solo CSS: `sito` (una finestra del browser i cui blocchi cadono al loro posto, 2.4 s, si ripete ogni 6 s), `software` (un rack con quattro led che lampeggiano a ritmi diversi), `grafica` (tre quadrati che scattano su linee guida tratteggiate), `assistenza` (un pulsante di accensione che si spegne e si riaccende). Contorno nel tratto a matita se il task F2 c'è già (`data-matita`), altrimenti bordo sottile. `html.calm .servizi__segno * { animation: none }`.
**Test:** `servizi/index.html` contiene le quattro classi `servizi__segno--sito`, `--software`, `--grafica`, `--assistenza` e ognuna ha `aria-hidden="true"`; il CSS contiene `html.calm .servizi__segno`. Poi CS. Commit: «Servizi: quattro segni animati in CSS».

---

## Ondata 3: il resto delle pagine

Per ogni task: CS, un test di markup sulle pagine italiana e inglese generate, il test delle funzioni pure indicate, versione piatta e calma come da vincoli.

### Task 3.1: Chi sono, la linea dalla Sicilia a Sassuolo
**Files:** `assets/nero/rotta.js` (classico), `test/sito/rotta.test.mjs`, `scripts/pagine/corpi/chi-sono.html`, riga `chi-sono/index.html` di `PAGES`, `assets/nero/nero.css`.
**Comportamento:** un SVG con la sagoma dell'Italia stilizzata (pochi tratti) e una linea a matita (`freccia`/`sottolinea` di F2 o un path dedicato) che si disegna con lo scroll dei sei capitoli, da un punto in Sicilia a un punto vicino a Sassuolo; solo nomi di luoghi, mai persone o aziende. Il disegno avanza con `progresso` e `stroke-dashoffset`. **Funzione pura:** `rotta.tratto(p: number, lunghezza: number): number` = `lunghezza * (1 - clamp(p, 0, 1))` (il valore di `stroke-dashoffset`).
**Test:** `tratto(0, 500) === 500`, `tratto(1, 500) === 0`, `tratto(.5, 500) === 250`, `tratto(2, 500) === 0`. Commit: «Chi sono: rotta Sicilia-Sassuolo».

### Task 3.2: Lavori, l'anteprima inclinata
**Files:** `assets/nero/anteprima.js` (classico), `test/sito/anteprima.test.mjs`, `scripts/pagine/corpi/lavori.html`, riga `lavori/index.html`, `assets/nero/nero.css`.
**Comportamento:** sopra una riga dell'elenco compare una scheda con l'immagine del progetto (immagini già in `assets/work/`), che segue il cursore con ritardo e si inclina con `inclinazione` (in `window.OAKVX.ventaglio` dell'ondata 1; se manca, copia la stessa formula in un punto solo e riusala). Solo con `(hover: hover)` e senza `calm`. **Funzione pura:** `anteprima.posto(x: number, y: number, w: number, h: number, vw: number, vh: number): { x: number, y: number }` tiene la scheda dentro la finestra con 16 px di margine.
**Test:** `posto(10, 10, 300, 200, 1000, 800)` → `{ x: 16, y: 16 }`; `posto(990, 790, 300, 200, 1000, 800)` → `{ x: 684, y: 584 }`. Commit: «Lavori: anteprima inclinata».

### Task 3.3: yag, i pacchetti al cancello
**Files:** `assets/nero/pacchetti.js` (classico), `test/sito/pacchetti.test.mjs`, `scripts/pagine/corpi/yag.html`, riga `projects/yag/index.html`, `assets/nero/nero.css`.
**Comportamento:** un canvas 2D con punti (pacchetti) che attraversano un cancello disegnato; uno ogni quattro viene respinto e diventa rosso con un piccolo rimbalzo. **Funzione pura:** `pacchetti.esito(i: number): 'passa' | 'respinto'`, `respinto` quando `i % 4 === 3`.
**Test:** `esito(0..2)` è `passa`, `esito(3)` è `respinto`, `esito(7)` è `respinto`. Commit: «yag: pacchetti e cancello».

### Task 3.4: Synk, la bolla nel calendario
**Files:** `assets/nero/prenota.js` (classico), `test/sito/prenota.test.mjs`, `scripts/pagine/corpi/synk.html`, riga `projects/synk/index.html`, `assets/nero/nero.css`.
**Comportamento:** una bolla di chat cade su uno slot di un calendario disegnato; se lo slot è occupato rimbalza via e prova il successivo. **Funzione pura:** `prenota.puoPrenotare(occupati: number[], slot: number): boolean` (vero se `slot` non è in `occupati`), `prenota.primoLibero(occupati: number[], da: number, totale: number): number` (il primo slot libero da `da` in poi, `-1` se non c'è).
**Test:** `puoPrenotare([1, 2], 3) === true`, `puoPrenotare([1, 2], 2) === false`, `primoLibero([1, 2], 1, 5) === 3`, `primoLibero([1, 2, 3, 4], 1, 5) === -1`. Commit: «Synk: bolla e calendario».

### Task 3.5: Beautify, le forbici e gli appuntamenti che si incastrano
**Files:** `assets/nero/agenda.js` (classico), `test/sito/agenda.test.mjs`, `scripts/pagine/corpi/beautify.html`, riga `projects/beautify/index.html`, `assets/nero/nero.css`.
**Comportamento:** un paio di forbici in SVG "tagliano" il titolo scorrendo (`clip-path` guidato da `progresso`); sotto, blocchi di appuntamenti con durate diverse si dispongono in corsie senza sovrapporsi. **Funzione pura:** `agenda.incastra(durate: number[], capienza: number): Array<{ inizio: number, durata: number, corsia: number }>`: ogni blocco va nella prima corsia in cui entra senza sovrapporsi, con `capienza` = durata della giornata; i blocchi che non entrano in nessuna corsia ne aprono una nuova.
**Test:** `incastra([2, 3, 2], 5)` non produce due blocchi della stessa corsia che si sovrappongono (controllo generico su tutte le coppie), restituisce 3 blocchi in ordine, e usa al massimo 2 corsie. Commit: «Beautify: forbici e agenda a incastro».

### Task 3.6: Brat Animator, la timeline da trascinare
**Files:** `assets/nero/linea-tempo.js` (classico), `test/sito/linea-tempo.test.mjs`, `scripts/pagine/corpi/brat.html`, riga `projects/brat-animator/index.html`, `assets/nero/nero.css`.
**Comportamento:** una timeline `<input type="range">` che muove il testo in stile brat (verde acido, sfocato), collegata ai dati `[data-lyric]`/`[data-lyric-tempo]` già presenti nella pagina (leggi come funzionano oggi). **Funzione pura:** `lineaTempo.parolaAl(t: number, parole: Array<{ t: number, testo: string }>): number` (indice dell'ultima parola con `parole[i].t <= t`, `-1` se `t` è prima della prima).
**Test:** con parole ai tempi 0, 1, 2: `parolaAl(-1) === -1`, `parolaAl(0) === 0`, `parolaAl(1.5) === 1`, `parolaAl(5) === 2`, array vuoto `-1`. Commit: «Brat Animator: timeline trascinabile».

### Task 3.7: middleManPS4, il mezzo
**Files:** `assets/nero/mezzo.js` (classico), `test/sito/mezzo.test.mjs`, `scripts/pagine/corpi/middleman.html`, riga `projects/middleman/index.html`, `assets/nero/nero.css`.
**Comportamento:** tre nodi in fila (console, mezzo, rete) con pacchetti che passano sempre dal nodo centrale; nessun logo né marchio. **Funzione pura:** `mezzo.percorso(i: number): number[]` restituisce sempre `[0, 1, 2]` per `i` pari e `[2, 1, 0]` per `i` dispari (andata e ritorno, sempre via 1).
**Test:** `percorso(0)` uguale a `[0, 1, 2]`, `percorso(1)` uguale a `[2, 1, 0]`, per `i` da 0 a 9 ogni percorso contiene 1 in posizione centrale. Commit: «middleManPS4: nodi e pacchetti».

### Task 3.8: Metodo, i principi come diff
**Files:** `scripts/pagine/corpi/metodo.html`, `assets/nero/nero.css`, `test/sito/metodo.test.mjs` (markup).
**Comportamento:** ogni principio è una riga di diff (`+` verde `#2fbf71`, `-` rosso `--cremisi-testo`, contesto grigio) in carattere mono, che si "scrive" entrando in vista (CSS `steps()` su `clip-path`). Restano DOM e leggibili; in `calm` appaiono già scritte.
**Test:** `metodo/index.html` contiene le classi `diff__riga--piu` e `diff__riga--meno`, e il CSS contiene `html.calm .diff`. Commit: «Metodo: principi come diff».

### Task 3.9: Contatti, il messaggio a spray e la firma
**Files:** `assets/nero/spray.js` (classico), `test/sito/spray.test.mjs`, `scripts/pagine/corpi/contatti.html`, riga `contatti/index.html`, `assets/nero/nero.css`.
**Comportamento:** mentre scrivi nel campo del messaggio, il testo compare a spray su un canvas con la texture dei mattoni (`gioco/asset/texture/mattoni/`) a lato del modulo; Permanent Marker (già in `assets/muro/`); all'invio parte un aeroplanino di carta in CSS. Il campo di testo resta il vero `<textarea>` e il canvas è decorativo (`aria-hidden`). In basso la firma "oakvx" in Permanent Marker con una sottolineatura a matita che si disegna (`sottolinea` di F2). **Funzione pura:** `spray.punti(seme: number, n: number, raggio: number): Array<{ dx: number, dy: number, r: number }>`: `n` puntini deterministici con `dx² + dy² <= raggio²` e `r` in [0.4, 1.6].
**Test:** `punti(1, 50, 10)` ha 50 elementi, tutti dentro il raggio e con `r` nell'intervallo; stesso seme → stesso risultato, seme diverso → diverso; `punti(1, 0, 10)` è `[]`. Commit: «Contatti: messaggio a spray, firma, aeroplanino».

### Task 3.10: Com'era, la maschera di luce
**Files:** `scripts/pagine/corpi/com-era.html`, `assets/nero/maschera.js` (classico), `test/sito/maschera.test.mjs`, riga `com-era/index.html`, `assets/nero/nero.css`.
**Comportamento:** il nero nuovo sta sopra l'azzurro vecchio e un cerchio che segue il cursore scopre l'azzurro (`mask-image: radial-gradient(circle at var(--x) var(--y), transparent var(--r), #000 calc(var(--r) + 1px))`); su touch il cerchio segue il dito, in calma il cerchio sta fermo al centro con raggio 30%. **Funzione pura:** `maschera.raggio(vicino: boolean, base: number): number` = `base * (vicino ? 1.4 : 1)`.
**Test:** `raggio(false, 100) === 100`, `raggio(true, 100) === 140`; markup: la pagina contiene `data-maschera`. Commit: «Com'era: maschera di luce».

### Task 3.11: Privacy, cosa vedo di te adesso
**Files:** `assets/nero/vedo.js` (classico), `test/sito/vedo.test.mjs`, `scripts/pagine/corpi/privacy.html`, riga `privacy/index.html`, `assets/nero/nero.css`, `assets/nero/i18n-en.js`.
**Comportamento:** un riquadro `[data-vedo]` elenca ciò che il browser dichiara senza nessun invio: lingua, fuso orario, dimensione dello schermo, ora locale, schema di colore, numero di core. Tutto letto nel browser e mostrato lì; una riga dice che non parte niente. **Funzione pura:** `vedo.leggi(nav: object, scr: object, intl: () => string, ora: Date, schema: boolean): Array<{ chiave: string, valore: string }>`, nell'ordine `lingua`, `fuso`, `schermo`, `ora`, `schema`, `core`, con `schermo` nel formato `"1440 × 900"` e `schema` valore `"scuro"` o `"chiaro"`.
**Test:** con `nav = { language: 'it-IT', hardwareConcurrency: 8 }`, `scr = { width: 1440, height: 900 }`, `intl = () => 'Europe/Rome'`, `ora = new Date('2026-12-05T10:30:00')`, `schema = true`: `leggi(...)` ha 6 voci in ordine, la voce `schermo` vale `'1440 × 900'`, `lingua` vale `'it-IT'`, `schema` vale `'scuro'`; con valori mancanti non lancia eccezioni e usa `'—'`. Commit: «Privacy: cosa vedo di te adesso».

### Task 3.12: Crediti, i titoli di coda
**Files:** `scripts/pagine/corpi/crediti.html`, `assets/nero/nero.css`, `test/sito/crediti.test.mjs` (markup).
**Comportamento:** in cima alla pagina i crediti scorrono una volta come in coda a un film (`animation: coda 14s linear 1 forwards`), poi la pagina resta leggibile come ora. In `calm` la sequenza non parte. Tutte le voci restano nel DOM normale.
**Test:** la pagina contiene `crediti__coda`, e il CSS `html.calm .crediti__coda` toglie l'animazione. Commit: «Crediti: titoli di coda».

### Task 3.13: 404, dietro al muro
**Files:** `scripts/pagine/corpi/404.html`, `assets/nero/nero.css`, `test/sito/errore404.test.mjs` (markup).
**Comportamento:** sopra il campo di punti già presente (`[data-campo]`) un muro di mattoni (texture di `gioco/asset/texture/mattoni/` come sfondo CSS) con un buco irregolare (`clip-path: polygon(...)`) da cui si vede il campo; il testo "Qui non c'è niente." resta com'è, leggibile. In calma il buco resta uguale, senza movimento.
**Test:** `404.html` contiene `muro404` e il campo `data-campo`; il CSS contiene `clip-path` per `.muro404`. Commit: «404: dietro al muro».

### Task 3.14: Fuori orario, la torcia che scopre le note a matita
**Files:** `assets/nero/torcia.js` (classico), `test/sito/torcia.test.mjs`, `scripts/pagine/corpi/fuori-orario.html`, `assets/nero/nero.css`.
**Comportamento:** nella sezione d'apertura un livello decorativo `[data-torcia]` mostra, solo dentro un cerchio che segue il cursore (`mask-image` radiale), annotazioni a matita sparse (stesso tratto di F2, scritte in Reenie Beanie, massimo 6, brevi, nel tono del sito, con traduzione); il testo vero della pagina non viene mai oscurato. Solo con `(hover: hover)` e senza `calm`; altrimenti le annotazioni sono visibili a bassa opacità (0.5). **Funzione pura:** `torcia.cerchio(x: number, y: number, rect: { left: number, top: number, width: number, height: number }, raggio: number): { x: number, y: number, r: number }` (coordinate relative al rettangolo, con `r` uguale a `raggio`, limitate a [0, larghezza] e [0, altezza]).
**Test:** `cerchio(150, 90, {left: 100, top: 40, width: 400, height: 300}, 120)` → `{ x: 50, y: 50, r: 120 }`; fuori dal rettangolo, `x` e `y` sono limitate. Commit: «Fuori orario: torcia e note a matita».

### Task 3.15 (facoltativo, solo con l'approvazione di oakvx): cursori condivisi
**Files:** `assets/nero/cursori.js` (modulo), `assets/nero/cursori-calcoli.js` (classico), `test/sito/cursori.test.mjs`, `scripts/pagine/corpi/privacy.html` (testo aggiornato), `assets/nero/i18n-en.js`.
**Comportamento:** su tutte le pagine, tranne i giochi, i cursori degli altri visitatori compaiono come piccole frecce anonime, senza nome e senza id. Usa il client Supabase già presente per la presenza del Magazzino (`assets/vendor/supabase/supabase.js`, `assets/magazzino/presenza.js`, canale nuovo `cursori`), invia posizioni normalizzate al massimo ogni 80 ms, mostra al massimo 12 cursori, non salva niente. Un comando "Nascondi i cursori" nel menu (e il menu col tasto destro) lo spegne e ricorda la scelta. Spento in `calm` e su touch. Nessuna scrittura sul database.
**Funzioni pure:** `cursoriCalcoli.normalizza(x: number, y: number, vw: number, vh: number): { x: number, y: number }` (valori in [0, 1], limitati); `cursoriCalcoli.limita(mappa: Record<string, object>, max: number): string[]` (le chiavi più recenti, al massimo `max`, usando un campo `t` numerico decrescente).
**Test:** `normalizza(500, 400, 1000, 800)` → `{ x: .5, y: .5 }`; `normalizza(-5, 900, 1000, 800)` → `{ x: 0, y: 1 }`; `limita({a: {t: 1}, b: {t: 3}, c: {t: 2}}, 2)` uguale a `['b', 'c']`; `limita({}, 5)` uguale a `[]`. Commit: «Cursori condivisi e testo Privacy aggiornato».

---

## Task V: verifica finale e consegna

**Files:** Modify `scripts/controlla_browser.cjs` (aggiungi i controlli sulle scene); nessun altro.

- [ ] **Step 1: Estendi `scripts/controlla_browser.cjs`.** Per ogni pagina con una scena (home, sicurezza, autoofficina, fuori orario, magazzino) carica la pagina con Chromium (`--use-gl=swiftshader`), attende 3 s e controlla: esiste il canvas della scena dentro il suo contenitore, `contenitore.dataset.frames` cresce nel tempo, nessun errore in console. Poi ricarica con `reducedMotion: 'reduce'`, attende 3 s e controlla che `Number(contenitore.dataset.frames)` sia al massimo 1 e che in `data-3d` la versione piatta non sia più l'unica visibile. Con WebGL disattivato (`args: ['--disable-webgl']`) controlla che il canvas non ci sia e che la versione piatta sia visibile.
- [ ] **Step 2: Controlla la matita.** Su ogni pagina la testata ha 4 SVG `.matita`; cambiando lingua il numero resta uguale e nessuno ha larghezza 0.
- [ ] **Step 3: Controlla a occhio a 390, 820 e 1440 px** (screenshot nella cartella temporanea): testata a matita non va a capo né esce dallo schermo, scia e menu col tasto destro non coprono il contenuto, nessuna scena sovrapposta al testo.
- [ ] **Step 4: Esegui tutta la CI in locale:** `node --test 'test/sito/*.test.mjs' && node --test 'gioco/test/unit/*.test.mjs' && python3 scripts/genera_pagine.py && python3 scripts/build_static.py && python3 scripts/check_site.py && python3 scripts/controlla_testi.py && test -z "$(git status --porcelain -- en sitemap.xml)"`. Atteso: tutto verde.
- [ ] **Step 5: Spingi e aggiorna la PR #49** con l'elenco di ciò che c'è e le schermate controllate (senza firme di Claude). Segnala a oakvx le annotazioni a matita e le note scritte dal costruttore, perché le approvi.
