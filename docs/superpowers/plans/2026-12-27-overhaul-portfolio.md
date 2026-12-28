# Overhaul del portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** rifare il portfolio perché Home, casi studio e pagine personali vivano tutti sullo stesso laghetto, con un passaggio «dentro la o» fra una pagina e l'altra.

**Architecture:** ogni indirizzo resta un HTML completo, generato da `scripts/genera_sito.py`. Nel browser `assets/sito/avvio.js` accende un solo laghetto, monta il modulo della pagina e affida i clic a `rotte.js`, che scarica la pagina nuova, scambia `#pagina` e tiene viva la stessa acqua. I conti (ore, inquadrature, geometria della lettera, logica delle demo) stanno in moduli puri provati con `node --test`.

**Tech Stack:** HTML, CSS, moduli ES senza dipendenze nuove; Three.js già nel repository; Python 3 per generare le pagine; `node --test` e Playwright per le prove.

**Spec:** `docs/superpowers/specs/2026-12-27-overhaul-portfolio-design.md`

## Global Constraints

- «Il sito pubblico cambia una volta sola, alla fine»: si lavora su `oakvx/gifted-mccarthy-ubxq6k`, PR #87 in bozza, nessun merge.
- «Non si toccano Magazzino, tavoli e gioco 3D (cambiano solo i link del loro menu)». «Non cambiano il PDF del CV e i suoi testi».
- «Nessun suono. Nessun framework né bundler».
- «La parola "Sassuolo" non compare più nelle pagine rifatte», dati strutturati compresi. Ruolo ovunque: «Software engineer». Del lavoro attuale solo nome e ruolo.
- Niente lineette lunghe nei testi nuovi; niente battute in etichette, menu e metadati; niente fatti o numeri inventati.
- Nelle pagine rifatte gli indirizzi sono assoluti (`/assets/…`): il contenuto scambiato vive sotto un altro percorso.
- Le pagine rifatte non caricano `nero.css` né `nero.js`.
- Contrasto 4,5:1 (testo normale) e 3:1 (grande) in ogni scena. Testo mai sotto 13px, comandi alti almeno 44px.
- Passaggio: 1,25 s. Con movimento ridotto la pagina cambia e basta.
- Italiano e inglese insieme: ogni testo nuovo ha la sua chiave in `scripts/pagine/sito/inglese.json` (testi delle pagine) o in `parole.js` (messaggi delle demo).
- Commit a nome oakvx, senza righe che citino strumenti.
- **Cancello:** Chi sono e Fuori orario si costruiscono solo dopo il sì di oakvx ai bozzetti (Task 11).

## Review Focus

1. La pagina nuova non arriva (rete giù, 404, risposta lenta): si segue il link normale, mai una «o» rimasta a metà. → Task 8
2. Due clic di fila, o «indietro» mentre la «o» si apre: si arriva all'ultima pagina chiesta, con un solo `#pagina` nel documento. → Task 8
3. Il sito aperto fra le 17:50 e le 19:42, quando l'ora vera cade in mezzo alle scene: le ore vanno comunque solo avanti. → Task 2
4. Il laghetto non si carica o il dispositivo è lento: le foto prendono il suo posto e i testi restano leggibili. → Task 4
5. Apertura diretta con àncora (`/#contatti`), ricarica a metà pagina, telefono girato: scena e posizione giuste, la parola non copre niente. → Task 5

## File

```
assets/sito/
  base.css casa.css casi.css      stile, sempre tutti e tre (niente lampi allo scambio)
  conti.js                        tra, molle, liscia, mix, chiave
  scene.js                        ore, inquadrature, velo (puro)
  lettera-o.js                    contorni della «o», foro, passo dell'animazione (puro)
  parole.js                       messaggi dinamici it/en
  acqua.js                        il laghetto: accende, segue la scena, onde, foto ferme
  passaggio.js                    l'animazione dentro la «o»
  rotte.js                        clic, storia, scarico, scambio
  avvio.js                        entra da qui ogni pagina rifatta
  pagine/{casa,yag,synk,piko,brat}.js
  prove/{pacchi,prenota,piano,testo}.js   le quattro demo della Home
  foto/ schermi/                  WebP
scripts/genera_sito.py            pagine rifatte (genera_pagine.py resta al Magazzino)
scripts/pagine/sito/{testata,piede}.html, corpi/*.html, inglese.json
scripts/controlla_passaggi.cjs    prove nel browser
```

**Contratto dei moduli di pagina** (`pagine/*.js`) e delle demo (`prove/*.js`):
`export function monta(radice: HTMLElement, sito: Sito): { fotogramma?(t: number, dt: number): void, scena?(y: number, H: number): Meta, smonta(): void }`

**`Sito`** (creato da `avvio.js`): `{ acqua, lingua: 'it'|'en', dice: Record<string,string>, calmo(): boolean, telefono(): boolean }`

**`Meta`**: `{ nome, m, v: [x, z, k], velo, tinta: [r, g, b], meteo: string, passa?: boolean }`

---

### Task 1: Comandi del laghetto e colori più caldi

**Files:** Modify `assets/lago/lago.js`, `assets/lago/giorno.js`; Test `test/sito/giorno.test.mjs`, `test/sito/lago-comandi.test.mjs`

**Interfaces — Produces** (sul controllo restituito da `mount`): `vista(x, z, k)`, `goccia(cx, cy, raggio = .3, forza = .05)`, `briciola(cx, cy, n = 6)`, `copia(canvas, scala = 1)`, `avanti(secondi)`, `get pronto(): boolean`. Coordinate in pixel dello schermo; `x`, `z` da −1 a 1; `k` = quota di laghetto inquadrata.

- [ ] **Step 1: test che falliscono.** In `giorno.test.mjs`: `MOMENTI.tramonto.diffusione` = `[.34,.115,.03]`, alba `[.27,.13,.2]`, notte `[.035,.05,.27]`, giorno `[.03,.2,.14]`, esposizione 1.3 ad alba e tramonto; resta il test «nessun salto». In `lago-comandi.test.mjs`: il sorgente espone i sei nomi nel controllo e `resize` richiama l'inquadratura.
- [ ] **Step 2: eseguirli**, `node --test test/sito/giorno.test.mjs test/sito/lago-comandi.test.mjs`: FAIL.
- [ ] **Step 3: implementare.** L'inquadratura non cambia `hx`/`hz`: i pesci vivono nel laghetto intero, si muove solo la camera. Dopo ogni spostamento si aggiorna anche `acqua.u.vp`.
- [ ] **Step 4: eseguirli**: PASS, e tutti i test del sito restano verdi.
- [ ] **Step 5: commit** «Laghetto: inquadratura, onde, briciole e colori più caldi».

### Task 2: Conti puri: scene e lettera

**Files:** Create `assets/sito/{conti,scene,lettera-o}.js`; Test `test/sito/scene.test.mjs`, `test/sito/lettera-o.test.mjs`

**Interfaces — Produces:**
- `conti.js`: `tra(v,a,b)`, `molle(x)`, `liscia(x)`, `mix(a,b,t)`, `chiave(p, fotogrammi)`.
- `scene.js`: `SCENE`; `oreDi(adesso) → Record<nome, minuti>`; `scenaCasa(nome, {adesso, meteoVero, telefono}) → Meta`; `riva({nome, su, alto}, H) → {nome, su, giu}`; `metaCasa(y, H, rive, opz) → Meta`; `leggiAcqua('x z k minuti velo meteo') → {v, m, velo, meteo}`; `metaCaso(y, H, inizio, rive) → Meta`; `ora(m) → 'HH:MM'`.
- `lettera-o.js`: `FUORI`, `DENTRO` (contorni centrati sullo zero, larghi 770), `bordo(cx, cy, u) → 'path("…")'`, `foro({left, top, width, height}) → [cx, cy, u]`, `passo(q, da, W, H) → {cx, cy, u}`.

- [ ] **Step 1: test che falliscono.** Tabella della spec riga per riga. `oreDi(a)` crescente per ogni `a` da 0 a 1439 e, riportata nelle 24 ore, uguale alla tabella; `contatti` ≡ `a` (mod 1440). Velo sul telefono +0,10 solo sopra 0,15. `metaCasa` continua (nessun salto > 0,08 nel velo fra due pixel) e `passa` vero solo fra due progetti. `metaCaso` a `y = 0` dà la scena iniziale con velo ≥ 0,5. `passo(0)` = porta di partenza; `passo(1)` copre lo schermo (mezza larghezza del foro × u ≥ W/2, idem in altezza) a 1440×900, 390×844 e 2560×1080. Le coordinate di `bordo` stanno nel foro.
- [ ] **Step 2: eseguirli**: FAIL (moduli assenti).
- [ ] **Step 3: implementare** portando i conti del mockup; la partenza di YAG si cerca dopo `adesso + 46`, così anche «Quattro progetti» viene dopo l'ora vera.
- [ ] **Step 4: eseguirli**: PASS. **Step 5: commit** «Conti delle scene e della lettera».

### Task 3: Generatore, stile di base e Home che si legge senza JavaScript

**Files:** Create `scripts/genera_sito.py`, `scripts/pagine/sito/*`, `assets/sito/{base,casa}.css`, `assets/sito/foto/*.webp`, `scripts/foto_scene.cjs`; Modify `index.html` (generato), `scripts/genera_pagine.py` (via le voci rifatte, `PERSON`), `scripts/extract-translations.cjs` (unisce `inglese.json`); Test `test/sito/pagine-nuove.test.mjs`

**Interfaces — Produces:** pagina con `html[data-sito]`, `.acqua` (tela, velo), `#pagina[data-modulo]` che contiene `header.testa`, `main#main`, `footer.piede`; `svg.anello`; `p.orologio`. Porta: `<a class="porta" data-porta="yag" href="/projects/yag/">` con dentro `.porta-o`. Foto ferme: `[data-foto]` con `--foto: url(/assets/sito/foto/…)`, usata dal CSS solo con `html.foto` o senza la classe `js`. Macro dei corpi: `@@porta:id:Nome@@`, `@@lettere:Testo@@`, `@@foto:id:velo:tinta@@`, `@@o@@`.

- [ ] **Step 1: test che falliscono** su ogni pagina rifatta: niente «Sassuolo», niente `nero.css`/`nero.js`, nessun `src`/`href` relativo, un solo `h1`, menu «Lavori, Chi sono, Fuori orario, Contatti, CV», `data-i18n` con traduzione, niente lineette lunghe, JSON-LD con `jobTitle` «Software engineer».
- [ ] **Step 2: eseguirlo**: FAIL.
- [ ] **Step 3: implementare.** Testi e misure dal mockup. `foto_scene.cjs` scatta dal laghetto vero le foto (seme 42, 1600×900) e i ritagli per le porte (480 px).
- [ ] **Step 4: verificare**: test verdi, `python3 scripts/build_static.py && python3 scripts/check_site.py`, schermate con JavaScript spento.
- [ ] **Step 5: commit** «Home nuova: struttura, stile e generatore».

### Task 4: Il laghetto dietro alla pagina

**Files:** Create `assets/sito/{acqua,avvio,parole}.js`; Test `test/sito/acqua.test.mjs`, `test/sito/parole.test.mjs`

**Interfaces — Consumes:** Task 1 e 2. **Produces:** `creaAcqua({strato, tela, velo, orologio, calmo, telefono}) → { accendi(), segui(meta, dt, subito), goccia(x, y, r?, f?), sotto(el, r?, f?, px?, py?), briciola(x, y, n?), onda(x, y, forza), spinta(x, y) → [su, gira], copia(canvas), adesso, meteoVero, viva: boolean, foto(si) }`; `modoFoto({webgl, calmo, robot, livello}) → boolean`.

- [ ] **Step 1: test che falliscono**: `modoFoto` vero senza WebGL, da fermo, per i crawler e al livello 6; `spinta` si spegne dopo 3 s; `parole.it` e `parole.en` hanno le stesse chiavi.
- [ ] **Step 2–4: implementare e provare.** Se il modulo del laghetto non si scarica o `mount` lancia un errore si passa alle foto. `?ora=` e `?meteo=` valgono per l'ora e il tempo «di adesso». «Ferma le animazioni» usa la memoria di oggi (`localStorage motion`) e passa alle foto.
- [ ] **Step 5: commit** «Laghetto che segue la pagina».

### Task 5: Movimento della Home

**Files:** Create `assets/sito/pagine/casa.js`, `assets/sito/prove/{pacchi,prenota,piano,testo}.js`; Test `test/sito/prove.test.mjs`, `test/sito/casa.test.mjs`

**Interfaces — Produces:**
- `casa.js`: `zoomParola(p, {W, H, larga}) → {s, dx, dy, copre: 0..1}`; `monta`.
- `pacchi.js`: `avanza(pacco, dt, spento) → pacco`; `prenota.js`: `esito(i, presi) → {ok: true} | {ok: false, perche: 'chiuso'} | {ok: false, perche: 'preso', chi}`; `piano.js`: `PASSI`, `dopo(stato) → stato`; `testo.js`: `parole(T) → {riga, viste: number[]}`.

- [ ] **Step 1: test che falliscono**: a `p = 0` la parola è intera e «Quattro progetti» invisibile, a `p = 1` è coperto e visibile; con B spento nessun pacco arriva a B e quelli di A arrivano; le ore 14:30, 15:00 e 16:00 si scontrano con chi c'è già, 17:30 è «chiuso», 15:30 passa; Piko non esce da `attesa` senza un sì e «Rifiuta» non esegue niente; il testo a 2,95 s mostra «codice e grafica».
- [ ] **Step 2–4: implementare e provare**, poi nel browser: apertura diretta di `/#contatti`, ricarica a metà pagina, 390×844, movimento ridotto.
- [ ] **Step 5: commit** «Home viva: parola, demo e percorso».

### Task 6: Casi studio, struttura e testi

**Files:** Create `assets/sito/casi.css`, `scripts/pagine/sito/corpi/{yag,synk,piko,brat}.html`, `assets/sito/schermi/*.webp`; Modify `projects/{yag,synk,piko,brat-animator}/index.html` (generati), `test/sito/progetti.test.mjs`; Test in `pagine-nuove.test.mjs`

- [ ] **Step 1: test che falliscono**: per ogni caso quattro `h2` nell'ordine Problema, Scelta, Prova, Cosa manca; link al codice; porta al caso dopo (yag → synk → piko → brat → yag); ogni immagine con misure e testo alternativo in due lingue; niente «MediaRecorder» come riserva; «19» e «8 novembre 2026» insieme.
- [ ] **Step 2–4: implementare** convertendo i corpi del mockup in HTML fermo: senza script si legge tutto e la scena di Synk è un elenco. I numeri che invecchiano si ricontrollano sui repository.
- [ ] **Step 5: commit** «Casi studio nuovi: testi, schermate e stile».

### Task 7: Casi studio, movimento

**Files:** Create `assets/sito/pagine/{caso,yag,synk,piko,brat}.js`; Test `test/sito/casi.test.mjs`

**Interfaces — Produces:** `caso.js`: `comune(radice, sito)` (titoli, lenti, scena da `data-acqua`). Puri: `yag.peso(v) → {byte, esito: 'passa'|'allarga'|'troppo'}`; `synk.passoDi(p) → 0..3`, `synk.carte(p) → Record<nome, [x, y, gradi, opacità]>`; `piko.fin(l, {si, entrato}) → lunghezza`; `brat.caduti(...)`.

- [ ] **Step 1: test che falliscono**: `peso` a 1 MiB passa, a 1 MiB + 1 byte «allarga», sopra 8 MiB «troppo»; in Synk la carta «Eccomi!» non si vede prima di p = .77 e il COMMIT viene dopo il BEGIN; in Piko la linea non supera «Aspetta te» senza il sì.
- [ ] **Step 2–4: implementare e guardare** ogni sezione sull'acqua vera: le inquadrature che non funzionano si correggono in `data-acqua`.
- [ ] **Step 5: commit** «Casi studio vivi».

### Task 8: Dentro la «o»

**Files:** Create `assets/sito/{passaggio,rotte}.js`, `scripts/controlla_passaggi.cjs`; Modify `assets/nero/cursori.js`, `test/sito/cursori.test.mjs`; Test `test/sito/rotte.test.mjs`

**Interfaces — Produces:** `rotte.js`: `daSeguire(evento, link, qui) → URL | null` (null per nuova scheda, tasto centrale, download, altri siti, Magazzino, gioco, cambio lingua, stessa pagina); `avviaRotte(sito, {monta, smonta})`; evento `sito:pagina` su `window` dopo ogni scambio. `passaggio.js`: `apri(da, strati, {durata: 1250}) → Promise`, `chiudi(verso, strati) → Promise`.

- [ ] **Step 1: test che falliscono** su `daSeguire` (un caso per ogni null) e sui cursori, che cambiano canale con `sito:pagina`.
- [ ] **Step 2: `controlla_passaggi.cjs`** (Playwright, fallisce con codice 1): Home → YAG → Synk → Torna ai lavori → indietro/avanti; titolo, `lang`, fuoco sull'`h1`, posizione ripristinata entro 4 px, un solo `#pagina`; rete spenta e 404 → navigazione normale; doppio clic e «indietro» durante l'animazione; computer e telefono, movimento ridotto, senza WebGL, it e en; nessun errore in console.
- [ ] **Step 3: implementare.** Un passaggio alla volta: una richiesta nuova durante l'animazione la conclude subito e parte dalla pagina arrivata. Con `hasUAVisualTransition` niente animazione.
- [ ] **Step 4: eseguire** test e script: PASS. **Step 5: commit** «Si passa dentro la o».

### Task 9: Contrasto e controlli su Home e casi

**Files:** Modify `scripts/controlla_contrasto.cjs`, `scripts/controlla_browser.cjs`, `scripts/check_site.py`

- [ ] **Step 1:** lo script del contrasto scorre ogni pagina rifatta sezione per sezione, aspetta la scena e misura sui pixel dell'acqua, computer e telefono; esce con 1 se una misura è sotto soglia.
- [ ] **Step 2:** correggere veli e ombre finché passa. **Step 3:** `controlla_browser.cjs` pulito su tutte le pagine rifatte. **Step 4: commit** «Contrasto misurato sull'acqua».

### Task 10: Pulizia del vecchio di Home e casi

- [ ] Togliere moduli, stili, immagini e test che nessuna pagina usa più (prisma, muro, stop, pacchetti, prenota, linea-tempo, skyline…) dopo `grep` su Magazzino e gioco. Test e controlli del repository verdi. Commit.

### Task 11: Bozzetti di Chi sono e Fuori orario (cancello)

- [ ] Due tavole nel progetto Claude Design che esiste già, computer e telefono, con testi veri. Chi sono: mattina, storia, percorso lungo, metodo (cinque regole, quattro passi), strumenti. Fuori orario: notte fonda con lucciole, contenuti di oggi, «In ascolto», commit del sito, ingresso al Magazzino. **Fermarsi e chiedere il sì a oakvx.**

### Task 12: Chi sono e Fuori orario

- [ ] Come i Task 6 e 7, sui bozzetti approvati. `/chi-sono/#metodo` esiste. Le soluzioni dei giochi restano dietro un comando.

### Task 13: Archivio e casi minori

- [ ] `/lavori/` con middleManPS4, Beautify, Spinotto Felice e i lavori piccoli; riga «Gli altri lavori» sotto Brat Animator; i tre casi con le quattro domande, una scena propria e una schermata vera a testa.

### Task 14: Pagine a fondo sito e rimandi

- [ ] `/sicurezza/`, `/stile/`, `/privacy/`, `/crediti/`, `/com-era/`, 404: stessi testi, corretti dove i fatti cambiano (pistola, carta, dati nel browser). Rimandi `/metodo/`, `/servizi/`, `/contatti/` anche in `/en/`, fuori dalla sitemap. Test sui rimandi.
- [ ] Link del menu del Magazzino verso pagine che esistono ancora.

### Task 15: Inglese, immagini social, README, controlli finali

- [ ] Rilettura dei testi inglesi; `genera_social.mjs` col nuovo aspetto per le pagine rifatte, Magazzino invariato.
- [ ] Ricontrollo dei numeri che invecchiano. README. Ultima pulizia di file e test.
- [ ] Tutti i controlli del workflow, `controlla_browser.cjs`, `controlla_passaggi.cjs`, `controlla_contrasto.cjs` verdi. Prova di fluidità a oakvx sui suoi dispositivi. Nessun merge senza il suo sì.
