# Overhaul del portfolio

Direzione visiva approvata da oakvx il 2026-12-27 sul mockup animato di Home, caso studio e telefono («ok ma senza sassuolo»). I casi studio sono stati rifatti lo stesso giorno dopo il suo commento «le sezioni sono troppo uguali», con schermate nuove: questa seconda versione è da approvare.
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
- Sezioni che si somigliano: titolo a sinistra, testo a destra, quattro volte di fila.
- Un aspetto da template, frasi da «cerco lavoro», numeri inventati.
- Battute nelle etichette, nel menu o nei metadati: l'ironia sta nei testi veri, e mai su chi visita.

## Pagine e indirizzi

Menu: **Lavori, Chi sono, Fuori orario, Contatti**, più CV e lingua. Niente indice a tutto schermo.

| Indirizzo | Cosa diventa |
|---|---|
| `/` | Home nuova: apertura, quattro progetti, percorso, contatti |
| `/projects/yag/`, `synk/`, `piko/`, `brat-animator/` | Casi studio nuovi: stesse quattro domande, messa in scena diversa per ognuno |
| `/lavori/` | Archivio: middleManPS4, Beautify, Spinotto Felice e i lavori piccoli. Ci si arriva da una riga sotto Brat Animator, «Gli altri lavori», che nel mockup non c'è **(scelta mia)** |
| `/projects/middleman/`, `beautify/`, `autoofficina/` | Stesse quattro domande, versione breve: almeno una scena propria e una schermata vera a testa **(scelta mia)** |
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

In comune restano solo l'apertura (nome, una frase, ruolo, stack, stato), le quattro domande **Problema, Scelta, Prova, Cosa manca** e la porta verso il prossimo caso. Il resto parla la lingua del progetto: composizione, misura dei caratteri e movimento cambiano a ogni sezione.

| | Problema | Scelta | Prova | Cosa manca |
|---|---|---|---|---|
| **YAG** | Tre nastri con la stessa richiesta in tre protocolli. Scorrendo si raddrizzano finché i tre «ciao» finiscono in colonna | «Fa da porta, non da stanza.» Una porta disegnata in scala e un cursore per il peso della richiesta: oltre 1 MiB non passa | I 24 test veri: più il nome è grande, più ci ha messo. Poi la console | Al titolo manca una lettera, che sta sul fondo. Si ripesca, e ricade |
| **Synk** | Messaggi di clienti, enormi e storti. Sotto, due agende legate da una corda: «Stacca Google» la spezza | Scena ferma mentre si scorre: due biglietti entrano nella stessa transazione, uno riparte verso Google, il gettone scaduto viene respinto | L'errore vero di PostgreSQL a tutta larghezza, le due prenotazioni che si scontrano sull'asse delle ore, la dashboard | Diciannove galleggianti, uno per rilievo: undici grandi, otto piccoli |
| **Piko** | Una leva gigante, «Consenti tutto», che libera sedici cursori | Un percorso che si ferma ad «Aspetta te» finché non si preme «Dico sì» | La stessa schermata prima e dopo il sì, da trascinare | Il foglio del piano di Piko: «0 di 5 fatti» |
| **Brat Animator** | Il problema scritto come un testo a tempo, dalle 14:00 alle 19:30 | «Niente framework, niente build, niente caricamenti»: le parole cadono in acqua | Cinque fotogrammi veri a tutta larghezza, da cambiare, e l'editor | Tre finestre d'errore in stile Windows 7, da chiudere. La prima è il messaggio vero dell'app |

- **Il laghetto si muove anche qui.** Ogni sezione ha la sua inquadratura, qualche minuto in più e il suo tempo: Synk va dalle 23:00 con la pioggia alle 02:10 col sereno, Brat Animator dalle 12:30 alle 18:00. Il velo sta fra 0,45 e 0,56.
- **Da fermo si legge tutto.** Con movimento ridotto le scene mostrano lo stato finale, la scena ferma di Synk diventa un elenco e i comandi funzionano lo stesso.
- **Chi arriva da tastiera** usa leva, cursori, confronto e finestre come gli altri.

### Schermate

Fatte il 2026-12-27 facendo girare i progetti, non disegnate. Si tengono in WebP, con testo alternativo.

| Progetto | Cosa si vede | Da dire sul sito |
|---|---|---|
| YAG | La console con una risposta di Qwen2.5 0.5B, che girava sulla stessa macchina | Il modello è vero, e minuscolo |
| Synk | La pagina Appuntamenti, con righe sincronizzate, in coda e da verificare | Il salone e i nomi sono inventati |
| Piko | La stessa sessione prima e dopo l'approvazione | La finestra comandata è finta, fatta per la prova |
| Brat Animator | L'editor e cinque fotogrammi dell'anteprima | Testi d'esempio dell'app |

### Fatti da correggere

Rileggendo i README di oggi, due frasi del sito attuale non sono più vere:

- **YAG**, «la compatibilità con modelli veri non è ancora verificata»: ora è provata con modelli piccoli su processore, con Claude Code e, con istruzioni precise, con Codex. Restano da provare modelli grandi, GPU, vLLM e LM Studio.
- **Brat Animator**, l'export di riserva con MediaRecorder: non c'è più. Senza un codificatore H.264 l'app lo dice e si ferma.

MediaRecorder è citato anche nel CV e nei testi del gioco, che questo lavoro non tocca: si corregge lì solo se oakvx lo chiede.

I testi si ricavano dai README e dal codice. Se un dato manca si chiede, non si inventa. I numeri che invecchiano (i 24 test di YAG, i 19 rilievi di Synk dell'8 novembre 2026) si ricontrollano prima di andare online.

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
- `lago.js` guadagna quattro comandi, già provati nel mockup: inquadratura, onda in un punto dello schermo, briciole in un punto dello schermo, copia del fotogramma. Le inquadrature nuove dentro i casi studio sono state provate solo come numeri, perché il controllo non aveva la grafica 3D: vanno riguardate sull'acqua vera. La qualità continua ad adattarsi da sola.
- File e test che nessuna pagina usa più si tolgono, dopo aver controllato che il Magazzino non li usi.
- Contrasto: 4,5:1 per il testo normale e 3:1 per quello grande, misurato sull'acqua in ogni scena con lo script che c'è già, da adattare.
- Tutto si usa da tastiera; i messaggi delle demo sono annunciati ai lettori di schermo.
- `?ora=` e `?meteo=` continuano a funzionare per le prove.

## Come si verifica

- Test automatici: calcolo delle scene (ore, inquadrature, velo), geometria della «o», logica delle demo e delle scene dei casi studio, rimandi, assenza della parola «Sassuolo» nelle pagine rifatte.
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
