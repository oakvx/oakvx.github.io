import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { cursoriCalcoli } = await carica('assets/nero/cursori-calcoli.js');
const j = JSON.stringify;

test('normalizza: il centro è .5, .5', () => {
    assert.equal(j(cursoriCalcoli.normalizza(500, 400, 1000, 800)), j({ x: .5, y: .5 }));
});

test('normalizza: fuori dalla finestra si ferma a 0 e 1', () => {
    assert.equal(j(cursoriCalcoli.normalizza(-5, 900, 1000, 800)), j({ x: 0, y: 1 }));
});

test('normalizza: finestra senza misure non dà NaN', () => {
    assert.equal(j(cursoriCalcoli.normalizza(10, 10, 0, 0)), j({ x: 0, y: 0 }));
});

test('limita: le più recenti, in ordine', () => {
    assert.equal(j(cursoriCalcoli.limita({ a: { t: 1 }, b: { t: 3 }, c: { t: 2 } }, 2)), j(['b', 'c']));
});

test('limita: mappa vuota o max zero', () => {
    assert.equal(j(cursoriCalcoli.limita({}, 5)), j([]));
    assert.equal(j(cursoriCalcoli.limita({ a: { t: 1 } }, 0)), j([]));
});

import fs from 'node:fs';
const leggi = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const { menuDestro } = await carica('assets/nero/menu-destro.js');

test('menu col tasto destro: il comando cursori c\'è solo se richiesto, IT e EN', () => {
    assert.equal(menuDestro.voci('it', false).length, 5);
    assert.equal(menuDestro.voci('it', false, null).length, 5);
    assert.equal(menuDestro.voci('it', false, 'nascondi')[5].etichetta, 'Nascondi i cursori');
    assert.equal(menuDestro.voci('en', false, 'mostra')[5].etichetta, 'Show cursors');
});

test('il modulo non scrive sul database e usa il canale cursori', () => {
    const src = leggi('assets/nero/cursori.js');
    assert.match(src, /channel\(C\.nomeCanale\(percorso\)/);
    assert.doesNotMatch(src, /\.from\(|\.rpc\(|\.insert\(|\.upsert\(|\.track\(/);
});

test('ogni pagina carica calcoli e modulo, anche in en/ (percorsi assoluti o esistenti)', () => {
    for (const f of ['index.html', 'en/index.html', 'privacy/index.html', 'en/privacy/index.html', 'magazzino/index.html']) {
        const h = leggi(f);
        assert.match(h, /nero\/cursori-calcoli\.js" defer/, f);
        assert.match(h, /type="module" src="[^"]*nero\/cursori\.js"/, f);
        assert.match(h, /data-cursori-toggle/, f);
    }
    // le pagine dei giochi non scaricano il modulo (e 404 e contatti sì)
    assert.doesNotMatch(leggi('magazzino/scopa/index.html'), /nero\/cursori\.js/);
    assert.match(leggi('404.html'), /nero\/cursori\.js/);
    assert.ok(fs.existsSync(new URL('../../assets/vendor/supabase/supabase.js', import.meta.url)));
});

test('privacy: sezione cursori in IT e EN, e #vedo intatto', () => {
    assert.match(leggi('privacy/index.html'), /id="cursori"/);
    assert.match(leggi('en/privacy/index.html'), /id="cursori"/);
    assert.match(leggi('assets/nero/i18n-en.js'), /'pv\.cur2'/);
    assert.match(leggi('privacy/index.html'), /Questo riquadro non invia e non salva niente\./);
});

const C = cursoriCalcoli;
const bene = { k: 'abc123', x: .5, y: .5, p: '/privacy/' };

test('valida: messaggio buono passa', () => {
    assert.equal(j(C.valida(bene, '/privacy/')), j({ k: 'abc123', x: .5, y: .5, off: false }));
});

test('valida: __proto__, codici lunghi o con caratteri strani sono scartati', () => {
    for (const k of ['__proto__', 'ABC', 'a'.repeat(17), '', 'a-b', 5, null])
        assert.equal(C.valida({ ...bene, k }, '/privacy/'), null, String(k));
    assert.equal(Object.prototype.polluted, undefined);
});

test('valida: valori fuori da [0,1], non numeri, NaN', () => {
    for (const [x, y] of [[-.1, .5], [1.1, .5], [.5, 2], ['.5', .5], [NaN, .5], [Infinity, .5], [undefined, .5]])
        assert.equal(C.valida({ ...bene, x, y }, '/privacy/'), null, `${x} ${y}`);
});

test('valida: percorso diverso, troppo lungo o non stringa', () => {
    assert.equal(C.valida({ ...bene, p: '/altra/' }, '/privacy/'), null);
    assert.equal(C.valida({ ...bene, p: 5 }, '/privacy/'), null);
    const lungo = '/' + 'a'.repeat(300) + '/';
    assert.equal(C.valida({ ...bene, p: lungo }, lungo), null);
    assert.equal(C.valida(null, '/privacy/'), null);
});

test('valida: off vale solo per quella chiave', () => {
    assert.equal(j(C.valida({ k: 'abc', p: '/privacy/', off: 1 }, '/privacy/')), j({ k: 'abc', off: true }));
});

test('archivio: un mittente troppo veloce viene ignorato', () => {
    const a = C.archivio(48, 40);
    assert.equal(a.aggiungi({ k: 'a', x: .1, y: .1 }, 1000), true);
    assert.equal(a.aggiungi({ k: 'a', x: .2, y: .2 }, 1010), false);
    assert.equal(a.m.get('a').x, .1);
    assert.equal(a.aggiungi({ k: 'a', x: .3, y: .3 }, 1050), true);
});

test('archivio: pieno, i nuovi si ignorano e i vivi restano', () => {
    const a = C.archivio(48, 40);
    for (let i = 0; i < 100; i++) a.aggiungi({ k: 'k' + i, x: 0, y: 0 }, 1000 + i);
    assert.equal(a.m.size, 48);
    assert.ok(a.m.has('k0') && !a.m.has('k48'));
    assert.equal(a.aggiungi({ k: 'k0', x: .9, y: .9 }, 5000), true);
});

test('archivio: scaduti e off', () => {
    const a = C.archivio();
    a.aggiungi({ k: 'a', x: 0, y: 0 }, 1000); a.aggiungi({ k: 'b', x: 0, y: 0 }, 5500);
    assert.equal(j(a.scaduti(7000, 5000)), j(['a']));
    a.aggiungi({ k: 'b', off: true }, 6000);
    assert.equal(a.m.size, 1);
});

test('classi: .ospite/.ospiti non collidono con il cursore del sito', () => {
    const css = leggi('assets/nero/nero.css'), js = leggi('assets/nero/cursori.js'), nero = leggi('assets/nero/nero.js');
    assert.match(js, /className = 'ospiti'/);
    assert.match(js, /className = 'ospite'/);
    assert.doesNotMatch(js, /className = 'cursor[ei]/);
    assert.match(nero, /className = 'cursore'/);
    // il cursore vero: regole intatte, e nessuna regola .cursore nuova in fondo al foglio
    assert.match(css, /\.cursore\.visibile \{ opacity: 1; \}/);
    assert.match(css, /\.cursore \{\s*display: block; position: fixed; left: 0; top: 0; z-index: 3000;/);
    const dopo = css.slice(css.indexOf('Cursori condivisi (cursori.js)'));
    assert.doesNotMatch(dopo, /(^|[\s,{])\.cursore[\s{,.:_]/m);
});

test('privacy EN: pv.cur1-3', () => {
    const en = leggi('assets/nero/i18n-en.js');
    for (const k of ['pv.cur1', 'pv.cur2', 'pv.cur3']) assert.match(en, new RegExp(`'${k.replace('.', '\\.')}'`));
});

test('il modulo apre il canale solo al primo movimento, con client anonimo a parte', () => {
    const src = leggi('assets/nero/cursori.js');
    assert.doesNotMatch(src, /OAKVX\.conto/);
    assert.match(src, /persistSession: false/);
    assert.doesNotMatch(src, /requestIdleCallback/);
});

test('percorsoPagina: normalizza en/, index.html e la barra finale', () => {
    assert.equal(C.percorsoPagina('/en/privacy/index.html', false), '/privacy/');
    assert.equal(C.percorsoPagina('/privacy', false), '/privacy/');
    assert.equal(C.percorsoPagina('/en', false), '/');
});

test('percorsoPagina: la 404 manda sempre un percorso fisso, mai quello digitato', () => {
    assert.equal(C.percorsoPagina('/qualcosa/token=segreto', true), '/404/');
    assert.equal(C.percorsoPagina('/en/x', true), '/404/');
});

test('nomeCanale: uno per pagina, mai lo stesso per pagine diverse', () => {
    assert.equal(C.nomeCanale('/privacy/'), 'cursori:/privacy/');
    assert.notEqual(C.nomeCanale('/privacy/'), C.nomeCanale('/contatti/'));
    assert.ok(C.nomeCanale('/' + 'a'.repeat(500)).length <= 'cursori:'.length + 120);
});

test('attesaInvio: da soli un invio ogni 5 s, la prima volta subito', () => {
    assert.equal(C.attesaInvio(1000, -Infinity, -Infinity), 0);
    assert.equal(C.attesaInvio(2000, 1000, -Infinity), C.PING - 1000);
    assert.equal(C.attesaInvio(1000 + C.PING, 1000, -Infinity), 0);
});

test('attesaInvio: con un altro cursore visto da poco, mai meno di 100 ms fra due invii', () => {
    assert.equal(C.attesaInvio(1050, 1000, 900), 50);
    assert.equal(C.attesaInvio(1100, 1000, 900), 0);
    assert.equal(C.attesaInvio(1000, 1000, 1000), C.INTERVALLO_MIN);
});

test('attesaInvio: dopo 10 s senza altri si torna al ritmo lento', () => {
    assert.equal(C.attesaInvio(10000, 9950, 0), 50);
    assert.equal(C.attesaInvio(10001, 9950, 0), C.PING - 51);
});

test('attesaInvio: in nessun caso due invii a meno di 100 ms (simulazione di 60 s)', () => {
    let ultimo = -Infinity, altro = 0, ora = 0, ultimoReale = -Infinity;
    for (; ora < 60000; ora += 7) {
        if (ora < 30000) altro = ora;                       // un altro visitatore c'è per i primi 30 s
        const dopo = C.attesaInvio(ora, ultimo, altro);
        if (dopo === 0) { assert.ok(ora - ultimoReale >= C.INTERVALLO_MIN, `${ora}`); ultimo = ultimoReale = ora; }
    }
});

test('i battiti e le notizie usano un solo punto di invio con attesa', () => {
    const src = leggi('assets/nero/cursori.js');
    assert.match(src, /const BATTITO = 5000/);
    assert.match(src, /realtime: \{ params: \{ eventsPerSecond: 10 \}/);
    assert.match(src, /dataset\.pagina === '404'/);
});

test('cambiando pagina senza ricaricare si cambia canale: si saluta il vecchio e si apre il nuovo', async () => {
    const aperti = [], chiusi = [], sentito = {};
    const ascolta = (n, f) => { (sentito[n] ||= []).push(f); };
    const manda = (n, e = {}) => (sentito[n] || []).forEach(f => f(e));
    const canale = nome => ({ nome, on() { return this; }, subscribe(f) { f('SUBSCRIBED'); return this; }, send() {} });
    const bottone = { hidden: true, setAttribute() {}, querySelector: () => null, addEventListener() {} };
    let inPagina = [];
    const root = { lang: 'it', classList: { contains: () => false }, addEventListener() {} };
    const finto = {
        document: { documentElement: root, body: { dataset: {} }, hidden: false, addEventListener: ascolta, querySelectorAll: () => inPagina },
        window: { OAKVX: { cursoriCalcoli: C }, supabase: { createClient: () => ({ channel(n) { aperti.push(n); return canale(n); }, removeChannel(c) { chiusi.push(c.nome); } }) } },
        location: { pathname: '/' }, matchMedia: () => ({ matches: true }), MutationObserver: class { observe() {} },
        addEventListener: ascolta, innerWidth: 1000, innerHeight: 800, cancelAnimationFrame() {}, requestAnimationFrame: () => 1,
        localStorage: { getItem: () => null, setItem() {} }, setInterval: () => 0, clearInterval() {},
    };
    const prima = {};
    for (const [k, v] of Object.entries(finto)) { prima[k] = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); }
    const attimo = () => new Promise(r => setTimeout(r, 5));
    try {
        await import('../../assets/nero/cursori.js?prova');
        manda('pointermove', { clientX: 5, clientY: 5, pointerType: 'mouse' });
        await attimo();
        assert.deepEqual(aperti, ['cursori:/']);
        finto.location.pathname = '/en/projects/yag/';
        inPagina = [bottone];
        manda('sito:pagina');
        await attimo();
        assert.deepEqual(chiusi, ['cursori:/']);
        assert.deepEqual(aperti, ['cursori:/', 'cursori:/projects/yag/']);
        assert.equal(bottone.hidden, false, 'il comando della pagina nuova funziona');
    } finally {
        for (const [k, d] of Object.entries(prima)) d ? Object.defineProperty(globalThis, k, d) : delete globalThis[k];
    }
});
