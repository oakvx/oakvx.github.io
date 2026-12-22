# Laghetto: il tempo di Sassuolo e le briciole ai koi

Approvato da oakvx il 2026-12-22 («vabene niente suoni pero»).

- **Perché:** il laghetto è la cosa che si ricorda del sito; meglio renderlo vivo che aggiungere effetti sparsi.
- **Meteo:** il laghetto segue il tempo vero di Sassuolo. Nuvole = luce grigia e meno sole; pioggia = gocce e cerchi fitti; neve = fiocchi che si sciolgono sull'acqua; nebbia = velo più fitto. I dati sono quelli che `nero.js` chiede già a Open-Meteo: nessuna richiesta nuova. `?meteo=pioggia` nell'indirizzo lo fissa.
- **Briciole:** tenendo premuto sull'acqua cadono briciole e i koi vengono a mangiarle. Il tocco breve li spaventa ancora. Non parte sopra testi, link, comandi e altre tele.
- **Movimento ridotto o «Ferma animazioni»:** cambiano solo luce e nebbia; niente gocce, fiocchi e briciole.
- **Non si fa:** suoni, lampi, stagioni, cerchi degli altri visitatori.
- **Approcci scartati:** pioggia in un canvas 2D sopra la pagina (coprirebbe i testi e non toccherebbe l'acqua); una particella simulata per goccia in JavaScript (più lavoro per fotogramma: qui la caduta si calcola nello shader).
