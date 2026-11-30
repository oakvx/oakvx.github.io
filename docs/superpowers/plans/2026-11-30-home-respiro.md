# Home con più respiro — piano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Home più calma: apertura essenziale, numeri spostati nella sezione dei commit, firma del metodo con link grandi, testata leggibile, niente segnapagina.

**Architecture:** Si modificano il corpo sorgente `scripts/pagine/corpi/index.html`, la testata comune `scripts/pagine/testata.html`, `assets/nero/nero.css` e `assets/nero/nero.js`; poi si rigenerano le pagine (IT con `genera_pagine.py`, EN e sitemap con `build_static.py`). Un test strutturale in `test/sito/` protegge il risultato.

**Tech Stack:** HTML/CSS/JS vanilla, Python 3 (generazione e controlli), `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-30-home-respiro-design.md`

## Global Constraints

- Palette invariata (nero #050505, bianco caldo #E8E6E1, cremisi #C81035, grafite #292929), niente vetro (`backdrop-filter`).
- Font invariati: Fraunces, Archivo, Cascadia Code.
- `en/` non si modifica a mano: si rigenera con `python3 scripts/build_static.py`.
- Nessuna sezione tolta, nessun testo riscritto oltre alla firma; nessuna battuta su etichette e metadati.
- `prefers-reduced-motion` / `.calm` spengono le animazioni nuove.
- Commit con autore `oakvx <oakvx7@gmail.com>`, senza trailer.

## Review Focus

- Mobile 390px: l'apertura senza pannello non deve lasciare buchi o sovrapposizioni con la scultura.
- Senza rete (social.json o API GitHub non raggiungibili): i nuovi campi nella sezione commit mostrano "—", nessun errore JS.
- Pagina inglese: le chiavi i18n spostate (`home.liveFollowers`, `home.liveRepos`, `home.liveActivity`) si traducono anche nella nuova posizione.
- Testata sopra la timeline "Percorso" (sticky): nessun testo leggibile dietro il marchio.
- Tutte le altre pagine: tolto il segnapagina, nessun errore da `initScorrimento`.

---

### Task 1: Test strutturale

**Files:**
- Create: `test/sito/home-respiro.test.mjs`

- [ ] **Step 1:** Il test legge `index.html` e `en/index.html` come testo e verifica: assenti `apertura__mirino`, `apertura__vivi`, `apertura__meta`, `apertura__ruoli`, `data-tieni=`, `class="segnapagina`; presenti `data-vivo="tiktok"`, `data-api="repo"`, `data-api="attivita"` dentro la sezione `id="commit-sito"`; presente `class="manifesto__link"` due volte. Legge anche `chi-sono/index.html` e verifica assenza di `class="segnapagina`.
- [ ] **Step 2:** `node --test test/sito/home-respiro.test.mjs` → FAIL.

### Task 2: Apertura essenziale e numeri nella sezione commit

**Files:** `scripts/pagine/corpi/index.html`, `assets/nero/nero.css`, `assets/nero/nero.js`

- [ ] **Step 1:** In `index.html` togli dall'apertura: `.apertura__mirino`, `dl.apertura__vivi`, `p.apertura__meta`, `ul.apertura__ruoli`, `div.apertura__azione` (bottone "Tieni premuto"). La scultura resta interattiva tenendo premuto (gestito in `nero.js` sull'`.apertura`).
- [ ] **Step 2:** In `dl.cantiere__dati` aggiungi tre righe: TikTok @oakvx.sh (`<b data-vivo="tiktok">—</b> <span data-i18n="home.liveFollowers">follower</span>`), Repo pubblici (`data-i18n="home.liveRepos"`, `<dd data-api="repo">—</dd>`), Ultima attività su GitHub (`home.liveActivity`, `<dd data-api="attivita">—</dd>`). Ora e totale commit non si duplicano (già in testata e in sezione).
- [ ] **Step 3:** In `nero.js` `initVivi()`: il contenitore diventa `$('#commit-sito')`; resta solo il ramo TikTok (togli commit/barre/ultimo, già coperti dalla sezione).
- [ ] **Step 4:** In `nero.css` togli le regole morte (`.apertura__mirino/cerchio/croce/nota`, `.apertura__vivi`, `.apertura__barre`, `.apertura__meta`, `.apertura__ruoli`, `.apertura__azione`) e risistema `.apertura__piede`: intro a sinistra (colonne 1–7), stato sotto; titolo e scultura con più aria (apertura alta `100svh`, piede staccato dal fondo).

### Task 3: Firma del metodo

**Files:** `scripts/pagine/corpi/index.html`, `assets/nero/nero.css`

- [ ] **Step 1:** `p.manifesto__firma` diventa: firma `<p class="manifesto__firma" data-i18n="home.manifestoSign">— oakvx, Sassuolo</p>` in corsivo Fraunces (bianco-60), poi `<div class="manifesto__azioni">` con i due `<a>` attuali (stessi `href`, `data-velo-n`, chiavi i18n), ciascuno con classe `manifesto__link` al posto di `filo`.
- [ ] **Step 2:** CSS: `.manifesto__link` serif 400, `clamp(1.6rem, calc(var(--u)*3.2), 2.8rem)`, freccia esistente, filo di 1px che cresce da 0 a 100% (come `.filo`), in colonna su mobile, affiancati con `gap: clamp(2rem, var(--u)*5, 5rem)` da 900px.

### Task 4: Spazi, testata, segnapagina

**Files:** `assets/nero/nero.css`, `scripts/pagine/testata.html`, `assets/nero/nero.js`

- [ ] **Step 1:** `.sezione` padding verticale `clamp(6rem, calc(var(--u)*13), 11rem)`; `.manifesto` uguale; sotto i titoli `.sezione-nota` resta una riga (nessun cambio di testo).
- [ ] **Step 2:** `.testata::before`: sfondo `linear-gradient(var(--nero) 0 60%, rgb(5 5 5 / 0))`, `inset: 0 0 -1.5rem`.
- [ ] **Step 3:** Togli `<p class="segnapagina …">` da `testata.html`, le regole `.segnapagina*` dal CSS, e il ramo `barra` da `initScorrimento()`; togli `.segnapagina` dal selettore di riga 1330.

### Task 5: Rigenera, verifica, commit

- [ ] **Step 1:** `python3 scripts/genera_pagine.py && python3 scripts/build_static.py`.
- [ ] **Step 2:** `node --test 'test/sito/*.test.mjs'` → PASS; `python3 scripts/check_site.py` → OK; `node scripts/controlla_browser.cjs --solo /,/chi-sono/` → nessun problema.
- [ ] **Step 3:** Screenshot home 1440 e 390, IT ed EN; controllo a occhio dei punti di Review Focus.
- [ ] **Step 4:** Commit `Home: più spazio, apertura essenziale, firma del metodo` e push.
