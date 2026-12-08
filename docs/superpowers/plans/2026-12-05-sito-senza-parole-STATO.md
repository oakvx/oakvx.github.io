# Stato del piano "sito senza parole" (aggiornato 2026-12-08, dopo l'ondata 3)

Piano: `docs/superpowers/plans/2026-12-05-sito-senza-parole.md`. Si esegue con superpowers:subagent-driven-development, un'ondata alla volta.

## Fatto (ondata 0)
- [x] F1 calcoli puri + scena three.js condivisa (578dcbc), contatore commit da storia completa (b32833a)
- [x] F2 tratto a matita (05f0ec7, fix 3e61a12)
- [x] F3 scia dietro al cursore (c41e7f5, fix 6096e89: z-index -1, sfondo solo su html)
- [x] F4 menu col tasto destro (4d530df, fix 9828399: dialog modali, etichetta da `paused`), rivisto

## Da fare
- [x] Revisione di F4. [ ] Riepilogo dell'ondata 0 a oakvx (schermate)
- [x] Ondata 1 (task 1-6 di `2026-12-05-fuori-orario-personale.md`): disco 3D nel Magazzino (Last.fm con ripiego), ventaglio 3D dei 5 giochi con spoiler, blocco Adesso, frase Sicilia/Motor Valley, verifica a occhio. Commit d465fde..c787048, ogni task rivisto.
- [x] Revisione finale dell'ondata 1 (e107ac9..c787048): pronta per il merge, nessun problema critico o importante. Minori da correggere in una sola ondata:
  - M1 (prima di inserire la chiave Last.fm): il disco ricarica la copertina a ogni giro di 60 s anche se non è cambiata (errore CORS ripetuto in console); saltare URL uguali o già falliti e trattare la stella grigia di Last.fm come "nessuna copertina".
  - M2: "Ferma il disco" ferma la rotazione ma la scena continua a disegnare ogni fotogramma.
  - M3: senza JS il disco è un pulsante che non fa niente; con movimento ridotto e senza JS il disco piatto gira.
  - M4: a 1440 px il disco copre parte della riga TikTok e va sotto il footer; commento sullo z-index in `disco.css` sbagliato.
  - M5: su telefono il disco misura l'avviso durante l'animazione d'ingresso, sovrapposizione di circa 10 px.
  - M6: passando sul ventaglio la nota viene riletta dagli screen reader a ogni passaggio.
  - M7: helper `j` inutilizzato in `test/sito/magazzino-disco.test.mjs`.
- [x] Ondata 1, chiusura (d6b4ad9..ebeb73a, PR #51 unita): note e copertine di Fran Bow e Sally Face, M1-M7. Controllo nel browser NON fatto (bloccato dai permessi automatici): da guardare a occhio copertine, note sotto il ventaglio, "Ferma il disco", disco a 390 px. Era: una sola ondata di correzioni per M1-M7, e nella stessa collegare le copertine `assets/fuori-orario/fran-bow.jpg` e `sally-face.jpg` (già committate, a033aa8) alle carte in `scripts/pagine/corpi/fuori-orario.html`. Poi PR e merge.
- [x] oakvx: disco visibile anche su telefono, carte a 390 px vanno bene, note approvate.
- [x] Ondata 2 (30f7f37..7a3d9fd): 2.1 skyline 3D dei commit in home, 2.2 lucchetto 3D in Sicurezza, 2.3 auto 3D e serranda in Spinotto Felice, 2.4 larghezza variabile e rosso in Stile, 2.5 stop di piko (il passo che aspetta è "Approvi tu"), 2.6 quattro segni CSS in Servizi. Ogni task rivisto, revisione finale pronta, correzioni in 7a3d9fd. Controllo nel browser NON fatto (oakvx: "vai alla cieca"): da guardare a occhio skyline, lucchetto, garage, Stile, piko, segni Servizi, e tutto con "Ferma animazioni".
  - Rimandati a prima dell'ondata 3: `inquadra` e avvio pigro copiati in skyline/lucchetto/garage (spostarli in scena.js); skyline senza limite di colonne (tenere 53 settimane o InstancedMesh); garage carica tutto ventaglio.js per `inclinazione`; pulsante stop di piko senza JS e etichetta che cambia con aria-pressed.
  - Da chiedere a oakvx: in Stile cambia larghezza solo la prima "Aa", le altre due no; JSON-LD in testa a ogni pagina con `worksFor` e `homeLocation` (c'era già prima): toglierli?
  - Segni Servizi con bordo sottile, non `data-matita`: matita.js non legge il raggio dal markup e farebbe dei cerchi.
- [x] Ondata 2, domande chiuse: in Stile si muovono tutte e tre le "Aa" (426b891); JSON-LD tenuto, `worksFor` elenca TecnoFerrari e JEMORE (d2190bc). Rimandati sistemati nel task 3.0.
- [x] Ondata 3 (7f3a7dc..7d4a777): 3.0 preparazione (helper in scena.js, skyline a 53 settimane, `inclinazione` in calcoli, guardia sui moduli in check_site), 3.1 rotta in Chi sono, 3.2 anteprima inclinata in Lavori, 3.3 pacchetti di yag, 3.4 bolla di Synk, 3.5 forbici in Beautify, 3.6 linea del tempo di Brat, 3.7 nodi di middleman, 3.8 diff in Metodo, 3.9 Contatti (modulo mailto, spray, aereo, firma), 3.10 maschera in Com'era, 3.11 riquadro "vedo" in Privacy, 3.12 titoli di coda in Crediti, 3.13 muro della 404, 3.14 note a torcia in Fuori orario (classi `.lume`), 3.15 cursori condivisi (classi `.ospiti`, un canale per pagina, connessione solo dopo il primo movimento, sezione Privacy, interruttore "Nascondi i cursori"). Ogni task rivisto, revisione finale fatta, correzioni in 03a62db e 7d4a777. Controllo nel browser NON fatto (alla cieca).
  - Da guardare a occhio: tutte le pagine sopra, anche con "Ferma animazioni" e senza JS; cursori con due schede aperte.
  - Da decidere per oakvx: in Metodo su desktop il titolo "+" esce più grande del previsto (vince una regola esistente del nastro); tono delle righe "-" («Funziona tutto, ovviamente», «È andato tutto bene, fidati»); note fo.t1-t6 di Fuori orario; il modulo mailto nuovo in Contatti (si può togliere).
  - Minori lasciati: ciclo dei canvas copiato in tre file (pacchetti, prenota, mezzo); solo 6 righe su 13 di Lavori hanno l'anteprima.
- [ ] Task V e aggiornamento PR #49

## Decisioni di oakvx
- Musica: oakvx ha spostato il disco da Last.fm a ListenBrainz (PR #52, #54: copertina grande, miniature, link al profilo). Non tornare a Last.fm.
- Fran Bow e Sally Face: "mindbending". Fran Bow: per tutto il gioco pensi che qualcosa abbia ucciso i genitori, alla fine scopri che è stata lei. Sally Face: fa di tutto fino all'ultimo e alla fine viene ammazzato lo stesso. Il colpo di scena va dietro un `<details>` "spoiler".
- Annotazioni a matita scritte dal costruttore, da far approvare: home «Per l'anagrafe, Gabriele Lucia. Per tutti, oakvx.»; Chi sono «Spoiler: non ho ancora capito tutto.»
- Reenie Beanie: in uso, approvazione da confermare guardando le schermate.

## Note tecniche
- `controlla_testi.py` esce 1 già prima del piano (79 sequenze ripetute): va bene finché il numero non cresce.
- Clone parziale: prima di rigenerare, `git fetch --unshallow` (altrimenti il contatore dei commit in home è sbagliato).
- Commit: autore oakvx <oakvx7@gmail.com>, nessuna riga Co-Authored-By/Claude-Session.
- Minori rimandati alla revisione finale: matita (ramo DOMContentLoaded morto, resize sempre attivo su mobile, test DOM deboli), scia (spessore legato all'indice, griglia body::after sopra la scia), `distruggi()` senza `forceContextLoss`.
