#!/usr/bin/env python3
"""Registra un gioco nuovo del Magazzino in tutti i posti che lo devono conoscere:
generatore delle pagine (PAGES, SEO, dati strutturati), build inglese e sitemap, controlli,
immagini social, scaffale del Magazzino e cassa nel capannone. Idempotente: se un pezzo c'è già, lo salta.

Uso: python3 scripts/aggiungi_gioco.py <scheda.json>
La scheda (vedi la docstring di aggiungi()) dice id, nomi, testi IT/EN e script della pagina.
Il corpo della pagina (scripts/pagine/corpi/magazzino-<id>.html) e le regole si scrivono a mano."""
import json
import re
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]


def leggi(rel):
    return (SITE / rel).read_text(encoding='utf-8')


def scrivi(rel, testo):
    (SITE / rel).write_text(testo, encoding='utf-8')


def dopo(rel, ancora, nuovo, gia):
    """Inserisce `nuovo` subito dopo la riga che contiene `ancora`, se `gia` non c'è ancora."""
    t = leggi(rel)
    if gia in t:
        return
    i = t.index(ancora)
    j = t.index('\n', i) + 1
    scrivi(rel, t[:j] + nuovo + t[j:])


def q(s):
    return s.replace("\\", "\\\\").replace("'", "\\'")


def aggiungi(g):
    """g: id, cartella (url), numero (M.5…), chiave (gm.x), nome, nomeEn, genere ('Gioco di carte'…),
    script (lista di file in assets/), seo: [titolo_it, descr_it, titolo_en, descr_en],
    social: [titolo_it_html, titolo_en_html, sotto_it, sotto_en], scaffale: [riga_it, chiave_i18n], categoria (id in inventario.json),
    i18n: {chiave: testo_en} (titolo, regole, riga dello scaffale…)."""
    gid, cart = g['id'], g['cartella']
    pagina = f"magazzino/{cart}/index.html"
    route = f"/magazzino/{cart}/"
    script = ' '.join(['magazzino/magazzino.css'] + g['script'])

    # generatore delle pagine
    dopo('scripts/genera_pagine.py', "('magazzino/blackjack/index.html'",
         f"    ('{pagina}', 'magazzino-{gid}', '../../', '{route}', '{g['numero']}', '{g['chiave']}', '{q(g['nome'])}', False, '{script}'),\n",
         f"('{pagina}'")
    t, d, te, de = map(q, g['seo'])
    # la voce SEO va dopo quella di Scala 40, che occupa due righe
    dopo('scripts/genera_pagine.py', "'Free online Scala 40 against the computer | oakvx'",
         f"    '{route}': ('{t}', '{d}',\n                    '{te}', '{de}', '{cart}'),\n", f"    '{route}': ('")
    testo = leggi('scripts/genera_pagine.py')
    voce = (f"    '{route}': {{'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('{q(g['nome'])}', '{route}')],\n"
            f"{' ' * (len(route) + 8)}'gioco': ('{q(g['nome'])}', '{q(g['genere'])}')}},\n")
    if f"    '{route}': {{'tipo'" not in testo:
        ancora = "'gioco': ('Scala 40', 'Gioco di carte')},"
        i = testo.index(ancora); j = testo.index('\n', i) + 1
        testo = testo[:j] + voce + testo[j:]
        scrivi('scripts/genera_pagine.py', testo)

    # build inglese, sitemap, controlli
    t = leggi('scripts/build_static.py')
    if f'"{pagina}"' not in t:
        # in fondo a ognuna delle due liste, dopo l'ultima pagina del Magazzino
        t = re.sub(r'(    "magazzino/[^"]+/index\.html",\n)(\])', lambda m: m.group(1) + f'    "{pagina}",\n' + m.group(2), t)
        scrivi('scripts/build_static.py', t)
    dopo('scripts/check_site.py', '    "magazzino/scala-40/index.html",', f'    "{pagina}",\n', f'"{pagina}"')

    # immagini social
    s = g['social']
    dopo('scripts/genera_social.mjs', "    'scala-40': ['(M.4) MAGAZZINO'",
         f"    '{cart}': ['({g['numero']}) MAGAZZINO', '({g['numero']}) WAREHOUSE', '{q(s[0])}', '{q(s[1])}', '{q(s[2])}', '{q(s[3])}'],\n",
         f"    '{cart}': ['(")

    # testi inglesi
    t = leggi('assets/nero/i18n-en.js')
    nuove = [(k, v) for k, v in g['i18n'].items() if f"'{k}':" not in t]
    if nuove:
        righe = ''.join(f"    '{k}': {json.dumps(v, ensure_ascii=False)},\n" for k, v in nuove)
        ancora = "    'gm.scala40':"
        i = t.index(ancora); j = t.index('\n', i) + 1
        t = t[:j] + righe + t[j:]
        scrivi('assets/nero/i18n-en.js', t)

    # scaffale del Magazzino
    riga, chiave = g['scaffale']
    t = leggi('scripts/pagine/corpi/magazzino.html')
    if f'data-cassa="{gid}"' not in t:
        card = (f'            <li class="gioco-card" data-cassa="{gid}"><a href="{cart}/" data-velo-n="{g["numero"]}">\n'
                f'                <span class="cassa3d" aria-hidden="true"><span class="cassa3d__f cassa3d__retro"></span><span class="cassa3d__f cassa3d__sotto"></span><span class="cassa3d__f cassa3d__sx"></span><span class="cassa3d__f cassa3d__dx"></span><span class="cassa3d__f cassa3d__sopra"></span><span class="cassa3d__f cassa3d__fronte"><img src="%R%assets/magazzino/copertine/{cart}.webp" width="800" height="413" alt="" loading="lazy"><span class="cassa3d__etichetta"><span>{g["numero"]}</span><span>FRAGILE</span></span></span><span class="cassa3d__ombra"></span></span>\n'
                f'                <span class="gioco-card__testo"><span class="gioco-card__nome" data-velo-nome>{g["nome"]}</span><span class="gioco-card__riga" data-i18n="{chiave}">{riga}</span></span>\n'
                f'                <span class="gioco-card__gioca" data-i18n="mg.play">Gioca</span>\n'
                f'            </a></li>\n')
        # prima delle casse ancora chiuse, se ce ne sono
        inizio = t.index('mgp-giochi__elenco')
        fine = t.index('            </ul>', inizio)
        chiusa = t.find('            <li class="gioco-card gioco-card--chiusa"', inizio, fine)
        i = chiusa if chiusa != -1 else fine
        t = t[:i] + card + t[i:]
        # i conteggi del cartello e del nastro
        aperte = t.count('data-cassa="')
        t = re.sub(r'>\d+ aperte', f'>{aperte} aperte', t)
        t = re.sub(r'>\d+ casse aperte', f'>{aperte} casse aperte', t)
        scrivi('scripts/pagine/corpi/magazzino.html', t)
        en = leggi('assets/nero/i18n-en.js')
        en = re.sub(r"('mgv\.count': \")\d+ open", lambda m: f'{m.group(1)}{aperte} open', en)
        en = re.sub(r"('mgv\.t2': \")\d+ crates open", lambda m: f'{m.group(1)}{aperte} crates open', en)
        scrivi('assets/nero/i18n-en.js', en)

    # l'inventario (fonte unica di scaffale, capannone, ricerca e database SQL): la cassa diventa aperta
    # e scende sul ripiano basso; se non c'era, si aggiunge. Poi si rigenerano i file derivati.
    p = SITE / 'assets/magazzino/dati/inventario.json'
    inv = json.loads(p.read_text(encoding='utf-8'))
    basse = [x for x in inv['giochi'] if x['codice'].startswith('A-')]
    voce = next((x for x in inv['giochi'] if x['id'] == gid), None)
    if voce is None or voce['stato'] != 'aperta':
        codice = f"A-{len(basse) + 1:02d}"
        if not any(x['codice'] == codice for x in inv['posizioni']):
            n = len(basse) + 1
            inv['posizioni'].append({'codice': codice, 'corsia': 'A', 'campata': (n - 1) // 4 + 1, 'livello': 0, 'posto': (n - 1) % 4 + 1})
        nuova = voce or {'id': gid, 'emblema': gid, 'giocatori': [1, 1], 'gettoni': False, 'battuta': None,
                         'parole': {'it': [], 'en': []}, 'mazzo': None}
        nuova.update({'codice': codice, 'cartella': f'{cart}/', 'stato': 'aperta', 'copertina': f'copertine/{cart}.webp',
                      'categoria': g.get('categoria', nuova.get('categoria', 'puzzle')),
                      'nome': {'it': g['nome'], 'en': g['nomeEn']},
                      'riga': {'it': riga, 'en': g['i18n'].get(chiave, riga)}})
        nuova.setdefault('aggiunto', None)
        if voce is None:
            inv['giochi'].append(nuova)
        p.write_text(json.dumps(inv, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        import subprocess
        subprocess.run([sys.executable, str(SITE / 'scripts/genera_inventario.py')], check=True)
    print('registrato', gid)


if __name__ == '__main__':
    aggiungi(json.loads(Path(sys.argv[1]).read_text(encoding='utf-8')))
