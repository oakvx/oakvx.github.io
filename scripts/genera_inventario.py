#!/usr/bin/env python3
"""Inventario del Magazzino: una fonte sola (assets/magazzino/dati/inventario.json, scritta a mano),
da cui escono i file che la usano:

- assets/magazzino/dati/inventario.js   window.OAKVX.inventario, per gli script della pagina
- assets/magazzino/dati/inventario.sql  dump SQLite (schema + dati) per la Modalità avanzata

Uso: python3 scripts/genera_inventario.py            scrive i file
     python3 scripts/genera_inventario.py --controlla  esce con 1 se i file committati non sono aggiornati
Solo libreria standard."""
from __future__ import annotations

import json
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
DATI = SITE / 'assets' / 'magazzino' / 'dati'
SORGENTE = DATI / 'inventario.json'

STATI = {'aperta', 'in-arrivo', 'manutenzione'}
STATI_ESPERIMENTO = {'in-preparazione', 'in-prova', 'aperto'}
MAZZI = {'siciliano': 'sicilian', 'francese': 'french', None: None}

SCHEMA = """CREATE TABLE categories (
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
"""


class Errore(Exception):
    pass


def valida(inv: dict) -> None:
    def bilingue(x, dove):
        if not (isinstance(x, dict) and isinstance(x.get('it'), str) and x['it'] and isinstance(x.get('en'), str) and x['en']):
            raise Errore(f'{dove}: serve un testo "it" e uno "en"')

    if inv.get('versione') != 1:
        raise Errore('versione: attesa 1')
    categorie = {c['id'] for c in inv['categorie']}
    for c in inv['categorie']:
        bilingue(c['nome'], f"categoria {c['id']}")
    posizioni = {}
    for p in inv['posizioni']:
        if p['codice'] in posizioni:
            raise Errore(f"posizione {p['codice']} ripetuta")
        posizioni[p['codice']] = p
    ids, codici = set(), set()
    for g in inv['giochi']:
        gid = g['id']
        if gid in ids:
            raise Errore(f'gioco {gid} ripetuto')
        ids.add(gid)
        if g['codice'] not in posizioni:
            raise Errore(f"{gid}: la posizione {g['codice']} non esiste")
        if g['codice'] in codici:
            raise Errore(f"{gid}: la posizione {g['codice']} è già occupata")
        codici.add(g['codice'])
        if g['categoria'] not in categorie:
            raise Errore(f"{gid}: categoria {g['categoria']} sconosciuta")
        if g['stato'] not in STATI:
            raise Errore(f"{gid}: stato {g['stato']} non valido")
        if g.get('mazzo') not in MAZZI:
            raise Errore(f"{gid}: mazzo {g.get('mazzo')} non valido")
        if g['categoria'] == 'sicilian' and g.get('mazzo') != 'siciliano':
            raise Errore(f'{gid}: le carte siciliane vogliono il mazzo siciliano')
        if g['categoria'] == 'cards' and g.get('mazzo') != 'francese':
            raise Errore(f'{gid}: le carte francesi vogliono il mazzo francese')
        bilingue(g['nome'], gid)
        bilingue(g['riga'], gid)
        if g['stato'] == 'aperta':
            if not g.get('cartella') or not (SITE / 'magazzino' / g['cartella'] / 'index.html').exists():
                raise Errore(f"{gid}: aperta ma magazzino/{g.get('cartella')}index.html non esiste")
        a, b = g['giocatori']
        if not (1 <= a <= b):
            raise Errore(f'{gid}: giocatori {a}-{b} non validi')
    for e in inv['esperimenti']:
        bilingue(e['nome'], e['id'])
        bilingue(e['riga'], e['id'])
        if e['stato'] not in STATI_ESPERIMENTO:
            raise Errore(f"{e['id']}: stato {e['stato']} non valido")


def sql_valore(v) -> str:
    if v is None:
        return 'NULL'
    if isinstance(v, bool):
        return '1' if v else '0'
    if isinstance(v, int):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def insert(tabella: str, righe: list[list]) -> str:
    return ''.join(f'INSERT INTO {tabella} VALUES ({", ".join(sql_valore(v) for v in r)});\n' for r in righe)


def genera_sql(inv: dict) -> str:
    pos = {p['codice']: p for p in inv['posizioni']}
    out = ['-- Generato da scripts/genera_inventario.py a partire da inventario.json: non modificare a mano.\n',
           'PRAGMA foreign_keys = ON;\n', SCHEMA]
    out.append(insert('categories', [[c['id'], c['nome']['it'], c['nome']['en']] for c in sorted(inv['categorie'], key=lambda c: c['id'])]))
    out.append(insert('locations', [[p['codice'], p['corsia'], p['campata'], p['livello'], p['posto']] for p in sorted(pos.values(), key=lambda p: p['codice'])]))
    giochi = sorted(inv['giochi'], key=lambda g: g['codice'])
    out.append(insert('games', [[
        g['id'], g['codice'], g['nome']['it'], g['nome']['en'], g['categoria'], g['riga']['it'], g['riga']['en'],
        {'aperta': 'available', 'in-arrivo': 'coming', 'manutenzione': 'maintenance'}[g['stato']],
        MAZZI[g.get('mazzo')], g['giocatori'][0], g['giocatori'][1], bool(g.get('gettoni')),
        f"/magazzino/{g['cartella']}" if g.get('cartella') else None, g.get('aggiunto')] for g in giochi]))
    out.append(insert('inventory', [[g['codice'], g['id'], 'FRAGILE' if g['stato'] == 'aperta' else 'IN ARRIVO'] for g in giochi]))
    out.append(insert('experiments', [[
        e['id'], e['nome']['it'], e['nome']['en'], e['stato'], e['riga']['it'], e['riga']['en'],
        f"/magazzino/laboratorio/{e['cartella']}" if e.get('cartella') else None, e.get('aggiunto')]
        for e in sorted(inv['esperimenti'], key=lambda e: e['id'])]))
    return ''.join(out)


def genera_js(inv: dict) -> str:
    return ('/* Generato da scripts/genera_inventario.py a partire da inventario.json: non modificare a mano. */\n'
            '(window.OAKVX || (window.OAKVX = {})).inventario = '
            + json.dumps(inv, ensure_ascii=False, indent=1) + ';\n')


def prodotti() -> dict[Path, str]:
    inv = json.loads(SORGENTE.read_text(encoding='utf-8'))
    valida(inv)
    return {DATI / 'inventario.js': genera_js(inv), DATI / 'inventario.sql': genera_sql(inv)}


def main(argv: list[str]) -> int:
    try:
        file = prodotti()
    except (Errore, KeyError, ValueError) as e:
        print(f'inventario.json: {e}', file=sys.stderr)
        return 1
    if '--controlla' in argv:
        vecchi = [p for p, t in file.items() if not p.exists() or p.read_text(encoding='utf-8') != t]
        for p in vecchi:
            print(f'{p.relative_to(SITE)} non è aggiornato: lancia python3 scripts/genera_inventario.py', file=sys.stderr)
        return 1 if vecchi else 0
    for p, t in file.items():
        p.write_text(t, encoding='utf-8')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
