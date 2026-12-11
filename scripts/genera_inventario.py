#!/usr/bin/env python3
"""Inventario del Magazzino: una fonte sola (assets/magazzino/dati/inventario.json, scritta a mano),
da cui escono i file che la usano:

- assets/magazzino/dati/inventario.js   window.OAKVX.inventario, per gli script della pagina
- assets/magazzino/dati/inventario.sql  dump SQLite (schema + dati) per la Modalità avanzata
- il blocco tra «inventario:inizio» e «inventario:fine» in assets/nero/i18n-en.js (testi inglesi, chiavi inv.*)
- i blocchi tra <!-- laboratorio:inizio --> e <!-- laboratorio:fine --> e tra <!-- scaffale:inizio --> e
  <!-- scaffale:fine --> in scripts/pagine/corpi/magazzino.html, e i contatori (data-i18n="inv.conta.*")

Uso: python3 scripts/genera_inventario.py            scrive i file
     python3 scripts/genera_inventario.py --controlla  esce con 1 se i file committati non sono aggiornati
Solo libreria standard."""
from __future__ import annotations

import html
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


I18N = SITE / 'assets' / 'nero' / 'i18n-en.js'
CORPO = SITE / 'scripts' / 'pagine' / 'corpi' / 'magazzino.html'


def esc(s: str) -> str:
    return html.escape(s, quote=True)


def js_str(s: str) -> str:
    return json.dumps(s, ensure_ascii=False)


def sostituisci(testo: str, inizio: str, fine: str, nuovo: str, nome: str) -> str:
    i, j = testo.find(inizio), testo.find(fine)
    if i < 0 or j < i:
        raise Errore(f'{nome}: mancano i marcatori {inizio!r} e {fine!r}')
    return testo[:i + len(inizio)] + nuovo + testo[j:]


STATO_CASSA = {'aperta': ('Disponibile', 'Available'), 'in-arrivo': ('In arrivo', 'Coming'),
               'manutenzione': ('In manutenzione', 'Under maintenance')}
PAROLE = {'inv.campata': ('campata', 'bay'), 'inv.posto': ('posto', 'slot'), 'inv.tutte': ('Tutte', 'All'),
          'inv.ripiano.0': ('Ripiano basso', 'Bottom shelf'), 'inv.ripiano.1': ('Ripiano alto', 'Top shelf'),
          'inv.ripiano.2': ('Ripiano in cima', 'Top-most shelf')}


def contatori(inv: dict) -> dict[str, tuple[str, str]]:
    a = sum(1 for g in inv['giochi'] if g['stato'] == 'aperta')
    b = sum(1 for g in inv['giochi'] if g['stato'] == 'in-arrivo')
    return {'inv.conta.cartello': (f'{a} aperte · {b} in arrivo', f'{a} open · {b} coming'),
            'inv.conta.aperte': (f'{a} casse aperte', f'{a} crates open'),
            'inv.conta.arrivo': (f'{b} in arrivo', f'{b} coming')}


def chiavi_en(inv: dict) -> list[tuple[str, str]]:
    voci = [(k, v[1]) for k, v in PAROLE.items()] + [('inv.categorieAria', 'Categories')]
    voci += [(f'inv.stato.{k}', v[1]) for k, v in STATO_CASSA.items()]
    voci += [(k, v[1]) for k, v in contatori(inv).items()]
    for c in inv['categorie']:
        voci.append((f"inv.cat.{c['id']}", c['nome']['en']))
    for g in inv['giochi']:
        voci += [(f"inv.{g['id']}.nome", g['nome']['en']), (f"inv.{g['id']}.riga", g['riga']['en'])]
    for e in inv['esperimenti']:
        voci += [(f"inv.esp.{e['id']}.nome", e['nome']['en']), (f"inv.esp.{e['id']}.riga", e['riga']['en'])]
    return voci


def genera_i18n(inv: dict, testo: str) -> str:
    righe = ''.join(f"    {js_str(k)}: {js_str(v)},\n" for k, v in chiavi_en(inv))
    return sostituisci(testo, '    /* inventario:inizio, generato da scripts/genera_inventario.py */\n',
                       '    /* inventario:fine */', righe, 'i18n-en.js')


STATO_ESP = {'in-preparazione': ('In preparazione', 'lab.stato.prep'), 'in-prova': ('In prova', 'lab.stato.prova'),
             'aperto': ('Aperto', 'lab.stato.aperto')}


def genera_laboratorio(inv: dict) -> str:
    out = ['\n']
    for e in inv['esperimenti']:
        stato, chiave = STATO_ESP[e['stato']]
        nome = f'<span data-i18n="inv.esp.{e["id"]}.nome">{esc(e["nome"]["it"])}</span>'
        link = (f'<a class="banco-lab__apri" href="laboratorio/{esc(e["cartella"])}" data-i18n="lab.apri">Entra</a>'
                if e.get('cartella') else '')
        out.append(
            f'            <li class="banco-lab" data-esperimento="{esc(e["id"])}" data-stato="{esc(e["stato"])}">\n'
            f'                <p class="banco-lab__stato t-meta" data-i18n="{chiave}">{stato}</p>\n'
            f'                <h3 class="banco-lab__nome">{nome}</h3>\n'
            f'                <p class="banco-lab__riga" data-i18n="inv.esp.{e["id"]}.riga">{esc(e["riga"]["it"])}</p>\n'
            + (f'                {link}\n' if link else '') +
            '            </li>\n')
    out.append('            ')
    return ''.join(out)


def cassa_html(g: dict, pos: dict) -> str:
    gid, n = g['id'], int(g['codice'].split('-')[1])
    p = pos[g['codice']]
    aperta = g['stato'] == 'aperta'
    if aperta:
        fronte = (f'<img src="%R%assets/magazzino/{esc(g["copertina"])}" width="800" height="413" alt="" loading="lazy" decoding="async">'
                  f'<span class="cassa3d__etichetta"><span>{esc(g["codice"])}</span><span>FRAGILE</span></span>')
    else:
        stato_it = STATO_CASSA[g['stato']][0].upper()
        fronte = f'<span class="cassa3d__timbro" data-i18n="inv.stato.{g["stato"]}">{esc(stato_it)}</span>'
    facce = ('<span class="cassa3d" aria-hidden="true"><span class="cassa3d__f cassa3d__retro"></span><span class="cassa3d__f cassa3d__sotto"></span>'
             '<span class="cassa3d__f cassa3d__sx"></span><span class="cassa3d__f cassa3d__dx"></span><span class="cassa3d__f cassa3d__sopra"></span>'
             f'<span class="cassa3d__f cassa3d__fronte">{fronte}</span></span>')
    nome = f'<span class="gioco-card__nome" data-velo-nome data-i18n="inv.{gid}.nome">{esc(g["nome"]["it"])}</span>'
    if aperta:
        presa = f'<a class="cassa__presa" href="{esc(g["cartella"])}" data-velo-n="M.{n}" aria-describedby="riga-{gid}">{facce}{nome}</a>'
    else:
        presa = f'<button class="cassa__presa" type="button" aria-describedby="riga-{gid}">{facce}{nome}</button>'
    return (f'                <li class="cassa" data-cassa="{gid}" data-categoria="{g["categoria"]}" data-stato="{g["stato"]}" data-codice="{g["codice"]}">\n'
            f'                    {presa}\n'
            f'                    <p class="cassa__cartellino t-meta"><b class="cassa__codice">{esc(g["codice"])}</b>'
            f'<span class="cassa__posto"><span data-i18n="inv.campata">campata</span> {p["campata"]} · <span data-i18n="inv.posto">posto</span> {p["posto"]}</span></p>\n'
            f'                    <p class="cassa__categoria t-meta" data-i18n="inv.cat.{g["categoria"]}">{esc(next(c for c in INV_CAT if c["id"] == g["categoria"])["nome"]["it"])}</p>\n'
            f'                    <p class="gioco-card__riga" id="riga-{gid}" data-i18n="inv.{gid}.riga">{esc(g["riga"]["it"])}</p>\n'
            f'                    <p class="cassa__stato t-meta" data-i18n="inv.stato.{g["stato"]}">{STATO_CASSA[g["stato"]][0]}</p>\n'
            '                </li>\n')


INV_CAT: list = []


def genera_scaffale(inv: dict) -> str:
    INV_CAT[:] = inv['categorie']
    pos = {p['codice']: p for p in inv['posizioni']}
    usate = [c for c in inv['categorie'] if any(g['categoria'] == c['id'] for g in inv['giochi'])]
    out = ['\n        <div class="scaffale__filtri" role="group" aria-label="Categorie" data-i18n-aria="inv.categorieAria">\n',
           f'            <button type="button" class="scaffale__filtro" data-filtro="" aria-pressed="true"><span data-i18n="inv.tutte">Tutte</span> <b>{len(inv["giochi"])}</b></button>\n']
    for c in usate:
        n = sum(1 for g in inv['giochi'] if g['categoria'] == c['id'])
        out.append(f'            <button type="button" class="scaffale__filtro" data-filtro="{c["id"]}" aria-pressed="false"><span data-i18n="inv.cat.{c["id"]}">{esc(c["nome"]["it"])}</span> <b>{n}</b></button>\n')
    out.append('        </div>\n        <div class="scaffale__struttura">\n')
    livelli = sorted({pos[g['codice']]['livello'] for g in inv['giochi']}, reverse=True)
    for lv in livelli:
        giochi = sorted((g for g in inv['giochi'] if pos[g['codice']]['livello'] == lv), key=lambda g: g['codice'])
        it, _ = PAROLE.get(f'inv.ripiano.{lv}', (f'Ripiano {lv}', ''))
        out.append(f'            <section class="ripiano" data-livello="{lv}" aria-labelledby="ripiano-{lv}">\n'
                   f'                <h3 class="ripiano__nome t-meta" id="ripiano-{lv}" data-i18n="inv.ripiano.{lv}">{it}</h3>\n'
                   '                <ul class="ripiano__casse">\n')
        out += [cassa_html(g, pos) for g in giochi]
        out.append('                </ul>\n            </section>\n')
    out.append('        </div>\n        ')
    return ''.join(out)


def riempi_contatori(inv: dict, corpo: str) -> str:
    import re
    for k, (it, _) in contatori(inv).items():
        corpo = re.sub(r'(data-i18n="' + re.escape(k) + r'">)[^<]*(<)', lambda m: m.group(1) + it + m.group(2), corpo)
    return corpo


def prodotti() -> dict[Path, str]:
    inv = json.loads(SORGENTE.read_text(encoding='utf-8'))
    valida(inv)
    corpo = sostituisci(CORPO.read_text(encoding='utf-8'), '<!-- laboratorio:inizio -->', '<!-- laboratorio:fine -->',
                        genera_laboratorio(inv), 'corpi/magazzino.html')
    corpo = sostituisci(corpo, '<!-- scaffale:inizio -->', '<!-- scaffale:fine -->', genera_scaffale(inv), 'corpi/magazzino.html')
    corpo = riempi_contatori(inv, corpo)
    return {DATI / 'inventario.js': genera_js(inv), DATI / 'inventario.sql': genera_sql(inv),
            I18N: genera_i18n(inv, I18N.read_text(encoding='utf-8')), CORPO: corpo}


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
