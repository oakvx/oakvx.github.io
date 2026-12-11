/* Generato da scripts/genera_inventario.py a partire da inventario.json: non modificare a mano. */
(window.OAKVX || (window.OAKVX = {})).inventario = {
 "versione": 1,
 "categorie": [
  {
   "id": "sicilian",
   "nome": {
    "it": "Carte siciliane",
    "en": "Sicilian cards"
   },
   "parole": {
    "it": [
     "siciliane",
     "napoletane",
     "regionali"
    ],
    "en": [
     "sicilian",
     "italian"
    ]
   }
  },
  {
   "id": "cards",
   "nome": {
    "it": "Carte francesi",
    "en": "French cards"
   },
   "parole": {
    "it": [
     "francesi",
     "poker"
    ],
    "en": [
     "french",
     "poker"
    ]
   }
  },
  {
   "id": "casino",
   "nome": {
    "it": "Casinò",
    "en": "Casino"
   },
   "parole": {
    "it": [
     "casinò",
     "casino",
     "scommesse",
     "gettoni",
     "azzardo"
    ],
    "en": [
     "casino",
     "gamble",
     "chips",
     "bet"
    ]
   }
  },
  {
   "id": "puzzle",
   "nome": {
    "it": "Rompicapo",
    "en": "Puzzles"
   },
   "parole": {
    "it": [
     "rompicapo",
     "enigmi",
     "logica",
     "pensare"
    ],
    "en": [
     "puzzle",
     "brain",
     "logic"
    ]
   }
  },
  {
   "id": "board",
   "nome": {
    "it": "Giochi da tavolo",
    "en": "Board games"
   },
   "parole": {
    "it": [
     "tavolo",
     "tavoliere"
    ],
    "en": [
     "board",
     "tabletop"
    ]
   }
  },
  {
   "id": "music",
   "nome": {
    "it": "Musica",
    "en": "Music"
   },
   "parole": {
    "it": [
     "musica",
     "dischi"
    ],
    "en": [
     "music",
     "records"
    ]
   }
  }
 ],
 "posizioni": [
  {
   "codice": "A-01",
   "corsia": "A",
   "campata": 1,
   "livello": 0,
   "posto": 1
  },
  {
   "codice": "A-02",
   "corsia": "A",
   "campata": 1,
   "livello": 0,
   "posto": 2
  },
  {
   "codice": "A-03",
   "corsia": "A",
   "campata": 1,
   "livello": 0,
   "posto": 3
  },
  {
   "codice": "A-04",
   "corsia": "A",
   "campata": 1,
   "livello": 0,
   "posto": 4
  },
  {
   "codice": "A-05",
   "corsia": "A",
   "campata": 2,
   "livello": 0,
   "posto": 1
  },
  {
   "codice": "A-06",
   "corsia": "A",
   "campata": 2,
   "livello": 0,
   "posto": 2
  },
  {
   "codice": "A-07",
   "corsia": "A",
   "campata": 2,
   "livello": 0,
   "posto": 3
  },
  {
   "codice": "A-08",
   "corsia": "A",
   "campata": 2,
   "livello": 0,
   "posto": 4
  },
  {
   "codice": "A-09",
   "corsia": "A",
   "campata": 3,
   "livello": 0,
   "posto": 1
  },
  {
   "codice": "A-10",
   "corsia": "A",
   "campata": 3,
   "livello": 0,
   "posto": 2
  },
  {
   "codice": "B-06",
   "corsia": "B",
   "campata": 2,
   "livello": 1,
   "posto": 2
  },
  {
   "codice": "B-07",
   "corsia": "B",
   "campata": 2,
   "livello": 1,
   "posto": 3
  }
 ],
 "giochi": [
  {
   "id": "blackjack",
   "codice": "A-01",
   "cartella": "blackjack/",
   "categoria": "casino",
   "stato": "aperta",
   "mazzo": "francese",
   "nome": {
    "it": "Blackjack",
    "en": "Blackjack"
   },
   "riga": {
    "it": "Tu contro il banco, con gettoni che non valgono niente.",
    "en": "You against the dealer, with chips worth nothing."
   },
   "copertina": "copertine/blackjack.webp",
   "emblema": "fiche",
   "giocatori": [
    1,
    1
   ],
   "gettoni": true,
   "aggiunto": "2026-12-03",
   "battuta": {
    "it": "Il banco non ha fretta. Io nemmeno.",
    "en": "The dealer is in no hurry. Neither am I."
   },
   "parole": {
    "it": [
     "ventuno",
     "21",
     "banco",
     "carte"
    ],
    "en": [
     "twenty-one",
     "21",
     "dealer",
     "cards"
    ]
   }
  },
  {
   "id": "briscola",
   "codice": "A-02",
   "cartella": "briscola/",
   "categoria": "sicilian",
   "stato": "aperta",
   "mazzo": "siciliano",
   "nome": {
    "it": "Briscola",
    "en": "Briscola"
   },
   "riga": {
    "it": "Carte siciliane, uno contro uno. Il computer non bara. Credo.",
    "en": "Sicilian cards, one on one. The computer doesn't cheat. I think."
   },
   "copertina": "copertine/briscola.webp",
   "emblema": "carta-asso",
   "giocatori": [
    2,
    2
   ],
   "gettoni": false,
   "aggiunto": "2026-12-03",
   "battuta": {
    "it": "Briscola. Occhio alla briscola.",
    "en": "Briscola. Keep an eye on the trump."
   },
   "parole": {
    "it": [
     "briscola",
     "carte",
     "siciliane"
    ],
    "en": [
     "trump",
     "cards",
     "sicilian"
    ]
   }
  },
  {
   "id": "scopa",
   "codice": "A-03",
   "cartella": "scopa/",
   "categoria": "sicilian",
   "stato": "aperta",
   "mazzo": "siciliano",
   "nome": {
    "it": "Scopa",
    "en": "Scopa"
   },
   "riga": {
    "it": "Carte siciliane, settebello e primiera. Il computer conta bene.",
    "en": "Sicilian cards, settebello and primiera. The computer counts well."
   },
   "copertina": "copertine/scopa.webp",
   "emblema": "scopa",
   "giocatori": [
    2,
    2
   ],
   "gettoni": false,
   "aggiunto": "2026-12-03",
   "battuta": {
    "it": "Il settebello lo vogliono tutti.",
    "en": "Everyone wants the settebello."
   },
   "parole": {
    "it": [
     "settebello",
     "primiera",
     "carte",
     "siciliane",
     "amici",
     "online"
    ],
    "en": [
     "settebello",
     "primiera",
     "cards",
     "sicilian",
     "friends",
     "online"
    ]
   }
  },
  {
   "id": "scala-40",
   "codice": "A-04",
   "cartella": "scala-40/",
   "categoria": "cards",
   "stato": "aperta",
   "mazzo": "francese",
   "nome": {
    "it": "Scala 40",
    "en": "Scala 40"
   },
   "riga": {
    "it": "Due mazzi, quattro jolly, apri con 40.",
    "en": "Two decks, four jokers, open with 40."
   },
   "copertina": "copertine/scala-40.webp",
   "emblema": "scala",
   "giocatori": [
    2,
    2
   ],
   "gettoni": false,
   "aggiunto": "2026-12-03",
   "battuta": {
    "it": "Quaranta per aprire. Sempre quaranta.",
    "en": "Forty to open. Always forty."
   },
   "parole": {
    "it": [
     "scala",
     "quaranta",
     "ramino",
     "jolly",
     "carte"
    ],
    "en": [
     "rummy",
     "jokers",
     "forty",
     "cards"
    ]
   }
  },
  {
   "id": "solitario",
   "codice": "A-05",
   "cartella": "solitario/",
   "categoria": "cards",
   "stato": "aperta",
   "mazzo": "francese",
   "nome": {
    "it": "Solitario",
    "en": "Solitaire"
   },
   "riga": {
    "it": "Klondike con le francesi. Tocchi una carta e va da sola.",
    "en": "Klondike with French cards. Tap a card and it moves by itself."
   },
   "copertina": "copertine/solitario.webp",
   "emblema": "carta-sola",
   "giocatori": [
    1,
    1
   ],
   "gettoni": false,
   "aggiunto": "2026-12-03",
   "battuta": {
    "it": "Tu e il mazzo. Nessuno a cui dare la colpa.",
    "en": "Just you and the deck. Nobody to blame."
   },
   "parole": {
    "it": [
     "klondike",
     "solitario",
     "pazienza",
     "carte"
    ],
    "en": [
     "klondike",
     "patience",
     "cards"
    ]
   }
  },
  {
   "id": "campo-minato",
   "codice": "A-06",
   "cartella": "campo-minato/",
   "categoria": "puzzle",
   "stato": "aperta",
   "mazzo": null,
   "nome": {
    "it": "Campo minato",
    "en": "Minesweeper"
   },
   "riga": {
    "it": "Tessere di cartone e qualche mina. Il primo tocco è gratis.",
    "en": "Cardboard tiles and a few mines. The first tap is free."
   },
   "copertina": "copertine/campo-minato.webp",
   "emblema": "mina",
   "giocatori": [
    1,
    1
   ],
   "gettoni": false,
   "aggiunto": "2026-12-03",
   "battuta": {
    "it": "Conta fino a otto. Poi clicca.",
    "en": "Count to eight. Then click."
   },
   "parole": {
    "it": [
     "mine",
     "bombe",
     "campo",
     "minato",
     "rompicapo"
    ],
    "en": [
     "mines",
     "bombs",
     "puzzle"
    ]
   }
  },
  {
   "id": "sudoku",
   "codice": "A-07",
   "cartella": "sudoku/",
   "categoria": "puzzle",
   "stato": "aperta",
   "mazzo": null,
   "nome": {
    "it": "Sudoku",
    "en": "Sudoku"
   },
   "riga": {
    "it": "Tessere di legno su una tavola d’acero. Una soluzione sola.",
    "en": "Wooden tiles on a maple board. One solution only."
   },
   "copertina": "copertine/sudoku.webp",
   "emblema": "blocco-sudoku",
   "giocatori": [
    1,
    1
   ],
   "gettoni": false,
   "aggiunto": "2026-12-03",
   "battuta": {
    "it": "Nove numeri. Tutto il tempo che vuoi.",
    "en": "Nine numbers. Plenty of time."
   },
   "parole": {
    "it": [
     "numeri",
     "griglia",
     "rompicapo",
     "logica"
    ],
    "en": [
     "numbers",
     "grid",
     "puzzle",
     "logic"
    ]
   }
  },
  {
   "id": "roulette",
   "codice": "A-08",
   "cartella": "roulette/",
   "categoria": "casino",
   "stato": "aperta",
   "mazzo": null,
   "nome": {
    "it": "Roulette",
    "en": "Roulette"
   },
   "riga": {
    "it": "Ruota di mogano, pallina d’avorio, gettoni finti. Il banco vince lo stesso.",
    "en": "Mahogany wheel, ivory ball, fake chips. The house still wins."
   },
   "copertina": "copertine/roulette.webp",
   "emblema": "ruota",
   "giocatori": [
    1,
    1
   ],
   "gettoni": true,
   "aggiunto": "2026-12-03",
   "battuta": {
    "it": "La pallina non si ricorda niente. Tu sì.",
    "en": "The ball doesn’t remember. You do."
   },
   "parole": {
    "it": [
     "ruota",
     "pallina",
     "rosso",
     "nero",
     "puntata",
     "casinò"
    ],
    "en": [
     "wheel",
     "ball",
     "red",
     "black",
     "bet",
     "casino"
    ]
   }
  },
  {
   "id": "texas",
   "codice": "A-09",
   "cartella": "texas-holdem/",
   "categoria": "casino",
   "stato": "aperta",
   "mazzo": "francese",
   "nome": {
    "it": "Texas hold’em",
    "en": "Texas hold’em"
   },
   "riga": {
    "it": "Sono in tre e bluffano male. Quasi sempre.",
    "en": "There are three of them and they bluff badly. Mostly."
   },
   "copertina": "copertine/texas-holdem.webp",
   "emblema": "cappello",
   "giocatori": [
    4,
    4
   ],
   "gettoni": true,
   "aggiunto": "2026-12-03",
   "battuta": {
    "it": "Sono in tre e bluffano male. Quasi sempre.",
    "en": "Three of them, and they don’t bluff well. Mostly."
   },
   "parole": {
    "it": [
     "poker",
     "texas",
     "holdem",
     "bluff",
     "carte"
    ],
    "en": [
     "poker",
     "holdem",
     "bluff",
     "cards"
    ]
   }
  },
  {
   "id": "wrapped",
   "codice": "A-10",
   "cartella": "wrapped/",
   "categoria": "music",
   "stato": "aperta",
   "mazzo": null,
   "nome": {
    "it": "Wrapped",
    "en": "Wrapped"
   },
   "riga": {
    "it": "Lo zip di Spotify diventa il tuo anno in schede. Resta tutto nel browser.",
    "en": "Your Spotify zip becomes your year in cards. It all stays in the browser."
   },
   "copertina": "copertine/wrapped.webp",
   "emblema": "vinile",
   "giocatori": [
    1,
    1
   ],
   "gettoni": false,
   "aggiunto": "2026-12-04",
   "battuta": null,
   "parole": {
    "it": [
     "spotify",
     "musica",
     "canzoni",
     "ascolti",
     "anno"
    ],
    "en": [
     "spotify",
     "music",
     "songs",
     "listening",
     "year"
    ]
   }
  },
  {
   "id": "dama",
   "codice": "B-06",
   "cartella": null,
   "categoria": "board",
   "stato": "in-arrivo",
   "mazzo": null,
   "nome": {
    "it": "Dama",
    "en": "Draughts"
   },
   "riga": {
    "it": "Ancora negli scatoloni.",
    "en": "Still in the boxes."
   },
   "copertina": null,
   "emblema": "pedina",
   "giocatori": [
    2,
    2
   ],
   "gettoni": false,
   "aggiunto": null,
   "battuta": null,
   "parole": {
    "it": [
     "dama",
     "pedine",
     "scacchiera"
    ],
    "en": [
     "checkers",
     "draughts",
     "board"
    ]
   }
  },
  {
   "id": "forza-4",
   "codice": "B-07",
   "cartella": null,
   "categoria": "board",
   "stato": "in-arrivo",
   "mazzo": null,
   "nome": {
    "it": "Forza 4",
    "en": "Connect 4"
   },
   "riga": {
    "it": "Ancora negli scatoloni.",
    "en": "Still in the boxes."
   },
   "copertina": null,
   "emblema": "disco-forza-4",
   "giocatori": [
    2,
    2
   ],
   "gettoni": false,
   "aggiunto": null,
   "battuta": null,
   "parole": {
    "it": [
     "forza",
     "quattro",
     "gettoni",
     "colonne"
    ],
    "en": [
     "connect",
     "four",
     "columns"
    ]
   }
  }
 ],
 "esperimenti": [
  {
   "id": "quant-lab",
   "stato": "in-preparazione",
   "nome": {
    "it": "Quant Lab",
    "en": "Quant Lab"
   },
   "riga": {
    "it": "Un simulatore di trading autonomo con dati veri e capitale solo virtuale. Non ancora acceso.",
    "en": "An autonomous trading simulator with real data and virtual capital only. Not switched on yet."
   },
   "cartella": null,
   "tecnologie": [],
   "aggiunto": null
  }
 ]
};
