// Genera le immagini social 1200x630 (assets/social-<chiave>-<lingua>.jpg, .png per i giochi) con Playwright.
// Uso: PLAYWRIGHT_PATH=$(npm root -g)/playwright node scripts/genera_social.mjs [chiave …]
// La copertina del Magazzino (social-magazzino) è una schermata della pagina e non passa da qui.
// Con un Chromium già sul disco: CHROMIUM=<percorso di chrome> (come per scripts/cv/genera_cv.cjs)
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const SITO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = p => pathToFileURL(path.join(SITO, p)).href;
const FIRMA = { it: 'Gabriele Lucia, detto oakvx', en: 'Gabriele Lucia, a.k.a. oakvx' };

/* Le pagine sul laghetto: [immagine, pagina, scena, quanto si scurisce, riga sotto it, riga sotto en]. Titolo e lettere sono
   quelli veri della pagina (l'h1), la foto è quella ferma della sua scena: cambiando la pagina basta rilanciare. */
const F = 'assets/sito/foto/';
const LAGO = [
    ['home', '', 'adesso-giorno', .2, 'Gabriele Lucia, software engineer', 'Gabriele Lucia, software engineer'],
    ['yag', 'projects/yag/', 'yag', .42, 'Un gateway AI in C17. Una chiave sola davanti a tanti modelli.', 'An AI gateway in C17. One key in front of many models.'],
    ['synk', 'projects/synk/', 'synk', .2, 'Prenotazioni via WhatsApp per saloni.', 'WhatsApp bookings for hair salons.'],
    ['piko', 'projects/piko/', 'piko', .42, 'Un agente AI che usa il PC al posto tuo. Ma prima chiede.', 'An AI agent that uses the PC for you. But it asks first.'],
    ['brat-animator', 'projects/brat-animator/', 'brat', .45, 'Dal testo di una canzone al lyric video, nel browser.', 'From the lyrics of a song to a lyric video, in the browser.'],
    ['beautify', 'projects/beautify/', 'beautify', .4, 'Più saloni, un gestionale solo.', 'Many salons, one system.'],
    ['autoofficina', 'projects/autoofficina/', 'spinotto', .45, 'Il negozio è finto, il sito no.', 'The shop is fake, the site isn’t.'],
    ['middleman', 'projects/middleman/', 'middle', .4, 'Un laboratorio di ricerca sulla PS4.', 'A PS4 research lab.'],
    ['about', 'chi-sono/', 'chi', .2, 'Gabriele Lucia, detto oakvx', 'Gabriele Lucia, a.k.a. oakvx'],
    ['fuori-orario', 'fuori-orario/', 'fuori', .15, 'Quello che faccio quando nessuno guarda.', 'What I do when nobody’s looking.'],
    ['lavori', 'lavori/', 'lavori', .42, 'Tutti i lavori', 'All work'],
    ['sicurezza', 'sicurezza/', 'adesso-notte', .3, 'Sicurezza', 'Security'],
    ['stile', 'stile/', 'adesso-tramonto', .4, 'La guida grafica del sito', 'The design guide of the site'],
    ['privacy', 'privacy/', 'adesso-alba', .45, 'Niente cookie, niente statistiche', 'No cookies, no analytics'],
    ['crediti', 'crediti/', 'adesso-giorno', .45, 'Licenze e provenienza dei materiali', 'Licences and origin of the materials'],
    ['com-era', 'com-era/', 'adesso-tramonto', .45, 'Com’era', 'As it was'],
];
const laghetto = ([, , scena, velo, ...sotto], pagina, i) => {
    const h1 = pagina.match(/<h1[^>]*>([^]*?)<\/h1>/)[1], parola = /<svg/.test(h1);
    return `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:A;src:url(${url('assets/archivo.woff2')});font-weight:100 900;font-stretch:62% 125%}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;position:relative;overflow:hidden;color:#F4F0E6;font-family:A;background:url(${url(F + scena + '.webp')}) center/cover}
body::before{content:"";position:absolute;inset:0;background:linear-gradient(rgb(4 14 18/${velo}),rgb(4 14 18/${velo}) 40%,rgb(4 14 18/${Math.min(.82, velo + .36)}))}
div{position:absolute;left:56px;right:56px;bottom:48px;text-shadow:0 0 28px rgb(4 14 18/.6)}
h1{font:900 236px/.96 A;font-stretch:118%;letter-spacing:-.045em;text-wrap:balance}
em{font-style:normal;color:#F7A1C2}
svg{display:block;width:100%;overflow:visible;filter:drop-shadow(0 6px 22px rgb(4 14 18/.5))} path{fill:#F4F0E6} .punto{fill:#EE6B9B}
p{margin-top:${parola ? 34 : 26}px;font-weight:600;font-size:32px;line-height:1.25}
b{position:absolute;left:56px;top:46px;font-weight:700;font-size:24px;text-shadow:0 0 20px rgb(4 14 18/.7)} b+b{left:auto;right:56px}
</style><b>Gabriele Lucia</b><b>oakvx.github.io</b><div><h1>${h1}</h1><p>${sotto[i]}</p></div>`;
};

// i giochi del Magazzino. chiave: [etichetta it, etichetta en, titolo it, titolo en, sotto it, sotto en] (<em> = cremisi corsivo)
const PAGINE = {
    blackjack: ['(M.1) MAGAZZINO', '(M.1) WAREHOUSE', 'Black<em>jack.</em>', 'Black<em>jack.</em>', 'Contro il banco, con gettoni finti', 'Against the dealer, with fake chips'],
    briscola: ['(M.2) MAGAZZINO', '(M.2) WAREHOUSE', 'Bris<em>cola.</em>', 'Bris<em>cola.</em>', 'Carte siciliane, uno contro uno', 'Sicilian cards, one on one'],
    scopa: ['(M.3) MAGAZZINO', '(M.3) WAREHOUSE', 'Sco<em>pa.</em>', 'Sco<em>pa.</em>', 'Settebello, primiera, fino a 11', 'Settebello, primiera, first to 11'],
    'scala-40': ['(M.4) MAGAZZINO', '(M.4) WAREHOUSE', 'Scala <em>40.</em>', 'Scala <em>40.</em>', 'Due mazzi, quattro jolly', 'Two decks, four jokers'],
    'wrapped': ['(M.10) MAGAZZINO', '(M.10) WAREHOUSE', 'Wrap<em>ped.</em>', 'Wrap<em>ped.</em>', 'Il tuo anno in musica, dallo zip di Spotify', 'Your year in music, from your Spotify zip'],
    'texas-holdem': ['(M.9) MAGAZZINO', '(M.9) WAREHOUSE', 'Texas <em>hold’em.</em>', 'Texas <em>hold’em.</em>', 'Tre bot che bluffano male', 'Three bots who bluff badly'],
    'roulette': ['(M.8) MAGAZZINO', '(M.8) WAREHOUSE', 'Rou<em>lette.</em>', 'Rou<em>lette.</em>', 'Uno zero solo, gettoni finti', 'Single zero, fake chips'],
    'sudoku': ['(M.7) MAGAZZINO', '(M.7) WAREHOUSE', 'Su<em>doku.</em>', 'Su<em>doku.</em>', 'Una soluzione sola, la matita c’è', 'One solution, pencil included'],
    'campo-minato': ['(M.6) MAGAZZINO', '(M.6) WAREHOUSE', 'Campo <em>minato.</em>', 'Mine<em>sweeper.</em>', 'Tre livelli, il primo tocco è gratis', 'Three levels, the first tap is free'],
    'solitario': ['(M.5) MAGAZZINO', '(M.5) WAREHOUSE', 'Soli<em>tario.</em>', 'Soli<em>taire.</em>', 'Klondike, sette colonne, con calma', 'Klondike, seven columns, no rush'],
};

const html = (etichetta, titolo, sotto) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:S;src:url(${url('assets/nero/fonts/fraunces.woff2')});font-weight:100 900}
@font-face{font-family:S;src:url(${url('assets/nero/fonts/fraunces-italic.woff2')});font-style:italic;font-weight:100 900}
@font-face{font-family:A;src:url(${url('assets/nero/fonts/archivo.woff2')});font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:M;src:url(${url('assets/cascadia-code.woff2')});font-weight:200 700}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#050505;color:#E8E6E1;position:relative;overflow:hidden}
.m{text-transform:uppercase;position:absolute;font:400 16px M;letter-spacing:.08em;color:rgb(232 230 225/.55)}
.dot{position:absolute;right:64px;top:119px;width:14px;height:14px;border-radius:50%;background:#C81035}
h1{position:absolute;left:60px;right:64px;bottom:150px;font:400 108px/.95 S;letter-spacing:-.035em;font-variation-settings:"opsz" 36}
h1.l{font-size:84px}
em{font-style:italic;color:#C81035}
.r{position:absolute;left:64px;right:64px;top:520px;border-top:1px solid rgb(232 230 225/.14)}
.s{position:absolute;left:64px;top:540px;font:400 26px A;color:rgb(232 230 225/.75)}
</style>
<p class="m" style="left:64px;top:58px">${etichetta}</p><p class="m" style="right:64px;top:58px">OAKVX.GITHUB.IO</p><i class="dot"></i>
<h1 class="${titolo.length > 40 ? 'l' : ''}">${titolo}</h1><div class="r"></div><p class="s">${sotto}</p><p class="m" style="right:64px;top:550px;font-size:15px">2026</p>`;

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const solo = process.argv.slice(2);   // senza nomi si rifanno tutte
const immagini = [...LAGO.map(v => [v[0], (i, l) => laghetto(v, fs.readFileSync(path.join(SITO, l === 'en' ? 'en' : '', v[1], 'index.html'), 'utf8'), i)]),
    ...Object.entries(PAGINE).map(([chiave, v]) => [chiave, (i, l) => html(v[i], v[2 + i], v[4] ? v[4 + i] : FIRMA[l])])].filter(([chiave]) => !solo.length || solo.includes(chiave));
for (const [chiave, scrivi] of immagini) {
    for (const [i, lingua] of ['it', 'en'].entries()) {
        const tmp = path.join(os.tmpdir(), `social-${chiave}-${lingua}.html`);
        fs.writeFileSync(tmp, scrivi(i, lingua));
        await page.goto(pathToFileURL(tmp).href);
        await page.evaluate(() => document.fonts.ready);
        // sul laghetto il titolo è grande quanto ci sta, senza uscire e senza coprire la riga in alto
        await page.evaluate(() => {
            const h = document.querySelector('div > h1');
            if (h && !h.querySelector('svg')) for (let px = 236; px > 40 && (h.scrollWidth > 1088 || h.offsetHeight > 390); px -= 4) h.style.fontSize = px + 'px';
        });
        // le foto dell'acqua in PNG peserebbero otto volte tanto
        const foto = LAGO.some(v => v[0] === chiave);
        await page.screenshot({ path: path.join(SITO, `assets/social-${chiave}-${lingua}.${foto ? 'jpg' : 'png'}`), ...(foto && { type: 'jpeg', quality: 84 }) });
    }
}
await browser.close();
console.log('ok', immagini.length * 2, 'immagini');
