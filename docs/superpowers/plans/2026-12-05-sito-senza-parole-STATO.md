# Stato del piano "sito senza parole" (aggiornato 2026-12-05)

Piano: `docs/superpowers/plans/2026-12-05-sito-senza-parole.md`. Si esegue con superpowers:subagent-driven-development, un'ondata alla volta.

## Fatto (ondata 0)
- [x] F1 calcoli puri + scena three.js condivisa (578dcbc), contatore commit da storia completa (b32833a)
- [x] F2 tratto a matita (05f0ec7, fix 3e61a12)
- [x] F3 scia dietro al cursore (c41e7f5, fix 6096e89: z-index -1, sfondo solo su html)
- [x] F4 menu col tasto destro (4d530df): fatto e provato in Chromium, MA senza revisione. Report: .superpowers/sdd/.../task-F4-report.md (git-ignored, potrebbe mancare). Da rivedere: dialog modale del Magazzino copre il menu.

## Da fare
- [ ] Revisione di F4 (PR aperta), poi riepilogo dell'ondata 0 a oakvx (schermate)
- [ ] Ondata 1: task 1-6 di `2026-12-05-fuori-orario-personale.md`, con `creaScena`/`inchiostro` di `assets/nero/scena.js`
- [ ] Ondata 2: task 2.1-2.6
- [ ] Ondata 3: task 3.1-3.15 (3.15 cursori condivisi: APPROVATO da oakvx, aggiornare testo Privacy)
- [ ] Task V e aggiornamento PR #49

## Decisioni di oakvx
- Last.fm: costruire la struttura (fetch + `ascolti.json` di riserva); utente e chiave li dà dopo (chiave via modulo sicuro, mai in chat).
- Fran Bow e Sally Face: "mindbending". Fran Bow: per tutto il gioco pensi che qualcosa abbia ucciso i genitori, alla fine scopri che è stata lei. Sally Face: fa di tutto fino all'ultimo e alla fine viene ammazzato lo stesso. Il colpo di scena va dietro un `<details>` "spoiler".
- Annotazioni a matita scritte dal costruttore, da far approvare: home «Per l'anagrafe, Gabriele Lucia. Per tutti, oakvx.»; Chi sono «Spoiler: non ho ancora capito tutto.»
- Reenie Beanie: in uso, approvazione da confermare guardando le schermate.

## Note tecniche
- `controlla_testi.py` esce 1 già prima del piano (79 sequenze ripetute): va bene finché il numero non cresce.
- Clone parziale: prima di rigenerare, `git fetch --unshallow` (altrimenti il contatore dei commit in home è sbagliato).
- Commit: autore oakvx <oakvx7@gmail.com>, nessuna riga Co-Authored-By/Claude-Session.
- Minori rimandati alla revisione finale: matita (ramo DOMContentLoaded morto, resize sempre attivo su mobile, test DOM deboli), scia (spessore legato all'indice, griglia body::after sopra la scia), `distruggi()` senza `forceContextLoss`.
