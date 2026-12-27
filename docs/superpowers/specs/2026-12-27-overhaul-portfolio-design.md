# Overhaul del portfolio

Direzione visiva approvata da oakvx il 2026-12-27 sul mockup animato di Home, caso studio e telefono («ok ma senza sassuolo»).
Le voci segnate **(scelta mia)** non le ha decise lui: sono proposte da confermare leggendo questo documento.

## Perché

Chi arriva dal CV deve capire in un minuto quanto vale il lavoro. Oggi il CV dice «Software Engineer» e il sito «sviluppo e design»; i quattro progetti in evidenza non sono gli stessi; il menu ha nove voci, la home ruota e le altre pagine scorrono di lato. Il laghetto è la cosa che si ricorda, ma sta dietro ai testi senza un motivo.

## Obiettivi

- Home, menu e CV raccontano la stessa persona e gli stessi quattro progetti: YAG, Synk, Piko, Brat Animator.
- Il laghetto regge tutto il sito: dà colore, ritmo e passaggi fra le pagine.
- Più movimento di prima, ma con una sola idea dietro: tutto viene dall'acqua.
- Ogni progetto si prova sul posto, con una demo che funziona.

## Cosa non è

- Non si toccano Magazzino, tavoli e gioco 3D (cambiano solo i link del loro menu, che altrimenti porterebbero a pagine sparite).
- Non cambiano il PDF del CV e i suoi testi.
- Nessun suono. Nessun framework né bundler: il sito resta HTML, CSS e JavaScript su GitHub Pages.

## Cosa lo farebbe fallire

- Una sezione con un colore piatto di sfondo («sa di principiante»).
- Il laghetto ridotto a decorazione, o testi illeggibili sopra l'acqua.
- Un aspetto da template, frasi da «cerco lavoro», numeri inventati.
- Battute nelle etichette, nel menu o nei metadati: l'ironia sta nei testi veri, e mai su chi visita.

## Pagine e indirizzi

Menu: **Lavori, Chi sono, Fuori orario, Contatti**, più CV e lingua. Niente indice a tutto schermo.

| Indirizzo | Cosa diventa |
|---|---|
| `/` | Home nuova: apertura, quattro progetti, percorso, contatti |
| `/projects/yag/`, `synk/`, `piko/`, `brat-animator/` | Casi studio nuovi, tutti con lo stesso schema |
| `/lavori/` | Archivio: middleManPS4, Beautify, Spinotto Felice e i lavori piccoli. Ci si arriva da una riga sotto Brat Animator, «Gli altri lavori», che nel mockup non c'è **(scelta mia)** |
| `/projects/middleman/`, `beautify/`, `autoofficina/` | Stesso schema degli altri casi, senza demo in home |
| `/chi-sono/` | Storia, percorso lungo, metodo (cinque regole e quattro passi), strumenti |
| `/fuori-orario/` | Contenuti di oggi, più «In ascolto» (ora in home), i commit del sito e l'ingresso al Magazzino |
| `/sicurezza/`, `/stile/`, `/privacy/`, `/crediti/`, `/com-era/`, `404` | Stessi testi, impaginazione semplice sull'acqua. Link solo a fondo pagina |
| `/metodo/` | Rimanda a `/chi-sono/#metodo` |
| `/servizi/` | Rimanda a `/#lavori` |
| `/contatti/` | Rimanda a `/#contatti` **(scelta mia)** |

I rimandi sono piccole pagine HTML, come già fa `/fuori-orario/classic/`. Vale tutto anche per `/en/`.

**Spariscono:** il prisma, lo scorrimento laterale e la pistola fra le pagine. Con loro anche i pannelli di carta e inchiostro, le sculture di punti (compreso il Mii di Chi sono) e la sezione «Questo sito» in home **(questi tre, scelta mia)**.

**Restano:** i cursori degli altri visitatori, «Ferma le animazioni», i koi con nome e carattere, gli oggetti che galleggiano, le briciole, il meteo vero.

## Il laghetto come sfondo

Uno solo, fisso, dietro a tutte le pagine rifatte. Scorrendo cambiano ora, tempo, punto inquadrato e quanto si scurisce l'acqua sotto i testi. I valori vengono dal mockup:

| Scena | Ora | Tempo | Inquadratura (x, z, quota di laghetto) | Velo |
|---|---|---|---|---|
| Apertura | adesso | quello vero | 0, 0, 1 | 0 |
| «Quattro progetti» | 17:50 | sereno | −0,3, −0,3, 0,84 | 0,20 |
| YAG | 18:35 | sereno | −0,7, −0,6, 0,55 | 0,42 |
| Synk | 23:00 | pioggia | 0,8, −0,5, 0,55 | 0,18 |
| Piko | 07:00 | nebbia | 0, 0,6, 0,5 | 0,42 |
| Brat Animator | 12:30 | sereno | −0,8, 0,7, 0,55 | 0,43 |
| Percorso | 19:42 | sereno | 0,6, 0,6, 0,6 | 0,40 |
| Contatti | adesso | quello vero | 0, 0, 1 | 0,26 |

- Il velo prende la tinta della luce di quella scena, mai un colore unito. Sul telefono è più scuro di 0,10 nelle sezioni con velo sopra 0,15.
- Le ore vanno solo avanti: scendendo passano tramonto, notte, alba, giorno, imbrunire e poi di nuovo adesso.
- Fra un progetto e l'altro resta mezzo schermo di sola acqua, con l'ora che scorre al centro. **Solo l'ora, senza luogo.**
- Alba, tramonto e notte prendono i colori più caldi provati nel mockup (`giorno.js`).
- Le altre pagine hanno una scena loro: mattina per Chi sono, notte fonda con le lucciole per Fuori orario, l'ora vera per le secondarie **(scelta mia)**.

**Quando il 3D non c'è** (senza WebGL, movimento ridotto, crawler, dispositivo troppo lento) ogni sezione mostra la foto ferma della sua scena, sfumata in quella dopo. Le foto grandi si scaricano solo in quel caso; le porte dei casi studio usano un ritaglio piccolo.

## Home

1. **Apertura.** «oakvx.» in lettere enormi che galleggiano e si spostano con le onde. Sotto: «Faccio software. Di solito funziona al primo colpo. Di solito.», ruolo, «Quattro progetti» e CV. Scorrendo la «o» si allarga e ci si passa dentro; di là c'è «Quattro progetti. Ne avrei altri, ma questi reggono.», che compare solo quando la lettera copre lo schermo.
2. **Progetti.** Il nome affiora lettera per lettera, una frase, la demo, difficoltà, prova, porta del caso studio. Le demo sono oggetti che galleggiano e muovono l'acqua:
   - **YAG:** pacchetti di tre protocolli che escono in uno solo. Si spegne il modello B e le sue richieste tornano indietro, senza toccare A.
   - **Synk:** l'agenda di un pomeriggio. Una prenotazione sovrapposta rimbalza e cade in acqua.
   - **Piko:** scrive il piano e non fa niente finché non si approva.
   - **Brat Animator:** testo a tempo con pausa e cursore.
3. **Percorso.** «Siviglia, andata e ritorno.» e cinque tappe. A ogni tappa cadono briciole vere e i koi arrivano.
4. **Contatti.** «Scrivimi.», copia l'email, GitHub, LinkedIn, poi il fondo pagina.

## Caso studio

Schema unico: titolo e una frase; ruolo, stack, stato; **Problema, Scelta, Prova, Cosa manca**; un'immagine o la demo; prossimo caso. I testi si ricavano da quelli di oggi e dai README. Se un dato manca si chiede, non si inventa. Il contenuto che oggi è in più (processo, architettura) si tiene solo se serve a uno dei quattro punti.

## Passaggi fra le pagine: dentro la «o»

- Ogni «Apri il caso» è una «o» con dentro la luce di quel progetto. Al clic la lettera cresce dal pulsante fino a coprire lo schermo e dentro c'è già la pagina nuova (1,25 s).
- Tornando indietro la «o» si richiude sul pulsante di partenza e la pagina è allo stesso punto.
- Dal menu, dove la porta non c'è, la «o» parte dalla voce cliccata **(scelta mia)**.
- Verso Magazzino e gioco: cambio pagina normale.
- Con movimento ridotto la pagina cambia e basta.

## Testi

- **La parola «Sassuolo» non compare più** nelle pagine rifatte: via da testata, fondo pagina (anche le coordinate), percorso, Chi sono, descrizioni per Google e dati strutturati **(l'estensione a questi ultimi è scelta mia)**. Restano il CV e il Magazzino, che non si toccano. Il codice continua a usare quell'ora e quel meteo, senza dirlo.
- Ruolo ovunque: «Software engineer». Si presenta come oakvx. Del lavoro attuale solo nome e ruolo.
- Italiano e inglese insieme, con le pagine inglesi generate come oggi.

## Approcci

**Aspetto dei progetti e dei passaggi** (deciso da oakvx)
- *Goccia di colore che allaga lo schermo*: scartata, porta alle fasce a tinta piatta.
- *Marea che copre e scopre*: scartata, alla decima volta stanca.
- *Dentro la «o»*: **scelta**, a patto che il laghetto non vada sprecato. Da qui le scene a ore diverse.

**Come si cambia pagina** (tecnica, scelta mia)
1. *Pagine separate con le View Transitions del browser.* Poco codice, ma Firefox non le ha fra documenti diversi e il laghetto riparte da capo a ogni clic.
2. *Una pagina sola con tutto dentro.* Transizione facile, ma si perdono indirizzi, anteprime e lettura dei singoli casi.
3. ***Pagine vere, con passaggio leggero.*** Ogni indirizzo resta un HTML completo; fra le pagine rifatte uno script scarica quella nuova, scambia il contenuto e tiene acceso lo stesso laghetto. **Scelta:** è l'unica in cui l'acqua non si interrompe. Il costo è che ogni pagina deve sapersi accendere e spegnere da sola.

## Vincoli per chi costruisce

- I link sono veri `<a href>`: nuova scheda, tasto centrale, tasti indietro e avanti, pagina aperta direttamente e JavaScript spento devono funzionare. Se lo scaricamento fallisce si segue il link normale.
- A ogni passaggio: titolo della pagina aggiornato, fuoco sul titolo, posizione ripristinata tornando indietro.
- Codice nuovo in una cartella sua, a moduli piccoli (scene, passaggio, apertura, una demo per file, ognuna con avvio e spegnimento). Le pagine rifatte non caricano `nero.css` né `nero.js`, che restano per il Magazzino.
- `lago.js` guadagna quattro comandi, già provati nel mockup: inquadratura, onda in un punto dello schermo, briciole in un punto dello schermo, copia del fotogramma. La qualità continua ad adattarsi da sola.
- File e test che nessuna pagina usa più si tolgono, dopo aver controllato che il Magazzino non li usi.
- Contrasto: 4,5:1 per il testo normale e 3:1 per quello grande, misurato sull'acqua in ogni scena con lo script che c'è già, da adattare.
- Tutto si usa da tastiera; i messaggi delle demo sono annunciati ai lettori di schermo.
- `?ora=` e `?meteo=` continuano a funzionare per le prove.

## Come si verifica

- Test automatici: calcolo delle scene (ore, inquadrature, velo), geometria della «o», logica delle demo, rimandi, assenza della parola «Sassuolo» nelle pagine rifatte.
- Nel browser: ogni passaggio avanti e indietro, computer e telefono, con e senza movimento ridotto, senza WebGL, in italiano e inglese.
- I controlli del repository restano verdi.
- **Fluidità:** nell'ambiente di prova, senza scheda grafica, il mockup va a circa 12 fotogrammi al secondo, quindi quella misura non dice niente di un dispositivo vero. La prova la fa oakvx sul suo computer e sul suo telefono, prima della pubblicazione.

## Ordine dei lavori

1. Base: laghetto a scene, testata e fondo pagina nuovi, passaggio fra le pagine.
2. Home e quattro casi studio.
3. **Bozzetti di Chi sono e Fuori orario**, da approvare prima di costruirli: nel mockup non ci sono.
4. Chi sono, Fuori orario, archivio, casi minori, pagine a fondo sito, rimandi.
5. Inglese, immagini social nuove, pulizia, README.

Il sito pubblico cambia **una volta sola, alla fine**: fino ad allora il lavoro resta sul suo ramo.
