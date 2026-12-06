# Stato del piano "sito senza parole" (aggiornato 2026-12-05)

Piano: `docs/superpowers/plans/2026-12-05-sito-senza-parole.md`. Si esegue con superpowers:subagent-driven-development, un'ondata alla volta.

## Fatto (ondata 0)
- [x] F1 calcoli puri + scena three.js condivisa (578dcbc), contatore commit da storia completa (b32833a)
- [x] F2 tratto a matita (05f0ec7, fix 3e61a12)
- [x] F3 scia dietro al cursore (c41e7f5, fix 6096e89: z-index -1, sfondo solo su html)
- [x] F4 menu col tasto destro (4d530df, fix 9828399: dialog modali, etichetta da `paused`), rivisto

## Da fare
- [x] Revisione di F4. [ ] Riepilogo dell'ondata 0 a oakvx (schermate)
- [x] Ondata 1 (task 1-6 di `2026-12-05-fuori-orario-personale.md`): disco 3D nel Magazzino (Last.fm con ripiego), ventaglio 3D dei 5 giochi con spoiler, blocco Adesso, frase Sicilia/Motor Valley, verifica a occhio. Commit d465fde..c787048, ogni task rivisto.
- [ ] Ondata 1, chiusura: leggere la revisione finale (`.superpowers/sdd/2026-12-05-fuori-orario-personale/final-review.md`, git-ignored: se manca, rifare la revisione su e107ac9..HEAD), una sola ondata di correzioni, e nella stessa collegare le copertine `assets/fuori-orario/fran-bow.jpg` e `sally-face.jpg` (già committate, a033aa8) alle carte in `scripts/pagine/corpi/fuori-orario.html`. Poi PR e merge.
- [ ] Da chiedere a oakvx: disco più piccolo o nascosto su telefono? Carte del ventaglio a 390 px (~124 px) vanno bene? Note di Fran Bow / Sally Face approvate?
- [ ] Ondata 2: task 2.1-2.6
- [ ] Ondata 3: task 3.1-3.15 (3.15 cursori condivisi: APPROVATO da oakvx, aggiornare testo Privacy)
- [ ] Task V e aggiornamento PR #49

## Decisioni di oakvx
- Last.fm: struttura fatta (attributi utente/chiave vuoti nel markup del Magazzino, `assets/magazzino/ascolti.json` di riserva). Costruire la struttura (fetch + `ascolti.json` di riserva); utente e chiave li dà dopo (chiave via modulo sicuro, mai in chat).
- Fran Bow e Sally Face: "mindbending". Fran Bow: per tutto il gioco pensi che qualcosa abbia ucciso i genitori, alla fine scopri che è stata lei. Sally Face: fa di tutto fino all'ultimo e alla fine viene ammazzato lo stesso. Il colpo di scena va dietro un `<details>` "spoiler".
- Annotazioni a matita scritte dal costruttore, da far approvare: home «Per l'anagrafe, Gabriele Lucia. Per tutti, oakvx.»; Chi sono «Spoiler: non ho ancora capito tutto.»
- Reenie Beanie: in uso, approvazione da confermare guardando le schermate.

## Note tecniche
- `controlla_testi.py` esce 1 già prima del piano (79 sequenze ripetute): va bene finché il numero non cresce.
- Clone parziale: prima di rigenerare, `git fetch --unshallow` (altrimenti il contatore dei commit in home è sbagliato).
- Commit: autore oakvx <oakvx7@gmail.com>, nessuna riga Co-Authored-By/Claude-Session.
- Minori rimandati alla revisione finale: matita (ramo DOMContentLoaded morto, resize sempre attivo su mobile, test DOM deboli), scia (spessore legato all'indice, griglia body::after sopra la scia), `distruggi()` senza `forceContextLoss`.
