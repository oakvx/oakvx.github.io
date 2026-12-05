# Un sito che lascia senza parole: ogni pagina dice qualcosa

## Intento
oakvx vuole che il sito lasci senza parole e che ogni pagina "sappia di sé e parli": un effetto, un'animazione o una scena 3D legata a quello che la pagina racconta. Il sito è il suo biglietto da visita come persona attiva, non solo come CV.

## Riferimenti (letti su Awwwards e aperti dal vivo)
- Siti dell'Anno: Lando Norris 2025 (maschera che rivela il volto sotto il casco, firma a mano), Messenger 2025 (pianeta 3D con contorni a inchiostro), Igloo Inc 2024 (igloo a fili che si illumina allo scroll), Lusion v3 2023 (scia di luce dietro al cursore), Bruno Simon 2019 (anello di partenza su griglia).
- Killian Herzer (menzione d'onore): cursori degli altri visitatori, torcia sul cursore, menu col tasto destro.
- Jan Decker (nominato, non vincitore): la navbar a "pillole" con contorno scuro e ombra piena sotto, annotazioni scritte a mano con una freccia, ritratto a punti. Il suo contorno è un bordo CSS di 2 px più un'ombra piena di 4 px, non una matita vera. oakvx vuole invece un **vero tratto fine a matita**, che si veda.

## Obiettivi
- Un momento forte per pagina (vedi tabella nel piano), non rumore diffuso. Il sito stesso dice in Stile: "Pochi momenti, fatti bene".
- Linguaggio visivo coerente: tratto a matita per interfaccia e annotazioni, contorno a inchiostro nero per tutti i pezzi 3D.
- Fondamenta condivise per le scene three.js (ciclo che si ferma, modalità calma, senza WebGL).

## Non-obiettivi e anti-obiettivi
- Niente Steam. Niente familiari né il loro lavoro. Niente marchi di auto veri.
- Niente effetti che peggiorino l'accessibilità: il sito parte avvantaggiato (nei vincitori di Awwwards l'accessibilità è il voto più basso, tra 6 e 7,6).
- Niente più di una scena WebGL viva per pagina (Magazzino escluso, ha la sua più il disco).

## Vincoli
- HTML/CSS/JS vanilla, three.js vendorizzato, nessuna dipendenza nuova (anche niente librerie di fisica).
- Le pagine si generano da `scripts/pagine/corpi/*.html`; quelle inglesi da `scripts/build_static.py`; ogni testo nuovo va tradotto.
- Rispetto di `prefers-reduced-motion` e "Ferma animazioni".
- Tono: cinico ma simpatico, etichette asciutte; nome "oakvx".

## Approcci considerati
1. Un'unica scena 3D globale che attraversa tutto il sito (stile Messenger): coerente ma pesante, fragile su telefono, e cancella il carattere di ogni pagina.
2. Effetti diffusi ovunque: tanti, deboli e poco ricordabili.
3. **Un momento forte per pagina sopra fondamenta condivise** (scelto): ogni pagina ha la sua identità, il costo si controlla pagina per pagina.

## Lasciato a chi costruisce
Misure, curve, tempi, scelta fra due soluzioni equivalenti quando il piano lo dice, testi brevi nel tono del sito.
