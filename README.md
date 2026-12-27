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
- [Home: caricamento e laghetto](#home-caricamento-e-laghetto)
- [Home: il prisma](#home-il-prisma)
- [Sistema di pagine](#sistema-di-pagine)
- [Internazionalizzazione](#internazionalizzazione)
- [Sculture di punti e movimento ridotto](#sculture-di-punti-e-movimento-ridotto)
- [Contatore commit GitHub](#contatore-commit-github)
- [Sviluppo locale](#sviluppo-locale)
- [Build e controlli](#build-e-controlli)
- [Crediti](#crediti)

## Stack

| Area | Scelta |
| --- | --- |
| Markup, stile, script | HTML5, CSS3, JavaScript ES (vanilla), WebGL 1 senza librerie; three.js (vendorizzato in `gioco/vendor/`) per il laghetto della home, la pistola e il gioco |
| Hosting | GitHub Pages (`.nojekyll`, nessuna build Jekyll) |
| Font | Archivo variabile con asse di larghezza (titoli a 900, larghezza 125%, e testo), Reenie Beanie (note a matita), Permanent Marker (pochi accenti a pennarello), Cascadia Code (metadati), self-hosted in `.woff2`. Nessun serif sul sito |
| Strumenti | Python 3 (generazione e controlli, solo libreria standard), Node.js 22 in CI |
| Accessibilità | `prefers-reduced-motion`, comando "Ferma animazioni", focus visibile, menu con focus intrappolato, ripieghi senza WebGL |
| SEO | Metadati Person, anteprime social per pagina e lingua, `sitemap.xml`, `robots.txt` |

## Struttura del repository

```text
index.html                 home (italiano)
chi-sono/                  pagina "Chi sono"
fuori-orario/              pagina "Fuori orario" (classic/ rimanda alla nuova)
projects/                  casi studio: autoofficina, beautify, brat-animator, synk
gioco/                     il gioco in 3D (indipendente dal sito)
en/                        pagine inglesi GENERATE: non modificare a mano
404.html
assets/
  nero/                    sistema "Nero": nero.css, nero.js, campo.js (WebGL),
                           i18n-en.js (dizionario inglese), fonts/;
                           carta.css e carta.js (pannelli di carta e d'inchiostro), macchie/
  muro/                    home: apertura, indice dei progetti
  prisma/                  home: navigazione a prisma (prisma.js, prisma-calcoli.js, prisma.css)
                           e ultimi commit in diretta (log.js)
  lago/                    il laghetto (three.js): scena, sfondo di tutte le pagine e asset Poly Haven
  avatars/                 primo fotogramma del Mii (anteprima social)
  work/, fuori-orario/     immagini dei progetti e di Fuori orario
  sito/                    le pagine sul laghetto: un modulo per pagina in pagine/, scene, passaggi, contatori
  CREDITS.html             provenienza dei materiali
  favicon.svg, favicon.ico, apple-touch-icon.png
  social-<pagina>-<it|en>.png  immagini social 1200x630, generate da scripts/genera_social.mjs
scripts/
  build_static.py          genera en/ e sitemap.xml
  check_site.py            controlli statici
  genera_social.mjs        genera le immagini social (PLAYWRIGHT_PATH=$(npm root -g)/playwright node scripts/genera_social.mjs)
  extract-translations.cjs legge DYN da nero.js e il dizionario da i18n-en.js
.github/workflows/site-check.yml
```

## Home: caricamento e laghetto

La home non ha più il menu Sito/Gioco: il gioco si raggiunge dal Magazzino. L'apertura sta in `assets/muro/`, il laghetto in `assets/lago/`.

- **Avvio** (`home.js`): la home è subito visibile su carta, senza schermate di caricamento. Three.js viene importato dopo il primo disegno; il laghetto sostituisce lo sfondo solo quando è pronto.
- **Laghetto** (`assets/lago/lago.js`, three.js): dietro al nome c'è un laghetto visto dall'alto. L'acqua si increspa sotto il cursore (una simulazione d'onda su due texture che si alternano). Per ogni punto lo shader segue due raggi, come un ray tracing finto: quello rifratto (Snell) scende fino al fondo, più basso al centro, e prende assorbimento e caustiche (anche quelle delle onde, dalla curvatura della superficie); quello riflesso sale verso cielo, stelle, nuvole, la luna che si spezza in luccichii e le chiome degli alberi. Papere, ninfee e fiori si specchiano davvero: vengono disegnati capovolti in una texture a parte (solo su computer). Fresnel decide quanto pesa ciascun raggio; la camera è inclinata di 15° perché i riflessi si vedano. Sotto nuotano i koi (geometria e macchie fatte nel codice), che si avvicinano al cursore fermo e scappano a un clic; sopra galleggiano papere di gomma che lasciano la scia, ninfee con i fiori di loto e petali. Una papera toccata salta e dice "qua!". Lo scorrimento resta libero e il laghetto si ferma quando esce dallo schermo.
- **Apertura**: il titolo e le righe sono disponibili subito, senza attendere la scena 3D. Nell’indice dei progetti (nomi enormi, una riga di descrizione, loghi) le lettere dei nomi scorrono su e tornano al passaggio del cursore e un’anteprima segue il mouse. Sono tutte trasformazioni: nessuna riga cambia larghezza.
- **Ninfee** fatte nel codice (le texture delle foglie si disegnano una volta sola con `node scripts/prepara_ninfee.cjs` e il sito carica `assets/lago/ninfea-N.webp` e `ninfea-N-nor.webp`; disegnarle a ogni pagina bloccava il caricamento): ogni foglia ha una texture disegnata al caricamento (chiazze di verde, venature che si biforcano dal picciolo, bordo rossiccio sulle foglie vecchie, morsi, gocce d'acqua) e un rilievo ricavato dalle venature; crescono a colonie. I fiori hanno sepali, quattro corone di petali appuntiti sempre più dritti e un ciuffo di stami; qualche bocciolo chiuso spunta dall'acqua.
- **Luce dell'ora** (`assets/lago/giorno.js`): alba (luce bassa da sinistra, rosa), giorno (dall'alto), tramonto (da destra, ambra) e notte (la luna dietro al laghetto), secondo l'ora di Sassuolo, con passaggi morbidi. Cambiano direzione e colore della luce, cielo riflesso, nebbia, numero di lucciole e pollini. `?ora=19:30` nell'indirizzo fissa l'ora per provarla.
- **Il tempo che fa** (`assets/lago/meteo.js`): il codice di Open-Meteo che `nero.js` chiede già per la testata (evento `nero:meteo`) decide nuvole, nebbia, pioggia e neve sul laghetto. Gocce e fiocchi cadono nello shader; i cerchi della pioggia entrano nella simulazione d'onda. `?meteo=pioggia` (`sereno`, `nuvole`, `nebbia`, `pioviggine`, `pioggia`, `temporale`, `neve`) lo fissa, anche insieme a `?ora=`. Da fermo cambiano solo luce e nebbia.
- **Chi ci abita** (`assets/lago/abitanti.js`, solo dati, con test): i koi hanno un nome e un carattere (Arancino arriva sempre primo alle briciole, Null ha paura di tutto, Kernel non ha fretta…); toccandoli esce un cartellino. **Per cambiare nomi o battute basta quel file.**
- **Le cose che galleggiano** (`assets/lago/oggetti.js`): portal gun, piede di porco, asso di denari, blocco di Scratch, cartuccia e piastrella, modellati via codice (nessun modello preso dai giochi). Papere e ninfee le spostano; se le tocchi dicono una battuta. La portal gun apre due portali per 9 secondi: papere e koi entrano da uno ed escono dall'altro. Sul telefono ce ne sono quattro.
- **Briciole**: tenendo premuto sull'acqua cadono briciole e i koi vengono a mangiarle; un tocco breve li spaventa. Sopra testi, comandi e altre tele non parte.
- **Atmosfera**: un velo di nebbia che scorre sopra l'acqua (più fitto all'alba e di notte), pollini controluce, lucciole. Le lucciole vagano o attraversano lo schermo a gruppi (più spesso quando si scorre), scegliendo la strada che passa meno sopra i testi; accendono l'acqua sotto di sé e si ridisegnano anche sopra il velo (`.lago__luci`), quindi si vedono attraverso le parti scure della pagina.
- **Continuità tra le pagine**: allo sparo (`nero:sparo`) `sfondo.js` salva in `sessionStorage` (`oakvx-lago`) dove sono pesci, papere e ninfee e una foto piccola del laghetto; la pagina nuova mostra la foto finché l'acqua non è pronta e rimette tutti dov'erano. Ogni pagina resta un documento HTML a sé: il canvas si ricrea, ma riparte da dove era.
- **Sfondo di tutto il sito** (`assets/lago/sfondo.js`): il laghetto sta in uno strato fisso dietro alla pagina con un velo scuro sopra. L'acqua ascolta il cursore su tutta la pagina e un clic fuori dai link fa un cerchio. In home il velo si apre sull'apertura e si chiude scorrendo; nelle altre pagine resta chiuso, e sotto il velo il laghetto va a 30 fotogrammi senza riflessi a specchio. I tavoli dei giochi del Magazzino non lo caricano.
- **Prestazioni**: modelli saldati, semplificati e quantizzati con glTF Transform (`KHR_mesh_quantization`, letto da three.js senza decoder); shader compilati in parallelo con `compileAsync` prima del primo disegno; nelle pagine interne la simulazione d'onda è più piccola; nessun `backdrop-filter` sopra l'acqua che si muove.
- Asset Poly Haven (CC0) ridotti per il web in `assets/lago/`: `papera.gltf` (Rubber Duck Toy), `pervinca.gltf` (due piante di Periwinkle Plant) e `sassi.jpg` (River Small Rocks). L'ambiente delle papere usa `RoomEnvironment`, copiato in `gioco/vendor/three/addons/environments/`.
- Con movimento ridotto o "Ferma animazioni" il laghetto è una foto ferma; senza WebGL o per i crawler resta solo l'apertura su carta, senza caricamento. Se il computer fatica, il laghetto scende da solo a risoluzione 1×.
- **In ascolto** (`assets/muro/adesso.js`): in alto a sinistra il brano in corso o l'ultimo da ListenBrainz, con il lettore del Magazzino (`disco.js`). Se non c'è niente, o l'ultimo ascolto ha più di una settimana, la riga non compare.
- Font delle scritte: Permanent Marker (`assets/muro/permanent-marker.woff2`, Apache 2.0, licenza accanto).

## Home: il prisma

Su computer la home è un prisma regolare visto da dentro: ogni sezione (apertura, metodo, lavori, percorso, questo sito, contatti) è una faccia alta quanto lo schermo, e scorrere fa ruotare il prisma sull'asse orizzontale. Il prisma non si disegna: niente spigoli né bordi, solo prospettiva. File in `assets/prisma/`, tutte le classi con prefisso `prism-`.

- **Struttura** (`prisma.js`, parte prima di `nero.js`): sposta ogni sezione in una `.prism-faccia` dentro `.prism-pista > .prism-palco > .prism-solido`, lasciando `<main>` (contenitore 3D senza trasformazioni) e `<footer>` come landmark per i lettori di schermo. Toglie a `<main>` la classe `pagina`, così il nastro orizzontale di `nero.js` non parte sulla home. Le facce si contano dal DOM: una sezione nuova in `scripts/pagine/corpi/index.html` diventa una faccia senza altro.
- **Geometria** (`prisma-calcoli.js`, funzioni pure con test in `test/sito/prisma.test.mjs`): M = max(N, 3) facce, θ = 360°/M, apotema R = (H/2)/tan(π/M) ricalcolato da N e H a ogni ridimensionamento; le facce guardano verso il centro: faccia i `rotateX(i·θ) translateZ(-R)`, solido `translateZ(R) rotateX(-p·θ)`; l'occhio sta poco dietro il centro (prospettiva ≈ 1,1·R, tra 0,8·H e 1,8·R), quindi la faccia vista passa sopra la testa e la successiva arriva da sotto.
- **Scorrimento**: la pista è alta N schermi e il palco è `sticky`; rotella, touch e barra sono quelli nativi (sulla home la rotella non passa più dall'inerzia di `nero.js`). Un solo `requestAnimationFrame` scrive `transform` e l'opacità delle facce vicine, senza leggere il DOM.
- **Elastico**: lo scroll dà solo il bersaglio. Il solido lo insegue con una molla smorzata (un po' di ritardo, un piccolo rimbalzo quando si ferma); dentro ogni faccia titoli, righe e schede inseguono il solido ciascuno con la propria molla, più morbida dalla parte che arriva dopo, così la faccia si allunga mentre gira e si ricompatta. Si scrive solo `translate` (si somma alle animazioni già presenti), al massimo 8% dell'altezza, e a riposo non resta niente di scritto.
- **Snap**: 120 ms dopo l'ultimo scorrimento (e mai con il dito sullo schermo) si va alla faccia successiva se si è oltre un terzo o se il gesto ha superato ~1,2 facce al secondo; altrimenti si torna. Movimento di 500–700 ms, interrotto da rotella, tocco, clic o tasti.
- **Tastiera e ancore**: frecce, PagSu/PagGiù, Spazio, Inizio/Fine; il fuoco passa alla faccia arrivata, e un Tab che finisce su una faccia girata la porta davanti. `#lavori`, `#percorso`, `#commit-sito`, `#contatti`, `#main` portano alla faccia giusta (all'arrivo, al clic, con `hashchange`).
- **Modalità lineare**: con `prefers-reduced-motion`, "Ferma animazioni", sotto gli 821 px di larghezza o i 560 di altezza, senza `preserve-3d` e per i crawler la home è una normale pagina verticale. Si passa da una modalità all'altra al volo restando sulla stessa sezione.
- **Questo sito**: oltre ai numeri c'è `git log -5`, gli ultimi cinque commit senza merge e senza gli aggiornamenti automatici dei contatori; li scrive `genera_pagine.py` e li aggiorna `log.js` dall'API di GitHub (cache di un'ora, chiave `oakvx-prism-log-v1`).
- `window.__prisma` espone lo stato in sola lettura (faccia, progresso, geometria) per le prove con Playwright.

## Sistema di pagine

Le pagine italiane si **generano** da `scripts/pagine/`: `testata.html` e `colophon.html` sono uguali per tutte, `corpi/*.html` contiene il corpo di ciascuna. Dopo una modifica:

```bash
python3 scripts/genera_pagine.py   # riscrive le pagine italiane, conservando i metadati SEO
python3 scripts/build_static.py    # rigenera en/ e sitemap.xml
```

Tutte le pagine (home, chi-sono, casi studio, fuori-orario, 404, crediti) usano lo stesso sistema "Nero": nero `#050505`, bianco caldo `#E8E6E1`, accento rosa ninfea `#EE6B9B` (`--loto`, più chiaro `#F7A1C2` per il testo piccolo), grafite `#292929`. Dietro a ogni pagina, tranne i tavoli dei giochi, c'è il laghetto della home velato di scuro. Direzione e regole sono descritte in `docs/superpowers/specs/2026-11-26-sito-nero-design.md`.

- `assets/nero/nero.css` contiene token, tipografia, testata, indice, colophon e le composizioni di ogni pagina. Ogni caso studio ha la propria impaginazione (`[data-progetto]`).
- `assets/nero/nero.js` gestisce lingua, ora di Sassuolo, indice a tutto schermo, sipario tra le pagine, cursore, rivelazioni, anteprime dei lavori, copia dell'email, terminale `portfolio.sh` e i momenti interattivi dei casi studio (lyric video, flusso di Synk, orari di Beautify, luce di Spinotto Felice). Ogni modulo parte solo se trova il proprio markup.
- Testata, indice e colophon stanno una volta sola in `scripts/pagine/`.
- Il sipario usa `sessionStorage` (`nero-velo`) per mostrare numero e titolo della pagina di arrivo.
- Le misure fluide usano l'unità `--u = min(1vw, 1.9vh)`: su un monitor largo e basso seguono l'altezza, così titoli e spazi restano in proporzione; oltre 1680px il contenuto resta centrato.
- **Carta e inchiostro** (`assets/nero/carta.css`, `assets/nero/carta.js`): al posto della griglia di lavoro, i blocchi di testo galleggiano sul laghetto come pezzi d'inchiostro (fondo scuro semitrasparente, bordo morbido, ogni tanto una macchia che sborda, `assets/nero/macchie/`) o di carta strappata (etichette di sezione, note a matita, schede brevi: avorio con le fibre, testo scuro). `carta.js` marca i blocchi con `.pezzo--inchiostro` o `.pezzo--carta` e calcola il bordo strappato con un seme fisso (`--strappo`, usato come `clip-path` di `::before`); il fondo sborda dal blocco, quindi l'impaginazione non cambia. I testi piccoli rimasti sull'acqua hanno un ritaglio d'inchiostro sotto, i titoli delle aperture una nuvola d'inchiostro sciolta. In home la scultura sta dentro un cerchio di misura con mirino cremisi, accanto a una colonna di numeri dal vivo (commit del sito, follower TikTok, ora, ultimo commit).
- **Transizione tra le pagine**: `assets/nero/proiettile.js` intercetta i clic sui link interni (non con Ctrl/Cmd, nuove schede, download, ancore nella stessa pagina o movimento ridotto) e disegna lampo, proiettile e un fascio di luce con "oakvx." che copre la pagina; la successiva si apre dalla stessa banda. Su computer `assets/nero/pistola.js` carica dopo la pagina la pistola 3D (`assets/nero/pistola/pistola.glb`, Poly Haven, CC0) con three.js del gioco, tramite la import map `three` presente in ogni pagina. Regole e tempi hanno test in `test/sito/` (`node --test 'test/sito/*.test.mjs'`).
- Esperienza nelle altre pagine: scroll morbido con inerzia (solo rotella), apertura che si scompone scorrendo (`--uscita`), nastro di testo legato alla velocità dello scroll. Tutto si spegne con movimento ridotto o "Ferma animazioni". La home non usa né l'inerzia né il nastro orizzontale: ha il prisma (sotto).

## Internazionalizzazione

- L'italiano vive nell'HTML sorgente. Titoli e anteprime social sono nel blocco `#seo-translations`.
- Le traduzioni inglesi stanno in `assets/nero/i18n-en.js`, referenziate con `data-i18n`, `data-i18n-html`, `data-i18n-aria` e `data-i18n-alt`; i testi creati da JavaScript sono nel blocco `DYN` di `nero.js`.
- `scripts/build_static.py` genera da HTML e dizionario le copie inglesi indicizzabili in `en/` e aggiorna `sitemap.xml`. **Dopo ogni modifica a contenuti o traduzioni va rieseguito**, altrimenti la CI fallisce.
- Il cambio lingua porta alla pagina reale nell'altra lingua e ricorda la scelta (`localStorage`, chiave `lang`).

## Sculture di punti e movimento ridotto

- `assets/nero/campo.js` disegna nuvole di punti in WebGL: la scultura organica della home (generata dal codice), il Mii in sei pose in "Chi sono" (letto dai `*-still.webp`) e il 404. Le forme si dichiarano in `data-forme`.
- Tenere premuto (mouse, touch, Invio o Spazio sul pulsante) fa esplodere i punti e li ricompone nella forma successiva; un tocco breve cambia forma senza esplosione.
- Numero di punti e risoluzione si riducono su schermi piccoli e dispositivi modesti; il disegno si ferma fuori schermo e con la scheda in background. Senza WebGL resta un ripiego statico.
- Con `prefers-reduced-motion` o "Ferma animazioni" (chiave `motion` in `localStorage`) spariscono sipario, rivelazioni e animazioni continue; le sculture restano ferme ma cambiano ancora forma.

## Contatore commit GitHub

`assets/sito/commit.js` mostra in "Fuori orario" il totale dei commit pubblici degli account `oakvx` e `oakvxish`, disegnato come matrice di punti 72×40 con numeri in pixel art.

- Interroga `GET https://api.github.com/search/commits?q=author:<account> is:public&per_page=1` per ciascun account e somma `total_count`; scarta i risultati con `incomplete_results`.
- Chiamate **non autenticate**, quindi soggette ai limiti di frequenza della Search API. Per questo il totale è messo in cache in `localStorage` (chiave `oakvx-public-commit-total-v1`, TTL 1 ora) e, in caso di errore, il nuovo tentativo avviene dopo 5 minuti.
- Ridisegna la matrice al cambio di `lang` e annuncia lo stato tramite regione per screen reader.

## Commit del sito e profili social

- **Commit del sito** (home, sezione "Questo sito"): totale, giorni di lavoro e istogramma per giorno dei commit di questo repository. `nero.js` li legge dall'API pubblica di GitHub (`/repos/oakvx/oakvx.github.io/commits`, cache di un'ora in `localStorage`, chiave `oakvx-commit-sito-v1`); senza rete restano i valori scritti nella pagina alla pubblicazione.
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

`node scripts/controlla_contrasto.cjs` (Playwright, solo in locale) misura il contrasto dei testi sopra il laghetto in quattro ore del giorno, a 1440×900 e 390×844, contro il 5% di pixel di fondo peggiori: 4,5:1 per il testo normale, 3:1 per quello grande.

`check_site.py` verifica: sintassi JavaScript, link e immagini locali, testi alternativi e nomi accessibili dei controlli, metadati SEO, sitemap e presenza delle pagine IT/EN.

La CI ([`site-check.yml`](.github/workflows/site-check.yml), su push, pull request e avvio manuale, permessi `contents: read`) esegue gli stessi controlli e inoltre rigenera `en/` e `sitemap.xml`, fallendo se `git status` mostra differenze: le pagine generate devono essere committate.

## Crediti

Provenienza e descrizione dei materiali: [`assets/CREDITS.html`](assets/CREDITS.html). Font con licenza OFL (`assets/nero/fonts/Archivo-OFL.txt`, `assets/nero/fonts/Fraunces-OFL.txt` (Fraunces resta solo per il curriculum in `scripts/cv/`), `assets/CascadiaCode-OFL.txt`) e Apache 2.0 (`assets/muro/PermanentMarker-Apache.txt`). Grafiche, avatar e sculture di punti sono opera dell'autore.

Chiamate di rete a runtime: `api.github.com` (commit e repository) e `api.open-meteo.com` (meteo in testata e sul laghetto, una richiesta sola, senza chiavi né cookie).
