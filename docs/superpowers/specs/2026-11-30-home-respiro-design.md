# Home con più respiro

> Stato: implementato il 2026-11-30 secondo `docs/superpowers/plans/2026-11-30-home-respiro.md`. In più: tolte anche le croci d'angolo dell'apertura della home; la disponibilità sta a destra, sotto il filetto.

## Perché

oakvx vuole il sito "più curato e più premium". La home è troppo piena: vuole più spazio e meno elementi.
I link sotto il paragrafo del metodo ("— oakvx, Sassuolo · Come lavoro · La versione lunga") devono
diventare qualcosa di diverso dalle etichette mono di adesso.

Il Magazzino (restyling ispirato a pzkko.it, aspetto e organizzazione) è un lavoro separato, dopo questo.

## Obiettivi

1. Apertura essenziale: "oakvx." grande, scultura, una frase, riga "Disponibile per progetti freelance".
2. Più spazio, e uniforme, tra le sezioni; sotto ogni titolo al massimo una riga di nota.
3. Firma + due link grandi in serif (Come lavoro, La versione lunga) con freccia e sottolineatura animata.
4. Testata leggibile quando si scorre: sfondo scuro sfumato, niente testo che passa dietro.

## Non-obiettivi

- Nessuna sezione tolta: restano tutte e sette (apertura, metodo, lavori, percorso, mestiere, archivio, commit).
- Nessun testo riscritto, salvo i link della firma.
- Palette, font, transizione a proiettile, gioco e Magazzino non si toccano.

## Anti-obiettivi

- Una home "vuota" che sembra un template: deve restare riconoscibile come il sito attuale, solo più calma.
- Nessuna battuta aggiunta a etichette o metadati.

## Approcci

- **A. Sfoltire tenendo i contenuti** (scelto da oakvx): si toglie rumore, si aumenta lo spazio, restano le sezioni.
- B. Home corta (apertura, progetti, contatti; il resto spostato in Chi sono/Metodo): più elegante ma mostra meno. Scartato, resta la via se A non basta.
- C. Solo testata e spazi: non risolve il "troppo pieno". Scartato.

## Cosa cambia

- **Apertura**: via le due annotazioni a mano, coordinate, riga "Portfolio — 2026 / Sviluppo web · Backend · Grafica",
  mirino cremisi e croci d'angolo, elenco "– Sviluppo web…", controllo "Tieni premuto" come blocco testuale
  (la scultura resta interattiva). Il pannello di sei numeri esce dall'apertura e va nella sezione dei commit
  ("Rifatto, limato, committato"), che ne è la casa naturale. *(scelta mia)*
- **Etichetta fissa "01 INGRESSO"** in basso a sinistra: via in home. *(scelta mia: valutare se toglierla da tutto il sito, dato che è nello stesso componente)*
- **Spaziatura**: un unico passo verticale fra sezioni (circa 1,5–2 volte l'attuale su desktop), via i vuoti irregolari.
- **Firma del metodo**: "— oakvx, Sassuolo" come firma in corsivo Fraunces; sotto, "Come lavoro" e "La versione lunga"
  in serif grande con freccia, sottolineatura che cresce all'hover/focus.
- **Testata**: sfondo con sfumatura dal nero al trasparente (niente vetro, come da vincolo), comparsa quando si scorre.
- Inglese rigenerato con `scripts/build_static.py`; controlli `check_site.py` e test esistenti verdi;
  `prefers-reduced-motion` rispettato.

## Lasciato al costruttore

Valori esatti di spazi e dimensioni, quale riga tenere sotto ciascun titolo, dettagli dell'animazione dei link.
