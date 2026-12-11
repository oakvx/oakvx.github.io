# Magazzino — architettura ed esperienza (design)

Data: 2026-12-11. Brief di oakvx: «MAGAZZINO — Architecture & Experience Redesign» (sezioni 01–09).
Piano di esecuzione: `docs/superpowers/plans/2026-12-11-magazzino-architettura.md`.

## 1. Stato attuale (analisi)

**Pagina.** `magazzino/index.html` è generata da `scripts/genera_pagine.py` a partire da
`scripts/pagine/corpi/magazzino.html`; la versione inglese `en/magazzino/` è generata da `scripts/build_static.py`
con il dizionario `assets/nero/i18n-en.js` (chiavi `data-i18n`). CI (`.github/workflows/site-check.yml`) esegue i test
`node --test test/sito/*.test.mjs`, rigenera `en/` e fallisce se non è committato, poi `scripts/check_site.py`.

**Layout.** `.mgp-griglia` = colonna sinistra con il profilo stile Discord (`discord.js`, `social.js`) + pannello a
schede (`schede.js`, tablist accessibile già pensata per «una sezione nuova = un tab + un tabpanel»).
Due schede: *Magazzino* e *Il tuo conto*.

**Le casse oggi esistono in quattro copie scollegate:**
1. markup HTML del carosello (`<li class="gioco-card" data-cassa>` × 12, con `.cassa3d` CSS-3D, testi `mg.*`);
2. `CASSE` in `assets/magazzino/corsia.js` (id, codice `A-01…B-07`, emblema, aperta, href, livello) per la scena WebGL;
3. `BATTUTE.casse` in `magazzino.js`;
4. le voci in `scripts/genera_pagine.py` (PAGES, SEO, JSON-LD) e `scripts/aggiungi_gioco.py` che le cuce tutte.
Più i contatori scritti a mano («10 aperte · 2 in arrivo», nel nastro e nell'invito).

**Navigazione delle casse.** `binario.js` = carosello orizzontale (rotella → scroll orizzontale, trascinamento).
`magazzino.js` + `magazzino3d.js` (47 KB) + `corsia.js` = capannone WebGL three.js con scaffali Poly Haven, magazziniere,
cordino della luce, presenza amici; parte **automaticamente** dopo la saracinesca. Ha già IntersectionObserver,
`visibilitychange` e pixel ratio adattivo, ma resta una scena sempre caricata.

**Identità.** `piastrelle.js` (maiolica blu/bianca, Sassuolo), saracinesca, lamiera, cartone, nastro segnaletico,
fiche, carte siciliane, polaroid del magazziniere, `disco.js` (ascolti), font Bricolage/Caveat/Special Elite.

**Dati utente da conservare (nessuna migrazione distruttiva):**
- `localStorage`: `oakvx-gettoni-v1`, `oakvx-partita-<gioco>-v1` (incl. `campo-minato-record`, `sudoku-record`),
  `lang`, `motion`; `sessionStorage`: `oakvx-saracinesca`, `oakvx-magazzino-luce`.
- Supabase (`docs/supabase/001_profili_e_gettoni.sql`): `profili`, `movimenti`, `amicizie`, RPC `punta/incassa/ricarica`.
  Unica modifica allo schema remoto: la migrazione additiva `002_classifiche_per_gioco.sql` (D7).

**Criticità.** Dati duplicati (sopra); carosello unico metodo di esplorazione; WebGL avviato senza richiesta;
classifica sepolta dentro «Il tuo conto»; nessuna statistica per gioco oltre ai due record locali;
il test `magazzino-pagina.test.mjs` fissa a 2 il numero di schede.

## 2. Decisioni

### D1 — Fonte unica: `assets/magazzino/dati/inventario.json`
Un file JSON scritto a mano, bilingue, che contiene categorie, posizioni, giochi (casse), esperimenti.
`scripts/genera_inventario.py` (solo libreria standard Python) ne deriva **tutto** il resto:

| Prodotto generato | Chi lo usa |
| --- | --- |
| blocco HTML degli scaffali tra `<!-- inventario:inizio -->` e `<!-- inventario:fine -->` in `scripts/pagine/corpi/magazzino.html` | pagina (funziona senza JS, indicizzabile) |
| `assets/magazzino/dati/inventario.js` (`window.OAKVX.inventario = {...}`) | scaffale, ricerca, corsia.js, laboratorio, classifica |
| `assets/magazzino/dati/inventario.sql` (dump deterministico `CREATE` + `INSERT`) | database SQLite nel Worker |
| blocco generato tra marcatori in `assets/nero/i18n-en.js` (`inv.<id>.nome`, `inv.<id>.riga`, `inv.cat.<id>`, …) | `build_static.py` per `en/` |
| contatori (`inv.conta.aperte`, …) | cartello, nastro, invito |

`--controlla` rigenera in memoria e fallisce se i file committati differiscono (passo CI, come per `en/`).
Il `.sqlite` binario non si committa: il dump testuale è diffabile e lo stesso per tutti.

Schema del JSON (versione 1):
```json
{
  "versione": 1,
  "categorie": [{ "id": "cards", "nome": {"it": "Giochi di carte", "en": "Card games"},
                  "parole": {"it": ["carte", "mazzo"], "en": ["cards", "deck"]} }],
  "posizioni": [{ "codice": "A-01", "corsia": "A", "campata": 1, "livello": 0, "posto": 1 }],
  "giochi": [{ "id": "briscola", "codice": "A-02", "cartella": "briscola/", "categoria": "cards",
               "stato": "aperta", "mazzo": "siciliano", "nome": {"it": "Briscola", "en": "Briscola"},
               "riga": {"it": "Carte siciliane, uno contro uno. …", "en": "…"},
               "copertina": "copertine/briscola.webp", "emblema": "carta-asso",
               "giocatori": [1, 2], "gettoni": false, "aggiunto": "2026-11-27",
               "battuta": {"it": "Briscola. Occhio alla briscola.", "en": "Briscola. Keep an eye on the trump."},
               "parole": {"it": ["siciliane", "briscola", "carte"], "en": ["trump"]} }],
  "esperimenti": [{ "id": "quant-lab", "stato": "in-preparazione", "nome": {"it": "Quant Lab", "en": "Quant Lab"},
                    "riga": {"it": "…", "en": "…"}, "cartella": null, "tecnologie": [], "aggiunto": null }]
}
```
Stati di una cassa: `aperta` | `in-arrivo` | `manutenzione`. Categorie (id in inglese perché sono anche
valori SQL, come nell'esempio del brief), separate per decisione di oakvx (2026-12-11), perché Scala 40 non si gioca
con le siciliane:

| categoria | giochi |
| --- | --- |
| `sicilian` (carte siciliane) | briscola, scopa |
| `cards` (carte francesi) | scala-40, solitario |
| `casino` | blackjack, roulette, texas |
| `puzzle` | campo-minato, sudoku |
| `board` (da tavolo) | dama, forza-4 |
| `music` | wrapped |

Ogni gioco ha anche `mazzo`: `"siciliano"` | `"francese"` | `null` (blackjack e texas: francese; roulette: null).
Così «giochi di carte» trova tutti quelli con un mazzo, casinò compreso, e nessun gioco siciliano finisce con le
francesi. In SQL è la colonna `games.deck` (`'sicilian'`, `'french'` o `NULL`).
I testi `riga` attuali (`mg.bj`, `mg.br`, …) si spostano nel JSON **senza riscriverli**.

### D2 — Navigazione a cinque sezioni sulla tablist esistente
`schede.js` resta il motore (tab + tabpanel, frecce/Home/Fine). Le schede diventano:
`#magazzino` · `#laboratorio` · `#classifica` · `#sql` (etichetta «Modalità avanzata») · `#conto`.
L'hash seleziona la scheda (`schede.js` lo fa già con `pannello-<hash>`) e ora viene anche **scritto**
(`history.replaceState`), così ogni sezione è condivisibile. Ispirazione Discord: barra tipo elenco canali
(icona + nome, pillola a sinistra della voce attiva, contatori come badge), non la sua palette.
A destra della barra un «distintivo» con avatar (`avatar.js`/`conto.js`) e saldo (`deposito.js`, `[data-gettoni]`);
sotto i 720 px la barra diventa una barra inferiore fissa con icone ed etichette brevi (bersagli ≥ 44 px), il distintivo
resta in alto. Le etichette restano asciutte (vedi «Testi»).

### D3 — Scaffalature in CSS 3D, WebGL solo su richiesta
Lo scaffale principale è **HTML + CSS 3D** (le `.cassa3d` già esistenti, sopra montanti e ripiani in lamiera
con le texture `lamiera*.webp`): niente WebGL per esplorare. Una corsia = una griglia di campate × livelli presa da
`posizioni`; ogni cassa mostra codice, posizione (`A · campata 1 · livello 0`), categoria, anteprima (copertina),
nome, riga, stato (timbro `IN ARRIVO` / `MANUTENZIONE`). Filtri per categoria come cartelli appesi alla corsia.
Selezione: la cassa scorre fuori dal ripiano (translateZ), vola al centro (FLIP verso un `<dialog>`), il coperchio
`.cassa3d__sopra` si apre, compaiono dettagli e «Gioca». Durata totale ≤ 900 ms. «Salta» (bottone + `Esc` +
secondo clic) e preferenza ricordata (`oakvx-scaffale-salta-v1`); con `html.calm` l'apertura è immediata.
Il capannone WebGL (`magazzino3d.js`) diventa un **easter egg** (decisione di oakvx, 2026-12-11): sparisce dalla
vista principale (nessun bottone, nessun riquadro, niente nel testo della pagina) e si apre a tutto schermo, in un
`<dialog>`, solo da tre accessi nascosti: (1) un cordino della luce piccolo e senza etichetta appeso in cima
all'ultima campata dello scaffale (`aria-label` «Cordino della luce» per chi usa lo screen reader); (2) cercare
«capannone» o «luce» nella ricerca; (3) in Modalità avanzata la query `SELECT * FROM capannone;` (una vista
`capannone` nel dump, che restituisce una riga sola con il suggerimento). Si carica con `import()` solo lì, si
distrugge alla chiusura; con `q-bassa` o senza WebGL il cordino non c'è. Il magazziniere e la presenza degli amici
restano dentro il capannone.
`binario.js` (carosello) viene rimosso.

### D4 — Ricerca locale, nessun LLM
`assets/magazzino/ricerca.js`, funzioni pure: normalizza (minuscole, senza accenti, apostrofi), toglie le parole vuote
IT/EN («voglio», «giocare», «a», «un», «gioco», «di», «i want», «to play», …), espande i sinonimi (parole del gioco +
della categoria + tabella `SINONIMI` comune: «carte»→cards/sicilian, «casinò»→casino, «rompicapo»→puzzle, …),
confronta con Damerau-Levenshtein (soglia 0 fino a 3 lettere, 1 fino a 6, 2 oltre) e prefissi. Punteggio:
nome esatto 100, nome approssimato 60, parola del gioco 40, categoria 25. Restituisce `[{id, punteggio, perche}]`.
L'interfaccia evidenzia le casse trovate (le altre si oscurano, la prima va in vista), annuncia «3 casse trovate» in
`aria-live`, e con un solo risultato forte propone «Apri Briscola».

### D5 — SQLite vero nel browser: sql.js (WebAssembly) in un Web Worker
- Libreria: **sql.js** (MIT), versione fissata al momento del vendoring, in `assets/vendor/sqljs/`
  (`sql-wasm.js`, `sql-wasm.wasm`, `LICENSE`, `LEGGIMI.md` con versione e SHA-256), come `assets/vendor/supabase/`.
  Si scarica **solo** quando si apre la scheda «Modalità avanzata».
- Il Worker (`assets/magazzino/sql/worker.js`) carica il dump `inventario.sql`, inserisce le statistiche locali del
  visitatore in `player_stats`, poi `PRAGMA query_only = ON`.
- Sola lettura su tre livelli: (1) si accetta una sola istruzione che inizi con `SELECT`, `WITH`, `VALUES` o
  `EXPLAIN` (dopo commenti e spazi); (2) `query_only`; (3) il database è una copia in memoria nel browser del
  visitatore: anche un'evasione tocca solo la sua copia, che si ricrea dal dump.
- Limiti: tempo 3000 ms misurato dal thread principale → `worker.terminate()` e nuovo Worker (copre anche le CTE
  ricorsive infinite); `PRAGMA hard_heap_limit = 33554432` (32 MiB); al massimo 1000 righe restituite (`troncato: true`).
- Schema SQL (nomi in inglese):
  ```sql
  categories(id TEXT PRIMARY KEY, name TEXT, name_en TEXT)
  locations(code TEXT PRIMARY KEY, aisle TEXT, bay INTEGER, level INTEGER, slot INTEGER)
  games(id TEXT PRIMARY KEY, code TEXT UNIQUE, name TEXT, name_en TEXT, category TEXT REFERENCES categories(id),
        description TEXT, description_en TEXT, status TEXT, deck TEXT, players_min INTEGER, players_max INTEGER,
        uses_chips INTEGER, url TEXT, added_on TEXT)
  inventory(crate_code TEXT PRIMARY KEY REFERENCES locations(code), game_id TEXT UNIQUE REFERENCES games(id),
            label TEXT)
  experiments(id TEXT PRIMARY KEY, name TEXT, name_en TEXT, status TEXT, description TEXT, description_en TEXT,
              url TEXT, added_on TEXT)
  player_stats(game_id TEXT PRIMARY KEY REFERENCES games(id), played INTEGER, won INTEGER,
               best_time_s INTEGER, chips_won INTEGER, updated_at TEXT)   -- solo dati locali di chi guarda
  ```
  La query del brief (`SELECT * FROM games WHERE category = 'cards' ORDER BY name;`) funziona così com'è.
- Editor scritto a mano (nessuna dipendenza, coerente col sito): `<textarea>` vera sopra un `<pre>` colorato da un
  tokenizzatore puro; autocompletamento da parole chiave + tabelle e colonne lette da `sqlite_schema`/`pragma_table_info`;
  `Ctrl/⌘+Invio` esegue, `Tab`/`Invio` accetta il suggerimento, `Esc` lo chiude.
- Intorno: albero dello schema (clic = inserisce il nome), tabella dei risultati, «N righe · X ms», storico locale
  (ultime 30, `oakvx-sql-storico-v1`), query di esempio (filtro, JOIN, GROUP BY, sottoquery, CTE, CTE ricorsiva
  sulla corsia), errori tradotti in IT/EN con suggerimento («La tabella “game” non c'è. Forse “games”?»).
- «Trova sullo scaffale»: se il risultato ha una colonna `id`, `game_id`, `code` o `crate_code` che corrisponde a
  casse note, compare il bottone che porta a `#magazzino` ed evidenzia quelle casse con la stessa API della ricerca.

### D6 — Laboratorio come registro di esperimenti
Gli esperimenti stanno in `inventario.json → esperimenti` (e nella tabella `experiments`). La scheda Laboratorio
li elenca come banchi da lavoro; un esperimento con `cartella` ha la sua pagina `magazzino/laboratorio/<cartella>/`
generata come le pagine dei giochi; senza `cartella` mostra il cartellino «in preparazione». Contratto documentato
in `docs/componenti.md`; `scripts/aggiungi_gioco.py` impara `--esperimento`. Quant Lab entra solo come voce
`in-preparazione`: nessun simulatore, nessun dato finanziario, nessuna chiamata di rete.

### D7 — Classifica e statistiche
`assets/magazzino/statistiche.js` tiene `oakvx-statistiche-v1` (`{ [gioco]: {giocate, vinte, migliorTempo, gettoniVinti, agg} }`),
importa i record esistenti (`campo-minato-record`, `sudoku-record`) senza cancellarli, ascolta `oakvx:movimento`.
I giochi chiamano `window.OAKVX.statistiche?.partita(id, esito)` a fine partita (una riga per gioco, opzionale:
se lo script non c'è non cambia nulla). La scheda Classifica mostra la top 10 dei saldi (query Supabase già in
`conto.js`, spostata), le classifiche per gioco, le tue statistiche, e per gli ospiti un invito a farsi il conto.

**Classifiche per gioco (decisione di oakvx, 2026-12-11: «fai anche una nuova tabella»).** Migrazione
`docs/supabase/002_classifiche_per_gioco.sql`, additiva (non tocca `profili`, `movimenti`, `amicizie`):
```sql
create table public.punteggi (
  utente uuid not null references public.profili(id) on delete cascade,
  gioco text not null check (gioco in ('blackjack','briscola','scopa','scala-40','solitario','campo-minato',
                                       'sudoku','roulette','texas')),
  livello text not null default '' check (length(livello) <= 16),   -- 'facile'/'medio'/… per sudoku e campo minato
  giocate integer not null default 0, vinte integer not null default 0,
  miglior_tempo integer,                                             -- secondi, solo giochi a tempo
  ultima timestamptz not null default now(),
  primary key (utente, gioco, livello)
);
```
RLS: lettura per tutti (serve alla classifica, come `profili`), nessuna scrittura diretta dal browser. Unica porta
d'ingresso la funzione `security definer` `registra_partita(gioco text, livello text, vinta boolean, tempo integer)`:
utente = `auth.uid()` (ospiti esclusi), al massimo una chiamata ogni 5 s per utente e gioco, tempo minimo plausibile
(sudoku ≥ 30 s, campo minato ≥ 1 s, altri `null`), `miglior_tempo = least(...)` solo se `vinta`.
Viste di lettura `classifica_vittorie(gioco)` e `classifica_tempi(gioco, livello)` (top 10 con `profili.nome`, `avatar`).
Limite dichiarato: senza logica di gioco sul server un punteggio si può falsificare chiamando la funzione a mano;
i limiti sopra rendono la cosa noiosa, non impossibile. Accettabile per gettoni che non valgono niente; la pagina
Privacy dice che nome e punteggi sono pubblici. Il saldo continua a muoversi solo con `punta/incassa/ricarica`.


### D8 — Prestazioni e qualità adattiva
`OAKVX.qualita` (`'alta' | 'media' | 'bassa'`) da `deviceMemory`, `hardwareConcurrency`, `saveData`, `calm`:
in `bassa` le casse mostrano solo il fronte (niente sei facce con preserve-3d), niente polistirolo, niente ombre
sfumate; le piastrelle non si crepano. Copertine con `loading="lazy"` e `decoding="async"`, scaffali fuori vista con
`content-visibility: auto`. Moduli pesanti con `import()` dinamico: capannone, sql.js, editor.

### Testi
Etichette, menu e metadati asciutti; l'ironia solo nei testi veri; ci si presenta come «oakvx»;
nessun dettaglio su famiglia o lavoro dei familiari (note di oakvx già raccolte).
