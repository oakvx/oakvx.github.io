// I conti dell'archivio, dei tre casi minori e delle pagine a fondo sito.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { accavallati, corsiaLibera, ESEMPI, forbici, giornata } from '../../assets/sito/pagine/beautify.js';
import { CORSA, NODI, percorso, posizione, riga } from '../../assets/sito/pagine/middle.js';
import { tappaA } from '../../assets/sito/pagine/spinotto.js';
import { acquaDi, posto } from '../../assets/sito/pagine/lavori.js';
import { leggi as vedo } from '../../assets/sito/pagine/privacy.js';
import { APERTO, arco, avanzamento } from '../../assets/sito/pagine/sicurezza.js';
import { adattata, limita, raggio } from '../../assets/sito/pagine/comera.js';
import { bersaglio, stretch, tinta } from '../../assets/sito/pagine/stile.js';
import { voci } from '../../assets/sito/memoria.js';
import { quote } from '../../assets/sito/linguaggi.js';
import { metaPiccola, piuVicina } from '../../assets/sito/scene.js';

const leggi = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const quasi = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

/* ------------------------------------------------------------------ Beautify */
const di = (persone, durata, presi = ESEMPI.filter(e => e.corsia < persone)) => giornata(presi, persone, durata);
test('beautify: un orario ogni mezz’ora, mattina e pomeriggio, la pausa non c’è', () => {
    const g = di(1, 30, []);
    assert.deepEqual([g[0].da, g[6].da, g[7].da, g.at(-1).da, g.length], [540, 720, 840, 1110, 17]);
    assert.ok(g.every(o => o.stato === 'libero'));
});
test('beautify: conta le persone, non gli appuntamenti', () => {
    const uno = [{ corsia: 0, da: 600, durata: 60 }];
    const alle10 = (p, presi) => giornata(presi, p, 60).find(o => o.da === 600).stato;
    assert.equal(alle10(1, uno), 'pieno');
    assert.equal(alle10(2, uno), 'libero');
    assert.equal(alle10(2, [...uno, { corsia: 1, da: 630, durata: 30 }]), 'pieno');
});
test('beautify: chi finirebbe dopo la chiusura non ci sta, chi si tocca appena sì', () => {
    const g = di(1, 90, []);
    assert.equal(g.find(o => o.da === 660).stato, 'libero');    // 11:00 → 12:30
    assert.equal(g.find(o => o.da === 690).stato, 'corto');
    assert.equal(accavallati([{ da: 540, durata: 60 }], 600, 30), 0);
});
test('beautify: ogni orario dato per libero ha davvero una corsia, e gli esempi non si accavallano', () => {
    for (const persone of [1, 2, 3]) for (const durata of [30, 60, 90]) {
        const presi = ESEMPI.filter(e => e.corsia < persone);
        for (const o of giornata(presi, persone, durata).filter(o => o.stato === 'libero')) assert.ok(corsiaLibera(presi, persone, o.da, durata) >= 0, `${persone} ${durata} ${o.da}`);
    }
    for (const e of ESEMPI) assert.equal(accavallati(ESEMPI.filter(x => x.corsia === e.corsia), e.da, e.durata), 1);
});
test('beautify: le forbici vanno solo avanti e staccano un pezzo per taglio', () => {
    let prima = forbici(0, 17);
    assert.deepEqual([prima.dove, prima.staccati], [0, 0]);
    for (let u = 0; u <= 1; u += 0.001) {
        const f = forbici(u, 17);
        assert.ok(f.dove >= prima.dove - 1e-9 && f.staccati >= prima.staccati && f.apre >= 0 && f.apre <= 1);
        prima = f;
    }
    assert.equal(forbici(1, 17).staccati, 17);
});

/* ------------------------------------------------------------------ middleManPS4 */
test('middle: le buste vanno, tornano e passano tutte dal centro', () => {
    assert.deepEqual([percorso(0), percorso(1)], [[0, 1, 2], [2, 1, 0]]);
    for (let i = 0; i < 6; i++) {
        quasi(posizione(i, 0).x, NODI[percorso(i)[0]]); quasi(posizione(i, CORSA / 2).x, NODI[1]); quasi(posizione(i, CORSA).x, NODI[percorso(i)[2]]);
        for (let t = 0; t < CORSA; t += 0.05) { const { x, alfa } = posizione(i, t); assert.ok(x >= NODI[0] && x <= NODI[2] && alfa >= 0 && alfa <= 1); }
    }
    assert.ok(!posizione(0, CORSA * 0.4).guardata && posizione(0, CORSA * 0.6).guardata);
});
test('middle: nel registro solo indirizzi di esempio, e quello rifiutato lo dice', () => {
    for (let i = 0; i < 12; i++) assert.match(riga(i, 'rifiutato'), /^(example\.(net|org|com)|localhost):443 {2}(ok|rifiutato) {2}\d+ B$/);
    assert.match(riga(2, 'refused'), /localhost.*refused {2}0 B/);
});

/* ------------------------------------------------------------------ Spinotto Felice e archivio */
test('spinotto: la tappa è l’ultima già passata', () => {
    const t = [0.1, 0.4, 0.8];
    assert.deepEqual([0, 0.1, 0.39, 0.4, 1].map(p => tappaA(p, t)), [-1, 0, 1, 1, 2]);
});
test('archivio: l’anteprima sta accanto al puntatore e non esce mai dallo schermo', () => {
    for (let x = 0; x <= 1000; x += 50) for (let y = 0; y <= 800; y += 50) {
        const [a, b] = posto(x, y, 300, 200, 1000, 800);
        assert.ok(a >= 16 && a + 300 <= 984 && b >= 16 && b + 200 <= 784, `${x} ${y}`);
        assert.ok(a > x || a + 300 < x, `non copre il puntatore a ${x}`);
    }
    assert.deepEqual(posto(50, 50, 2000, 2000, 1000, 800), [16, 16]);
});
test('archivio: ogni progetto ha la sua acqua e la sua schermata', () => {
    for (const cartella of ['', 'en/']) {
        const h = leggi(cartella + 'lavori/index.html'), casi = [...h.matchAll(/data-porta="(\w+)"/g)].map(m => m[1]).filter(x => x !== 'chi');
        assert.deepEqual([...new Set(casi)], ['synk', 'yag', 'piko', 'brat', 'middle', 'beautify', 'spinotto']);
        for (const id of new Set(casi)) {
            const a = acquaDi(id, 700);
            assert.ok(Math.abs(a.m - 700) <= 720 && a.velo > 0.3, id);
            assert.ok(fs.existsSync(new URL(`../../assets/sito/schermi/mini/${id}.webp`, import.meta.url)), id);
        }
    }
});
test('acqua: l’ora più vicina non fa girare il sole a vuoto', () => {
    assert.equal(piuVicina(10, 1430), 1450); assert.equal(piuVicina(1430, 10), -10); assert.equal(piuVicina(600, 700), 600);
    for (let m = 0; m < 1440; m += 37) for (let a = -2000; a < 3000; a += 113) { const v = piuVicina(m, a); assert.ok(Math.abs(v - a) <= 720 && (((v - m) % 1440) + 1440) % 1440 < 1e-9); }
    assert.deepEqual(metaPiccola({ v: [0, 0, 0.8], velo: 0.4 }, 0), { v: [0, 0, 0.8], velo: 0.4 });
});

/* ------------------------------------------------------------------ Sicurezza */
test('lucchetto: aperto prima dell’elenco, chiuso alla fine, senza ripensamenti', () => {
    assert.deepEqual([-1, 0, 1, 2].map(arco), [APERTO, APERTO, 0, 0]);
    quasi(arco(0.5), APERTO / 2);
    for (let p = 0.02; p < 1; p += 0.02) assert.ok(arco(p) < arco(p - 0.02));
    assert.equal(avanzamento([900, 1300, 1700], 400), 0);
    assert.equal(avanzamento([400, 800, 1200], 800), 0.5);
    assert.equal(avanzamento([-800, -400, 0], 400), 1);
    assert.equal(avanzamento([], 400), 0);
});
test('memoria: somma le chiavi uguali, scrive il peso e non manda niente fuori', () => {
    assert.deepEqual(voci([['lang', 6], ['oakvx-api-a', 1000], ['oakvx-api-b', 1048]]), [{ nome: 'La lingua scelta', peso: '6 B' }, { nome: 'Copie di dati pubblici: GitHub e meteo', peso: '2 KB' }]);
    assert.equal(voci([['boh', 1]], true)[0].nome, 'Warehouse games and preferences');
    for (const f of ['memoria.js', 'pagine/sicurezza.js', 'pagine/privacy.js']) assert.doesNotMatch(leggi('assets/sito/' + f), /fetch\(|sendBeacon|XMLHttp|setItem/, f);
});
test('sw.js tiene solo il laghetto e Three.js, mai pagine o script del sito', () => {
    const re = new RegExp(leggi('sw.js').match(/NOSTRE = \/(.+)\/;/)[1]);
    for (const si of ['/assets/lago/papera.bin', '/gioco/vendor/three/three.module.min.js']) assert.ok(re.test(si), si);
    for (const no of ['/', '/index.html', '/assets/lago/lago.js', '/assets/sito/avvio.js', '/assets/magazzino/conto.js']) assert.ok(!re.test(no), no);
});

/* ------------------------------------------------------------------ Privacy */
test('privacy: quello che il browser dice, e «?» quando non lo dice', () => {
    const v = vedo({ nav: { language: 'it-IT', hardwareConcurrency: 8 }, schermo: { width: 1440, height: 900 }, fuso: 'Europe/Rome', ora: new Date('2026-12-05T10:30:00'), scuro: true });
    assert.deepEqual(v, { lingua: 'it-IT', fuso: 'Europe/Rome', schermo: '1440 × 900', ora: '10:30', schema: 'scuro', core: '8' });
    assert.ok(Object.values(vedo()).every(x => x === '?'));
    assert.equal(vedo({ scuro: false }).schema, 'chiaro');
    assert.equal(vedo({ ora: new Date('boh') }).ora, '?');
});
test('privacy: dice dei cursori, dei servizi e di quello che resta, nelle due lingue', () => {
    for (const f of ['privacy/index.html', 'en/privacy/index.html']) {
        const h = leggi(f);
        for (const id of ['cursori', 'vedo']) assert.ok(h.includes(`id="${id}"`), `${f} #${id}`);
        for (const s of ['api.github.com', 'api.open-meteo.com', 'api.listenbrainz.org', 'coverartarchive.org', 'Supabase', 'Apple', 'Spotify']) assert.ok(h.includes(s), `${f}: ${s}`);
        assert.match(h, /data-cursori/);
    }
});

/* ------------------------------------------------------------------ Com'era, Stile, linguaggi */
test('com’era: un foglio piccolo sta al centro, uno grande non scappa', () => {
    assert.equal(limita(-300, 200, 1000), 400);
    assert.equal(limita(500, 2000, 1000), 60); assert.equal(limita(-5000, 2000, 1000), -1060); assert.equal(limita(-300, 2000, 1000), -300);
    quasi(raggio(false, 100), 100); quasi(raggio(true, 100), 140);
    const s = adattata(1440, 900, 1000, 600);
    assert.ok(1440 * s <= 1000 && 900 * s <= 600);
    assert.ok(adattata(1440, 6000, 1000, 600) * 6000 > 600, 'una tavola lunga si adatta in larghezza');
});
test('com’era: le tavole esistono e hanno la descrizione', () => {
    for (const f of ['com-era/index.html', 'en/com-era/index.html']) {
        const img = [...leggi(f).matchAll(/src="(\/assets\/com-era\/[^"]+)"/g)].map(m => m[1]);
        assert.ok(new Set(img).size >= 1);
        for (const i of img) assert.ok(fs.existsSync(new URL('../..' + i, import.meta.url)), i);
        for (const n of ['apertura-2026-11', 'home-2026-11', 'apertura-2026-12']) assert.ok(leggi(f).includes(n), n);
    }
});
test('stile: il carattere si allarga col puntatore, le tre «Aa» non insieme', () => {
    assert.deepEqual([0, 500, 1000, -50, 5000].map(x => stretch(x, 1000, 62, 125)), [62, 93.5, 125, 62, 125]);
    assert.equal(stretch(10, 0, 62, 125), 62);
    const b = i => bersaglio(500, 1000, 62, 125, i);
    assert.ok(b(1) < b(0) && b(0) < b(2));
});
test('stile: ogni colore dà una tinta abbastanza scura da leggerci sopra in bianco', () => {
    const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const h = leggi('stile/index.html').match(/data-tinte[^]*?<\/ul>/)[0], colori = [...h.matchAll(/#[0-9A-F]{6}/g)].map(m => m[0]);
    assert.equal(new Set(colori).size, 7);
    for (const c of new Set(colori)) assert.ok(1.05 / (lum(tinta(c)) + 0.05) >= 10, `${c} → ${tinta(c)}`);
});
test('stile: sedici attrezzi, ognuno col suo logo vero e a cosa serve', () => {
    const h = leggi('stile/index.html'), chiavi = [...h.matchAll(/data-i18n="sti\.t\.([\w-]+)"/g)].map(m => m[1]);
    assert.equal(new Set(chiavi).size, 16);
});
test('linguaggi: i primi cinque di GitHub, con la virgola in italiano', () => {
    const q = quote({ C: 10, Python: 900, Shell: 25, Java: 15, HTML: 40, CSS: 10 });
    assert.deepEqual(q.map(x => x.nome), ['Python', 'HTML', 'Shell', 'Java', 'C']);
    assert.equal(q[0].scritta, '90%'); assert.equal(q[1].scritta, '4,0%'); assert.equal(quote({ C: 4, PHP: 96 }, 'en')[1].scritta, '4.0%');
    assert.deepEqual(quote({}), []);
});

/* ------------------------------------------------------------------ 404, crediti, messaggio, rimandi */
test('404: gli indirizzi partono dalla radice, a qualsiasi profondità la si incontri', () => {
    for (const f of ['404.html', 'en/404.html']) {
        const h = leggi(f);
        for (const [, v] of h.matchAll(/(?:src|href)="([^"]+)"/g)) assert.match(v, /^(\/|#|https:|mailto:)/, `${f}: ${v}`);
        assert.match(h, /class="q-404"/);
    }
    assert.match(leggi('404.html'), /Qui non c’è niente\./);
});
test('crediti: i titoli di coda sono un ornamento, scorrono una volta e da fermi non si muovono', () => {
    const h = leggi('crediti/index.html'), css = leggi('assets/sito/altre.css');
    assert.match(h, /class="k-coda"[^>]*aria-hidden="true"/);
    assert.match(css, /\.js \.k-coda div \{ animation: k-titoli 17s linear/); assert.match(css, /\.calm \.k-coda div \{ animation: none/);
    for (const licenza of ['Archivo-OFL.txt', 'CascadiaCode-OFL.txt', 'ReenieBeanie-OFL.txt', 'PermanentMarker-Apache.txt', 'Fraunces-OFL.txt', 'Bricolage-OFL.txt', 'Caveat-OFL.txt', 'SpecialElite-Apache.txt']) {
        const [, dove] = h.match(new RegExp(`href="(/[^"]*${licenza})"`)) || [];
        assert.ok(dove && fs.existsSync(new URL('../..' + dove, import.meta.url)), licenza);
    }
});
test('il messaggio della Home parte come email anche senza JavaScript', () => {
    for (const f of ['index.html', 'en/index.html']) {
        const m = leggi(f).match(/<form class="biglietto"[^]*?<\/form>/)[0];
        assert.match(m, /action="mailto:[^"]+" method="get"/);
        assert.match(m, /name="subject"/); assert.match(m, /<label for="messaggio"/); assert.match(m, /<textarea id="messaggio" name="body"/);
    }
});
const RIMANDI = { metodo: '/chi-sono/#metodo', servizi: '/#lavori', contatti: '/#contatti', 'fuori-orario/classic': '/fuori-orario/' };
for (const [vecchia, nuova] of Object.entries(RIMANDI)) for (const lingua of ['', '/en']) {
    test(`${lingua}/${vecchia}/ porta a ${lingua}${nuova}, àncora compresa, e non è nella sitemap`, () => {
        const h = leggi(`${lingua.slice(1)}${lingua ? '/' : ''}${vecchia}/index.html`), [strada, ancora] = nuova.split('#');
        assert.ok(h.includes(`content="0;url=${lingua}${nuova}"`)); assert.ok(h.includes(`href="${lingua}${nuova}"`));
        const meta = leggi(`${lingua.slice(1)}${strada}index.html`.replace(/^\//, ''));
        if (ancora) assert.ok(meta.includes(`id="${ancora}"`), ancora);
        assert.doesNotMatch(leggi('sitemap.xml'), new RegExp(`${lingua}/${vecchia}/<`));
        // lo script tiene quello che c'era nell'indirizzo
        let andato; const qui = `https://oakvx.github.io${lingua}/${vecchia}/?ora=9:00`;
        new Function('location', h.match(/<script>([^]*?)<\/script>/)[1])({ href: qui, search: '?ora=9:00', hash: '', replace: u => { andato = u; } });
        assert.equal(String(andato), `https://oakvx.github.io${lingua}${strada}?ora=9:00${ancora ? '#' + ancora : ''}`);
    });
}
test('nessuna pagina manda ancora agli indirizzi vecchi', () => {
    const cerca = d => fs.readdirSync(new URL('../../' + d, import.meta.url), { recursive: true }).filter(f => /\.html$/.test(f) && !/node_modules/.test(f)).map(f => d + f);
    for (const f of ['index.html', ...['magazzino/', 'en/', 'projects/', 'chi-sono/', 'fuori-orario/', 'lavori/', 'stile/', 'sicurezza/', 'privacy/', 'crediti/', 'com-era/'].flatMap(cerca)]) {
        if (Object.keys(RIMANDI).some(v => f.replace(/^en\//, '') === `${v}/index.html`)) continue;
        assert.doesNotMatch(leggi(f), /href="[^"]*\/(metodo|servizi|contatti|fuori-orario\/classic)\/"/, f);
    }
});
