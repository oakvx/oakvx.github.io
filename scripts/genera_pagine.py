#!/usr/bin/env python3
"""Genera le pagine italiane del Magazzino a partire dai sorgenti in scripts/pagine/
(testata.html, colophon.html e corpi/*.html). Tutte le altre le fa genera_sito.py, che
da qui prende l'indirizzo del sito e i dati di chi lo scrive."""
import re
import json
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
HERE = SITE / 'scripts' / 'pagine'

PAGES = [
    # file, corpo, R, route, numero, chiave titolo, titolo, extra script
    ('magazzino/index.html', 'magazzino', '../', '/magazzino/', 'M', 'nav.warehouse', 'Magazzino', 'magazzino/magazzino.css magazzino/mgp.css magazzino/deposito.js magazzino/statistiche.js magazzino/dati/inventario.js magazzino/discord.js magazzino/social.js magazzino/schede.js magazzino/tessera/apri.js magazzino/distintivo.js magazzino/classifica.js magazzino/scaffale.js magazzino/ricerca.js magazzino/sql.css magazzino/sql/porta.js magazzino/invito.js magazzino/piastrelle.js vendor/supabase/supabase.js magazzino/avatar.js magazzino/foto.js magazzino/conto.js magazzino/presenza.js magazzino/disco.css magazzino/disco.js magazzino/mosaico.js module:magazzino/disco3d.js'),
    ('magazzino/scala-40/index.html', 'magazzino-scala40', '../../', '/magazzino/scala-40/', 'M.4', 'gm.scala40', 'Scala 40', 'magazzino/magazzino.css magazzino/carte.js magazzino/disegno.js magazzino/deposito.js magazzino/statistiche.js magazzino/turno.js magazzino/foto.js magazzino/tavolo.js magazzino/scala40.js'),
    ('magazzino/scopa/index.html', 'magazzino-scopa', '../../', '/magazzino/scopa/', 'M.3', 'gm.scopa', 'Scopa', 'magazzino/magazzino.css magazzino/carte.js magazzino/disegno.js magazzino/deposito.js magazzino/statistiche.js magazzino/turno.js magazzino/tavolo.js magazzino/regia.js vendor/supabase/supabase.js magazzino/avatar.js magazzino/conto.js magazzino/foto.js magazzino/scopa.js'),
    ('magazzino/briscola/index.html', 'magazzino-briscola', '../../', '/magazzino/briscola/', 'M.2', 'gm.briscola', 'Briscola', 'magazzino/magazzino.css magazzino/carte.js magazzino/disegno.js magazzino/deposito.js magazzino/statistiche.js magazzino/turno.js magazzino/foto.js magazzino/tavolo.js magazzino/briscola.js'),
    ('magazzino/blackjack/index.html', 'magazzino-blackjack', '../../', '/magazzino/blackjack/', 'M.1', 'gm.blackjack', 'Blackjack', 'magazzino/magazzino.css magazzino/carte.js magazzino/disegno.js magazzino/deposito.js magazzino/statistiche.js magazzino/turno.js magazzino/foto.js magazzino/tavolo.js magazzino/regia.js magazzino/blackjack.js vendor/supabase/supabase.js magazzino/avatar.js magazzino/conto.js'),
    ('magazzino/wrapped/index.html', 'magazzino-wrapped', '../../', '/magazzino/wrapped/', 'M.10', 'gm.wrapped', 'Wrapped', 'magazzino/magazzino.css magazzino/wrapped.css magazzino/wrapped.js module:magazzino/wrapped-ui.js'),
    ('magazzino/texas-holdem/index.html', 'magazzino-texas', '../../', '/magazzino/texas-holdem/', 'M.9', 'gm.texas', 'Texas hold’em', 'magazzino/magazzino.css magazzino/deposito.js magazzino/statistiche.js magazzino/carte.js magazzino/disegno.js magazzino/turno.js magazzino/foto.js magazzino/tavolo.js magazzino/texas.js vendor/supabase/supabase.js magazzino/avatar.js magazzino/conto.js'),
    ('magazzino/roulette/index.html', 'magazzino-roulette', '../../', '/magazzino/roulette/', 'M.8', 'gm.roulette', 'Roulette', 'magazzino/magazzino.css magazzino/deposito.js magazzino/statistiche.js magazzino/tavolo.js magazzino/roulette.js vendor/supabase/supabase.js magazzino/avatar.js magazzino/conto.js'),
    ('magazzino/sudoku/index.html', 'magazzino-sudoku', '../../', '/magazzino/sudoku/', 'M.7', 'gm.sudoku', 'Sudoku', 'magazzino/magazzino.css magazzino/carte.js magazzino/deposito.js magazzino/statistiche.js magazzino/tavolo.js magazzino/sudoku.js'),
    ('magazzino/campo-minato/index.html', 'magazzino-campo-minato', '../../', '/magazzino/campo-minato/', 'M.6', 'gm.campominato', 'Campo minato', 'magazzino/magazzino.css magazzino/carte.js magazzino/deposito.js magazzino/statistiche.js magazzino/tavolo.js magazzino/campominato.js'),
    ('magazzino/solitario/index.html', 'magazzino-solitario', '../../', '/magazzino/solitario/', 'M.5', 'gm.solitario', 'Solitario', 'magazzino/magazzino.css magazzino/carte.js magazzino/disegno.js magazzino/deposito.js magazzino/statistiche.js magazzino/turno.js magazzino/tavolo.js magazzino/regia.js magazzino/solitario.js'),
]

ORIGIN = 'https://oakvx.github.io'

# L'entità Person è la stessa in ogni pagina: definita qui una volta sola, viene
# scritta nel JSON-LD delle pagine nuove e sostituita in quelle già esistenti.
PERSON = {
    '@type': 'Person',
    '@id': ORIGIN + '/#person',
    'name': 'Gabriele Lucia',
    'alternateName': 'oakvx',
    'url': ORIGIN + '/chi-sono/',
    'image': ORIGIN + '/assets/avatars/showingoff-still.webp',
    'sameAs': [
        'https://github.com/oakvx',
        'https://github.com/oakvxish',
        'https://www.tiktok.com/@oakvx.sh',
        'https://www.tiktok.com/@uvst.oakvx',
        'https://www.instagram.com/oakvx.dev/',
        'https://www.instagram.com/oakvx/',
    ],
    'jobTitle': 'Software engineer',
    'worksFor': [
        {'@type': 'Organization', 'name': 'TecnoFerrari'},
        {'@type': 'Organization', 'name': 'JEMORE', 'description': 'Junior enterprise', 'url': 'https://jemore.it'},
    ],
    'affiliation': {'@type': 'CollegeOrUniversity', 'name': 'Università degli Studi di Modena e Reggio Emilia',
                    'alternateName': 'UNIMORE', 'url': 'https://www.unimore.it/'},
    'knowsLanguage': ['it', 'en', 'es', 'el', 'zh'],
}
WEBSITE = {'@type': 'WebSite', '@id': ORIGIN + '/#website', 'url': ORIGIN + '/', 'name': 'Gabriele Lucia / oakvx',
           'alternateName': 'oakvx', 'inLanguage': ['it', 'en'], 'publisher': {'@id': ORIGIN + '/#person'}}

# Metadati delle pagine nate dopo il primo sito: titolo e descrizione nelle due lingue.
SEO_NUOVE = {
    '/magazzino/blackjack/': ('Blackjack online gratis con gettoni finti | oakvx', 'Blackjack gratis nel browser contro il banco, con gettoni finti: sei mazzi, il banco sta su 17, il blackjack paga 3 a 2.',
                    'Free online blackjack with fake chips | oakvx', 'Free blackjack in the browser against the dealer, with fake chips: six decks, dealer stands on 17, blackjack pays 3 to 2.', 'blackjack'),
    '/magazzino/briscola/': ('Briscola online gratis contro il computer | oakvx', 'Gioca a briscola online gratis con le carte siciliane, uno contro il computer: 120 punti in palio, vince chi ne fa più di 60. Senza registrarsi.',
                    'Free online Briscola against the computer | oakvx', 'Play Briscola online for free with Sicilian cards, one on one against the computer: 120 points at stake, more than 60 wins. No sign-up.', 'briscola'),
    '/magazzino/scopa/': ('Scopa online gratis contro il computer | oakvx', 'Gioca a scopa online gratis con le carte siciliane: settebello, primiera e scope, si va a 11 contro il computer. Senza registrarsi.',
                    'Free online Scopa against the computer | oakvx', 'Play Scopa online for free with Sicilian cards: settebello, primiera and sweeps, first to 11 against the computer. No sign-up.', 'scopa'),
    '/magazzino/scala-40/': ('Scala 40 online gratis contro il computer | oakvx', 'Scala 40 gratis nel browser contro il computer: due mazzi, quattro jolly, si apre con 40 punti. Senza registrarsi.',
                    'Free online Scala 40 against the computer | oakvx', 'Free Scala 40 in the browser against the computer: two decks, four jokers, open with 40 points. No sign-up.', 'scala-40'),
    '/magazzino/wrapped/': ('Wrapped dallo zip di Spotify, nel browser | oakvx', 'Carica lo zip dei tuoi dati Spotify e ottieni il tuo anno in schede da scaricare: artisti, brani, minuti, orari. Tutto nel browser, niente upload.',
                    'Wrapped from your Spotify zip, in the browser | oakvx', 'Drop your Spotify data zip and get your year as downloadable cards: artists, tracks, minutes, peak hours. All in the browser, no upload.', 'wrapped'),
    '/magazzino/texas-holdem/': ('Texas hold’em online gratis in 3D, contro tre bot | oakvx', 'Poker Texas hold’em gratis nel browser, in 3D: tre avversari con il loro carattere, bui 5/10, piatti laterali veri. Gettoni finti, niente soldi veri, senza registrarsi.',
                    'Free online Texas hold’em in 3D, against three bots | oakvx', 'Free Texas hold’em poker in the browser, in 3D: three opponents with their own temper, blinds 5/10, real side pots. Fake chips, no real money, no sign-up.', 'texas-holdem'),
    '/magazzino/roulette/': ('Roulette online gratis in 3D, con gettoni finti | oakvx', 'Roulette francese gratis nel browser, in 3D: ruota vera, pallina che corre, pieni, dozzine, colonne e semplici. Gettoni finti, niente soldi veri, senza registrarsi.',
                    'Free online Roulette in 3D, with fake chips | oakvx', 'Free French roulette in the browser, in 3D: a real wheel, a running ball, straight-ups, dozens, columns and even bets. Fake chips, no real money, no sign-up.', 'roulette'),
    '/magazzino/sudoku/': ('Sudoku online gratis in 3D | oakvx', 'Sudoku gratis nel browser, in 3D: tre livelli, griglie con una soluzione sola, appunti a matita, aiutini e record. Senza registrarsi.',
                    'Free online Sudoku in 3D | oakvx', 'Free Sudoku in the browser, in 3D: three levels, grids with a single solution, pencil notes, hints and a record. No sign-up.', 'sudoku'),
    '/magazzino/campo-minato/': ('Campo minato online gratis in 3D | oakvx', 'Campo minato gratis nel browser, in 3D: tre livelli, il primo tocco non scoppia mai, bandierine con un tocco lungo e record salvato. Senza registrarsi.',
                    'Free online Minesweeper in 3D | oakvx', 'Free Minesweeper in the browser, in 3D: three levels, the first tap never blows up, long-press flags and a saved record. No sign-up.', 'campo-minato'),
    '/magazzino/solitario/': ('Solitario online gratis (Klondike) in 3D | oakvx', 'Solitario Klondike gratis nel browser, in 3D: sette colonne, quattro basi, si gira una carta o tre. Tocchi una carta e va da sola. Senza registrarsi.',
                    'Free online Solitaire (Klondike) in 3D | oakvx', 'Free Klondike solitaire in the browser, in 3D: seven columns, four foundations, draw one or three. Tap a card and it moves by itself. No sign-up.', 'solitario'),
    '/magazzino/': ('Giochi di carte gratis nel browser | Magazzino di oakvx', 'Il Magazzino di oakvx: carte siciliane, blackjack con gettoni finti e classici da giocare nel browser. Gratis, senza registrarsi.',
                    'Free card games in the browser | oakvx Warehouse', 'The oakvx Warehouse: Sicilian cards, blackjack with fake chips and classics to play in the browser. Free, no sign-up.', 'magazzino'),
}

# Dati strutturati delle pagine nuove: tipo di pagina, briciole (nome italiano e
# percorso; build_static.py traduce i nomi) ed eventuale oggetto principale.
SCHEMA_NUOVE = {
    '/magazzino/': {'tipo': 'CollectionPage', 'briciole': [('Magazzino', '/magazzino/')]},
    '/magazzino/blackjack/': {'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('Blackjack', '/magazzino/blackjack/')],
                              'gioco': ('Blackjack', 'Gioco di carte')},
    '/magazzino/briscola/': {'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('Briscola', '/magazzino/briscola/')],
                             'gioco': ('Briscola', 'Gioco di carte')},
    '/magazzino/scopa/': {'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('Scopa', '/magazzino/scopa/')],
                          'gioco': ('Scopa', 'Gioco di carte')},
    '/magazzino/scala-40/': {'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('Scala 40', '/magazzino/scala-40/')],
                             'gioco': ('Scala 40', 'Gioco di carte')},
    '/magazzino/wrapped/': {'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('Wrapped', '/magazzino/wrapped/')],
                           'strumento': ('Wrapped', 'MultimediaApplication')},
    '/magazzino/texas-holdem/': {'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('Texas hold’em', '/magazzino/texas-holdem/')],
                                'gioco': ('Texas hold’em', 'Gioco di carte')},
    '/magazzino/roulette/': {'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('Roulette', '/magazzino/roulette/')],
                            'gioco': ('Roulette', 'Gioco da casinò')},
    '/magazzino/sudoku/': {'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('Sudoku', '/magazzino/sudoku/')],
                          'gioco': ('Sudoku', 'Rompicapo')},
    '/magazzino/campo-minato/': {'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('Campo minato', '/magazzino/campo-minato/')],
                                'gioco': ('Campo minato', 'Rompicapo')},
    '/magazzino/solitario/': {'tipo': 'WebPage', 'briciole': [('Magazzino', '/magazzino/'), ('Solitario', '/magazzino/solitario/')],
                             'gioco': ('Solitario', 'Gioco di carte')},
}


def json_ld(graph: list) -> str:
    dati = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False, separators=(',', ':'))
    return '<script type="application/ld+json">' + dati.replace('</', '<\\/') + '</script>'


def schema_nuova(route: str, title: str, description: str, image: str, image_alt: str) -> str:
    conf = SCHEMA_NUOVE[route]
    url = ORIGIN + route
    persona = {'@id': ORIGIN + '/#person'}
    pagina = {
        '@type': conf['tipo'], '@id': url + '#webpage', 'url': url, 'name': title, 'description': description,
        'inLanguage': 'it', 'isPartOf': {'@id': ORIGIN + '/#website'}, 'author': persona,
        'primaryImageOfPage': {'@id': url + '#primaryimage'}, 'breadcrumb': {'@id': url + '#breadcrumb'},
    }
    graph = [PERSON, WEBSITE, pagina,
             {'@type': 'ImageObject', '@id': url + '#primaryimage', 'url': image, 'contentUrl': image,
              'width': 1200, 'height': 630, 'caption': image_alt, 'inLanguage': 'it'}]
    briciole = [('Home', '/')] + conf['briciole']
    graph.append({'@type': 'BreadcrumbList', '@id': url + '#breadcrumb', 'itemListElement': [
        {'@type': 'ListItem', 'position': i, 'name': nome, 'item': ORIGIN + percorso}
        for i, (nome, percorso) in enumerate(briciole, 1)]})
    if 'gioco' in conf:
        nome, genere = conf['gioco']
        pagina['mainEntity'] = {'@id': url + '#game'}
        graph.append({'@type': 'VideoGame', '@id': url + '#game', 'name': nome, 'description': description,
                      'url': url, 'genre': genere, 'gamePlatform': 'Web browser', 'applicationCategory': 'GameApplication',
                      'operatingSystem': 'Any', 'isAccessibleForFree': True, 'inLanguage': 'it', 'author': persona})
    if 'strumento' in conf:
        nome, categoria = conf['strumento']
        pagina['mainEntity'] = {'@id': url + '#app'}
        graph.append({'@type': 'WebApplication', '@id': url + '#app', 'name': nome, 'description': description,
                      'url': url, 'applicationCategory': categoria, 'operatingSystem': 'Any',
                      'browserRequirements': 'JavaScript, WebGL', 'isAccessibleForFree': True, 'inLanguage': 'it', 'author': persona})
    return json_ld(graph)


def seo_nuova(route: str) -> str:
    import json as _j
    it_t, it_d, en_t, en_d, img = SEO_NUOVE[route]
    url = 'https://oakvx.github.io' + route
    url_en = 'https://oakvx.github.io/en' + route
    e = lambda x: x.replace('&', '&amp;').replace('"', '&quot;')
    it_alt = it_t.split(' | ')[0] + ' — Gabriele Lucia / oakvx'
    en_alt = en_t.split(' | ')[0] + ' — Gabriele Lucia / oakvx'
    it_img = f'https://oakvx.github.io/assets/social-{img}-it.png'
    trad = {'it': {'title': it_t, 'description': it_d, 'canonical': url, 'image': it_img, 'image_alt': it_alt},
            'en': {'title': en_t, 'description': en_d, 'canonical': url_en, 'image': f'https://oakvx.github.io/assets/social-{img}-en.png', 'image_alt': en_alt}}
    return '\n'.join([
        '<meta name="referrer" content="strict-origin-when-cross-origin">',
        f'<title>{e(it_t)}</title>',
        f'<meta name="description" content="{e(it_d)}">',
        '<meta name="author" content="Gabriele Lucia">',
        '<meta name="robots" content="index, follow, max-image-preview:large">',
        f'<link rel="canonical" href="{url}">',
        f'<link rel="alternate" hreflang="it" href="{url}">',
        f'<link rel="alternate" hreflang="en" href="{url_en}">',
        f'<link rel="alternate" hreflang="x-default" href="{url}">',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Gabriele Lucia / oakvx">',
        f'<meta property="og:title" content="{e(it_t)}">',
        f'<meta property="og:description" content="{e(it_d)}">',
        f'<meta property="og:url" content="{url}">',
        '<meta property="og:locale" content="it_IT">',
        '<meta property="og:locale:alternate" content="en_GB">',
        f'<meta property="og:image" content="{it_img}">',
        f'<meta property="og:image:secure_url" content="{it_img}">',
        '<meta property="og:image:type" content="image/png">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{e(it_alt)}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{e(it_t)}">',
        f'<meta name="twitter:description" content="{e(it_d)}">',
        f'<meta name="twitter:image" content="{it_img}">',
        f'<meta name="twitter:image:alt" content="{e(it_alt)}">',
        schema_nuova(route, it_t, it_d, it_img, it_alt),
        '<script type="application/json" id="seo-translations">' + _j.dumps(trad, ensure_ascii=False) + '</script>',
    ])

def font_preload(a, route):
    """Il Magazzino ha la sua famiglia (Bricolage Grotesque, magazzino.css)."""
    return f'<link rel="preload" href="{a}magazzino/font/bricolage.woff2" as="font" type="font/woff2" crossorigin>'


BOOT = """<script>/(^|[#&])(access_token|error_description)=/.test(location.hash.slice(1))&&!/^[/](en[/])?magazzino[/]/.test(location.pathname)&&location.replace('/magazzino/'+location.hash)</script>"""

PREPAINT = """<script>(()=>{const r=document.documentElement;r.classList.add('js');let lang=null,paused=false;const bot=/bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);try{lang=localStorage.getItem('lang');paused=localStorage.getItem('motion')==='paused'}catch{}const q=new URLSearchParams(location.search).get('lang');if(q==='it'||q==='en'){lang=q;try{localStorage.setItem('lang',q)}catch{}}if(!lang&&!bot&&(navigator.language||'').toLowerCase().startsWith('en'))lang='en';if(lang==='en'&&r.dataset.staticLang!=='en'&&r.dataset.langEnUrl&&!bot){location.replace(r.dataset.langEnUrl+location.hash);return}const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduce||paused)r.classList.add('calm');if(paused)r.classList.add('paused');try{const e=Date.now()-Number(sessionStorage.getItem('nero-sparo'));if(!reduce&&!paused&&e>=0&&e<3000)r.classList.add('sparo-arrivo')}catch{}})();</script>"""


def main():
    testata = (HERE / 'testata.html').read_text(encoding='utf-8')
    tecnologie = (HERE / 'tecnologie.html').read_text(encoding='utf-8')
    colophon = (HERE / 'colophon.html').read_text(encoding='utf-8')
    for file, body, R, route, num, tkey, titolo, extra in PAGES:
        target = SITE / file
        target.parent.mkdir(parents=True, exist_ok=True)
        a = R + 'assets/'
        scripts = [f'<script src="{a}nero/calcoli.js" defer></script>', f'<script src="{a}nero/cursori-calcoli.js" defer></script>', f'<script src="{a}nero/matita.js" defer></script>', f'<script src="{a}nero/carta.js" defer></script>', f'<script src="{a}nero/scia.js" defer></script>', f'<script src="{a}nero/menu-destro.js" defer></script>', f'<script src="{a}nero/proiettile.js" defer></script>', f'<script src="{a}nero/gelatina.js" defer></script>', f'<script src="{a}nero/nero.js" defer></script>']
        for x in extra.split():
            if x.startswith('module:'):
                scripts.append(f'<script type="module" src="{a}{x[7:]}"></script>')
            elif x.startswith('prima:'):
                # prima di nero.js: init() parte appena il documento e interattivo
                scripts.insert(len(scripts) - 1, f'<script src="{a}{x[6:]}" defer></script>')
            elif x.endswith('.css'):
                scripts.insert(0, f'<link rel="stylesheet" href="{a}{x}">')
            else:
                scripts.append(f'<script src="{a}{x}" defer></script>')
        # cursori condivisi: ultimo modulo, dopo gli extra; non nelle pagine dei giochi (il modulo ci esce comunque)
        if not re.match(r'^/magazzino/[^/]+/', route):
            scripts.append(f'<script type="module" src="{a}nero/cursori.js"></script>')
        head = f"""<!doctype html>
<html lang="it" data-lang-en-url="/en{route}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script type="importmap">{{"imports":{{"three":"/gioco/vendor/three/three.module.min.js"}}}}</script>
{BOOT}
{PREPAINT}
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#050505">
<link rel="icon" href="{a}favicon.svg" type="image/svg+xml">
<link rel="icon" href="{a}favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="{a}apple-touch-icon.png">
{font_preload(a, route)}
<link rel="stylesheet" href="{a}nero/nero.css">
<link rel="stylesheet" href="{a}nero/carta.css">
{chr(10).join(scripts)}
{seo_nuova(route)}
</head>
"""
        part = lambda s: (s.replace('%R%', R).replace('%ROUTE%', route).replace('%N%', num)
                          .replace('%TKEY%', tkey).replace('%TITOLO%', titolo)
                          .replace('%TECNOLOGIE%', tecnologie))
        content = (HERE / 'corpi' / f'{body}.html').read_text(encoding='utf-8')
        html = head + f'<body data-pagina="{body}">\n' + part(testata) + '\n' + part(content) + '\n' + part(colophon) + \
            '\n</body>\n</html>\n'
        target.write_text(html, encoding='utf-8', newline='\n')
        print('wrote', file)


if __name__ == '__main__':
    main()
