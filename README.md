# oakvx.github.io

<p>
  <a href="https://github.com/oakvx/oakvx.github.io/actions/workflows/site-check.yml"><img alt="Site checks" src="https://img.shields.io/github/actions/workflow/status/oakvx/oakvx.github.io/site-check.yml?style=flat-square&label=site%20checks"></a>
  <a href="https://github.com/oakvx/oakvx.github.io/commits"><img alt="Ultimo commit" src="https://img.shields.io/github/last-commit/oakvx/oakvx.github.io?style=flat-square"></a>
  <img alt="Linguaggio principale" src="https://img.shields.io/github/languages/top/oakvx/oakvx.github.io?style=flat-square">
  <img alt="Dimensione repository" src="https://img.shields.io/github/repo-size/oakvx/oakvx.github.io?style=flat-square">
  <img alt="Hosting: GitHub Pages" src="https://img.shields.io/badge/hosting-GitHub%20Pages-64748B?style=flat-square">
  <img alt="Lingue: IT / EN" src="https://img.shields.io/badge/lingue-IT%20%2F%20EN-64748B?style=flat-square">
</p>

Sito portfolio statico di Gabriele Lucia, pubblicato su GitHub Pages: <https://oakvx.github.io/>. HTML, CSS e JavaScript vanilla, **nessun bundler e nessuna dipendenza di runtime**. Bilingue (IT/EN) con pagine inglesi generate e verificate in CI.

## Indice

- [Stack](#stack)
- [Struttura del repository](#struttura-del-repository)
- [Il laghetto](#il-laghetto)
- [Le pagine sul laghetto](#le-pagine-sul-laghetto)
- [Il Magazzino](#il-magazzino)
- [Internazionalizzazione](#internazionalizzazione)
- [Contatore commit GitHub](#contatore-commit-github)
- [Commit del sito e profili social](#commit-del-sito-e-profili-social)
- [Sviluppo locale](#sviluppo-locale)
- [Build e controlli](#build-e-controlli)
- [Crediti](#crediti)

## Stack

| Area | Scelta |
| --- | --- |
| Markup, stile, script | HTML5, CSS3, JavaScript ES (vanilla), moduli ES; three.js (vendorizzato in `gioco/vendor/`) per il laghetto, le figurine e le console di Fuori orario, il Magazzino e il gioco |
| Hosting | GitHub Pages (`.nojekyll`, nessuna build Jekyll) |
| Font | Archivo variabile con asse di larghezza (titoli e testo) e Cascadia Code (solo per il codice), self-hosted in `.woff2`. Nel Magazzino anche Reenie Beanie e Permanent Marker |
| Strumenti | Python 3 (generazione e controlli, solo libreria standard), Node.js 22 in CI |
| Accessibilità | `prefers-reduced-motion`, comando "Ferma le animazioni", focus visibile, titolo della pagina nuova annunciato, foto ferme senza WebGL, pagine leggibili senza JavaScript |
| SEO | Metadati Person, anteprime social per pagina e lingua, `sitemap.xml`, `robots.txt` |

## Struttura del repository

```text
index.html                 home (italiano)
lavori/                    archivio di tutti i lavori
projects/                  casi studio: yag, synk, piko, brat-animator, beautify, autoofficina, middleman
chi-sono/, fuori-orario/   le due pagine su oakvx
sicurezza/, stile/, privacy/, crediti/, com-era/, 404.html   le pagine a fondo sito
metodo/, servizi/, contatti/, fuori-orario/classic/          vecchi indirizzi: rimandano a quelli nuovi
magazzino/                 giochi e statistiche
gioco/                     il gioco in 3D (indipendente dal sito)
en/                        pagine inglesi GENERATE: non modificare a mano
assets/
  sito/                    le pagine sul laghetto: un modulo per pagina in pagine/, le quattro demo in prove/,
                           scene, passaggi, stile, loghi, schermate e foto ferme
  lago/                    il laghetto (three.js): scena, abitanti, luce, meteo e asset Poly Haven
  nero/                    stile e comportamento del Magazzino, cursori condivisi, dizionario inglese (i18n-en.js)
  magazzino/               giochi, disco, arte
  social/                  follower, storie e card dei profili
  social-<pagina>-<it|en>.*   immagini social 1200x630, generate da scripts/genera_social.mjs
scripts/
  genera_sito.py           pagine italiane sul laghetto, da scripts/pagine/sito/
  genera_pagine.py         pagine italiane del Magazzino, da scripts/pagine/
  build_static.py          en/ e sitemap.xml
  check_site.py            controlli statici
  foto_scene.cjs           foto ferme delle scene, prese dal laghetto vero
  controlla_*.cjs          prove in un browser vero (solo in locale)
.github/workflows/site-check.yml
```

## Il laghetto

Sta in `assets/lago/` ed è lo sfondo di tutto il sito, tranne i tavoli dei giochi. Le pagine rifatte lo comandano da `assets/sito/acqua.js`, il Magazzino da `assets/lago/sfondo.js`.

- **Acqua** (`lago.js`): visto dall'alto, si increspa sotto il cursore con una simulazione d'onda su due texture che si alternano. Per ogni punto lo shader segue due raggi, come un ray tracing finto: quello rifratto (Snell) scende fino al fondo e prende assorbimento e caustiche; quello riflesso sale verso cielo, luna e chiome. Fresnel decide quanto pesa ciascuno.
- **Luce dell'ora** (`giorno.js`): alba, giorno, tramonto e notte, con passaggi morbidi. `?ora=19:30` nell'indirizzo fissa l'ora per provarla.
- **Il tempo che fa** (`meteo.js`): il codice di Open-Meteo decide nuvole, nebbia, pioggia e neve. `?meteo=pioggia` (`sereno`, `nuvole`, `nebbia`, `pioviggine`, `pioggia`, `temporale`, `neve`) lo fissa, anche insieme a `?ora=`.
- **Chi ci abita** (`abitanti.js`, solo dati, con test): i koi hanno un nome e un carattere, gli oggetti che galleggiano le loro battute. **Per cambiare nomi o battute basta quel file.** I modelli degli oggetti sono in `oggetti.js`, fatti via codice.
- **Ninfee**: le texture delle foglie si disegnano una volta sola con `node scripts/prepara_ninfee.cjs`.
- **Briciole**: tenendo premuto sull'acqua cadono briciole e i koi vengono a mangiarle; un tocco breve li spaventa.
- **Prestazioni** (`ritmo.js`): se il computer fatica, il laghetto abbassa la risoluzione e poi, se non basta, lascia il posto alle foto. I modelli sono quantizzati con glTF Transform e gli shader si compilano prima del primo disegno.
- Asset Poly Haven (CC0) ridotti per il web: `papera.gltf` (Rubber Duck Toy), `arbusto.gltf` e `sassi.jpg` (River Small Rocks).

## Le pagine sul laghetto

Le pagine italiane si **generano**: `scripts/pagine/sito/corpi/*.html` contiene il corpo di ciascuna, `testata.html` e `piede.html` quello che hanno in comune. Le scorciatoie `@@…@@` dei corpi sono spiegate in cima a `genera_sito.py`. Dopo una modifica:

```bash
python3 scripts/genera_sito.py     # le pagine sul laghetto
python3 scripts/genera_pagine.py   # quelle del Magazzino
python3 scripts/build_static.py    # rigenera en/ e sitemap.xml
```

- **Un modulo per pagina** (`assets/sito/pagine/`): `monta(radice, sito)` restituisce `scena(y, H)`, `fotogramma(t, dt, H, calmo)` e `smonta()`. `avvio.js` ha un solo ciclo di disegno e a ogni fotogramma chiede alla pagina che acqua vuole; il resto lo fa `acqua.js`.
- **Scene** (`scene.js`): ogni sezione ha un'ora, un tempo, un punto del laghetto da guardare e un velo con la tinta della sua luce. Scorrendo si passa da una all'altra. Le funzioni sono pure e hanno i test in `test/sito/`.
- **Passare dentro la «o»** (`rotte.js`, `passaggio.js`, `lettera-o.js`): cliccando un link interno la pagina nuova si scarica, si monta e si vede attraverso la «o», senza spegnere l'acqua. Gli indirizzi sono veri, avanti e indietro tornano al punto esatto e, se qualcosa non torna, il link lo segue il browser. Il Magazzino si apre sempre nel modo normale.
- **Demo della Home** (`prove/`): i pacchetti di YAG, l'agenda di Synk, il piano di Piko e il testo a tempo di Brat Animator funzionano davvero, con dati finti.
- **Senza 3D** (niente WebGL, movimento ridotto, crawler, dispositivo lento) ogni sezione mostra la foto ferma della sua scena, in `assets/sito/foto/`. Le foto si rifanno con `node scripts/foto_scene.cjs`.
- **Senza JavaScript** le pagine si leggono per intero.
- **Vecchi indirizzi**: `/metodo/`, `/servizi/`, `/contatti/` e `/fuori-orario/classic/` sono piccole pagine che rimandano a quelle nuove (dizionario `RIMANDI` in `genera_sito.py`).

Le scelte di partenza sono in `docs/superpowers/specs/2026-12-27-overhaul-portfolio-design.md`.

## Il Magazzino

Usa ancora il sistema "Nero" (`assets/nero/`): `nero.css` e `nero.js` per testata, indice, lingua, ora e meteo; `carta.css` e `carta.js` per i pezzi di carta e d'inchiostro; `proiettile.js` e `pistola.js` per lo sparo fra una pagina e l'altra. Le regole sono in `docs/superpowers/specs/2026-11-26-sito-nero-design.md`.

- Testata, indice e colophon stanno una volta sola in `scripts/pagine/testata.html` e `colophon.html`; i corpi in `scripts/pagine/corpi/`.
- Un gioco nuovo si aggiunge con `scripts/aggiungi_gioco.py`; lo scaffale e i contatori li scrive `scripts/genera_inventario.py`.
- Le misure fluide usano l'unità `--u = min(1vw, 1.9vh)`: su un monitor largo e basso seguono l'altezza.
- I fotogrammi della pistola si controllano a occhio con `node scripts/fotogrammi_pistola.cjs CARTELLA`.

## Internazionalizzazione

- L'italiano vive nell'HTML sorgente. Titoli e anteprime social sono nel blocco `#seo-translations`.
- Le traduzioni inglesi delle pagine sul laghetto stanno in `scripts/pagine/sito/inglese.json`, quelle del Magazzino in `assets/nero/i18n-en.js`. Si collegano con `data-i18n`, `data-i18n-html`, `data-i18n-aria` e `data-i18n-alt`. I testi creati da JavaScript sono in `assets/sito/parole.js` e nel blocco `DYN` di `nero.js`.
- `scripts/build_static.py` genera le copie inglesi indicizzabili in `en/` e aggiorna `sitemap.xml`. **Dopo ogni modifica a contenuti o traduzioni va rieseguito**, altrimenti la CI fallisce.
- Il cambio lingua porta alla pagina reale nell'altra lingua e ricorda la scelta (`localStorage`, chiave `lang`).

## Contatore commit GitHub

`assets/sito/commit.js` mostra in "Fuori orario" il totale dei commit pubblici degli account `oakvx` e `oakvxish`, disegnato come matrice di punti.

- Interroga `GET https://api.github.com/search/commits?q=author:<account> is:public&per_page=1` per ciascun account e somma `total_count`; scarta i risultati con `incomplete_results`.
- Chiamate **non autenticate**, quindi soggette ai limiti di frequenza della Search API. Per questo il totale è messo in cache in `localStorage` (chiave `oakvx-public-commit-total-v1`, TTL 1 ora) e, in caso di errore, il nuovo tentativo avviene dopo 5 minuti.
- Ridisegna la matrice al cambio di `lang` e annuncia lo stato tramite regione per screen reader.

## Commit del sito e profili social

- **Commit del sito** (Fuori orario): quanti sono e a che ora sono stati fatti, letti dalla cronologia di git e scritti in `scripts/pagine/sito/ore-commit.json`. Sono una fotografia: per aggiornarla si rifà il conteggio.
- **Profili social** (Fuori orario): TikTok @oakvx.sh e @uvst.oakvx si aggiornano da soli. La GitHub Action [`social.yml`](.github/workflows/social.yml) esegue ogni ora `scripts/social.mjs`, che legge solo i conteggi pubblici e l'avatar e aggiorna `assets/social/social.json`; il commit parte solo quando un valore cambia, e se una piattaforma non risponde resta l'ultimo valore valido.
- Instagram (@oakvx.dev, il profilo da sviluppatore, e @oakvx, quello personale) non mostra i conteggi senza accesso, quindi si aggiorna a mano in `assets/social/manuale.json` (follower, seguiti, post, data). Un account con `follower` a `null` non ha il suo pulsante nella card; se lo sono tutti e due la card Instagram resta nascosta.
- Le storie e i video da mostrare nelle card si scelgono a mano in `assets/social/scelte.json`: per ogni account un elenco di `{ "tipo", "titolo", "immagine", "link" }`, con le immagini in `assets/social/scelte/`.

## Sviluppo locale

Nessun pacchetto da installare:

```bash
python3 -m http.server 8000
```

Aprire `http://localhost:8000/`. Il sito resta compatibile con GitHub Pages.

## Build e controlli

```bash
python3 scripts/build_static.py   # rigenera en/ e sitemap.xml
python3 scripts/check_site.py     # nessuna dipendenza aggiuntiva
```

Test automatici, gli stessi della CI:

```bash
node --test 'test/sito/*.test.mjs'
node --test 'gioco/test/unit/*.test.mjs'
```

Prove in un browser vero (Playwright, solo in locale):

- `node scripts/controlla_contrasto.cjs` misura il contrasto dei testi sopra il laghetto in quattro ore del giorno, a 1440×900 e 390×844, contro il 5% di pixel di fondo peggiori: 4,5:1 per il testo normale, 3:1 per quello grande. È lungo: `--solo`, `--vista`, `--ore` e `--parte 1/3` lo dividono.
- `node scripts/controlla_browser.cjs` visita ogni pagina nelle due lingue e cerca errori, testi che escono dallo schermo e comandi troppo piccoli.
- `node scripts/controlla_passaggi.cjs` prova i passaggi fra le pagine: avanti, indietro, ricarica, rete che cade. Con `--acqua` li prova sul laghetto acceso.

`check_site.py` verifica: sintassi JavaScript, link e immagini locali, testi alternativi e nomi accessibili dei controlli, metadati SEO, sitemap e presenza delle pagine IT/EN.

La CI ([`site-check.yml`](.github/workflows/site-check.yml), su push, pull request e avvio manuale, permessi `contents: read`) esegue gli stessi controlli e inoltre rigenera `en/` e `sitemap.xml`, fallendo se `git status` mostra differenze: le pagine generate devono essere committate.

## Crediti

Provenienza dei materiali: pagina [Crediti](https://oakvx.github.io/crediti/). Font con licenza OFL (`assets/Archivo-OFL.txt`, `assets/CascadiaCode-OFL.txt`; Fraunces resta solo per il curriculum e per le immagini social) e Apache 2.0 (`assets/muro/PermanentMarker-Apache.txt`).

Chiamate di rete a runtime: `api.github.com` (commit, stelle e linguaggi), `api.open-meteo.com` (il tempo sul laghetto), `api.listenbrainz.org` (cosa ascolto) e Supabase (cursori condivisi e partite). Nessun cookie. L'elenco completo è nella pagina Privacy.
