# Fuori orario come pagina personale: giochi a ventaglio, disco nel Magazzino

## Intento
Far sentire chi visita che oakvx è una persona attiva, con gusti suoi, e non solo un CV. Giochi e musica diventano la parte viva del sito.

## Obiettivi
- Fuori orario diventa la pagina personale.
- Giochi del cuore a ventaglio di carte (bozzetto "Ventaglio A"), da 3 a 5 giochi: Rayman Legends, Yo-kai Watch 2, Just Dance 2017, Fran Bow, Sally Face. Una riga di nota per ognuno, scritta da oakvx.
- Blocco "Adesso" in Fuori orario con un link che porta al Magazzino, dove sta il disco.
- Nel Magazzino, in basso a sinistra, un disco che gira (bozzetto "Musica B"): brano in ascolto, e al passaggio del cursore gli ultimi ascolti.
- Più movimento, con **three.js**: le carte del ventaglio e il disco sono scene 3D vere (carte come piani con texture, disco come cilindro con braccio), con inclinazione che segue il cursore, riflesso di luce e ventaglio che si apre quando entra in vista.
- Il mix Sicilia / Motor Valley compare solo come luoghi.

## Non-obiettivi e anti-obiettivi
- Niente Steam.
- Niente nomi di familiari o del loro lavoro, e niente marchi di auto veri.
- Niente battute attaccate a etichette e metadati.
- Il disco non deve disturbare il gioco: non copre i comandi, si può fermare.

## Vincoli
- Sito statico su GitHub Pages, HTML/CSS/JS vanilla. three.js è già nel repository (`gioco/vendor/three/three.module.min.js`, import map `three` in ogni pagina): nessuna dipendenza nuova.
- Senza WebGL, con movimento ridotto o con "Ferma animazioni", resta una versione piatta (CSS) che funziona lo stesso.
- Pagine inglesi generate da `scripts/build_static.py` e `assets/nero/i18n-en.js`: ogni testo nuovo va tradotto.
- Rispetto di `prefers-reduced-motion` e del pulsante "Ferma animazioni". Controlli in `scripts/check_site.py`.
- Nome nei testi: "oakvx".

## Approcci considerati
1. **Rifare Fuori orario come pagina personale** (scelto come direzione): niente voce nuova nel menu, riusa console e tono.
2. Pagina nuova "Adesso": corta, ma si sovrappone a Fuori orario e allunga il menu.
3. Disco su tutte le pagine: poco peso, ma la pagina personale non cambia davvero.
Scelta tecnica (di oakvx): three.js, nello stesso modo delle altre scene del sito (modulo ES, `WebGLRenderer`, ciclo che si ferma quando la scena non è in vista). Le funzioni di calcolo restano in uno script classico testabile in node; la scena è un modulo a parte.

## Dati musica (da decidere)
Il servizio che usa oakvx per ascoltare non è ancora noto. Si parte con un file JSON di ascolti scritto a mano. Quando si sa il servizio (per esempio Last.fm) un job in GitHub Actions lo aggiorna, come già fa il contatore di commit.

## Lasciato a chi costruisce
Misure, curve di animazione, soglie di scroll, fallback senza JS, e la scrittura dei testi nel tono del sito.
