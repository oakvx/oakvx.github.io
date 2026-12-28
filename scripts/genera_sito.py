#!/usr/bin/env python3
"""Genera le pagine italiane che vivono sul laghetto, dai sorgenti in scripts/pagine/sito/.

Il Magazzino resta a genera_pagine.py. Le inglesi le fa
build_static.py, con le traduzioni di scripts/pagine/sito/inglese.json.

Nei corpi si usano poche scorciatoie:
  @@parola@@                    «oakvx.» in lettere enormi
  @@o@@                         la «o» da sola
  @@ore@@                       le caselle dell'agenda di Synk
  @@prove@@ @@boe@@             le prove di YAG e i rilievi di Synk
  @@porta:yag:YAG@@             la porta di un caso studio, con dentro la sua luce
  @@porta-grande:yag@@          la stessa, in fondo alla pagina precedente (anche fuori, magazzino)
  @@italia@@                    la sagoma dell'Italia della rotta
  @@attrezzi@@                  i loghi degli strumenti, ognuno con a cosa serve
  @@mezzore@@                   la giornata di un salone, un pezzo ogni mezz'ora
  @@lavoro:yag@@                una riga dell'archivio
  @@tecnologie@@                con cosa è fatto il sito
  @@quadrante@@ @@commit:tutti@@   i commit del sito ora per ora, e quanti sono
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
GH = 'https://github.com/'
# i quattro casi studio, nell'ordine in cui si passa dall'uno all'altro. link: (indirizzo, chiave, testo)
CASI = {
    'yag': dict(nome='YAG', route='/projects/yag/', dopo='synk', tinta='38 12 4', repo=GH + 'oakvx/yag', linguaggi=['C', 'TypeScript'],
                frase='Un host, tanti modelli, ogni interfaccia.', ruolo='Host, console e client desktop',
                stack='C17, libcurl, pthreads, React, TypeScript', stato='Sperimentale, v0.1.0-rc.2'),
    'synk': dict(nome='Synk', route='/projects/synk/', dopo='piko', tinta='4 8 24', repo=GH + 'oakvx/synkris', linguaggi=['JavaScript', 'PHP', 'SQL'],
                 frase='Uno slot non è mai dato per libero.', ruolo='Backend, modello dati, dashboard, rilascio',
                 stack='Node.js, PHP 8.3, PostgreSQL 16, Docker', stato='In collaudo, v1.2.0-rc.6'),
    'piko': dict(nome='Piko', route='/projects/piko/', dopo='brat', tinta='40 16 24', repo=GH + 'oakvx/piko', linguaggi=['Python', 'TypeScript'],
                 frase='Fammi vedere. Lo faccio io. Dopo che dici sì.', ruolo='Tutto: backend, interfaccia, installer',
                 stack='Python, FastAPI, SQLite, React, Tauri', stato='Alpha',
                 link=(GH + 'oakvx/piko/releases', 'caso.versioni', 'Versioni da scaricare')),
    'brat': dict(nome='Brat Animator', route='/projects/brat-animator/', dopo='yag', tinta='3 24 17', repo=GH + 'oakvx/bratAnimator', linguaggi=['JavaScript', 'HTML', 'CSS'],
                 frase='Dal testo al video, senza uscire dal browser. Né dalla sedia.', ruolo='Sviluppo dell’applicazione',
                 stack='JavaScript, Canvas, WebCodecs, IndexedDB', stato='Online, v5',
                 link=(ORIGIN + '/bratAnimator/', 'caso.apri', 'Apri l’app')),
    # i minori: ci si arriva dall'archivio, e là si torna
    'beautify': dict(nome='Beautify', route='/projects/beautify/', dopo='spinotto', torna='/lavori/', tinta='26 10 44', repo=GH + 'oakvxish/maturita', linguaggi=['PHP', 'SQL'],
                     frase='Più saloni, un gestionale solo. Nessuna sovrapposizione.', ruolo='Ruolo tecnico principale: database e backend',
                     stack='PHP, MySQL', stato='Progetto di diploma, 2026'),
    'spinotto': dict(nome='Spinotto Felice', route='/projects/autoofficina/', dopo='middle', torna='/lavori/', tinta='5 26 18', repo=GH + 'oakvx/autoOfficina', linguaggi=['HTML', 'CSS', 'JavaScript'],
                     frase='Il negozio è finto, il sito no.', ruolo='Struttura e stile', stack='HTML, CSS, JavaScript', stato='Demo pubblica',
                     link=(ORIGIN + '/autoOfficina/', 'caso.visita', 'Visita il sito')),
    'middle': dict(nome='middleManPS4', route='/projects/middleman/', dopo='lavori', torna='/lavori/', tinta='10 18 24', repo=GH + 'oakvx/middleManPS4', linguaggi=['C', 'Python'],
                   frase='Un laboratorio che consegna etichette, non promesse.', ruolo='Ricerca, strumenti, documentazione',
                   stack='C, Python (solo libreria standard)', stato='Ricerca in corso, v0.17'),
}
# i rilievi nelle dipendenze di Synk: dove galleggiano e se sono gravi (11) o moderati (8)
BOE = [(3, 14, 1), (17, 52, 1), (9, 74, 1), (31, 6, 1), (37, 70, 1), (52, 82, 1), (58, 2, 1), (69, 60, 1), (80, 12, 1), (88, 44, 1), (80, 78, 1),
       (21, 26, 0), (27, 84, 0), (45, 20, 0), (64, 34, 0), (72, 88, 0), (93, 76, 0), (2, 46, 0), (94, 22, 0)]

# gli strumenti di Chi sono: logo (assets/sito/loghi/), nome, a cosa serve, in quanti progetti (più sono, più è grande)
ATTREZZI = [
    ('html5', 'HTML5', 'le ossa di ogni pagina, questa compresa', 2), ('css', 'CSS', 'colori, griglia e tutto quello che si muove qui', 2),
    ('javascript', 'JavaScript', 'il sito, il gioco 3D, Brat Animator', 3), ('typescript', 'TypeScript', 'le interfacce di Piko e YAG', 2),
    ('react', 'React', 'le schermate di Piko e YAG', 2), ('csharp', 'C# · .NET', 'applicazioni e backend', 1),
    ('blazor', 'Blazor', 'interfacce web scritte in C#', 1), ('python', 'Python', 'il motore di Piko e i miei script', 2),
    ('fastapi', 'FastAPI', 'l’API locale di Piko', 1), ('nodejs', 'Node.js', 'il cuore di Synk', 1),
    ('php', 'PHP', 'Beautify, e la dashboard di Synk', 2), ('c', 'C', 'YAG e i payload di middleManPS4', 2),
    ('cmake', 'CMake', 'compila YAG, il gateway in C', 1), ('postgresql', 'PostgreSQL', 'i dati di Synk, al salone e non altrove', 1),
    ('mysql', 'MySQL', 'il database di Beautify', 1), ('sqlite', 'SQLite', 'la memoria di Piko', 1),
    ('docker', 'Docker', 'Synk si installa così', 1), ('tauri', 'Tauri', 'l’app desktop di Piko', 1),
    ('ollama', 'Ollama', 'fa girare sul PC i modelli di Piko', 1), ('threejs', 'three.js', 'il laghetto qui dietro e il gioco 3D', 1),
    ('git', 'Git', 'ogni modifica, anche le peggiori', 3), ('githubactions', 'GitHub Actions', 'i test a ogni push, i conteggi social ogni ora', 1),
]
# le porte che non sono casi studio: nome, chiave della traduzione, dove portano, cosa si vede dentro la «o»
ALTRE_PORTE = {
    'fuori': ('Fuori orario', 's.fuori', '/fuori-orario/', '/assets/sito/foto/fuori-porta.webp'),
    'lavori': ('Tutti i lavori', 's.tutti', '/lavori/', '/assets/sito/foto/lavori-porta.webp'),
    'chi': ('Metodo', 's.metodo', '/chi-sono/#metodo', '/assets/sito/foto/chi-porta.webp'),
    'magazzino': ('Magazzino', 's.magazzino', '/magazzino/', '/assets/magazzino/copertine/scopa.webp'),
}
# le pagine a sezioni con la loro acqua (APERTURE in assets/sito/scene.js): classi e foto d'attesa
IO = ('chi', 'fuori')
# le pagine a fondo sito: l'acqua è quella di adesso
PICCOLE = ('sicurezza', 'stile', 'privacy', 'crediti', 'comera', 'vuoto')
# l'archivio: su cosa gira e a che punto è, cos'è. Le stelle le aggiorna GitHub (assets/sito/linguaggi.js)
LAVORI = {
    'synk': ('Node.js, PHP, PostgreSQL. Release candidate', 'Prenotazioni on-premise per saloni: WhatsApp, Google Calendar e un database che non sovrappone mai due appuntamenti.', 0),
    'yag': ('C17, React, TypeScript. Sperimentale', 'Un gateway AI: una chiave davanti a tanti modelli, con traduzione fra OpenAI, Responses e Anthropic.', 0),
    'piko': ('Python, React, Tauri. Alpha', 'Un agente per Windows con un modello locale: niente si muove senza il tuo sì.', 10),
    'brat': ('JavaScript, Canvas, WebCodecs. Online, v5', 'Uno studio di lyric video che vive nella scheda del browser. Niente backend, niente upload.', 4),
    'middle': ('C, Python. Ricerca, v0.17', 'Un laboratorio di ricerca su PS4 dove ogni affermazione porta un’etichetta: provato, non provato, non implementato.', 0),
    'beautify': ('PHP, MySQL. Progetto di diploma', 'Un gestionale per più saloni. L’antenato di Synk.', 2),
    'spinotto': ('HTML, CSS, JavaScript. Demo pubblica', 'Un modello di sito vetrina, provato su un negozio inventato.', 0),
}

# file, percorso, corpo, immagine social, (titolo, descrizione) in italiano e in inglese, tipo per i dati strutturati
PAGINE = [
    dict(file='index.html', route='/', corpo='casa', social='home', tipo='ProfilePage',
         it=('oakvx, software engineer | Gabriele Lucia',
             'Portfolio di Gabriele Lucia (oakvx), software engineer: YAG, Synk, Piko e Brat Animator, ognuno con una demo da provare. Studia Ingegneria Informatica a UNIMORE.'),
         en=('oakvx, software engineer | Gabriele Lucia',
             'Portfolio of Gabriele Lucia (oakvx), software engineer: YAG, Synk, Piko and Brat Animator, each with a demo to try. Computer Engineering student at UNIMORE.')),
    dict(corpo='yag', social='yag',
         it=('yag: un gateway AI in C17 | Gabriele Lucia',
             'yag sta in mezzo fra i programmi e i modelli: traduce Chat Completions, Responses e Anthropic, e tiene le chiavi lontane dal browser. Un solo binario in C17.'),
         en=('yag: an AI gateway in C17 | Gabriele Lucia',
             'yag sits between programs and models: it translates Chat Completions, Responses and Anthropic, and keeps the keys away from the browser. One C17 binary.')),
    dict(corpo='synk', social='synk',
         it=('Synk: prenotazioni via WhatsApp | Gabriele Lucia',
             'Synk prende appuntamenti per i saloni via WhatsApp: PostgreSQL rifiuta le sovrapposizioni, Google Calendar viene avvisato dopo. Node.js, PHP, Docker.'),
         en=('Synk: WhatsApp appointment booking | Gabriele Lucia',
             'Synk books salon appointments over WhatsApp: PostgreSQL refuses overlaps, Google Calendar is told afterwards. Node.js, PHP, Docker.')),
    dict(corpo='piko', social='piko',
         it=('Piko: un agente locale che chiede il permesso | Gabriele Lucia',
             'Piko guarda una finestra, scrive un piano di al massimo dodici azioni e si muove solo dopo il tuo sì. Tutto resta sul computer. Windows, Python, Tauri.'),
         en=('Piko: a local agent that asks first | Gabriele Lucia',
             'Piko looks at one window, writes a plan of at most twelve actions and moves only after your yes. Everything stays on the computer. Windows, Python, Tauri.')),
    dict(corpo='brat', social='brat-animator',
         it=('Brat Animator: lyric video nel browser | Gabriele Lucia',
             'Brat Animator trasforma il testo di una canzone in un lyric video, senza uscire dal browser: anteprima ed export usano lo stesso disegno. JavaScript, Canvas, WebCodecs.'),
         en=('Brat Animator: browser lyric video editor | Gabriele Lucia',
             'Brat Animator turns the lyrics of a song into a lyric video without leaving the browser: preview and export share the same renderer. JavaScript, Canvas, WebCodecs.')),
    dict(file='chi-sono/index.html', route='/chi-sono/', corpo='chi', social='about', tipo='ProfilePage', briciole=[('Chi sono', '/chi-sono/')],
         it=('Chi sono | Gabriele Lucia',
             'Gabriele Lucia (oakvx), software engineer in TecnoFerrari e studente di Ingegneria Informatica a UNIMORE: da Scratch alle elementari a oggi, il metodo, gli strumenti e le lingue.'),
         en=('About | Gabriele Lucia',
             'Gabriele Lucia (oakvx), software engineer at TecnoFerrari and Computer Engineering student at UNIMORE: from Scratch in primary school to today, the method, the tools and the languages.')),
    dict(file='fuori-orario/index.html', route='/fuori-orario/', corpo='fuori', social='fuori-orario', tipo='WebPage', briciole=[('Fuori orario', '/fuori-orario/')],
         it=('Fuori orario | Gabriele Lucia',
             'Quello che resta aperto quando stacco: i commit notturni, le console modificate, cinque giochi, la musica, le lingue e i profili social di Gabriele Lucia (oakvx).'),
         en=('After hours | Gabriele Lucia',
             'What stays open when I log off: late commits, modded consoles, five games, music, languages and the social profiles of Gabriele Lucia (oakvx).')),
    dict(corpo='beautify', social='beautify',
         it=('Beautify: gestionale per più saloni | Gabriele Lucia',
             'Beautify gestisce clienti, servizi e appuntamenti di più saloni: un orario si chiude quando finiscono le persone, non al primo cliente. Progetto di diploma in PHP e MySQL.'),
         en=('Beautify: one system, many salons | Gabriele Lucia',
             'Beautify runs clients, services and appointments for several salons: a time closes when the staff runs out, not at the first client. Diploma project in PHP and MySQL.')),
    dict(corpo='spinotto', social='autoofficina',
         it=('Spinotto Felice: un sito vero per un negozio finto | Gabriele Lucia',
             'Un modello di sito vetrina provato su un negozio inventato di accessori per auto elettriche: due temi, tutto in una pagina, HTML, CSS e JavaScript.'),
         en=('Spinotto Felice: a real site for a fake shop | Gabriele Lucia',
             'A showcase site template, tested on a made-up shop for electric car accessories: two themes, one page, HTML, CSS and JavaScript.')),
    dict(corpo='middle', social='middleman',
         it=('middleManPS4: laboratorio di ricerca su PS4 | Gabriele Lucia',
             'Un laboratorio di ricerca su PS4: payload in C, analisi offline in Python e una regola sola, ogni affermazione porta un’etichetta.'),
         en=('middleManPS4: a PS4 research lab | Gabriele Lucia',
             'A PS4 research lab: C payloads, offline Python analysis and one rule, every claim carries a tag.')),
    dict(file='lavori/index.html', route='/lavori/', corpo='lavori', social='lavori', tipo='CollectionPage', briciole=[('Tutti i lavori', '/lavori/')],
         it=('Tutti i lavori | Gabriele Lucia',
             'Tutti i progetti di Gabriele Lucia (oakvx), in ordine di peso: casi studio, strumenti, ricerca ed esperimenti, con quanto sono davvero finiti.'),
         en=('All work | Gabriele Lucia',
             'Every project by Gabriele Lucia (oakvx), in order of weight: case studies, tools, research and experiments, and how finished they really are.')),
    dict(file='sicurezza/index.html', route='/sicurezza/', corpo='sicurezza', social='sicurezza', tipo='WebPage', briciole=[('Sicurezza', '/sicurezza/')],
         it=('Sicurezza | Gabriele Lucia', 'Come Gabriele Lucia tratta dati e sicurezza nei suoi progetti, con le prove dal codice, e cosa non promette.'),
         en=('Security | Gabriele Lucia', 'How data and security are handled in Gabriele Lucia’s projects, with evidence from the code, and what is not promised.')),
    dict(file='stile/index.html', route='/stile/', corpo='stile', social='stile', tipo='WebPage', briciole=[('Stile', '/stile/')],
         it=('Stile: la guida grafica del sito | Gabriele Lucia', 'La guida grafica di questo sito: sette colori, due caratteri, un laghetto che segue l’ora vera e gli attrezzi con cui è fatto.'),
         en=('Style: the design guide of this site | Gabriele Lucia', 'The style guide of this site: seven colours, two typefaces, a pond that follows the real time and the tools it is made with.')),
    dict(file='privacy/index.html', route='/privacy/', corpo='privacy', social='privacy', tipo='WebPage', briciole=[('Privacy', '/privacy/')],
         it=('Privacy | Gabriele Lucia', 'Il sito di Gabriele Lucia non usa cookie né statistiche: cosa resta nel browser, quali servizi vedono la visita e cosa succede se gli scrivi.'),
         en=('Privacy | Gabriele Lucia', 'Gabriele Lucia’s site uses no cookies and no analytics: what stays in your browser, which services see your visit and what happens if you write.')),
    dict(file='crediti/index.html', route='/crediti/', corpo='crediti', social='crediti', tipo='WebPage', briciole=[('Crediti dei materiali', '/crediti/')],
         it=('Crediti dei materiali | Gabriele Lucia', 'Licenze e provenienza di caratteri, modelli 3D, loghi e schermate usati nel sito di Gabriele Lucia.'),
         en=('Materials credits | Gabriele Lucia', 'Licences and origins of the typefaces, 3D models, logos and screenshots used on Gabriele Lucia’s site.')),
    dict(file='com-era/index.html', route='/com-era/', corpo='comera', social='com-era', tipo='WebPage', briciole=[('Com’era', '/com-era/')],
         it=('Com’era: il sito prima di questo | Gabriele Lucia', 'Il sito di Gabriele Lucia com’era a novembre e a dicembre 2026, fotografato e messo su una tavola da disegno da ingrandire.'),
         en=('As it was: the site before this one | Gabriele Lucia', 'Gabriele Lucia’s site as it was in November and December 2026, photographed and laid on a drawing sheet you can zoom.')),
    dict(file='404.html', route='/404.html', corpo='vuoto', social='home', tipo='WebPage', robots='noindex, follow',
         it=('Pagina non trovata | Gabriele Lucia', 'Questa pagina non c’è, o non c’è mai stata.'),
         en=('Page not found | Gabriele Lucia', 'This page isn’t here, or never was.')),
]
for p in PAGINE:
    if p['corpo'] in CASI:
        c = CASI[p['corpo']]
        p.update(file=c['route'].strip('/') + '/index.html', route=c['route'], tipo='WebPage',
                 briciole=[('Tutti i lavori', '/lavori/'), (c['nome'], c['route'])], progetto=(c['nome'], c['repo'], c['linguaggi']))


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


def porta(caso: str, nome: str = '', grande: bool = False) -> str:
    chiave = ''
    if caso in ALTRE_PORTE:
        nome, chiave, dove, luce = ALTRE_PORTE[caso]
        chiave = f' data-i18n="{chiave}"'
    else:
        nome, dove, luce = nome or CASI[caso]['nome'], CASI[caso]['route'], f'/assets/sito/foto/{caso}-porta.webp'
    dentro = f'<span class="porta-o" aria-hidden="true"><i style="background-image: url({luce})"></i>{O}</span>'
    if grande:
        return f'<a class="porta porta--grande" data-porta="{caso}" href="{dove}">{dentro}<span class="prossimo"{chiave}>{nome}</span></a>'
    return (f'<a class="porta" data-porta="{caso}" href="{CASI[caso]['route']}">{dentro}'
            f'<span><span data-i18n="s.apri">Apri il caso</span><br>{nome}</span></a>')


def foto(scena: str, velo: str, tinta: str, punto: str = '') -> str:
    url = '' if scena == 'adesso' else f'--foto: url(/assets/sito/foto/{scena}.webp); '
    dove = f'; --punto: {punto}' if punto else ''
    return f'<div data-foto aria-hidden="true" style="{url}--velo: {velo}; --tinta: {tinta}{dove}"></div>'


def immagine(nome: str, misure: str, chiave: str, testo: str) -> str:
    larga, alta = misure.split('x')
    return (f'<img src="/assets/sito/schermi/{nome}.webp" width="{larga}" height="{alta}" loading="lazy" decoding="async" '
            f'alt="{testo}" data-i18n-alt="{chiave}">')


def prove() -> str:
    """Le prove di YAG, dal registro vero di ctest: più ci ha messo, più il nome è grande."""
    fuori = []
    for nome, secondi in json.loads((QUI / 'prove-yag.json').read_text(encoding='utf-8')):
        k = (secondi / 8.98) ** .5
        fuori.append(f'<li style="font-size: clamp({17 + 24 * k:.0f}px, {1.2 + 8 * k:.2f}vw, {18 + 120 * k:.0f}px)">{nome} '
                     f'<small data-numero>{f"{secondi:.2f}".replace(".", ",")} s</small></li>')
    return ''.join(fuori)


def boe() -> str:
    return ''.join(f'<i style="left: {x}%; top: {y}%; --d: clamp({"44px, 6vw, 88px" if grave else "24px, 3.1vw, 46px"}); --c: var(--{"loto" if grave else "giallo"})"></i>'
                   for x, y, grave in BOE)


def attrezzi() -> str:
    return '\n        '.join(
        f'<li data-attrezzo="{slug}" data-quanti="{quanti}"><button type="button"><img src="/assets/sito/loghi/{slug}.webp" width="{larga}" height="{alta}" alt="" loading="lazy" decoding="async" draggable="false">'
        f'<b>{nome}</b> <span data-i18n="chi.a.{slug}">{testo}</span></button></li>'
        for slug, nome, testo, quanti in ATTREZZI for larga, alta in [misure_webp(SITE / f'assets/sito/loghi/{slug}.webp')])


# Con cosa è fatto il sito (Stile): (immagine, nome, cosa fa). Dove non esiste un logo c'è la cosa vera.
FATTO_CON = (
    ('loghi/html5', 'HTML5', 'ogni pagina, scritta a mano'),
    ('loghi/css', 'CSS', 'niente framework, solo fogli scritti a mano'),
    ('loghi/javascript', 'JavaScript', 'le onde, i passaggi, le demo e i giochi del Magazzino'),
    ('loghi/python', 'Python', 'genera le pagine e la versione inglese'),
    ('loghi/nodejs', 'Node.js', 'fa girare i test e disegna le anteprime per i social'),
    ('loghi/threejs', 'three.js', 'il laghetto, il ventaglio, il lucchetto, il Magazzino in 3D'),
    ('loghi/sharp', 'sharp', 'comprime in WebP le texture dei modelli 3D'),
    ('oggetti/papera', 'Poly Haven', 'i modelli 3D liberi in CC0, papera compresa'),
    ('loghi/simpleicons', 'Simple Icons', 'metà dei loghi che vedi qui, con Devicon per l’altra metà'),
    ('foto/chi-pioggia', 'Open-Meteo', 'dice al laghetto che tempo fa davvero'),
    ('loghi/git', 'Git', 'la storia del sito, commit per commit'),
    ('loghi/github', 'GitHub', 'il codice, e i numeri dei repository'),
    ('loghi/githubactions', 'GitHub Actions', 'rigenera, controlla e aggiorna i social ogni ora'),
    ('loghi/playwright', 'Playwright', 'guarda ogni pagina su desktop e telefono'),
    ('loghi/githubpages', 'GitHub Pages', 'pubblica il sito a ogni push'),
    ('loghi/searchconsole', 'Search Console', 'dice a Google che il sito esiste'),
)


def fatto_con() -> str:
    return '\n        '.join(
        f'<li><img src="/assets/sito/{img}.webp" width="{larga}" height="{alta}" alt="" loading="lazy" decoding="async"{" class=\"e-goccia\"" if img.startswith("foto") else ""}>'
        f'<b>{nome}</b> <span data-i18n="sti.t.{img.split("/")[1]}">{testo}</span></li>'
        for img, nome, testo in FATTO_CON for larga, alta in [misure_webp(SITE / f'assets/sito/{img}.webp')])


def misure_webp(f: Path) -> tuple[int, int]:
    d = f.read_bytes()
    if d[12:16] == b'VP8X':
        return int.from_bytes(d[24:27], 'little') + 1, int.from_bytes(d[27:30], 'little') + 1
    if d[12:16] == b'VP8L':
        n = int.from_bytes(d[21:25], 'little')
        return (n & 0x3FFF) + 1, (n >> 14 & 0x3FFF) + 1
    return int.from_bytes(d[26:28], 'little') & 0x3FFF, int.from_bytes(d[28:30], 'little') & 0x3FFF


ORE_COMMIT = json.loads((QUI / 'ore-commit.json').read_text(encoding='utf-8'))['ore']


def quadrante() -> str:
    """I commit del sito su un quadrante di 24 ore: in giallo quelli fuori orario, sopra gli altri."""
    tutti, fuori = (sum(o[i] for o in ORE_COMMIT) for i in (0, 1))
    piu = max(range(24), key=lambda h: ORE_COMMIT[h][0])
    k, raggi = 262 / ORE_COMMIT[piu][0], []
    for h, (n, f) in enumerate(ORE_COMMIT):
        raggi.append(f'<g data-ora="{h}" data-n="{n}" transform="rotate({h * 15})"><rect x="-32" y="-500" width="64" height="300" fill="transparent"></rect>'
                     f'<g data-raggio><rect x="-22" y="{-206 - n * k:.1f}" width="44" height="{(n - f) * k:.1f}" fill="#DCE6EA"></rect>'
                     f'<rect x="-22" y="{-206 - f * k:.1f}" width="44" height="{f * k:.1f}" fill="#FFC531"></rect></g></g>')
    voce = f'I commit di questo sito ora per ora: in alto la mezzanotte, in giallo quelli fuori orario. L’ora con più commit sono le {piu}, con {ORE_COMMIT[piu][0]}.'
    return (f'<svg viewBox="-500 -500 1000 1000" role="img" aria-label="{voce}" data-i18n-aria="fuori.quadrante">{"".join(raggi)}'
            '<g fill="#F3F0E8" font-size="27" font-weight="800" text-anchor="middle"><text x="0" y="-166">00</text><text x="172" y="10">06</text>'
            '<text x="0" y="186">12</text><text x="-172" y="10">18</text></g></svg>\n            '
            f'<p><b data-ora-grande>{round(fuori / tutti * 100)}%</b><span data-ora-sotto data-i18n="fuori.centro">fuori orario</span></p>')


def lavoro(id_: str) -> str:
    """Una riga dell'archivio: nome, su cosa gira, cos'è, e l'anteprima che segue il puntatore."""
    dati, cose, stelle = LAVORI[id_]
    repo = CASI[id_]['repo'].removeprefix(GH)
    return (f'<li><a href="{CASI[id_]["route"]}" data-porta="{id_}" data-anteprima="/assets/sito/schermi/mini/{id_}.webp"><b>{CASI[id_]["nome"]}</b>'
            f'<span class="l-dati"><span data-i18n="lav.{id_}D">{dati}</span><span data-stelle="{repo}">{f", ★ {stelle}" if stelle else ""}</span></span><span data-i18n="lav.{id_}">{cose}</span></a></li>')


def italia() -> str:
    return ''.join(f'<path class="c-rotta__italia" d="{d}"></path>' for d in json.loads((QUI / 'italia.json').read_text(encoding='utf-8')))


def testa_caso(id_: str) -> str:
    c = CASI[id_]
    righe = ''.join(f'<dt data-i18n="caso.{k}">{nome}</dt><dd data-i18n="{id_}.{k}">{c[k]}</dd>' for k, nome in (('ruolo', 'Ruolo'), ('stack', 'Stack'), ('stato', 'Stato')))
    fuori = 'target="_blank" rel="noopener noreferrer"'
    altro = f'<a class="tasto tasto--loto" href="{c["link"][0]}" {fuori} data-i18n="{c["link"][1]}">{c["link"][2]}</a>' if 'link' in c else ''
    return f"""<div class="caso__testa">
    {foto(id_, '.5', c['tinta'], '50% 0')}
    <h1 class="nome" tabindex="-1">{c['nome']}</h1>
    <div class="caso__sotto">
        <p class="caso__frase" data-i18n="{id_}.frase">{c['frase']}</p>
        <div><dl class="caso-scheda">{righe}</dl><p class="caso__link">{altro}<a class="tasto" href="{c['repo']}" {fuori} data-i18n="caso.codice">Codice su GitHub</a></p>
            <div class="caso-lingue" data-repo="{c['repo'].removeprefix(GH)}" hidden><p><span data-i18n="caso.linguaggi">Linguaggi, da GitHub</span> <span data-repo-info></span></p><div data-repo-barra aria-hidden="true"></div><ul data-repo-lingue></ul></div></div>
    </div>
</div>
"""


def dopo_caso(id_: str) -> str:
    c = CASI[id_]
    return f"""<section class="caso__dopo">
    {foto(id_, '.5', c['tinta'], '20% 100%')}
    <p data-i18n="{'caso.torna' if c['dopo'] in ALTRE_PORTE else 'caso.dopo'}">{'Torna a' if c['dopo'] in ALTRE_PORTE else 'Prossimo caso'}</p>
    {porta(c['dopo'], grande=True)}
</section>
"""


def espandi(testo: str) -> str:
    testo = testo.replace('@@parola@@', PAROLA).replace('@@o@@', O)
    testo = testo.replace('@@ore@@', ''.join(f'<button class="casella" type="button" data-ora="{i}">{o}</button>' for i, o in enumerate(ORE)))
    # la giornata di un salone, mezz'ora per pezzo: le forbici la tagliano qui
    testo = testo.replace('@@mezzore@@', ''.join(f'<i>{m // 60}:{m % 60:02d}</i>' for da, fino in ((540, 750), (840, 1140)) for m in range(da, fino, 30)))
    testo = testo.replace('@@prove@@', prove()).replace('@@boe@@', boe())
    testo = testo.replace('@@italia@@', italia()).replace('@@attrezzi@@', attrezzi()).replace('@@quadrante@@', quadrante())
    testo = testo.replace('@@commit:tutti@@', str(sum(n for n, _ in ORE_COMMIT)))
    testo = re.sub(r'@@lavoro:(\w+)@@', lambda m: lavoro(m[1]), testo)
    testo = testo.replace('@@tecnologie@@', fatto_con())
    testo = re.sub(r'@@porta-grande:(\w+)@@', lambda m: porta(m[1], grande=True), testo)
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
    trad = {lingua: {'title': t, 'description': d, 'canonical': u, 'image': f'{ORIGIN}/assets/social-{p["social"]}-{lingua}.jpg', 'image_alt': t}
            for lingua, (t, d), u in (('it', p['it'], url), ('en', p['en'], url_en))}
    (t, d), img = p['it'], trad['it']['image']
    og = (('type', 'website'), ('site_name', 'Gabriele Lucia / oakvx'), ('title', t), ('description', d), ('url', url), ('locale', 'it_IT'),
          ('locale:alternate', 'en_GB'), ('image', img), ('image:secure_url', img), ('image:type', 'image/jpeg'), ('image:width', '1200'),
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
        sinistra = f'<a class="sotto testa__torna" href="{CASI[corpo].get("torna", "/#" + corpo)}" data-torna data-i18n="s.torna">Torna ai lavori</a>'
    testata = leggi('testata.html').replace('%SINISTRA%', sinistra).replace('%ROUTE%', route).replace('%ROUTE_EN%', '/en' + route)
    testata = testata.replace(f'href="{route}" data-i18n', f'href="{route}" aria-current="page" data-i18n')
    interno = leggi(f'corpi/{corpo}.html')
    if corpo in CASI:
        interno = testa_caso(corpo) + interno + dopo_caso(corpo)
    attesa = f' style="--attesa: url(/assets/sito/foto/{corpo}.webp)"' if corpo in (*CASI, *IO, 'lavori') else ''
    classe = f'caso caso--{corpo}' if corpo in CASI else f'io io--{corpo}' if corpo in IO else f'piccola piccola--{corpo}' if corpo in PICCOLE else 'archivio' if corpo == 'lavori' else corpo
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
<link rel="stylesheet" href="/assets/sito/io.css">
<link rel="stylesheet" href="/assets/sito/altre.css">
<script src="/assets/nero/cursori-calcoli.js" defer></script>
<script type="module" src="/assets/sito/avvio.js"></script>
<script type="module" src="/assets/nero/cursori.js"></script>
{metadati(p)}
</head>
<body data-pagina="{corpo}">
<a class="salta" href="#main" data-i18n="s.salta">Vai al contenuto</a>
<div class="acqua" data-acqua-strato aria-hidden="true"{attesa}><canvas class="acqua__tela"></canvas><div class="acqua__velo"></div></div>
<canvas class="acqua-ferma" aria-hidden="true" hidden></canvas>
<div class="pagina {classe}" id="pagina" data-modulo="{corpo}">
{testata}<main id="main">
{interno}</main>
{leggi('piede.html')}</div>
<svg class="anello" aria-hidden="true"><path d="{disegno_o()}"></path></svg>
<p class="orologio" aria-hidden="true"></p>
</body>
</html>
""")


# Pagine che non ci sono più: chi ha un vecchio link arriva dove è finito il contenuto. Fuori dalla sitemap, nelle due lingue.
RIMANDI = {
    'metodo': ('/chi-sono/#metodo', 'Metodo', 'Method'),
    'servizi': ('/#lavori', 'Lavori', 'Work'),
    'contatti': ('/#contatti', 'Contatti', 'Contact'),
    'fuori-orario/classic': ('/fuori-orario/', 'Fuori orario', 'After hours'),
}


def rimando(verso: str, nome: str, lingua: str) -> str:
    verso = ('/en' if lingua == 'en' else '') + verso
    frase = f'Questa pagina ora è in «{nome}».' if lingua == 'it' else f'This page is now in “{nome}”.'
    return f"""<!doctype html>
<html lang="{lingua}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script>{{const u=new URL('{verso}',location.href);u.search=location.search;if(!u.hash)u.hash=location.hash;location.replace(u)}}</script>
<meta http-equiv="refresh" content="0;url={verso}">
<title>{nome} | Gabriele Lucia</title>
<meta name="description" content="{frase}">
<link rel="canonical" href="{ORIGIN}{verso.split('#')[0]}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
</head>
<body style="margin:0;padding:12vh 6vw;background:#0b2226;color:#f3f0e8;font:700 24px/1.3 sans-serif"><p>{frase} <a href="{verso}" style="color:inherit">{'Vai' if lingua == 'it' else 'Go'}</a></p></body>
</html>
"""


def main() -> None:
    for cartella, (verso, it, en) in RIMANDI.items():
        for dove, nome, lingua in ((SITE / cartella, it, 'it'), (SITE / 'en' / cartella, en, 'en')):
            dove.mkdir(parents=True, exist_ok=True)
            (dove / 'index.html').write_text(rimando(verso, nome, lingua), encoding='utf-8', newline='\n')
        print('rimando', cartella, '->', verso)
    for p in PAGINE:
        dove = SITE / p['file']
        dove.parent.mkdir(parents=True, exist_ok=True)
        dove.write_text(pagina(p), encoding='utf-8', newline='\n')
        print('scritta', p['file'])


if __name__ == '__main__':
    main()
