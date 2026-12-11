-- Generato da scripts/genera_inventario.py a partire da inventario.json: non modificare a mano.
PRAGMA foreign_keys = ON;
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL
);
CREATE TABLE locations (
  code TEXT PRIMARY KEY,
  aisle TEXT NOT NULL,
  bay INTEGER NOT NULL,
  level INTEGER NOT NULL,
  slot INTEGER NOT NULL
);
CREATE TABLE games (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE REFERENCES locations(code),
  name TEXT NOT NULL,
  name_en TEXT NOT NULL,
  category TEXT NOT NULL REFERENCES categories(id),
  description TEXT NOT NULL,
  description_en TEXT NOT NULL,
  status TEXT NOT NULL,
  deck TEXT,
  players_min INTEGER NOT NULL,
  players_max INTEGER NOT NULL,
  uses_chips INTEGER NOT NULL,
  url TEXT,
  added_on TEXT
);
CREATE TABLE inventory (
  crate_code TEXT PRIMARY KEY REFERENCES locations(code),
  game_id TEXT NOT NULL UNIQUE REFERENCES games(id),
  label TEXT NOT NULL
);
CREATE TABLE experiments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL,
  status TEXT NOT NULL,
  description TEXT NOT NULL,
  description_en TEXT NOT NULL,
  url TEXT,
  added_on TEXT
);
CREATE TABLE player_stats (
  game_id TEXT PRIMARY KEY REFERENCES games(id),
  played INTEGER NOT NULL DEFAULT 0,
  won INTEGER NOT NULL DEFAULT 0,
  best_time_s INTEGER,
  chips_won INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT
);
CREATE VIEW capannone AS SELECT 'Qui è buio. Cerca il cordino.' AS indizio, 'It is dark in here. Find the cord.' AS hint;
INSERT INTO categories VALUES ('board', 'Giochi da tavolo', 'Board games');
INSERT INTO categories VALUES ('cards', 'Carte francesi', 'French cards');
INSERT INTO categories VALUES ('casino', 'Casinò', 'Casino');
INSERT INTO categories VALUES ('music', 'Musica', 'Music');
INSERT INTO categories VALUES ('puzzle', 'Rompicapo', 'Puzzles');
INSERT INTO categories VALUES ('sicilian', 'Carte siciliane', 'Sicilian cards');
INSERT INTO locations VALUES ('A-01', 'A', 1, 0, 1);
INSERT INTO locations VALUES ('A-02', 'A', 1, 0, 2);
INSERT INTO locations VALUES ('A-03', 'A', 1, 0, 3);
INSERT INTO locations VALUES ('A-04', 'A', 1, 0, 4);
INSERT INTO locations VALUES ('A-05', 'A', 2, 0, 1);
INSERT INTO locations VALUES ('A-06', 'A', 2, 0, 2);
INSERT INTO locations VALUES ('A-07', 'A', 2, 0, 3);
INSERT INTO locations VALUES ('A-08', 'A', 2, 0, 4);
INSERT INTO locations VALUES ('A-09', 'A', 3, 0, 1);
INSERT INTO locations VALUES ('A-10', 'A', 3, 0, 2);
INSERT INTO locations VALUES ('B-06', 'B', 2, 1, 2);
INSERT INTO locations VALUES ('B-07', 'B', 2, 1, 3);
INSERT INTO games VALUES ('blackjack', 'A-01', 'Blackjack', 'Blackjack', 'casino', 'Tu contro il banco, con gettoni che non valgono niente.', 'You against the dealer, with chips worth nothing.', 'available', 'french', 1, 1, 1, '/magazzino/blackjack/', '2026-12-03');
INSERT INTO games VALUES ('briscola', 'A-02', 'Briscola', 'Briscola', 'sicilian', 'Carte siciliane, uno contro uno. Il computer non bara. Credo.', 'Sicilian cards, one on one. The computer doesn''t cheat. I think.', 'available', 'sicilian', 2, 2, 0, '/magazzino/briscola/', '2026-12-03');
INSERT INTO games VALUES ('scopa', 'A-03', 'Scopa', 'Scopa', 'sicilian', 'Carte siciliane, settebello e primiera. Il computer conta bene.', 'Sicilian cards, settebello and primiera. The computer counts well.', 'available', 'sicilian', 2, 2, 0, '/magazzino/scopa/', '2026-12-03');
INSERT INTO games VALUES ('scala-40', 'A-04', 'Scala 40', 'Scala 40', 'cards', 'Due mazzi, quattro jolly, apri con 40.', 'Two decks, four jokers, open with 40.', 'available', 'french', 2, 2, 0, '/magazzino/scala-40/', '2026-12-03');
INSERT INTO games VALUES ('solitario', 'A-05', 'Solitario', 'Solitaire', 'cards', 'Klondike con le francesi. Tocchi una carta e va da sola.', 'Klondike with French cards. Tap a card and it moves by itself.', 'available', 'french', 1, 1, 0, '/magazzino/solitario/', '2026-12-03');
INSERT INTO games VALUES ('campo-minato', 'A-06', 'Campo minato', 'Minesweeper', 'puzzle', 'Tessere di cartone e qualche mina. Il primo tocco è gratis.', 'Cardboard tiles and a few mines. The first tap is free.', 'available', NULL, 1, 1, 0, '/magazzino/campo-minato/', '2026-12-03');
INSERT INTO games VALUES ('sudoku', 'A-07', 'Sudoku', 'Sudoku', 'puzzle', 'Tessere di legno su una tavola d’acero. Una soluzione sola.', 'Wooden tiles on a maple board. One solution only.', 'available', NULL, 1, 1, 0, '/magazzino/sudoku/', '2026-12-03');
INSERT INTO games VALUES ('roulette', 'A-08', 'Roulette', 'Roulette', 'casino', 'Ruota di mogano, pallina d’avorio, gettoni finti. Il banco vince lo stesso.', 'Mahogany wheel, ivory ball, fake chips. The house still wins.', 'available', NULL, 1, 1, 1, '/magazzino/roulette/', '2026-12-03');
INSERT INTO games VALUES ('texas', 'A-09', 'Texas hold’em', 'Texas hold’em', 'casino', 'Sono in tre e bluffano male. Quasi sempre.', 'There are three of them and they bluff badly. Mostly.', 'available', 'french', 4, 4, 1, '/magazzino/texas-holdem/', '2026-12-03');
INSERT INTO games VALUES ('wrapped', 'A-10', 'Wrapped', 'Wrapped', 'music', 'Lo zip di Spotify diventa il tuo anno in schede. Resta tutto nel browser.', 'Your Spotify zip becomes your year in cards. It all stays in the browser.', 'available', NULL, 1, 1, 0, '/magazzino/wrapped/', '2026-12-04');
INSERT INTO games VALUES ('dama', 'B-06', 'Dama', 'Draughts', 'board', 'Ancora negli scatoloni.', 'Still in the boxes.', 'coming', NULL, 2, 2, 0, NULL, NULL);
INSERT INTO games VALUES ('forza-4', 'B-07', 'Forza 4', 'Connect 4', 'board', 'Ancora negli scatoloni.', 'Still in the boxes.', 'coming', NULL, 2, 2, 0, NULL, NULL);
INSERT INTO inventory VALUES ('A-01', 'blackjack', 'FRAGILE');
INSERT INTO inventory VALUES ('A-02', 'briscola', 'FRAGILE');
INSERT INTO inventory VALUES ('A-03', 'scopa', 'FRAGILE');
INSERT INTO inventory VALUES ('A-04', 'scala-40', 'FRAGILE');
INSERT INTO inventory VALUES ('A-05', 'solitario', 'FRAGILE');
INSERT INTO inventory VALUES ('A-06', 'campo-minato', 'FRAGILE');
INSERT INTO inventory VALUES ('A-07', 'sudoku', 'FRAGILE');
INSERT INTO inventory VALUES ('A-08', 'roulette', 'FRAGILE');
INSERT INTO inventory VALUES ('A-09', 'texas', 'FRAGILE');
INSERT INTO inventory VALUES ('A-10', 'wrapped', 'FRAGILE');
INSERT INTO inventory VALUES ('B-06', 'dama', 'IN ARRIVO');
INSERT INTO inventory VALUES ('B-07', 'forza-4', 'IN ARRIVO');
INSERT INTO experiments VALUES ('quant-lab', 'Quant Lab', 'Quant Lab', 'in-preparazione', 'Un simulatore di trading autonomo con dati veri e capitale solo virtuale. Non ancora acceso.', 'An autonomous trading simulator with real data and virtual capital only. Not switched on yet.', NULL, NULL);
