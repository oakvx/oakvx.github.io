# Magazzino: saracinesca, social, sezioni — piano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nuova pagina `/magazzino/`: saracinesca d'ingresso (three.js su computer, CSS/SVG altrove), colonna social a sinistra (Discord dal vivo via Lanyard + TikTok), pannello a schede a destra con la sezione Magazzino (capannone 3D + giochi di carte); capannone migliore al tocco e alla luce; carte siciliane vere in Scopa e Briscola.

**Architecture:** Script classici IIFE con funzioni pure su `window.OAKVX.*` (testabili con `test/sito/carica.mjs`) e moduli ES per three.js (`*3d.js`), come il resto di `assets/magazzino/`. La pagina si genera da `scripts/pagine/corpi/magazzino.html` con `scripts/genera_pagine.py` (riga 38: elenco di CSS/JS della pagina).

**Tech Stack:** HTML/CSS/JS vanilla, three.js in `/gioco/vendor/three`, Lanyard REST+WebSocket, Python 3 per generazione/controlli, `node --test`, `cwebp`/Playwright per gli asset.

**Spec:** `docs/superpowers/specs/2026-11-30-magazzino-profilo-design.md`

## Global Constraints

- Discord ID `731520125093543998`; Messaggio → `https://discord.com/users/731520125093543998`.
- Colori: cremisi `#C81035`, osso `#E8E6E1`, nero `#050505`, giallo segnaletica `#F2C230`, kraft generato. Niente saracinesca gialla, graffiti, lumaca o grafiche di pzkko.
- Saracinesca: una volta per sessione (`sessionStorage` chiave `oakvx-saracinesca`), `?saracinesca=1` la forza; si apre da sola in ~1,5 s; clic/tocco/Esc la completa; `.calm` → mai mostrata.
- three.js solo se WebGL + `(pointer: fine)` + larghezza ≥ 900px; se non è pronto entro 2000 ms → CSS.
- `en/` non si tocca a mano; stringhe nuove in `assets/nero/i18n-en.js`.
- Bottoni al tocco ≥ 44px. Asset di terzi solo con licenza libera, in `assets/CREDITS.html`.
- Commit `oakvx <oakvx7@gmail.com>`, senza trailer.

## Review Focus

- Lanyard irraggiungibile o socket che cade: resta il profilo fisso, nessun errore in console, nessun «undefined» a schermo.
- Attività con campi mancanti (gioco senza immagini, stato personalizzato con sola emoji, Spotify senza `timestamps`): testo sensato, niente immagini rotte.
- Telefono 390px: nessuno scroll orizzontale; la saracinesca CSS copre tutta la vista anche con la barra del browser che cambia altezza (`100dvh`).
- Ritorno con il tasto Indietro da un gioco (bfcache): la saracinesca non riparte e il capannone non resta congelato.
- Immagine di una carta siciliana che non carica: la carta si vede comunque (ripiego disegnato).

---

### Task 1: Logica Discord (funzioni pure)

**Files:** Create `assets/magazzino/discord.js`, `test/sito/magazzino-discord.test.mjs`

**Interfaces — Produces** `window.OAKVX.discord`:
- `dataDaId(id: string) -> Date` — `(BigInt(id) >> 22n) + 1420070400000n`.
- `avatarUrl(user, size = 256) -> string|null` — `https://cdn.discordapp.com/avatars/<id>/<hash>.<gif|webp>?size=<n>`; `null` senza hash.
- `badgeUrl(primary_guild) -> string|null` — `https://cdn.discordapp.com/clan-badges/<identity_guild_id>/<badge>.png?size=32`; null se `identity_enabled` falso.
- `immagineAttivita(appId, chiave) -> string|null` — `mp:x` → `https://media.discordapp.net/x`; `spotify:x` → `https://i.scdn.co/image/x`; altrimenti `https://cdn.discordapp.com/app-assets/<appId>/<chiave>.png`.
- `vista(dati, lingua: 'it'|'en') -> { nome, username, tag, badge, avatar, stato: 'online'|'idle'|'dnd'|'offline', statoTesto, attivita: null | { tipo: 'spotify'|'gioco'|'stato'|'altro', titolo, riga, immagine, inizio, fine } }` — priorità: Spotify > gioco (type 0) > altro > stato personalizzato (type 4: emoji + testo).
- `avanzamento(inizio, fine, ora) -> number` in [0,1].

- [ ] **Step 1:** Test con il JSON reale di Lanyard (quello dello spec: oakvx!!, oakvxx, tag LUA, online, nessuna attività) più tre casi finti: Spotify con timestamps, gioco senza `assets`, stato personalizzato con sola emoji. Asserzioni: `dataDaId('731520125093543998').toISOString().startsWith('2020-07-11')`; `vista(reale,'it')` → `{nome:'oakvx!!', username:'oakvxx', tag:'LUA', stato:'online', attivita:null}`; gioco senza assets → `immagine === null`; `avanzamento(0,100,150) === 1`; `avatarUrl({id:'1',avatar:'a_x'})` finisce con `.gif?size=256`.
- [ ] **Step 2:** `node --test test/sito/magazzino-discord.test.mjs` → FAIL. **Step 3:** implementa. **Step 4:** PASS. **Step 5:** commit.

### Task 2: Pagina, colonna social e schede (senza saracinesca)

**Files:** Modify `scripts/pagine/corpi/magazzino.html`, `assets/magazzino/magazzino.css`, `scripts/genera_pagine.py:38` (aggiungi `magazzino/discord.js magazzino/social.js magazzino/schede.js`), `assets/nero/i18n-en.js`; Create `assets/magazzino/social.js`, `assets/magazzino/schede.js`, `assets/magazzino/profilo/avatar.webp` (scaricato dal CDN, 256px), asset grafici in `assets/magazzino/arte/` (kraft.webp, nastro.svg, etichetta.svg, adesivi); Test `test/sito/magazzino-pagina.test.mjs`.

**Interfaces — Consumes** `OAKVX.discord.*`. **Produces** HTML: `<aside class="mgp-social">` con `[data-discord]` (dentro `[data-discord-avatar]`, `[data-discord-nome]`, `[data-discord-username]`, `[data-discord-tag]`, `[data-discord-stato]`, `[data-discord-attivita]` hidden, `[data-discord-dal]`) e `[data-tiktok]`; `<div class="mgp-pannello">` con `role="tablist"` (una scheda `#scheda-magazzino`) e `role="tabpanel"` che contiene la `section.mg3d` esistente e le casse.

- [ ] **Step 1:** Test sul file generato `magazzino/index.html` (e `en/`): c'è `href="https://discord.com/users/731520125093543998"`; c'è `role="tablist"` con 1 `role="tab"`; nel tabpanel ci sono `blackjack/`, `briscola/`, `scopa/`, `scala-40/` e non `../gioco/` né `term-titolo`; il profilo fisso contiene `oakvx!!` e `assets/magazzino/profilo/avatar.webp`. → FAIL.
- [ ] **Step 2:** Corpo HTML: testata `magazzino-apertura` sostituita da layout a due colonne (sinistra 340px sticky, destra il pannello); scaffale C rimosso; casse in riquadri-adesivo.
- [ ] **Step 3:** `social.js`: REST `https://api.lanyard.rest/v1/users/<id>` → `vista()` → aggiorna i `data-discord-*`; poi WebSocket `wss://api.lanyard.rest/socket`: ricevuto op 1 `{heartbeat_interval}`, invia op 2 `{subscribe_to_id}`, heartbeat op 3; su `INIT_STATE`/`PRESENCE_UPDATE` riaggiorna; se chiude → REST ogni 60 s. Barra Spotify aggiornata ogni secondo con `avanzamento()`. TikTok: follower da `assets/social/social.json` (`tiktok:oakvx.sh`). Stato annunciato in `aria-live="polite"` solo quando cambia.
- [ ] **Step 4:** `schede.js`: tablist accessibile (frecce, Home/End, `aria-selected`, `hidden` sui pannelli, hash `#magazzino`).
- [ ] **Step 5:** CSS: kraft, nastro, riquadri osso, stato colorato (online `#3BA55C`, idle `#FAA61A`, dnd `#ED4245`, offline grigio), telefono = profilo compatto in alto con «Altro».
- [ ] **Step 6:** `genera_pagine.py && build_static.py`; test PASS; commit.

### Task 3: Saracinesca — controllo e versione CSS/SVG

**Files:** Create `assets/magazzino/saracinesca.js`, Modify `magazzino.html` (in cima a `<main>`: `<div class="saracinesca" data-saracinesca aria-hidden="true">` con 14 stecche `.saracinesca__stecca`), `magazzino.css`, `genera_pagine.py:38`; Test `test/sito/magazzino-saracinesca.test.mjs`.

**Interfaces — Produces** `OAKVX.saracinesca.modo({ calm, vista, forza, webgl, fine, larghezza }) -> 'nessuna'|'3d'|'css'` (calm → nessuna; `vista && !forza` → nessuna; webgl && fine && larghezza ≥ 900 → 3d; altrimenti css) e `ritardoStecca(i, n) -> ms` (dal basso verso l'alto, totale ≤ 1500).

- [ ] **Step 1:** Test della tabella di `modo` (6 casi) e di `ritardoStecca` (crescente, ultimo ≤ 1500). → FAIL.
- [ ] **Step 2:** Implementa; versione CSS: stecche in SVG ondulato cremisi con stencil «MAGAZZINO» e adesivo «oakvx.», ognuna `translateY` verso l'alto con `--ritardo`; `100dvh`; alla fine `hidden`. Clic/tocco/Esc → fine immediata. `pageshow` con `persisted` → nessuna. Uno script inline minimo in `<head>` mette `.saracinesca-chiusa` su `<html>` prima del primo disegno per evitare il lampo della pagina (come il bootstrap dell'ingresso).
- [ ] **Step 3:** PASS; screenshot a 390px a metà apertura; commit.

### Task 4: Saracinesca three.js

**Files:** Create `assets/magazzino/saracinesca3d.js` (modulo ES), Modify `saracinesca.js` (se `modo === '3d'` importa il modulo; timeout 2000 ms → CSS).

**Interfaces — Produces** `export async function creaSaracinesca(contenitore, { lingua }) -> { apri(): Promise<void>, completa(): void, distruggi(): void }`.

- [ ] **Step 1:** Lamiera ondulata: 14 stecche con geometria a onda, materiale metallico cremisi (roughness ~.45, metalness ~.6), texture canvas con stencil e adesivo; luce radente che scorre; le stecche si arrotolano su un rullo in alto (rotazione attorno all'asse del rullo quando lo raggiungono). Durata 1500 ms, poi `distruggi()`.
- [ ] **Step 2:** Verifica in Playwright a 1440×900: nessun errore, canvas presente durante l'apertura, assente dopo 2,5 s; screenshot a metà. Commit.

### Task 5: Capannone nel riquadro, tocco e luce

**Files:** Modify `assets/magazzino/magazzino3d.js`, `assets/magazzino/magazzino.js`, `assets/magazzino/corsia.js`, `test/sito/magazzino-corsia.test.mjs`, `magazzino.css`.

- [ ] **Step 1:** Test: `CASSE` ha 11 casse, 4 aperte (`blackjack, briscola, scopa, scala-40`), 7 chiuse; nuova `corsia.gesto(dx, dt) -> -1|0|1` (strisciata se |dx| ≥ 40px e dt ≤ 600 ms; segno opposto a dx). → FAIL.
- [ ] **Step 2:** Togli `gioco-3d` e `terminale` da `CASSE` (e le battute in `magazzino.js`). Strisciata → cassa precedente/successiva; tocco su cassa aperta già selezionata → Gioca. Bottoni della barra ≥ 44px.
- [ ] **Step 3:** Luce accesa: emisfero e neon più alti, `toneMappingExposure` ~1.35, faro sul magazziniere; al buio un minimo ambientale per vedere la lampada. La scena vive nel riquadro della scheda (altezza `min(62vh, 560px)`), rendering in pausa quando la scheda è nascosta (già c'è `io`: aggiungi il controllo `hidden` del pannello).
- [ ] **Step 4:** PASS; screenshot desktop e 390px con luce accesa; commit.

### Task 6: Carte siciliane vere

**Files:** Create `assets/magazzino/carte-siciliane/*.webp` (40 + `dorso.webp`), `assets/magazzino/carte-siciliane/LEGGIMI.md` (fonte, autore, licenza); Modify `assets/magazzino/disegno.js`, `assets/magazzino/scopa3d.js`, `assets/CREDITS.html`; Test `test/sito/magazzino-disegno.test.mjs`.

**Interfaces — Produces** `OAKVX.disegno.immagineSiciliana(seme, valore) -> string` (percorso relativo `assets/magazzino/carte-siciliane/<seme>-<valore>.webp`); le funzioni di disegno esistenti, per le siciliane, mettono l'immagine con l'SVG disegnato come ripiego (`onerror`).

- [ ] **Step 1:** Trova su Wikimedia Commons un mazzo siciliano completo in PD/CC0/CC-BY(-SA) (serve sbloccare `commons.wikimedia.org` e `upload.wikimedia.org` nell'ambiente: chiedere all'utente). Annota fonte e licenza.
- [ ] **Step 2:** Scarica, ritaglia/scala a 200×330, converti in WebP q80, nomi `denari|coppe|spade|bastoni-1..10.webp`.
- [ ] **Step 3:** Test: `immagineSiciliana('denari', 7)` = `assets/magazzino/carte-siciliane/denari-7.webp`; esistono tutti i 40 file + dorso. → FAIL → implementa → PASS.
- [ ] **Step 4:** `scopa3d.js`: texture della carta da immagine (`TextureLoader`), ripiego sulla canvas di oggi. Briscola 2D usa lo stesso `disegno.js`.
- [ ] **Step 5:** Screenshot Scopa e Briscola; commit.

### Task 7: Rifinitura e verifica finale

- [ ] **Step 1:** Stringhe EN in `i18n-en.js`; `python3 scripts/genera_pagine.py && python3 scripts/build_static.py`.
- [ ] **Step 2:** `node --test 'test/sito/*.test.mjs'`, `node --test 'gioco/test/unit/*.test.mjs'`, `python3 scripts/check_site.py`, `node scripts/controlla_browser.cjs --solo /magazzino/,/magazzino/scopa/,/magazzino/briscola/` → tutto verde.
- [ ] **Step 3:** Prova a mano dei punti di Review Focus (rete bloccata per Lanyard, 390px, Indietro da un gioco). Aggiorna lo stato dello spec. Commit e push.
