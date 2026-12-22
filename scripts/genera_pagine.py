#!/usr/bin/env python3
"""Genera le pagine italiane del sito a partire dai sorgenti in scripts/pagine/
(testata.html, colophon.html e corpi/*.html),
conservando i metadati SEO (title, meta, canonical, JSON-LD, seo-translations)
delle pagine esistenti."""
import re
import json
import subprocess
from collections import Counter
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
HERE = SITE / 'scripts' / 'pagine'

PAGES = [
    # file, corpo, R, route, numero, chiave titolo, titolo, campo, extra script
    ('index.html', 'index', './', '/', '01', 'nav.home', 'Ingresso', False, 'prisma/prisma.css muro/muro.css prima:prisma/prisma-calcoli.js prima:prisma/prisma.js module:muro/home.js nero/skyline-calcoli.js module:nero/skyline.js prisma/log.js magazzino/disco.js muro/adesso.js'),
    ('chi-sono/index.html', 'chi-sono', '../', '/chi-sono/', '03', 'nav.about', 'Chi sono', False, 'module:nero/fogli.js nero/rotta.js'),
    ('projects/brat-animator/index.html', 'brat', '../../', '/projects/brat-animator/', '02.1', 'seg.brat', 'Brat Animator', False, 'prima:nero/linea-tempo.js'),
    ('projects/synk/index.html', 'synk', '../../', '/projects/synk/', '02.2', 'seg.synk', 'Synk', False, 'nero/prenota.js'),
    ('projects/beautify/index.html', 'beautify', '../../', '/projects/beautify/', '02.3', 'seg.beautify', 'Beautify', False, 'nero/agenda.js'),
    ('projects/autoofficina/index.html', 'autoofficina', '../../', '/projects/autoofficina/', '02.4', 'seg.spinotto', 'Spinotto Felice', False, 'nero/garage-calcoli.js module:nero/garage.js'),
    ('fuori-orario/index.html', 'fuori-orario', '../', '/fuori-orario/', '04', 'nav.after', 'Fuori orario', False, 'github-stats.js nero/ventaglio.js nero/torcia.js module:nero/ventaglio3d.js'),
    ('fuori-orario/classic/index.html', 'classic', '../../', '/fuori-orario/classic/', '04', 'nav.after', 'Fuori orario', False, ''),
    ('404.html', '404', '/', '/404.html', '—', 'seg.404', 'Pagina non trovata', True, ''),
    ('crediti/index.html', 'crediti', '../', '/crediti/', 'N.2', 'foot.credits', 'Crediti dei materiali', False, ''),
    ('privacy/index.html', 'privacy', '../', '/privacy/', 'N.1', 'foot.privacy', 'Privacy', False, 'nero/vedo.js'),
    ('com-era/index.html', 'com-era', '../', '/com-era/', 'N.3', 'foot.before', 'Com’era', False, 'nero/maschera.js'),
    ('metodo/index.html', 'metodo', '../', '/metodo/', '05', 'nav.method', 'Metodo', False, ''),
    ('lavori/index.html', 'lavori', '../', '/lavori/', '02', 'nav.archive', 'Tutti i lavori', False, 'nero/anteprima.js'),
    ('projects/piko/index.html', 'piko', '../../', '/projects/piko/', '02.5', 'seg.piko', 'piko', False, 'nero/stop.js'),
    ('projects/yag/index.html', 'yag', '../../', '/projects/yag/', '02.6', 'seg.yag', 'yag', False, 'nero/pacchetti.js'),
    ('projects/middleman/index.html', 'middleman', '../../', '/projects/middleman/', '02.7', 'seg.middleman', 'middleManPS4', False, 'nero/mezzo.js'),
    ('servizi/index.html', 'servizi', '../', '/servizi/', '06', 'nav.services', 'Servizi', False, ''),
    ('sicurezza/index.html', 'sicurezza', '../', '/sicurezza/', '07', 'nav.security', 'Sicurezza', False, 'nero/memoria.js nero/lucchetto-calcoli.js module:nero/lucchetto.js'),
    ('stile/index.html', 'stile', '../', '/stile/', '08', 'nav.style', 'Stile', False, 'nero/larghezza.js'),
    ('contatti/index.html', 'contatti', '../', '/contatti/', '09', 'nav.contact', 'Contatti', False, 'nero/spray.js'),
    ('magazzino/index.html', 'magazzino', '../', '/magazzino/', 'M', 'nav.warehouse', 'Magazzino', False, 'magazzino/magazzino.css magazzino/mgp.css magazzino/deposito.js magazzino/statistiche.js magazzino/dati/inventario.js magazzino/discord.js magazzino/social.js magazzino/schede.js magazzino/tessera/apri.js magazzino/distintivo.js magazzino/classifica.js magazzino/scaffale.js magazzino/ricerca.js magazzino/sql.css magazzino/sql/porta.js magazzino/invito.js magazzino/piastrelle.js vendor/supabase/supabase.js magazzino/avatar.js magazzino/foto.js magazzino/conto.js magazzino/presenza.js magazzino/disco.css magazzino/disco.js magazzino/mosaico.js module:magazzino/disco3d.js'),
    ('magazzino/scala-40/index.html', 'magazzino-scala40', '../../', '/magazzino/scala-40/', 'M.4', 'gm.scala40', 'Scala 40', False, 'magazzino/magazzino.css magazzino/carte.js magazzino/disegno.js magazzino/deposito.js magazzino/statistiche.js magazzino/turno.js magazzino/foto.js magazzino/tavolo.js magazzino/scala40.js'),
    ('magazzino/scopa/index.html', 'magazzino-scopa', '../../', '/magazzino/scopa/', 'M.3', 'gm.scopa', 'Scopa', False, 'magazzino/magazzino.css magazzino/carte.js magazzino/disegno.js magazzino/deposito.js magazzino/statistiche.js magazzino/turno.js magazzino/tavolo.js magazzino/regia.js vendor/supabase/supabase.js magazzino/avatar.js magazzino/conto.js magazzino/foto.js magazzino/scopa.js'),
    ('magazzino/briscola/index.html', 'magazzino-briscola', '../../', '/magazzino/briscola/', 'M.2', 'gm.briscola', 'Briscola', False, 'magazzino/magazzino.css magazzino/carte.js magazzino/disegno.js magazzino/deposito.js magazzino/statistiche.js magazzino/turno.js magazzino/foto.js magazzino/tavolo.js magazzino/briscola.js'),
    ('magazzino/blackjack/index.html', 'magazzino-blackjack', '../../', '/magazzino/blackjack/', 'M.1', 'gm.blackjack', 'Blackjack', False, 'magazzino/magazzino.css magazzino/carte.js magazzino/disegno.js magazzino/deposito.js magazzino/statistiche.js magazzino/turno.js magazzino/foto.js magazzino/tavolo.js magazzino/regia.js magazzino/blackjack.js vendor/supabase/supabase.js magazzino/avatar.js magazzino/conto.js'),
    ('magazzino/wrapped/index.html', 'magazzino-wrapped', '../../', '/magazzino/wrapped/', 'M.10', 'gm.wrapped', 'Wrapped', False, 'magazzino/magazzino.css magazzino/wrapped.css magazzino/wrapped.js module:magazzino/wrapped-ui.js'),
    ('magazzino/texas-holdem/index.html', 'magazzino-texas', '../../', '/magazzino/texas-holdem/', 'M.9', 'gm.texas', 'Texas hold’em', False, 'magazzino/magazzino.css magazzino/deposito.js magazzino/statistiche.js magazzino/carte.js magazzino/disegno.js magazzino/turno.js magazzino/foto.js magazzino/tavolo.js magazzino/texas.js vendor/supabase/supabase.js magazzino/avatar.js magazzino/conto.js'),
    ('magazzino/roulette/index.html', 'magazzino-roulette', '../../', '/magazzino/roulette/', 'M.8', 'gm.roulette', 'Roulette', False, 'magazzino/magazzino.css magazzino/deposito.js magazzino/statistiche.js magazzino/tavolo.js magazzino/roulette.js vendor/supabase/supabase.js magazzino/avatar.js magazzino/conto.js'),
    ('magazzino/sudoku/index.html', 'magazzino-sudoku', '../../', '/magazzino/sudoku/', 'M.7', 'gm.sudoku', 'Sudoku', False, 'magazzino/magazzino.css magazzino/carte.js magazzino/deposito.js magazzino/statistiche.js magazzino/tavolo.js magazzino/sudoku.js'),
    ('magazzino/campo-minato/index.html', 'magazzino-campo-minato', '../../', '/magazzino/campo-minato/', 'M.6', 'gm.campominato', 'Campo minato', False, 'magazzino/magazzino.css magazzino/carte.js magazzino/deposito.js magazzino/statistiche.js magazzino/tavolo.js magazzino/campominato.js'),
    ('magazzino/solitario/index.html', 'magazzino-solitario', '../../', '/magazzino/solitario/', 'M.5', 'gm.solitario', 'Solitario', False, 'magazzino/magazzino.css magazzino/carte.js magazzino/disegno.js magazzino/deposito.js magazzino/statistiche.js magazzino/turno.js magazzino/tavolo.js magazzino/regia.js magazzino/solitario.js'),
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
    'jobTitle': 'Developer e graphic designer',
    'worksFor': [
        {'@type': 'Organization', 'name': 'TecnoFerrari', 'address': {
            '@type': 'PostalAddress', 'addressLocality': 'Fiorano Modenese', 'addressRegion': 'MO', 'addressCountry': 'IT'}},
        {'@type': 'Organization', 'name': 'JEMORE', 'description': 'Junior enterprise', 'url': 'https://jemore.it'},
    ],
    'homeLocation': {'@type': 'Place', 'name': 'Sassuolo', 'address': {
        '@type': 'PostalAddress', 'addressLocality': 'Sassuolo', 'addressRegion': 'MO', 'addressCountry': 'IT'}},
    'affiliation': {'@type': 'CollegeOrUniversity', 'name': 'Università degli Studi di Modena e Reggio Emilia',
                    'alternateName': 'UNIMORE', 'url': 'https://www.unimore.it/'},
    'knowsLanguage': ['it', 'en', 'es', 'el', 'zh'],
}
WEBSITE = {'@type': 'WebSite', '@id': ORIGIN + '/#website', 'url': ORIGIN + '/', 'name': 'Gabriele Lucia / oakvx',
           'alternateName': 'oakvx', 'inLanguage': ['it', 'en'], 'publisher': {'@id': ORIGIN + '/#person'}}

# Metadati delle pagine nate dopo il primo sito: titolo e descrizione nelle due lingue.
SEO_NUOVE = {
    '/crediti/': ('Crediti dei materiali | Gabriele Lucia (oakvx)', 'Font, immagini, modelli 3D e materiali dei progetti: licenze e provenienza di tutto quello che si vede nel sito di Gabriele Lucia.',
                  'Materials credits | Gabriele Lucia (oakvx)', 'Fonts, images, 3D models and project materials: licences and origin of everything on Gabriele Lucia’s site.', 'crediti'),
    '/privacy/': ('Privacy | Gabriele Lucia (oakvx)', 'Il sito di Gabriele Lucia non usa cookie né statistiche: cosa resta nel browser, quali servizi vedono la visita e cosa succede se gli scrivi.',
                  'Privacy | Gabriele Lucia (oakvx)', 'Gabriele Lucia’s site uses no cookies and no analytics: what stays in your browser, which services see your visit and what happens if you write.', 'privacy'),
    '/com-era/': ('Com’era: il sito prima del nero | Gabriele Lucia (oakvx)', 'Il sito di Gabriele Lucia fino al 26 novembre 2026, ricostruito dal codice di quel giorno e fotografato, su una tavola da disegno da ingrandire.',
                  'As it was: the site before the black | Gabriele Lucia (oakvx)', 'Gabriele Lucia’s site until 26 November 2026, rebuilt from that day’s code and photographed, on a drawing sheet you can zoom.', 'com-era'),
    '/metodo/': ('Metodo | Gabriele Lucia (oakvx)', 'Come lavora Gabriele Lucia: i principi che tornano in ogni suo progetto, con le prove prese dal codice.',
                 'Method | Gabriele Lucia (oakvx)', 'How Gabriele Lucia works: the principles that show up in every project, with evidence from the code.', 'metodo'),
    '/lavori/': ('Portfolio: tutti i lavori | Gabriele Lucia (oakvx)', 'Tutti i progetti di Gabriele Lucia: casi studio, strumenti, ricerca ed esperimenti, con stato e tecnologie.',
                 'Portfolio: all work | Gabriele Lucia (oakvx)', 'Every project by Gabriele Lucia: case studies, tools, research and experiments, with status and technologies.', 'lavori'),
    '/projects/piko/': ('piko: un agente locale che chiede il permesso | Gabriele Lucia', 'piko osserva l’app in primo piano, scrive un piano con un modello locale e agisce solo dopo l’approvazione. Windows, Python, Tauri.',
                        'piko: a local agent that asks first | Gabriele Lucia', 'piko looks at the foreground app, writes a plan with a local model and acts only after approval. Windows, Python, Tauri.', 'piko'),
    '/projects/yag/': ('yag: un gateway AI in C17 | Gabriele Lucia', 'Yet Another Gateway: autenticazione, instradamento e traduzione fra OpenAI, Responses e Anthropic in un binario C17.',
                       'yag: an AI gateway in C17 | Gabriele Lucia', 'Yet Another Gateway: authentication, routing and translation between OpenAI, Responses and Anthropic in one C17 binary.', 'yag'),
    '/servizi/': ('Servizi: siti web, software e grafica | Gabriele Lucia', 'Cosa fa Gabriele Lucia, developer a Sassuolo, per chi gli scrive: siti web, software e backend, grafica e social, assistenza informatica.',
                  'Services: websites, software and graphics | Gabriele Lucia', 'What Gabriele Lucia, a developer in Sassuolo, Italy, does for the people who write to him: websites, software and backend, graphics, IT support.', 'servizi'),
    '/sicurezza/': ('Sicurezza | Gabriele Lucia (oakvx)', 'Come Gabriele Lucia tratta dati e sicurezza nei suoi progetti, con le prove dal codice, e cosa non promette.',
                    'Security | Gabriele Lucia (oakvx)', 'How Gabriele Lucia handles data and security in his projects, with evidence from the code, and what he does not promise.', 'sicurezza'),
    '/stile/': ('Stile: la guida grafica del sito | Gabriele Lucia', 'La guida grafica di questo sito: palette nera e rosa ninfea, caratteri Archivo, Cascadia Code e Reenie Beanie, carta, inchiostro, componenti e movimento.',
                'Style: the design guide of this site | Gabriele Lucia', 'The style guide of this site: a black and water-lily pink palette, Archivo, Cascadia Code and Reenie Beanie type, paper, ink, components and motion.', 'stile'),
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
    '/contatti/': ('Contatti | Gabriele Lucia (oakvx), developer a Sassuolo', 'Come scrivere a Gabriele Lucia (oakvx) per un sito, un programma o un logo: email, GitHub e TikTok. Risponde in italiano, inglese, spagnolo, greco e cinese.',
                   'Contact | Gabriele Lucia (oakvx), developer in Italy', 'How to reach Gabriele Lucia (oakvx) about a website, a program or a logo: email, GitHub and TikTok. He replies in Italian, English, Spanish, Greek and Chinese.', 'contatti'),
    '/projects/middleman/': ('middleManPS4: laboratorio di ricerca su PS4 | Gabriele Lucia', 'Un laboratorio di ricerca su PS4: payload in C, analisi offline in Python e una regola sola, ogni affermazione porta un’etichetta.',
                             'middleManPS4: a PS4 research lab | Gabriele Lucia', 'A PS4 research lab: C payloads, offline Python analysis and one rule, every claim carries a tag.', 'middleman'),
}

# Dati strutturati delle pagine nuove: tipo di pagina, briciole (nome italiano e
# percorso; build_static.py traduce i nomi) ed eventuale oggetto principale.
SCHEMA_NUOVE = {
    '/crediti/': {'tipo': 'WebPage', 'briciole': [('Crediti dei materiali', '/crediti/')]},
    '/privacy/': {'tipo': 'WebPage', 'briciole': [('Privacy', '/privacy/')]},
    '/com-era/': {'tipo': 'WebPage', 'briciole': [('Com’era', '/com-era/')]},
    '/metodo/': {'tipo': 'WebPage', 'briciole': [('Metodo', '/metodo/')]},
    '/lavori/': {'tipo': 'CollectionPage', 'briciole': [('Tutti i lavori', '/lavori/')]},
    '/servizi/': {'tipo': 'WebPage', 'briciole': [('Servizi', '/servizi/')],
                  'servizi': ['Siti web', 'Software e backend', 'Grafica e social', 'Assistenza informatica']},
    '/sicurezza/': {'tipo': 'WebPage', 'briciole': [('Sicurezza', '/sicurezza/')]},
    '/stile/': {'tipo': 'WebPage', 'briciole': [('Stile', '/stile/')]},
    '/contatti/': {'tipo': 'ContactPage', 'briciole': [('Contatti', '/contatti/')]},
    '/projects/piko/': {'tipo': 'WebPage', 'briciole': [('piko', '/projects/piko/')],
                        'progetto': ('piko', 'https://github.com/oakvx/piko', ['Python'])},
    '/projects/yag/': {'tipo': 'WebPage', 'briciole': [('yag', '/projects/yag/')],
                       'progetto': ('yag', 'https://github.com/oakvx/yag', ['C'])},
    '/projects/middleman/': {'tipo': 'WebPage', 'briciole': [('middleManPS4', '/projects/middleman/')],
                             'progetto': ('middleManPS4', 'https://github.com/oakvx/middleManPS4', ['C', 'Python'])},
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
    if 'progetto' in conf:
        nome, repo, linguaggi = conf['progetto']
        pagina['mainEntity'] = pagina['about'] = {'@id': url + '#project'}
        graph.append({'@type': 'CreativeWork', '@id': url + '#project', 'name': nome, 'description': description,
                      'creator': persona, 'url': url, 'mainEntityOfPage': {'@id': url + '#webpage'},
                      'hasPart': {'@id': url + '#source'}})
        graph.append({'@type': 'SoftwareSourceCode', '@id': url + '#source', 'name': nome + ' — codice sorgente',
                      'url': repo, 'codeRepository': repo, 'programmingLanguage': linguaggi,
                      'creator': persona, 'isPartOf': {'@id': url + '#project'}})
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
    if 'servizi' in conf:
        pagina['about'] = [{'@type': 'Service', 'name': nome, 'provider': persona} for nome in conf['servizi']]
    if route == '/contatti/':
        pagina['mainEntity'] = persona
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
    """Il Magazzino ha la sua famiglia (Bricolage Grotesque, magazzino.css); il resto del sito Archivo."""
    if route.startswith('/magazzino'):
        return f'<link rel="preload" href="{a}magazzino/font/bricolage.woff2" as="font" type="font/woff2" crossorigin>'
    return f'<link rel="preload" href="{a}nero/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>'


BOOT = """<script>/(^|[#&])(access_token|error_description)=/.test(location.hash.slice(1))&&!/^[/](en[/])?magazzino[/]/.test(location.pathname)&&location.replace('/magazzino/'+location.hash)</script>"""

# il laghetto si vede dal primo istante: l'ora di Sassuolo sceglie la foto d'attesa (carta.css); arrivando da
# un'altra pagina c'è la sua ultima immagine (sfondo.js). Le soglie sono quelle di giorno.js.
LAGO_SUBITO = """<script>(()=>{const r=document.documentElement;try{const q=/^(\\d{1,2})[:.]?(\\d{2})?$/.exec(new URLSearchParams(location.search).get('ora')||'');let o;if(q)o=+q[1]+(+q[2]||0)/60;else{const p=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),n=t=>+p.find(x=>x.type===t).value;o=n('hour')+n('minute')/60}r.dataset.momento=o<6.25||o>=19.5?'notte':o<8?'alba':o<17.5?'giorno':'tramonto';const s=JSON.parse(sessionStorage.getItem('oakvx-lago')||'null');if(s&&s.foto&&Date.now()-s.t<45000&&!r.classList.contains('calm'))r.style.setProperty('--lago-attesa','url("'+s.foto+'")')}catch{}})();</script>"""
# Finché l'acqua non è pronta in home c'è una pagina bianca col nome, che poi si apre sul laghetto: anche ricaricando, mai
# una foto finta. Alla prima visita (quasi 2 MB da scaricare) dice subito che il laghetto sta arrivando e resta almeno un
# secondo e mezzo; dopo, il laghetto è già nel browser (oakvx-lago-visto, scritto da sfondo.js) e la scritta esce solo se tarda.
# Arrivando da un'altra pagina non serve: c'è l'ultima immagine di quella. Nelle altre pagine c'è un biglietto, solo la
# prima volta. Un tocco o lo scorrimento la saltano, e dopo dieci secondi si apre comunque. ?prima rifà la prima visita.
LAGO_AVVISO = """<div class="lago-avviso" data-lago-avviso role="status" hidden><p data-i18n="lago.wait">Tieniti pronto, sta arrivando il laghetto</p></div>
<script>(()=>{const a=document.querySelector('[data-lago-avviso]');let v=null;try{v=localStorage.getItem('oakvx-lago-visto')}catch{}const casa=document.body.dataset.pagina==='index',torna=v&&!/[?&]prima\\b/.test(location.search);if(/bot|crawl|spider|slurp|lighthouse/i.test(navigator.userAgent)||(torna&&!casa)||document.documentElement.style.getPropertyValue('--lago-attesa')){a.remove();return}a.classList.toggle('torna',!!torna);a.hidden=false;const via=()=>{a.classList.add('via');setTimeout(()=>a.remove(),1200)};const t0=performance.now();a.addEventListener('oakvx:via',()=>setTimeout(via,Math.max(0,(torna?600:1600)-performance.now()+t0)),{once:true});for(const t of ['pointerdown','wheel','touchmove','keydown'])addEventListener(t,via,{once:true,passive:true});setTimeout(()=>{if(!document.querySelector('.lago--pronto'))document.documentElement.classList.add('lago-fermo');via()},10000)})();</script>
"""
PREPAINT = """<script>(()=>{const r=document.documentElement;r.classList.add('js');let lang=null,paused=false;const bot=/bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);try{lang=localStorage.getItem('lang');paused=localStorage.getItem('motion')==='paused'}catch{}const q=new URLSearchParams(location.search).get('lang');if(q==='it'||q==='en'){lang=q;try{localStorage.setItem('lang',q)}catch{}}if(!lang&&!bot&&(navigator.language||'').toLowerCase().startsWith('en'))lang='en';if(lang==='en'&&r.dataset.staticLang!=='en'&&r.dataset.langEnUrl&&!bot){location.replace(r.dataset.langEnUrl+location.hash);return}const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduce||paused)r.classList.add('calm');if(paused)r.classList.add('paused');try{const e=Date.now()-Number(sessionStorage.getItem('nero-sparo'));if(!reduce&&!paused&&e>=0&&e<3000)r.classList.add('sparo-arrivo')}catch{}})();</script>"""


def aggiorna_persona(tag: str) -> str:
    """Sostituisce il nodo Person di un JSON-LD esistente con PERSON."""
    corpo = re.search(r'>(.*)</script>', tag, re.S).group(1)
    dati = json.loads(corpo)
    graph = dati.get('@graph', [])
    if not any(nodo.get('@type') == 'Person' for nodo in graph):
        return tag
    dati['@graph'] = [PERSON if nodo.get('@type') == 'Person' else nodo for nodo in graph]
    return json_ld(dati['@graph'])


def seo_block(old: str) -> str:
    head = old.split('</head>')[0]
    items = []
    for m in re.finditer(r'<title>.*?</title>|<meta\b[^>]*>|<link\b[^>]*>|<script type="application/(?:ld\+)?json"[^>]*>.*?</script>', head, re.S):
        tag = m.group(0)
        low = tag.lower()
        if low.startswith('<meta'):
            if 'charset' in low or 'name="viewport"' in low or 'color-scheme' in low or 'theme-color' in low:
                continue
        if low.startswith('<link'):
            rel = re.search(r'rel="([^"]+)"', low)
            if not rel or rel.group(1) not in ('canonical', 'alternate'):
                continue
        if low.startswith('<script type="application/ld+json"'):
            tag = aggiorna_persona(tag)
        items.append(tag)
    return '\n'.join(items)


def commit_sito():
    run = lambda *a: subprocess.run(['git', *a], cwd=SITE, capture_output=True, text=True, check=True).stdout.strip()
    date = run('log', '--format=%ad', '--date=short').split('\n')
    giorni = Counter(date)
    ultimo = run('log', '-1', '--format=%s')
    mesi = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']
    it = lambda d: f"{int(d[8:])} {mesi[int(d[5:7]) - 1]} {d[:4]}"
    primo = min(giorni)
    record = max(giorni.items(), key=lambda kv: kv[1])
    dati = {'totale': len(date), 'giorni': dict(sorted(giorni.items())), 'ultimo': ultimo}
    # gli ultimi commit scritti a mano: niente merge e niente aggiornamenti automatici dei contatori
    esc = lambda t: t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')
    righe = run('log', '--no-merges', '--perl-regexp', '--author=^(?!github-actions)', '-5',
                '--format=%H%x09%ad%x09%s', '--date=short')
    ultimi = []
    for riga in filter(None, righe.split('\n')):
        sha, quando, testo = riga.split('\t', 2)
        ultimi.append(f'<li><a class="prism-log__voce" href="https://github.com/oakvx/oakvx.github.io/commit/{sha}" target="_blank" rel="noopener noreferrer">'
                      f'<code class="prism-log__sha">{sha[:7]}</code><span class="prism-log__testo">{esc(testo)}</span><time class="prism-log__data" datetime="{quando}">{quando}</time></a></li>')
    return {
        '%COMMIT_ULTIMI%': ('\n' + ' ' * 16).join(ultimi),
        '%COMMIT_TOTALE%': str(len(date)), '%COMMIT_PRIMO%': it(primo), '%COMMIT_GIORNI%': str(len(giorni)),
        '%COMMIT_RECORD%': f"{record[1]} · {it(record[0])}", '%COMMIT_ULTIMO%': ultimo.replace('&', '&amp;').replace('<', '&lt;'),
        '%COMMIT_JSON%': json.dumps(dati, ensure_ascii=False).replace('</', '<\\/'),
    }


def main():
    commit = commit_sito()
    testata = (HERE / 'testata.html').read_text(encoding='utf-8')
    tecnologie = (HERE / 'tecnologie.html').read_text(encoding='utf-8')
    tecnologie_sito = (HERE / 'tecnologie-sito.html').read_text(encoding='utf-8')
    colophon = (HERE / 'colophon.html').read_text(encoding='utf-8')
    for file, body, R, route, num, tkey, titolo, campo, extra in PAGES:
        target = SITE / file
        target.parent.mkdir(parents=True, exist_ok=True)
        old = target.read_text(encoding='utf-8') if target.exists() and route not in SEO_NUOVE else ''
        en = re.search(r'<html[^>]*data-lang-en-url="([^"]+)"', old)
        en_url = en.group(1) if en else '/en' + route
        a = R + 'assets/'
        if file.startswith('assets/'):
            a = ''
        scripts = [f'<script src="{a}nero/calcoli.js" defer></script>', f'<script src="{a}nero/cursori-calcoli.js" defer></script>', f'<script src="{a}nero/matita.js" defer></script>', f'<script src="{a}nero/carta.js" defer></script>', f'<script src="{a}nero/scia.js" defer></script>', f'<script src="{a}nero/menu-destro.js" defer></script>', f'<script src="{a}nero/proiettile.js" defer></script>', f'<script src="{a}nero/gelatina.js" defer></script>', f'<script src="{a}nero/nero.js" defer></script>']
        if campo:
            scripts.append(f'<script src="{a}nero/campo.js" defer></script>')
        for x in extra.split():
            if x.startswith('module:'):
                scripts.append(f'<script type="module" src="{a}{x[7:]}"></script>')
            elif x.startswith('prima:'):
                # prima di nero.js: init() parte appena il documento e interattivo
                scripts.insert(len(scripts) - 1 - (1 if campo else 0), f'<script src="{a}{x[6:]}" defer></script>')
            elif x.endswith('.css'):
                scripts.insert(0, f'<link rel="stylesheet" href="{a}{x}">')
            else:
                scripts.append(f'<script src="{a}{x}" defer></script>')
        # cursori condivisi: ultimo modulo, dopo gli extra; non nelle pagine dei giochi (il modulo ci esce comunque)
        if not re.match(r'^/magazzino/[^/]+/', route):
            scripts.append(f'<script type="module" src="{a}nero/cursori.js"></script>')
            # il laghetto di sfondo: ovunque tranne ai tavoli dei giochi, che hanno già il loro panno,
            # e nel Magazzino, dove le maioliche lo coprirebbero tutto. La home lo importa dopo il primo disegno.
            if route not in ('/', '/magazzino/'):
                scripts.append(f'<script type="module" src="{a}lago/sfondo.js"></script>')
        ha_lago = not route.startswith('/magazzino/')
        classe_lago = (' class="con-lago casa"' if route == '/' else ' class="con-lago"') if ha_lago else ''
        lago_subito = '\n' + LAGO_SUBITO if ha_lago else ''
        head = f"""<!doctype html>
<html lang="it"{classe_lago} data-lang-en-url="{en_url}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script type="importmap">{{"imports":{{"three":"/gioco/vendor/three/three.module.min.js"}}}}</script>
{BOOT}
{PREPAINT}{lago_subito}
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#050505">
<link rel="icon" href="{a}favicon.svg" type="image/svg+xml">
<link rel="icon" href="{a}favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="{a}apple-touch-icon.png">
{font_preload(a, route)}
<link rel="stylesheet" href="{a}nero/nero.css">
<link rel="stylesheet" href="{a}nero/carta.css">
{chr(10).join(scripts)}
{seo_nuova(route) if route in SEO_NUOVE else seo_block(old)}
</head>
"""
        part = lambda s: (s.replace('%R%', R).replace('%ROUTE%', route).replace('%N%', num)
                          .replace('%TKEY%', tkey).replace('%TITOLO%', titolo)
                          .replace('%TECNOLOGIE_SITO%', tecnologie_sito).replace('%TECNOLOGIE%', tecnologie))
        content = (HERE / 'corpi' / f'{body}.html').read_text(encoding='utf-8')
        for k, v in commit.items():
            content = content.replace(k, v)
        if file.startswith('assets/'):
            content = content  # i link dei crediti sono già relativi a /assets/
        html = head + f'<body data-pagina="{body}">\n' + (LAGO_AVVISO if ha_lago else '') + part(testata) + '\n' + part(content) + '\n' + part(colophon) + \
            '\n</body>\n</html>\n'
        target.write_text(html, encoding='utf-8', newline='\n')
        print('wrote', file)


if __name__ == '__main__':
    main()
