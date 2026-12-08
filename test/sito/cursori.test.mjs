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
    assert.match(src, /channel\('cursori'/);
    assert.doesNotMatch(src, /\.from\(|\.rpc\(|\.insert\(|\.upsert\(|\.track\(/);
});

test('ogni pagina carica calcoli e modulo, anche in en/ (percorsi assoluti o esistenti)', () => {
    for (const f of ['index.html', 'en/index.html', 'privacy/index.html', 'en/privacy/index.html', 'magazzino/index.html', 'magazzino/scopa/index.html']) {
        const h = leggi(f);
        assert.match(h, /nero\/cursori-calcoli\.js" defer/, f);
        assert.match(h, /type="module" src="[^"]*nero\/cursori\.js"/, f);
        assert.match(h, /data-cursori-toggle/, f);
    }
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
