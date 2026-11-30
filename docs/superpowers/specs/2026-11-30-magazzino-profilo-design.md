# Magazzino: saracinesca 3D, profilo Discord dal vivo, sezioni

> Stato (30-11): fatti profilo, schede, saracinesca CSS e three.js con suono, capannone (strisciata, luce, solo giochi di carte).
> Cambi chiesti da oakvx durante il lavoro: stile **identico a pzkko.it**, quindi la colonna sinistra è una scheda profilo
> in stile Discord (banner, avatar con stato, tag, Messaggio + copia, Profilo/Membro da, Collegamenti con spunte, Altri social)
> e il pannello destro ha la barra semitrasparente con le schede sottolineate; dal profilo si legge tutto quello che danno
> Lanyard e dcdn.dstn.to (bio, pronomi, banner, colori del tema, badge, collegamenti, decorazione). Suono della saracinesca aggiunto.
> In sospeso: carte siciliane vere (Wikimedia Commons risponde 429 da questo ambiente).

Data: 30 novembre 2026 · Pagina `/magazzino/` (e `/en/magazzino/`)

## Perché

oakvx vuole un Magazzino nello spirito di pzkko.it, sia nell'aspetto sia nell'organizzazione: un posto suo,
colorato e vivo, staccato apposta dal resto del sito (che è nero e asciutto). Ci entri da una saracinesca che si apre;
da una parte c'è lui, cioè il suo profilo Discord dal vivo con un pulsante per scrivergli, dall'altra «tutte le varie
cose» che aggiungerà col tempo, divise in sezioni. I giochi restano, e il magazziniere non muore: si sposta nella sezione dei giochi.

Questo sostituisce la regola del 27-11 «non deve ricordare la serranda di pzkko.it». Resta un limite: si prende lo spirito
di pzkko, non la sua firma (niente saracinesca gialla con graffiti, niente lumaca, niente sue grafiche o testi).

## Obiettivi

1. **Saracinesca d'ingresso.** Al primo arrivo la pagina è coperta da una saracinesca chiusa che si apre stecca per stecca,
   arrotolandosi verso l'alto. Sul computer è in **three.js** (lamiera ondulata vera, luce che scorre sulle stecche);
   su telefono, senza WebGL o con risorse scarse è in **CSS/SVG**, più leggera, stessa idea.
2. **Colonna social (sinistra)**: Discord dal vivo e TikTok. Per Discord, con i dati dal vivo di Discord via **Lanyard** (ID `731520125093543998`), immagini dal CDN di Discord:
   avatar, nome visualizzato e username, tag del server (`primary_guild`), pallino di stato (online/inattivo/non disturbare/offline),
   attività in corso (gioco, Spotify con copertina e barra di avanzamento, stato personalizzato), «Su Discord da» ricavato dall'ID.
   Pulsante **Messaggio** che apre `https://discord.com/users/731520125093543998`.
3. **Pannello a sezioni (destra)**, con schede in alto come su pzkko. Aggiungere una cosa = aggiungere un riquadro nell'HTML;
   aggiungere una sezione = aggiungere una scheda e il suo pannello.
4. **Sezione Magazzino**: i giochi di carte (Blackjack, Briscola, Scopa, Scala 40, gli «in arrivo»)
   e dentro il **capannone 3D col magazziniere**, ridimensionato al riquadro.
5. **Capannone migliore al tocco e alla luce**: si sfoglia con lo strisciamento, si apre una cassa col tocco, bottoni grandi;
   luce accesa più piena e leggibile, meno «tutto nero».
6. **Carte siciliane vere** nella Scopa (e nella Briscola, che usa lo stesso mazzo): immagini di un mazzo siciliano reale
   con licenza libera, carta per carta, al posto delle carte disegnate.

## Non-obiettivi

- Modulo per scrivere dal sito (webhook/Worker): scartato per ora, il pulsante apre Discord.
- Banner e bio dal profilo Discord: Lanyard non li fornisce (servirebbe un bot). Bio e banner sono scritti/generati nel sito.
- Nuovi giochi. Cambiamenti al resto del sito.

## Anti-obiettivi

- Copia di pzkko.it: stessa saracinesca gialla, graffiti, lumaca, testi o grafiche sue.
- Saracinesca che fa aspettare: deve aprirsi da sola in circa 1,5 s e si salta con un clic, un tocco o Esc; mai bloccare la pagina.
- Profilo che si rompe senza rete: se Lanyard non risponde resta un profilo fisso dignitoso (avatar e nome salvati nel sito, stato nascosto).
- Telefono lento: niente three.js su telefono.

## Vincoli

- Statico su GitHub Pages, niente bundler; three.js da `/gioco/vendor/three` come oggi.
- IT nell'HTML, EN generato da `scripts/build_static.py` con `assets/nero/i18n-en.js`; controlli `check_site.py` e test `node --test` verdi.
- `prefers-reduced-motion` / «Ferma animazioni»: saracinesca già aperta, niente animazioni.
- Accessibilità: saracinesca `aria-hidden` e mai una trappola per il focus; schede come `tablist` con frecce; stato Discord annunciato in `aria-live` solo al cambio.
- Asset di terzi solo con licenza libera, citati in `assets/CREDITS.html`.
- Commit `oakvx <oakvx7@gmail.com>`, senza firme.

## Approcci

- **Saracinesca three.js su computer, CSS/SVG su telefono; pagina generata come le altre; profilo da Lanyard** — scelto da oakvx.
- Tutto CSS/SVG: più leggero, ma oakvx vuole il 3D su computer.
- Riquadri caricati da JSON: più comodo da aggiornare, ma senza JavaScript non c'è niente e la traduzione automatica non li vede. Scartato.

## Come è fatto

### Aspetto *(proposto da me, approvato da oakvx il 30-11)*
- Sfondo della pagina: **cartone kraft** (texture generata) con strisce di nastro da imballo e qualche etichetta di spedizione stampata con dati veri (Sassuolo, oakvx).
- Saracinesca: lamiera ondulata **cremisi** (#C81035, il colore del sito) con «MAGAZZINO» a stencil e un adesivo «oakvx.»; maniglia e serratura in basso.
- Riquadri: carta color osso con angoli arrotondati, ombra morbida, qualche adesivo e pezzo di nastro sugli angoli; titoli in Archivo stretto pesante, testi in Archivo.
  Accenti cremisi e **giallo segnaletica** (#F2C230) per etichette e stati.
- Asset generati (SVG/texture su canvas o WebP, tutti miei): kraft, nastro, etichette, adesivi, stencil, normal map della lamiera.

### Disposizione *(scelta mia)*
- Sopra resta la testata del sito (marchio, Indice, lingua) e la transizione a proiettile verso i giochi.
- Computer: colonna profilo fissa a sinistra (circa 340px, segue lo scorrimento), pannello a schede a destra.
- Telefono: profilo compatto in alto (avatar, nome, stato, Messaggio; il resto si apre con «Altro»), poi le schede scorrevoli in orizzontale.

### Colonna social e sezioni (decise da oakvx il 30-11)
- **Sinistra = i social**: profilo Discord dal vivo (sopra) e TikTok @oakvx.sh con i follower da `social.json` (sotto).
  Instagram arriverà dopo: la colonna è una pila di schede-social, se ne aggiunge una copiando un blocco.
- **Destra = le sezioni**: per ora una sola, **Magazzino**, con il capannone del magazziniere e i giochi di carte
  (Blackjack, Briscola, Scopa, Scala 40) più gli «in arrivo». La barra delle schede c'è già, con una scheda sola, pronta per le prossime.
  Il gioco 3D e il terminale escono dal Magazzino (restano raggiungibili da Indice e home).

### Saracinesca
- Una volta per sessione (`sessionStorage`), poi la pagina arriva già aperta. `?saracinesca=1` la forza, come `?ingresso=1`.
- three.js se: WebGL disponibile, puntatore fine, larghezza ≥ 900px. Altrimenti CSS/SVG (stecche che salgono a scatti con un leggero ritardo l'una dall'altra).
- Se three.js non parte entro 2 s si passa al CSS; se nemmeno quello, pagina subito aperta.
- Si apre da sola appena la pagina è pronta; clic/tocco/Esc la completa subito.

### Profilo Discord
- REST `https://api.lanyard.rest/v1/users/<id>` al caricamento, poi WebSocket `wss://api.lanyard.rest/socket` (op 2 subscribe, heartbeat) per gli aggiornamenti; se il socket cade, si torna al REST ogni 60 s.
- Avatar `https://cdn.discordapp.com/avatars/<id>/<hash>.webp?size=256` (gif se l'hash inizia con `a_`), badge del tag `https://cdn.discordapp.com/clan-badges/<guild>/<badge>.png`, immagini delle attività da `cdn.discordapp.com/app-assets` o `media.discordapp.net` per gli `mp:`.
- Nell'HTML c'è già il profilo fisso (avatar salvato in `assets/magazzino/profilo/`, nome, bio): lo script lo aggiorna, mai lo crea da zero.
- La logica di trasformazione (dati Lanyard → cosa mostrare, URL delle immagini, data dall'ID, testo dell'attività) sta in funzioni pure testate.

### Capannone nella sezione Magazzino
- La scena di `magazzino3d.js` gira nel riquadro (non più a tutto schermo), parte solo quando la sezione è visibile, si ferma quando non lo è.
- Tocco: strisciare a sinistra/destra cambia cassa, tocco sulla cassa la apre, secondo tocco = Gioca; bottoni ≥ 44px.
- Luce: a luce accesa riempimento ambientale più alto ed esposizione tarata per vedere scaffali e magazziniere; anche al buio si intravede la sagoma della lampada.

### Carte siciliane
- Cercare su Wikimedia Commons (o fonti simili) un mazzo siciliano completo da 40 carte in pubblico dominio o CC0/CC-BY.
  Convertire carta per carta in WebP (circa 200×330, una per file, `assets/magazzino/carte-siciliane/<seme>-<valore>.webp`) più il dorso.
- `disegno.js` usa le immagini per le siciliane (2D e texture 3D in `scopa3d.js`); se un'immagine non carica, ripiega sulla carta disegnata di oggi.
- Le francesi (Blackjack, Scala 40) restano disegnate.

## Lasciato al costruttore
Durate esatte, numero di stecche, materiali three.js, testi brevi dei riquadri (tono del sito, niente battute sulle etichette),
disposizione fine dei riquadri, quali etichette e adesivi generare.

## Decisioni del 30-11
Aspetto approvato; social a sinistra (Discord + TikTok, Instagram dopo); a destra solo la sezione Magazzino con i giochi di carte; carte vere anche nella Briscola.
