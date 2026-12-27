#!/usr/bin/env python3
"""Genera le pagine italiane che vivono sul laghetto, dai sorgenti in scripts/pagine/sito/.

Il Magazzino e le pagine non ancora rifatte restano a genera_pagine.py. Le inglesi le fa
build_static.py, con le traduzioni di scripts/pagine/sito/inglese.json.

Nei corpi si usano poche scorciatoie:
  @@parola@@                    «oakvx.» in lettere enormi
  @@o@@                         la «o» da sola
  @@ore@@                       le caselle dell'agenda di Synk
  @@porta:yag:YAG@@             la porta di un caso studio, con dentro la sua luce
  @@porta-grande:yag@@          la stessa, in fondo al caso studio precedente
  @@foto:yag:.42:38 12 4@@      la foto ferma di una sezione: scena, velo, tinta (e, volendo, punto e misura)
  @@immagine:nome:LxH:chiave:testo@@   una schermata, con il testo alternativo e la sua traduzione
Gli indirizzi sono sempre assoluti: fra una pagina e l'altra il contenuto si scambia e resta sotto un altro percorso."""
import json
import re
from pathlib import Path

from genera_pagine import BOOT, ORIGIN, PERSON, WEBSITE, json_ld

SITE = Path(__file__).resolve().parents[1]
QUI = SITE / 'scripts' / 'pagine' / 'sito'
ORE = ['14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30']
CASI = {'yag': ('YAG', '/projects/yag/'), 'synk': ('Synk', '/projects/synk/'),
        'piko': ('Piko', '/projects/piko/'), 'brat': ('Brat Animator', '/projects/brat-animator/')}

# file, percorso, corpo, immagine social, (titolo, descrizione) in italiano e in inglese, tipo per i dati strutturati
PAGINE = [
    dict(file='index.html', route='/', corpo='casa', social='home', tipo='ProfilePage',
         it=('oakvx, software engineer | Gabriele Lucia',
             'Portfolio di Gabriele Lucia (oakvx), software engineer: YAG, Synk, Piko e Brat Animator, ognuno con una demo da provare. Studia Ingegneria Informatica a UNIMORE.'),
         en=('oakvx, software engineer | Gabriele Lucia',
             'Portfolio of Gabriele Lucia (oakvx), software engineer: YAG, Synk, Piko and Brat Animator, each with a demo to try. Computer Engineering student at UNIMORE.')),
]


def disegno_o() -> str:
    """La «o» centrata sullo zero: la stessa di assets/sito/lettera-o.js."""
    js = (SITE / 'assets/sito/lettera-o.js').read_text(encoding='utf-8')
    pezzi = [re.search(rf'export const {n} = \[(.*?)\];', js, re.S).group(1) for n in ('FUORI', 'DENTRO')]
    return ' '.join(re.sub(r"[',]", '', p) for p in pezzi)


def lettera(g: dict) -> str:
    classe = ' class="punto"' if g['c'] == '.' else ''
    return f'<g data-galleggia><path{classe} transform="translate({g["x"]} 0) scale(1 -1)" d="{g["d"]}"></path></g>'


O = f'<svg aria-hidden="true" viewBox="-385 -290 770 580"><path d="{disegno_o()}"></path></svg>'
PAROLA = ('<svg data-parolona aria-hidden="true" viewBox="30 -735 4095 750"><g data-zoom>'
          + ''.join(lettera(g) for g in json.loads((QUI / 'oakvx.json').read_text(encoding='utf-8'))) + '</g></svg>')


def porta(caso: str, nome: str, grande: bool = False) -> str:
    dentro = f'<span class="porta-o" aria-hidden="true"><i style="background-image: url(/assets/sito/foto/{caso}-porta.webp)"></i>{O}</span>'
    if grande:
        return f'<a class="porta porta--grande" data-porta="{caso}" href="{CASI[caso][1]}">{dentro}<span class="prossimo">{nome}</span></a>'
    return (f'<a class="porta" data-porta="{caso}" href="{CASI[caso][1]}">{dentro}'
            f'<span><span data-i18n="s.apri">Apri il caso</span><br>{nome}</span></a>')


def foto(scena: str, velo: str, tinta: str, punto: str = '') -> str:
    url = '' if scena == 'adesso' else f'--foto: url(/assets/sito/foto/{scena}.webp); '
    dove = f'; --punto: {punto}' if punto else ''
    return f'<div data-foto aria-hidden="true" style="{url}--velo: {velo}; --tinta: {tinta}{dove}"></div>'


def immagine(nome: str, misure: str, chiave: str, testo: str) -> str:
    larga, alta = misure.split('x')
    return (f'<img src="/assets/sito/schermi/{nome}.webp" width="{larga}" height="{alta}" loading="lazy" decoding="async" '
            f'alt="{testo}" data-i18n-alt="{chiave}">')


def espandi(testo: str) -> str:
    testo = testo.replace('@@parola@@', PAROLA).replace('@@o@@', O)
    testo = testo.replace('@@ore@@', ''.join(f'<button class="casella" type="button" data-ora="{i}">{o}</button>' for i, o in enumerate(ORE)))
    testo = re.sub(r'@@porta-grande:(\w+)@@', lambda m: porta(m[1], CASI[m[1]][0], True), testo)
    testo = re.sub(r'@@porta:(\w+):([^@]+)@@', lambda m: porta(m[1], m[2]), testo)
    testo = re.sub(r'@@foto:([\w-]+):([.\d]+):([\d ]+)(?::([^@]+))?@@', lambda m: foto(m[1], m[2], m[3], m[4] or ''), testo)
    testo = re.sub(r'@@immagine:([\w-]+):(\d+x\d+):([\w.]+):([^@]+)@@', lambda m: immagine(m[1], m[2], m[3], m[4]), testo)
    if '@@' in testo:
        raise SystemExit('scorciatoia sconosciuta: ' + re.search(r'@@.{0,60}', testo)[0])
    return testo


# Prima di disegnare: lingua, movimento, ora del laghetto. L'ora di Roma sceglie la foto d'attesa (base.css);
# le soglie sono quelle di giorno.js, e le controlla test/sito/pagine-nuove.test.mjs.
PRIMA = """<script>(()=>{const r=document.documentElement;r.classList.add('js');let lang=null,ferma=false;const bot=/bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent),q=new URLSearchParams(location.search);try{lang=localStorage.getItem('lang');ferma=localStorage.getItem('motion')==='paused'}catch{}const l=q.get('lang');if(l==='it'||l==='en'){lang=l;try{localStorage.setItem('lang',l)}catch{}}if(!lang&&!bot&&(navigator.language||'').toLowerCase().startsWith('en'))lang='en';if(lang==='en'&&r.lang!=='en'&&!bot){location.replace(r.dataset.langEnUrl+location.search.replace(/([?&])lang=en&?/,'$1').replace(/[?&]$/,'')+location.hash);return}if(ferma)r.classList.add('paused');if(ferma||matchMedia('(prefers-reduced-motion: reduce)').matches)r.classList.add('calm','foto');if(bot)r.classList.add('foto');try{const m=/^(\\d{1,2})[:.]?(\\d{2})?$/.exec(q.get('ora')||'');let o;if(m)o=+m[1]+(+m[2]||0)/60;else{const p=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),n=t=>+p.find(x=>x.type===t).value;o=n('hour')+n('minute')/60}r.dataset.momento=o<6.25||o>=19.5?'notte':o<8?'alba':o<17.5?'giorno':'tramonto'}catch{}})();</script>"""


def schema(p: dict, titolo: str, descrizione: str, img: str) -> str:
    url, persona = ORIGIN + p['route'], {'@id': ORIGIN + '/#person'}
    questa = {'@type': p['tipo'], '@id': url + '#webpage', 'url': url, 'name': titolo, 'description': descrizione, 'inLanguage': 'it',
              'isPartOf': {'@id': ORIGIN + '/#website'}, 'author': persona, 'primaryImageOfPage': {'@id': url + '#primaryimage'}}
    grafo = [PERSON, WEBSITE, questa, {'@type': 'ImageObject', '@id': url + '#primaryimage', 'url': img, 'contentUrl': img,
                                      'width': 1200, 'height': 630, 'caption': titolo, 'inLanguage': 'it'}]
    if p['tipo'] == 'ProfilePage':
        questa['mainEntity'] = persona
    if p.get('briciole'):
        questa['breadcrumb'] = {'@id': url + '#breadcrumb'}
        grafo.append({'@type': 'BreadcrumbList', '@id': url + '#breadcrumb', 'itemListElement': [
            {'@type': 'ListItem', 'position': i, 'name': nome, 'item': ORIGIN + dove}
            for i, (nome, dove) in enumerate([('Home', '/')] + p['briciole'], 1)]})
    if p.get('progetto'):
        nome, repo, linguaggi = p['progetto']
        questa['mainEntity'] = questa['about'] = {'@id': url + '#project'}
        grafo.append({'@type': 'CreativeWork', '@id': url + '#project', 'name': nome, 'description': descrizione, 'creator': persona, 'url': url,
                      'mainEntityOfPage': {'@id': url + '#webpage'}, 'hasPart': {'@id': url + '#source'}})
        grafo.append({'@type': 'SoftwareSourceCode', '@id': url + '#source', 'name': nome + ', codice sorgente', 'url': repo, 'codeRepository': repo,
                      'programmingLanguage': linguaggi, 'creator': persona, 'isPartOf': {'@id': url + '#project'}})
    return json_ld(grafo)


def metadati(p: dict) -> str:
    def e(x: str) -> str:
        return x.replace('&', '&amp;').replace('"', '&quot;')
    url, url_en = ORIGIN + p['route'], ORIGIN + '/en' + p['route']
    trad = {lingua: {'title': t, 'description': d, 'canonical': u, 'image': f'{ORIGIN}/assets/social-{p["social"]}-{lingua}.png', 'image_alt': t}
            for lingua, (t, d), u in (('it', p['it'], url), ('en', p['en'], url_en))}
    (t, d), img = p['it'], trad['it']['image']
    og = (('type', 'website'), ('site_name', 'Gabriele Lucia / oakvx'), ('title', t), ('description', d), ('url', url), ('locale', 'it_IT'),
          ('locale:alternate', 'en_GB'), ('image', img), ('image:secure_url', img), ('image:type', 'image/png'), ('image:width', '1200'),
          ('image:height', '630'), ('image:alt', t))
    twitter = (('card', 'summary_large_image'), ('title', t), ('description', d), ('image', img), ('image:alt', t))
    return '\n'.join([
        '<meta name="referrer" content="strict-origin-when-cross-origin">',
        f'<title>{e(t)}</title>', f'<meta name="description" content="{e(d)}">',
        '<meta name="author" content="Gabriele Lucia">',
        f'<meta name="robots" content="{p.get("robots", "index, follow, max-image-preview:large")}">',
        f'<link rel="canonical" href="{url}">',
        *(f'<link rel="alternate" hreflang="{h}" href="{u}">' for h, u in (('it', url), ('en', url_en), ('x-default', url))),
        *(f'<meta property="og:{k}" content="{e(v)}">' for k, v in og),
        *(f'<meta name="twitter:{k}" content="{e(v)}">' for k, v in twitter),
        schema(p, t, d, img),
        '<script type="application/json" id="seo-translations">' + json.dumps(trad, ensure_ascii=False) + '</script>',
    ])


def pagina(p: dict) -> str:
    def leggi(nome: str) -> str:
        return (QUI / nome).read_text(encoding='utf-8')
    route, corpo = p['route'], p['corpo']
    sinistra = '<a class="testa__nome" href="/">Gabriele Lucia</a>'
    if corpo in CASI:
        sinistra = f'<a class="sotto testa__torna" href="/#{corpo}" data-torna data-i18n="s.torna">Torna ai lavori</a>'
    testata = leggi('testata.html').replace('%SINISTRA%', sinistra).replace('%ROUTE%', route).replace('%ROUTE_EN%', '/en' + route)
    testata = testata.replace(f'href="{route}" data-i18n', f'href="{route}" aria-current="page" data-i18n')
    attesa = f' style="--attesa: url(/assets/sito/foto/{corpo}.webp)"' if corpo in CASI else ''
    return espandi(f"""<!doctype html>
<html lang="it" data-sito data-lang-en-url="/en{route}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script type="importmap">{{"imports":{{"three":"/gioco/vendor/three/three.module.min.js"}}}}</script>
{BOOT}
{PRIMA}
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0B2226">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/nero/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/sito/base.css">
<link rel="stylesheet" href="/assets/sito/casa.css">
<link rel="stylesheet" href="/assets/sito/casi.css">
<script src="/assets/nero/cursori-calcoli.js" defer></script>
<script type="module" src="/assets/sito/avvio.js"></script>
<script type="module" src="/assets/nero/cursori.js"></script>
{metadati(p)}
</head>
<body data-pagina="{corpo}">
<a class="salta" href="#main" data-i18n="s.salta">Vai al contenuto</a>
<div class="acqua" data-acqua-strato aria-hidden="true"{attesa}><canvas class="acqua__tela"></canvas><div class="acqua__velo"></div></div>
<canvas class="acqua-ferma" aria-hidden="true" hidden></canvas>
<div class="pagina {corpo}" id="pagina" data-modulo="{corpo}">
{testata}<main id="main">
{leggi(f'corpi/{corpo}.html')}</main>
{leggi('piede.html')}</div>
<svg class="anello" aria-hidden="true"><path d="{disegno_o()}"></path></svg>
<p class="orologio" aria-hidden="true"></p>
</body>
</html>
""")


def main() -> None:
    for p in PAGINE:
        dove = SITE / p['file']
        dove.parent.mkdir(parents=True, exist_ok=True)
        dove.write_text(pagina(p), encoding='utf-8', newline='\n')
        print('scritta', p['file'])


if __name__ == '__main__':
    main()
