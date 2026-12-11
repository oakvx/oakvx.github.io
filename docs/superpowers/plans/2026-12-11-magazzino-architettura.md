# Magazzino — architettura ed esperienza: piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** riorganizzare `/magazzino/` in cinque sezioni (Magazzino, Laboratorio, Classifica, Modalità avanzata, Il tuo conto) con scaffali 3D, ricerca locale e un vero SQLite in WebAssembly, tutto alimentato da un unico inventario.

**Architecture:** `inventario.json` scritto a mano → `scripts/genera_inventario.py` produce HTML degli scaffali, `inventario.js`, dump SQL e chiavi inglesi. Il front-end resta vanilla (IIFE su `window.OAKVX`, moduli ES solo per il 3D), i pezzi pesanti (capannone WebGL, sql.js, editor) si caricano con `import()` solo quando servono. Le query girano in un Web Worker con limiti di tempo, memoria e righe.

**Tech Stack:** HTML/CSS/JS vanilla, three.js già vendorizzato, sql.js (WASM, MIT) vendorizzato, Python 3 stdlib per la generazione, `node --test` per i test, Playwright preinstallato per i controlli nel browser.

**Spec:** `docs/superpowers/specs/2026-12-11-magazzino-architettura-design.md` (decisioni D1–D8; leggerla prima di ogni task).

## Global Constraints

- Solo GitHub Pages: nessun backend obbligatorio, nessuna API a pagamento, nessuna chiave nel frontend (la chiave pubblicabile Supabase esistente resta com'è).
- Nessun bundler, nessuna dipendenza npm a runtime; librerie esterne solo vendorizzate in `assets/vendor/<nome>/` con `LICENSE` e `LEGGIMI.md`, e citate in `assets/CREDITS.html` e `crediti/`.
- Pagine italiane generate: si modificano `scripts/pagine/corpi/*.html` e si lancia `python3 scripts/genera_pagine.py`; `en/` e `sitemap.xml` solo via `python3 scripts/build_static.py`. Mai a mano.
- Supabase: solo la migrazione additiva `002_classifiche_per_gioco.sql`; `profili`, `movimenti`, `amicizie` e le funzioni dei gettoni restano intatte.
- Chiavi di storage invariate: `oakvx-gettoni-v1`, `oakvx-partita-<gioco>-v1`, `lang`, `motion`, `oakvx-saracinesca`, `oakvx-magazzino-luce`. Chiavi nuove: `oakvx-statistiche-v1`, `oakvx-sql-storico-v1`, `oakvx-scaffale-salta-v1`.
- Ogni pagina gioco (`magazzino/<gioco>/`) deve funzionare identica a prima; i loro test esistenti restano verdi senza modifiche alle asserzioni.
- `prefers-reduced-motion` e «Ferma animazioni» (`html.calm`) disattivano ogni animazione nuova; tutto si usa col touch e da tastiera; focus visibile.
- Si mantengono font (Bricolage, Caveat, Special Elite, Archivo, Cascadia Code), colori, texture (maiolica, lamiera, cartone, nastro), `.cassa3d`, profilo Discord, saracinesca, disco.
- Testi: etichette e metadati asciutti, ironia solo nei testi veri, «oakvx» come nome, niente famiglia. Ogni testo nuovo ha la sua chiave in `assets/nero/i18n-en.js`.
- Commit: autore e committer `oakvx <oakvx7@gmail.com>`, nessun trailer di attribuzione, branch senza `claude/`.
- Ogni ondata termina con: `node --test 'test/sito/*.test.mjs'`, `python3 scripts/build_static.py`, `python3 scripts/check_site.py`, `python3 scripts/genera_inventario.py --controlla`, tutti verdi.

## Review Focus

1. **iPhone Safari (390×844, touch, niente hover):** scaffale, apertura della cassa, barra inferiore e editor SQL utilizzabili col dito; la tastiera virtuale non copre l'editor; nessuno scroll orizzontale della pagina. Pin: task 3.4 e 6.1 (controllo Playwright `iPhone 13`).
2. **Query che non finisce** (`WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n) SELECT count(*) FROM n;`): dopo 3 s messaggio comprensibile, la console resta usabile e la query successiva funziona. Pin: task 4.2.
3. **Visitatore con dati vecchi** (saldo 2.350 e record del sudoku in localStorage, nessun conto): dopo l'aggiornamento vede lo stesso saldo nel distintivo e il record in Classifica e in `player_stats`. Pin: task 2.3 e 4.3.
4. **Ricerca con refusi e frasi intere** («brisc», «voglio giocare a scopa», «giochi di carte», «sudocu», «poker»): risultati sensati, mai una pagina vuota senza spiegazione. Pin: task 5.1.
5. **Senza JavaScript o senza WebGL o senza WASM:** gli scaffali sono link funzionanti a tutti i giochi; la Modalità avanzata spiega che serve un browser con WebAssembly invece di restare vuota. Pin: task 3.1 e 4.4.

---

## Ondata 0 — Bozzetti (prima di ogni riga di codice visuale)

### Task 0.1: Bozzetti in Claude Design

**Files:** nessuno nel repository (artifact di tipo Design).

- [ ] **Step 1:** con `guide(intent: "design")` e il tipo Design, preparare un canvas con quattro artboard: (a) barra a cinque sezioni + distintivo, desktop 1440; (b) la stessa su iPhone 390 con barra inferiore; (c) corsia di scaffali con casse, cartelli delle categorie, campo di ricerca, una cassa evidenziata; (d) cassa aperta in primo piano; (e) Modalità avanzata: editor, schema, risultati, storico. Usare font, colori, texture reali del sito (maiolica, lamiera, nastro, fiche, profilo Discord a sinistra).
- [ ] **Step 2:** mandare il link a oakvx e raccogliere le scelte; annotare le decisioni visive in fondo alla spec (sezione «Bozzetti approvati»). Le ondate 2, 3, 4.4, 5.2 partono solo dopo questo.

---

## Ondata 1 — Fonte unica dell'inventario (nessun cambiamento visibile)

### Task 1.1: `inventario.json` e generatore

**Files:**
- Create: `assets/magazzino/dati/inventario.json`, `scripts/genera_inventario.py`
- Create (generati): `assets/magazzino/dati/inventario.js`, `assets/magazzino/dati/inventario.sql`
- Test: `test/sito/magazzino-inventario.test.mjs`

**Interfaces:**
- Produces: `window.OAKVX.inventario = { versione, categorie[], posizioni[], giochi[], esperimenti[] }` (stessa forma del JSON, D1). CLI: `python3 scripts/genera_inventario.py` (scrive) e `--controlla` (exit 1 e diff dei file se non aggiornati).

- [ ] **Step 1: test che fallisce**

```js
test('inventario: dodici casse, codici e posizioni coerenti', () => {
    const inv = JSON.parse(leggi('assets/magazzino/dati/inventario.json'));
    assert.equal(inv.giochi.length, 12);
    assert.equal(inv.giochi.filter(g => g.stato === 'aperta').length, 10);
    const codici = new Set(inv.posizioni.map(p => p.codice));
    for (const g of inv.giochi) {
        assert.ok(codici.has(g.codice), g.id);
        assert.ok(inv.categorie.some(c => c.id === g.categoria), g.id);
        if (g.categoria === 'sicilian') assert.equal(g.mazzo, 'siciliano', g.id);
        if (g.categoria === 'cards') assert.equal(g.mazzo, 'francese', g.id);
        assert.ok(g.nome.it && g.nome.en && g.riga.it && g.riga.en, g.id);
        if (g.stato === 'aperta') assert.ok(existsSync(new URL(`../../magazzino/${g.cartella}index.html`, import.meta.url)), g.id);
    }
    assert.equal(new Set(inv.giochi.map(g => g.codice)).size, inv.giochi.length);
});
test('inventario.js è il JSON', () => { /* eval in vm con window finto, deepEqual col JSON */ });
test('inventario.sql crea le sei tabelle e una riga per gioco', () => {
    const sql = leggi('assets/magazzino/dati/inventario.sql');
    for (const t of ['categories', 'locations', 'games', 'inventory', 'experiments', 'player_stats']) assert.match(sql, new RegExp(`CREATE TABLE ${t}\\b`));
    assert.equal(sql.match(/INSERT INTO games\b/g).length, 12);
});
```

- [ ] **Step 2:** `node --test test/sito/magazzino-inventario.test.mjs` → FAIL (file assente).
- [ ] **Step 3:** scrivere `inventario.json` copiando **alla lettera** i dati attuali: codici/emblemi/livelli da `CASSE` in `corsia.js`, righe IT da `scripts/pagine/corpi/magazzino.html`, righe EN dalle chiavi `mg.bj…mg.wr` di `i18n-en.js`, battute da `BATTUTE.casse` in `magazzino.js`; Quant Lab come unico esperimento `in-preparazione`. Scrivere `genera_inventario.py`: valida (codici unici, riferimenti esistenti, campi bilingui), emette `inventario.js` (JSON ordinato, `indent=1`) e `inventario.sql` (schema D5, `INSERT` ordinati per chiave, apici raddoppiati, `player_stats` vuota, intestazione «generato, non modificare»).
- [ ] **Step 4:** test → PASS; `python3 scripts/genera_inventario.py --controlla` → exit 0.
- [ ] **Step 5:** commit `Magazzino: inventario unico e generatore`.

### Task 1.2: i consumatori leggono l'inventario

**Files:**
- Modify: `assets/magazzino/corsia.js` (CASSE derivato), `assets/magazzino/magazzino.js` (battute dall'inventario), `scripts/genera_pagine.py` (aggiunge `magazzino/dati/inventario.js` prima di `corsia.js` nella riga di `magazzino/index.html`), `scripts/aggiungi_gioco.py` (scrive la voce in `inventario.json` invece del markup e di `CASSE`, poi lancia il generatore), `.github/workflows/site-check.yml` (passo `python3 scripts/genera_inventario.py --controlla` prima di build_static), `scripts/genera_inventario.py` (blocchi tra marcatori in `i18n-en.js` e in `corpi/magazzino.html` per contatori `inv.conta.*`)
- Test: `test/sito/magazzino-corsia.test.mjs` (esistente, invariato nelle asserzioni), `test/sito/magazzino-inventario.test.mjs`

**Interfaces:**
- Consumes: `OAKVX.inventario` (1.1).
- Produces: `OAKVX.corsia.CASSE` con gli stessi campi di prima (`id, codice, nome, nomeEn, emblema, aperta, href, livello`), derivati: `aperta = stato === 'aperta'`, `href = cartella`, `livello` = `posizione.livello`.

- [ ] **Step 1:** aggiungere a `magazzino-inventario.test.mjs`: `corsia.CASSE` caricato con l'inventario equivale (deepEqual) alla lista storica scritta nel test; i contatori in `magazzino/index.html` e `en/magazzino/index.html` dicono «10» aperte e «2» in arrivo.
- [ ] **Step 2:** FAIL. **Step 3:** implementare; in `corsia.js` se `OAKVX.inventario` manca (test vecchi) si legge `require`/`globalThis` come oggi fanno gli altri test con `carica.mjs`.
- [ ] **Step 4:** tutta la suite + build_static + check_site + `--controlla` verdi; `git diff en/` mostra solo spostamenti di script, nessun testo cambiato.
- [ ] **Step 5:** commit `Magazzino: corsia, battute e aggiungi_gioco leggono l'inventario`.

---

## Ondata 2 — Navigazione a cinque sezioni, distintivo, Classifica

### Task 2.1: cinque schede, hash, barra stile Discord

**Files:**
- Modify: `scripts/pagine/corpi/magazzino.html` (tre tab e tre tabpanel nuovi: `pannello-laboratorio`, `pannello-classifica`, `pannello-sql`, ognuno con titolo e contenuto statico minimo), `assets/magazzino/schede.js` (scrive l'hash con `history.replaceState`, ascolta `hashchange`, evento `mgp:scheda` invariato), `assets/magazzino/mgp.css` (barra: icona SVG + nome, pillola della scheda attiva, sotto 720 px barra inferiore fissa `env(safe-area-inset-bottom)`), `assets/nero/i18n-en.js`, `test/sito/magazzino-pagina.test.mjs` (2 → 5 schede)
- Test: `test/sito/magazzino-pagina.test.mjs`, nuovo `test/sito/magazzino-schede.test.mjs` (con `dom-finto.mjs`)

**Interfaces:**
- Produces: id dei tab `scheda-magazzino|laboratorio|classifica|sql|conto`, pannelli `pannello-<stesso>`; `OAKVX.vaiA(sezione: string)` che seleziona una scheda (usato da 4.4 e 5.2).

- [ ] **Step 1:** test: 5 `role="tab"` in IT ed EN nell'ordine Magazzino, Laboratorio, Classifica, Modalità avanzata, Il tuo conto; ogni `aria-controls` punta a un tabpanel esistente; con `location.hash = '#sql'` è selezionata `scheda-sql`; dopo `OAKVX.vaiA('classifica')` l'hash è `#classifica`; i link di accesso Supabase (hash con `access_token`) non vengono sovrascritti.
- [ ] **Step 2:** FAIL. **Step 3:** implementare. **Step 4:** PASS + suite.
- [ ] **Step 5:** commit `Magazzino: cinque sezioni nella barra`.

### Task 2.2: distintivo con avatar e gettoni

**Files:**
- Create: `assets/magazzino/distintivo.js`
- Modify: `corpi/magazzino.html` (contenitore `[data-distintivo]` a destra della barra con `[data-gettoni]`), `mgp.css`, `genera_pagine.py` (script), `i18n-en.js`
- Test: `test/sito/magazzino-distintivo.test.mjs`

**Interfaces:**
- Consumes: evento `oakvx:conto` (detail: profilo o `null`) e `OAKVX.avatar` da `conto.js`/`avatar.js`; `[data-gettoni]` già aggiornato da `deposito.js`.
- Produces: nessuna API; clic sul distintivo → `OAKVX.vaiA('conto')`.

- [ ] **Step 1:** test: da ospite mostra il saldo di `oakvx-gettoni-v1` (2350 → «2.350») e l'etichetta «Ospite»; dopo `oakvx:conto` con `{nome:'pino', avatar:{…}}` mostra «pino» e un `<img>`/canvas avatar; sotto 360 px (classe calcolata) nasconde il nome e tiene saldo e avatar.
- [ ] **Step 2–4:** FAIL → implementare → PASS.
- [ ] **Step 5:** commit `Magazzino: avatar e gettoni nella barra`.

### Task 2.3: statistiche locali e scheda Classifica

**Files:**
- Create: `assets/magazzino/statistiche.js`, `assets/magazzino/classifica.js`
- Modify: `assets/magazzino/conto.js` (la funzione che carica la top 10 diventa `OAKVX.conto.classifica(): Promise<{nome, avatar, saldo}[]>`; il riquadro Classifica esce dal pannello conto), `corpi/magazzino.html`, `genera_pagine.py`, `mgp.css`, `i18n-en.js`; una riga in ciascuno di `blackjack.js, briscola.js, scopa.js, scala40.js, solitario.js, campominato.js, sudoku.js, roulette.js, texas.js` dove la partita/mano si chiude: `window.OAKVX.statistiche?.partita('<id>', { vinta, tempo, gettoni })`; aggiungere `magazzino/statistiche.js` alle righe di quelle pagine in `genera_pagine.py`
- Test: `test/sito/magazzino-statistiche.test.mjs`; suite dei giochi invariata

**Interfaces:**
- Produces: `OAKVX.statistiche = { partita(id: string, esito: {vinta?: boolean, tempo?: number, gettoni?: number}): void, tutte(): Record<string, {giocate, vinte, migliorTempo, gettoniVinti, agg}>, perSql(): Array<[game_id, played, won, best_time_s, chips_won, updated_at]> }`, evento `oakvx:statistiche`.

- [ ] **Step 1:** test: storage con solo `oakvx-partita-sudoku-record-v1 = {"facile":312}` → `tutte().sudoku.migliorTempo === 312` e la chiave vecchia esiste ancora; `partita('briscola',{vinta:true})` due volte → `giocate 2, vinte 2`; `perSql()` ordina per id; storage bloccato → funziona in memoria (come `deposito.js`); ogni pagina gioco IT/EN include `statistiche.js` prima dello script del gioco.
- [ ] **Step 2–4:** FAIL → implementare → PASS; tutta la suite (in particolare `magazzino-<gioco>.test.mjs`) verde senza toccare asserzioni.
- [ ] **Step 5:** classifica.js: top 10 saldi (se Supabase non risponde: «Classifica non raggiungibile», senza bloccare), «Le tue partite» da `tutte()` con nomi dall'inventario, invito al conto per gli ospiti. Test con `conto.classifica` finto. Commit `Magazzino: statistiche locali e sezione Classifica`.

### Task 2.4: classifiche per gioco su Supabase

**Files:**
- Create: `docs/supabase/002_classifiche_per_gioco.sql` (tabella `punteggi`, RLS, `registra_partita`, viste `classifica_vittorie`, `classifica_tempi`, come in spec D7), `test/sito/magazzino-classifiche.test.mjs`
- Modify: `assets/magazzino/statistiche.js` (con un conto attivo `partita()` chiama anche `sb.rpc('registra_partita', {gioco, livello, vinta, tempo})`; errori ignorati in silenzio, la statistica locale resta), `assets/magazzino/conto.js` (espone `OAKVX.conto.rpc(nome, args)` e `OAKVX.conto.classificaGioco(gioco, tipo: 'vittorie'|'tempi', livello?)`), `assets/magazzino/classifica.js` (selettore del gioco con i nomi dall'inventario, schede «Vittorie» / «Tempi» per sudoku e campo minato con il livello), `docs/supabase/LEGGIMI.md`, `scripts/pagine/corpi/privacy.html` (nome e punteggi pubblici in classifica), `i18n-en.js`

**Interfaces:**
- Consumes: `OAKVX.statistiche.partita` (2.3), client Supabase di `conto.js`.
- Produces: `OAKVX.conto.classificaGioco(gioco: string, tipo: 'vittorie'|'tempi', livello?: string) → Promise<Array<{nome, avatar, giocate, vinte, miglior_tempo}>>`.

- [ ] **Step 1:** test JS con client Supabase finto: da ospite `partita()` non chiama `rpc`; con conto chiama `registra_partita` con `{gioco:'sudoku', livello:'facile', vinta:true, tempo:312}`; se `rpc` rifiuta la statistica locale è aggiornata lo stesso; `classifica.js` mostra «Nessuno ha ancora vinto qui.» con lista vuota; i nomi dei giochi vengono dall'inventario. Test SQL statico: il file contiene `enable row level security`, nessuna policy `for insert`/`for update` su `punteggi`, `security definer` e `set search_path = ''` su `registra_partita`.
- [ ] **Step 2–4:** FAIL → implementare → PASS.
- [ ] **Step 5:** applicare la migrazione al progetto `oakvx-magazzino` **solo dopo conferma di oakvx** (strumento Supabase `apply_migration`, oppure incollata da lui nel SQL editor); poi `get_advisors` (security) senza nuovi avvisi; prova reale: due partite a Sudoku con un conto di prova → una riga in `punteggi`, la classifica la mostra; una terza chiamata entro 5 s → rifiutata. Commit `Magazzino: classifiche per gioco`.

---

## Ondata 3 — Scaffalature

### Task 3.1: scaffale statico generato dall'inventario

**Files:**
- Modify: `scripts/genera_inventario.py` (scrive il markup degli scaffali tra i marcatori in `corpi/magazzino.html`), `scripts/pagine/corpi/magazzino.html` (via generatore: sostituisce `.mgp-giochi__elenco` e il binario), `assets/magazzino/magazzino.css` (montanti, ripiani in lamiera, cartellino del codice, timbri di stato; scaffale a griglia: 1 colonna di campate su telefono, 2–3 su desktop)
- Delete: `assets/magazzino/binario.js` (e la sua riga in `genera_pagine.py`, i nodi `.mgv-binario`, `.mgv-frecce`, `[data-binario-barra]`)
- Test: `test/sito/magazzino-pagina.test.mjs`, `test/sito/magazzino-inventario.test.mjs`

**Interfaces:**
- Produces markup per cassa: `<li class="cassa" data-cassa="<id>" data-categoria="<cat>" data-stato="<stato>" data-codice="A-02" style="--campata:1;--livello:0">` contenente `.cassa3d` (com'è oggi), `<a href="briscola/">` se aperta, `.cassa__codice`, `.cassa__posto` («A · 1 · 0» con `aria-label` esteso), `.cassa__categoria`, `.gioco-card__nome`, `.gioco-card__riga`, timbro di stato. Ogni testo ha `data-i18n="inv.<id>.…"`.

- [ ] **Step 1:** test: in IT ed EN ci sono 12 `data-cassa`, 10 con `<a href>` funzionante, 2 con `data-stato="in-arrivo"` senza link; ogni cassa ha codice, posto, categoria, `<img loading="lazy" decoding="async">` (se aperta), nome, riga; nessun `data-binario`; in EN i nomi sono quelli inglesi («Minesweeper», «Solitaire»).
- [ ] **Step 2–4:** FAIL → generare → PASS; controllo senza JS (Playwright `javaScriptEnabled:false`): 10 link visibili e cliccabili.
- [ ] **Step 5:** commit `Magazzino: scaffali al posto del carosello`.

### Task 3.2: `scaffale.js` — evidenziare, filtrare, qualità

**Files:**
- Create: `assets/magazzino/scaffale.js`, `assets/magazzino/qualita.js`
- Modify: `genera_pagine.py`, `magazzino.css`
- Test: `test/sito/magazzino-scaffale.test.mjs`

**Interfaces:**
- Produces: `OAKVX.qualita: 'alta'|'media'|'bassa'` (regole D8, funzione pura `calcolaQualita({memoria, core, risparmio, calmo})` esportata per i test) e classe `html.q-<livello>`; `OAKVX.scaffale = { evidenzia(ids: string[], {motivo?: string}): void, pulisci(): void, filtra(categoria: string|null): void, apri(id: string, {salta?: boolean}): Promise<void> }`, evento `mgp:evidenzia` (detail: ids).

- [ ] **Step 1:** test: `calcolaQualita({memoria:2,core:4})==='bassa'`, `({memoria:8,core:8})==='alta'`, `({calmo:true,…alta})==='media'`, `risparmio:true` → `'bassa'`; `evidenzia(['scopa','briscola'])` mette `data-trovata` su due casse e `data-spenta` sulle altre e fa `scrollIntoView` sulla prima per codice; `evidenzia(['inesistente'])` non lancia e non spegne nulla; `filtra('casino')` lascia visibili blackjack, roulette, texas.
- [ ] **Step 2–4:** FAIL → implementare → PASS. **Step 5:** commit `Magazzino: scaffale che evidenzia e filtra`.

### Task 3.3: apertura animata della cassa

**Files:**
- Modify: `assets/magazzino/scaffale.js`, `magazzino.css`, `corpi/magazzino.html` (un `<dialog class="banco" data-banco>` con dettagli, «Gioca», «Salta animazione», «Chiudi»), `i18n-en.js`
- Test: `test/sito/magazzino-scaffale.test.mjs`

**Interfaces:**
- Consumes: `OAKVX.scaffale.apri` (3.2). Produces: funzione pura `fasiApertura(durataMs=900) → [{nome:'estrai',da:0,a:.3},{nome:'vola',da:.3,a:.7},{nome:'apri',da:.7,a:1}]`.

- [ ] **Step 1:** test: clic su una cassa aperta (non sul link «Gioca») apre `[data-banco]` con nome, codice, posto, categoria, stato e link al gioco; con `html.calm` o `oakvx-scaffale-salta-v1 = '1'` nessuna classe di animazione e dialog subito aperto; «Salta animazione» salva la preferenza; `Esc` chiude e riporta il focus sulla cassa; cassa `in-arrivo` → dialog con «Ancora negli scatoloni.» e nessun link; doppio clic veloce non apre due dialog.
- [ ] **Step 2:** FAIL. **Step 3:** FLIP con `getBoundingClientRect` + `transform` e `Element.animate` (niente librerie): estrai (translateZ sul ripiano), vola (dal rettangolo della cassa al centro del dialog), apri (`.cassa3d__sopra` rotateX −110°). In `q-bassa` solo dissolvenza 150 ms.
- [ ] **Step 4:** PASS. **Step 5:** commit `Magazzino: la cassa esce dallo scaffale e si apre`.

### Task 3.4: capannone WebGL come easter egg e controllo nel browser

**Files:**
- Modify: `assets/magazzino/magazzino.js` (non parte più dopo la saracinesca: espone `OAKVX.capannone.apri()` che fa `import()` e monta la scena in un `<dialog class="capannone" data-capannone>` a tutto schermo; alla chiusura `scena.distruggi()`), `scripts/pagine/corpi/magazzino.html` (via generatore: `[data-magazzino-3d]` esce dalla vista principale e diventa il `<dialog>`; cordino `data-capannone-cordino` in cima all'ultima campata), `assets/magazzino/ricerca.js` («capannone»/«luce» → `OAKVX.capannone.apri()`, aggiunto nel task 5.2), `scripts/genera_inventario.py` (vista SQL `capannone` nel dump; la console 4.4 apre il capannone quando il risultato viene da quella vista), `assets/magazzino/magazzino3d.js` (esporre `distruggi()` se manca, sul modello di `scena3d.js:333`), `scripts/controlla_browser.cjs` (scenario Magazzino)
- Test: `test/sito/magazzino-pagina.test.mjs`; Playwright

- [ ] **Step 1:** test: nella vista principale (IT ed EN) non c'è nessun testo o bottone del capannone visibile (il vecchio «Il capannone», «Tira il cordino» stanno solo dentro `<dialog data-capannone>`); `magazzino.js` non chiama `import('magazzino3d.js')` fuori da `OAKVX.capannone.apri`; c'è un solo `[data-capannone-cordino]` con `aria-label`; con `q-bassa` o senza WebGL il cordino è `hidden`; il dialog si chiude con `Esc` e riporta il focus sul cordino.
- [ ] **Step 2–4:** FAIL → implementare → PASS.
- [ ] **Step 5:** Playwright su `python3 -m http.server`: (a) desktop 1440 e `devices['iPhone 13']`: nessuna richiesta a `three.module.min.js` né `modelli/*.glb` finché non si tira il cordino; tirandolo il capannone si apre e chiudendolo il canvas WebGL sparisce dal DOM; (b) tap su una cassa → banco aperto, tap «Gioca» → pagina del gioco; (c) `reducedMotion:'reduce'`: banco aperto senza animazioni; (d) `document.documentElement.scrollWidth <= innerWidth`; (e) CPU throttling ×4 via CDP: apertura della cassa sotto 1 s. Screenshot a 1× in scratchpad, guardarli. Commit `Magazzino: il capannone 3D diventa un easter egg`.

---

## Ondata 4 — Modalità avanzata SQL

### Task 4.1: vendoring di sql.js

**Files:**
- Create: `assets/vendor/sqljs/sql-wasm.js`, `assets/vendor/sqljs/sql-wasm.wasm`, `assets/vendor/sqljs/LICENSE`, `assets/vendor/sqljs/LEGGIMI.md`
- Modify: `assets/CREDITS.html`, `scripts/pagine/corpi/crediti.html`, `scripts/check_site.py` (escludere il vendor dai controlli di sintassi se necessario, come per supabase)
- Test: `test/sito/magazzino-sql-motore.test.mjs`

- [ ] **Step 1:** scaricare l'ultima release stabile di sql.js da npm (`npm pack sql.js` in scratchpad), copiare `dist/sql-wasm.js` e `dist/sql-wasm.wasm`, annotare in `LEGGIMI.md` versione, versione SQLite (`SELECT sqlite_version()`) e SHA-256 dei due file.
- [ ] **Step 2:** test Node: `initSqlJs({locateFile: () => percorso wasm})`, si carica `inventario.sql`, `SELECT * FROM games WHERE category = 'cards' ORDER BY name` restituisce `['Blackjack','Scala 40','Solitario','Texas hold’em']` (o il sottoinsieme che il JSON assegna a `cards`: l'asserzione legge le attese dal JSON); funzionano un JOIN `games`↔`inventory`↔`locations`, `GROUP BY category`, una sottoquery, una CTE e una CTE ricorsiva limitata.
- [ ] **Step 3:** PASS. **Step 4:** commit `Vendor: sql.js per la Modalità avanzata`.

### Task 4.2: Worker e client con limiti

**Files:**
- Create: `assets/magazzino/sql/worker.js`, `assets/magazzino/sql/client.js`, `assets/magazzino/sql/regole.js` (puro: controllo di sola lettura)
- Test: `test/sito/magazzino-sql-regole.test.mjs`, `test/sito/magazzino-sql-worker.test.mjs` (il worker in Node con `worker_threads` tramite un piccolo adattatore `self`/`postMessage`)

**Interfaces:**
- `regole.js`: `controlla(sql: string) → {ok: true, sql} | {ok: false, codice: 'vuota'|'scrittura'|'multipla'|'pragma'}`.
- Protocollo Worker: in `{tipo:'apri', dump: string, statistiche: Array<row>}` → `{tipo:'pronto', schema: [{tabella, colonne:[{nome,tipo}]}]}`; in `{tipo:'esegui', id, sql}` → `{tipo:'risultato', id, colonne: string[], righe: unknown[][], n: number, troncato: boolean, ms: number}` | `{tipo:'errore', id, codice, messaggio}`.
- `client.js` (modulo ES): `apriDatabase() → Promise<{ schema, esegui(sql: string): Promise<Risultato>, chiudi(): void }>`; costanti `LIMITE_MS = 3000`, `LIMITE_RIGHE = 1000`, `LIMITE_MEMORIA = 33554432`. Allo scadere: `terminate()`, nuovo Worker ricaricato, la promise rifiuta con `codice:'tempo'`.

- [ ] **Step 1: test che falliscono**

```js
test('sola lettura', () => {
    assert.equal(controlla('  -- ciao\n select 1').ok, true);
    assert.equal(controlla('WITH x AS (SELECT 1) SELECT * FROM x').ok, true);
    assert.equal(controlla('DELETE FROM games').codice, 'scrittura');
    assert.equal(controlla('SELECT 1; DROP TABLE games').codice, 'multipla');
    assert.equal(controlla('PRAGMA query_only=OFF').codice, 'pragma');
    assert.equal(controlla("SELECT ';' AS x").ok, true);           // punto e virgola dentro una stringa
    assert.equal(controlla('SELECT 1;').ok, true);                 // un solo ; finale
});
test('worker: query vera, righe troncate, tempo misurato', async () => {
    const r = await db.esegui('WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n WHERE x<5000) SELECT x FROM n');
    assert.equal(r.righe.length, 1000); assert.equal(r.n, 5000); assert.equal(r.troncato, true); assert.ok(r.ms >= 0);
});
test('worker: query infinita interrotta e worker di nuovo pronto', async () => {
    await assert.rejects(db.esegui('WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n) SELECT count(*) FROM n'), { codice: 'tempo' });
    assert.equal((await db.esegui('SELECT count(*) FROM games')).righe[0][0], 12);
});
test('worker: scrittura impossibile anche aggirando le regole', async () => { /* invio diretto di "INSERT…" al worker → errore, count invariato */ });
test('worker: player_stats contiene le statistiche passate in apri', async () => { /* … */ });
```

- [ ] **Step 2:** FAIL. **Step 3:** implementare; il worker conta tutte le righe con `step()` ma copia solo le prime 1000; `n` contato fino a 100.000 poi `troncato` e stop. Il dump si scarica una volta e resta in memoria nel client per i riavvii.
- [ ] **Step 4:** PASS (`node --test` termina entro 10 s). **Step 5:** commit `Modalità avanzata: SQLite in un worker, sola lettura e limiti`.

### Task 4.3: editor con colori, autocompletamento ed errori comprensibili

**Files:**
- Create: `assets/magazzino/sql/lessico.js` (puro: `tokenizza(sql) → [{tipo:'parola-chiave'|'identificatore'|'stringa'|'numero'|'commento'|'operatore'|'spazio', testo, da, a}]`; `suggerisci(sql, cursore, schema) → {da, a, voci:[{testo, tipo:'tabella'|'colonna'|'parola-chiave'}]}`), `assets/magazzino/sql/errori.js` (puro: `spiega(messaggioSqlite, schema, lingua) → {titolo, aiuto}`), `assets/magazzino/sql/editor.js` (DOM: textarea + `<pre aria-hidden>` + lista suggerimenti `role="listbox"`)
- Test: `test/sito/magazzino-sql-lessico.test.mjs`, `test/sito/magazzino-sql-errori.test.mjs`

**Interfaces:**
- `editor.js`: `creaEditor(contenitore: HTMLElement, {schema, onEsegui(sql: string)}) → {valore(): string, imposta(sql: string): void, focus(): void}`.
- `errori.js` riusa la distanza di `ricerca.js` (`distanza(a, b)` esportata in 5.1; se 5.1 non è ancora fatto, definirla in `ricerca.js` qui e testarla lì).

- [ ] **Step 1:** test: `tokenizza("SELECT name FROM games WHERE category = 'cards' -- x")` ha i tipi attesi e la concatenazione dei `testo` ridà l'input; stringhe con `''` e identificatori `"..."` gestiti; `suggerisci('SELECT * FROM ga', 16, schema).voci[0].testo === 'games'`; dopo `games.` suggerisce solo colonne di `games`; dopo `FROM games g WHERE g.` le colonne di `games`; `spiega('no such table: game', schema, 'it').aiuto` contiene `games`; `spiega('no such column: categoria', …)` suggerisce `category`; `near "SELEC": syntax error` → titolo «Errore di sintassi vicino a SELEC» e aiuto con `SELECT`; codice `tempo` → «La query ci mette più di 3 secondi: l'ho fermata.»; codice `scrittura` → «Qui si legge soltanto.»
- [ ] **Step 2–4:** FAIL → implementare → PASS. L'editor: `Ctrl/⌘+Invio` esegue, `Tab` accetta il suggerimento (se la lista è chiusa `Tab` esce dall'editor, per non intrappolare il focus), `Esc` chiude, `spellcheck=false`, `autocapitalize=off`, font Cascadia Code, `font-size: 16px` su telefono (evita lo zoom di iOS).
- [ ] **Step 5:** commit `Modalità avanzata: editor con colori, suggerimenti ed errori in chiaro`.

### Task 4.4: console completa e «Trova sullo scaffale»

**Files:**
- Create: `assets/magazzino/sql/console.js` (modulo ES, caricato con `import()` alla prima apertura di `#sql`), `assets/magazzino/sql/esempi.js` (query di esempio IT/EN), `assets/magazzino/sql.css`
- Modify: `corpi/magazzino.html` (`pannello-sql`: introduzione, bottone «Apri la console», contenitori schema/editor/risultati/storico, `<noscript>` e messaggio senza WASM), `genera_pagine.py`, `i18n-en.js`, `scripts/pagine/corpi/privacy.html` (storico query in localStorage, solo su questo browser), `scripts/controlla_browser.cjs`
- Test: `test/sito/magazzino-sql-console.test.mjs` (con `dom-finto.mjs` e client finto)

**Interfaces:**
- Consumes: `apriDatabase` (4.2), `creaEditor` (4.3), `OAKVX.vaiA` (2.1), `OAKVX.scaffale.evidenzia` (3.2), `OAKVX.statistiche.perSql` (2.3), `OAKVX.inventario`.
- Produces: funzione pura `casseNelRisultato(colonne, righe, inventario) → string[]` (id di gioco riconosciuti da colonne `id`, `game_id`, `code`, `crate_code`).

- [ ] **Step 1:** test: prima del clic su «Apri la console» nessun `import()` di sql.js (spia sul client finto); dopo l'esecuzione la tabella ha `<th>` per colonna, righe, didascalia «4 righe · 2 ms»; risultato troncato → «Mostro le prime 1000 di 5000»; `NULL` mostrato come `NULL` in corsivo; storico: dopo tre query la prima voce è l'ultima, massimo 30, duplicate consecutive non ripetute, clic = ricarica nell'editor, «Svuota storico»; esempi: sei voci (filtro, JOIN, aggregazione, sottoquery, CTE, CTE ricorsiva) e ognuna eseguita sul database vero (test Node con worker reale) restituisce almeno una riga; `casseNelRisultato(['id','name'], [['scopa','Scopa']], inv)` → `['scopa']`, con `['name']` soltanto → `[]`; bottone «Trova sullo scaffale (2)» chiama `vaiA('magazzino')` e `evidenzia(['scopa','briscola'])`; senza `WebAssembly` il pannello mostra il messaggio e nessun bottone rotto.
- [ ] **Step 2–4:** FAIL → implementare → PASS. Schema a sinistra (sopra, ripiegabile, su telefono): tabelle con colonne e tipo, clic inserisce il nome al cursore. La tabella dei risultati scorre orizzontalmente dentro il suo contenitore, non la pagina.
- [ ] **Step 5:** Playwright desktop + iPhone 13: apri `#sql`, apri console, esegui la query del brief, tocca «Trova sullo scaffale», verifica casse evidenziate; esegui la CTE infinita, attendi il messaggio entro 4 s, poi `SELECT 1` funziona. Commit `Modalità avanzata: console, storico, esempi e casse sullo scaffale`.

---

## Ondata 5 — Ricerca semplice

### Task 5.1: motore di ricerca locale

**Files:**
- Create: `assets/magazzino/ricerca.js` (parte pura in testa, UI in coda come `deposito.js`)
- Test: `test/sito/magazzino-ricerca.test.mjs`

**Interfaces:**
- Produces: `OAKVX.ricerca = { normalizza(s): string, distanza(a, b): number, cerca(frase: string, inventario, lingua: 'it'|'en') → Array<{id, punteggio, perche: 'nome'|'parola'|'categoria'|'approssimato'}> }` (ordinati per punteggio decrescente, poi per codice).

- [ ] **Step 1: test che falliscono**

```js
const ids = (q, l = 'it') => cerca(q, inv, l).map(r => r.id);
test('esempi del brief', () => {
    assert.equal(ids('Scopa')[0], 'scopa');
    assert.deepEqual(new Set(ids('Giochi di carte')), new Set(inv.giochi.filter(g => g.mazzo && g.stato === 'aperta').map(g => g.id)));
    assert.deepEqual(new Set(ids('carte siciliane')), new Set(['briscola', 'scopa']));
    assert.ok(!ids('carte siciliane').includes('scala-40'));
    assert.equal(ids('Voglio giocare a briscola')[0], 'briscola');
});
test('refusi e prefissi', () => {
    assert.equal(ids('brisc')[0], 'briscola'); assert.equal(ids('sudocu')[0], 'sudoku'); assert.equal(ids('scopà')[0], 'scopa');
    assert.equal(ids('campo minato')[0], 'campo-minato');
});
test('sinonimi e inglese', () => {
    assert.ok(ids('poker').includes('texas')); assert.ok(ids('casinò').includes('roulette'));
    assert.equal(ids('minesweeper', 'en')[0], 'campo-minato'); assert.equal(ids('I want to play solitaire', 'en')[0], 'solitario');
    assert.ok(ids('musica').includes('wrapped'));
});
test('niente rumore', () => {
    assert.deepEqual(ids(''), []); assert.deepEqual(ids('voglio giocare'), []); assert.deepEqual(ids('xqzw'), []);
    assert.ok(!ids('carte').includes('sudoku')); assert.ok(!ids('carte').includes('roulette'));
});
test('le casse in arrivo si trovano ma dopo le aperte', () => { assert.equal(ids('dama')[0], 'dama'); });
```

- [ ] **Step 2–4:** FAIL → implementare (D4) → PASS; `SINONIMI` comuni in `ricerca.js`, quelli specifici nel JSON (`parole`), aggiungendo a `inventario.json` le parole mancanti che i test richiedono (es. `poker` per texas, `musica`/`spotify` per wrapped, `minesweeper` è già il nome EN).
- [ ] **Step 5:** commit `Magazzino: ricerca locale con sinonimi e refusi`.

### Task 5.2: campo di ricerca sullo scaffale

**Files:**
- Modify: `assets/magazzino/ricerca.js` (UI), `corpi/magazzino.html` (`<form role="search">` sopra la corsia con `<input type="search">`, suggerimenti di esempio come chip: «Scopa», «Giochi di carte», «Voglio giocare a briscola»), `magazzino.css`, `i18n-en.js`
- Test: `test/sito/magazzino-ricerca.test.mjs`

**Interfaces:**
- Consumes: `OAKVX.scaffale.evidenzia/pulisci/apri` (3.2/3.3).

- [ ] **Step 1:** test DOM: digitando (debounce 120 ms) «brisc» → `evidenzia(['briscola'])` e `aria-live` «1 cassa trovata»; un risultato con punteggio ≥ 100 mostra «Apri Briscola» che chiama `apri('briscola')`; nessun risultato → «Niente su questi scaffali. Prova con “carte” o “casinò”.» e nessuna cassa spenta; campo vuoto o `Esc` → `pulisci()`; `?cerca=scopa` nell'URL precompila; `Invio` con un solo risultato apre la cassa. «capannone» o «luce» chiamano `OAKVX.capannone.apri()` (spia) senza evidenziare casse e senza annunciare il perché.
- [ ] **Step 2–4:** FAIL → implementare → PASS. **Step 5:** commit `Magazzino: campo di ricerca che illumina le casse`.

---

## Ondata 6 — Laboratorio

### Task 6.1: registro degli esperimenti

**Files:**
- Create: `assets/magazzino/laboratorio.js`
- Modify: `scripts/genera_inventario.py` (banchi del laboratorio generati in `pannello-laboratorio`, stessa tecnica di 3.1), `scripts/aggiungi_gioco.py` (`--esperimento <scheda.json>`: voce in `esperimenti`, pagina `magazzino/laboratorio/<cartella>/` registrata in `genera_pagine.py`/`build_static.py`/`check_site.py` come le pagine gioco), `docs/componenti.md` (contratto: campi della voce, ciclo `in-preparazione → in-prova → aperto`, cosa può e non può fare una pagina esperimento: niente chiavi, niente backend, dati esterni solo da fonti pubbliche gratuite e con ripiego locale), `mgp.css`, `i18n-en.js`
- Test: `test/sito/magazzino-laboratorio.test.mjs`

**Interfaces:**
- Consumes: `OAKVX.inventario.esperimenti`.
- Produces: markup `<article class="banco-lab" data-esperimento="<id>" data-stato="<stato>">`; `OAKVX.laboratorio = { esperimenti(): Esperimento[] }`.

- [ ] **Step 1:** test: in IT ed EN `pannello-laboratorio` contiene `data-esperimento="quant-lab"` con `data-stato="in-preparazione"`, nessun link a una pagina inesistente, testo «capitale solo virtuale»; aggiungendo in un inventario finto un esperimento con `cartella:'prova/'` il generatore (chiamato come funzione Python da un test in `test/testi/` o via `subprocess` su una copia temporanea) produce il link `laboratorio/prova/`; `SELECT * FROM experiments` restituisce Quant Lab.
- [ ] **Step 2–4:** FAIL → implementare → PASS.
- [ ] **Step 5:** commit `Magazzino: Laboratorio pronto per gli esperimenti`.

---

## Ondata 7 — Rifinitura, prestazioni, verifica finale

### Task 7.1: budget, mobile e accessibilità

**Files:**
- Modify: `scripts/controlla_browser.cjs` (scenario completo), `scripts/check_site.py` (budget: HTML di `magazzino/index.html` ≤ 90 KB, nessun `<script>` di `sqljs` o `three` caricato in modo sincrono dalla pagina), `README.md` (sezione Magazzino: inventario, generatore, SQL, laboratorio), `docs/componenti.md`

- [ ] **Step 1:** Playwright (desktop 1440, `iPhone 13`, `Moto G4` con CPU ×4): primo caricamento di `/magazzino/` senza richieste a `sql-wasm.wasm`, `three.module.min.js`, `modelli/`; peso trasferito annotato prima/dopo nel PR; LCP misurato con `PerformanceObserver` non peggiore di oggi (misurato su `main` nello stesso modo); `reducedMotion:'reduce'` → nessuna `Animation` attiva dopo 1 s (`document.getAnimations().length===0` escluse quelle in pausa); navigazione completa da tastiera (Tab attraverso barra, ricerca, prima cassa, banco, editor) con focus visibile; `axe` non disponibile → controllo manuale di ruoli, `aria-live`, contrasto con `scripts/controlla_contrasto.cjs` sulle nuove superfici.
- [ ] **Step 2:** ripetere su ogni pagina gioco: si apre, si gioca una mano (script esistenti di `controlla_browser.cjs`), il saldo non cambia salvo le giocate.
- [ ] **Step 3:** suite completa + build_static + check_site + `--controlla`; screenshot (2×) di desktop e iPhone per oakvx. Commit `Magazzino: controlli finali, budget e documentazione`.

---

## Ordine, dipendenze, consegne

| Ondata | Dipende da | Si può pubblicare da sola | PR |
| --- | --- | --- | --- |
| 0 Bozzetti | — | — (solo artifact) | — |
| 1 Inventario | — | sì, invisibile | 1 |
| 2 Navigazione + Classifica | 1, bozzetti | sì (Laboratorio e SQL come pannelli statici «in allestimento») | 2 |
| 3 Scaffali | 1, 2 | sì | 3 |
| 4 SQL | 1, 2 (3 per «Trova sullo scaffale») | sì | 4 |
| 5 Ricerca | 1, 3 | sì | 5 |
| 6 Laboratorio | 1, 2 | sì | 6 (può andare insieme alla 2) |
| 7 Verifica | tutte | — | 7 |

## Rischi

| Rischio | Effetto | Mitigazione |
| --- | --- | --- |
| Punteggi falsificati chiamando `registra_partita` a mano | classifica per gioco poco affidabile | un solo ingresso, 5 s tra chiamate, tempi minimi plausibili; dichiarato nella spec; il saldo resta protetto dalle sue funzioni |
| Migrazione applicata al database vero | dati di produzione | solo additiva, applicata dopo conferma esplicita, advisors controllati |
| Peso di sql.js (~1 MB tra wasm e js) | carico su 4G | solo dopo «Apri la console», cache del browser, `wasm` servito da Pages con `application/wasm` (verificato da Playwright: `instantiateStreaming` senza errore di MIME, altrimenti ripiego su `instantiate`) |
| Query infinita o pesante | tab bloccata | Worker + `terminate()` a 3 s, `hard_heap_limit`, 1000 righe |
| Regressione nei giochi per la riga delle statistiche | partite rotte | chiamata con `?.`, dentro `try`, aggiunta dopo la chiusura della mano; suite dei giochi e giro Playwright per ogni gioco |
| CSS 3D lento su iPhone vecchi con 12 casse a sei facce | scatti | `q-bassa` = solo fronte; `content-visibility`; misura con CPU ×4 |
| Animazione FLIP che si inceppa con scroll/resize a metà | cassa fuori posto | annullabile: ogni nuovo evento chiude subito l'animazione e apre il banco nello stato finale |
| Due fonti che tornano a divergere | dati incoerenti | `--controlla` in CI; `aggiungi_gioco.py` scrive solo nel JSON |
| Hash delle schede in conflitto con il ritorno OAuth di Supabase (`#access_token=…`) | accesso rotto | `schede.js` ignora hash con `=`; test dedicato in 2.1 |
| EN generato che perde le chiavi nuove | testi italiani in `/en/` | `check_site.py` già confronta; test IT/EN in ogni task |
| Testi nuovi fuori tono | — | etichette asciutte; frasi lunghe proposte a oakvx nel PR, non decise da sole |

## Criteri di accettazione (globali)

1. Cinque sezioni raggiungibili da barra, tastiera e hash (`/magazzino/#sql` apre la Modalità avanzata) in IT ed EN; avatar e gettoni visibili a destra quando c'è spazio.
2. Nessun carosello: dodici casse su scaffali, ognuna con codice, posizione, categoria, anteprima, nome, descrizione, stato; la cassa esce, si avvicina e si apre in meno di un secondo, l'animazione si salta ed è assente con movimento ridotto.
3. «Scopa», «Giochi di carte», «Voglio giocare a briscola» evidenziano le casse giuste; refusi comuni funzionano.
4. La query del brief gira davvero su SQLite WASM in un Worker; JOIN, aggregazioni, sottoquery e CTE funzionano; scritture rifiutate; query infinita fermata a 3 s; tempo e numero di righe mostrati; storico, esempi, schema, autocompletamento, errori in chiaro; le casse del risultato si trovano sullo scaffale.
5. Laboratorio elenca Quant Lab «in preparazione»; aggiungere un esperimento = una voce nel JSON (+ eventuale pagina), senza toccare la struttura.
6. Saldi, profili, partite salvate e record di prima ci sono ancora; tutti i giochi funzionano come prima.
7. Al primo caricamento nessun WebGL e nessun WASM; tutto usabile su iPhone col dito; CI verde.

## Domande aperte per oakvx (con la scelta che farei)

1. ~~Capannone WebGL~~ — deciso: easter egg fuori dalla vista principale (cordino nascosto, ricerca «capannone», `SELECT * FROM capannone;`).
2. ~~Categorie~~ — deciso: `cards` (francesi) e `sicilian` (siciliane) separate, più il campo `mazzo`/`deck`; Scala 40 sta con le francesi.
3. ~~Classifica~~ — deciso: anche classifiche per gioco, tabella nuova `punteggi` su Supabase (task 2.4).
