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
