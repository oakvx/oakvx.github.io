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
    social: [titolo_it_html, titolo_en_html, sotto_it, sotto_en], scaffale: [riga_it, chiave_i18n],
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

    # la cassa nel capannone: aperta, con il suo indirizzo, scende sul ripiano basso dei giochi pronti
    t = leggi('assets/magazzino/corsia.js')
    m = re.search(r"        \{ id: '" + re.escape(gid) + r"',[^\n]*aperta: false[^\n]*\n", t)
    if m:
        t = t[:m.start()] + t[m.end():]
        basse = list(re.finditer(r"        \{ id: [^\n]*livello: 0 \},?\n", t))
        riga = m.group(0)
        riga = re.sub(r"codice: '[^']*'", f"codice: 'A-{len(basse) + 1:02d}'", riga)
        riga = riga.replace("aperta: false, href: null", f"aperta: true, href: '{cart}/'").replace("livello: 1", "livello: 0")
        if not riga.rstrip().endswith(','):
            riga = riga.rstrip('\n') + ',\n'
        j = basse[-1].end()
        t = t[:j] + riga + t[j:]
        scrivi('assets/magazzino/corsia.js', t)
    print('registrato', gid)


if __name__ == '__main__':
    aggiungi(json.loads(Path(sys.argv[1]).read_text(encoding='utf-8')))
