import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carica } from './carica.mjs';

const { foto: F } = await carica('assets/magazzino/foto.js');

test('inquadra: a zoom 1 la foto è alta quanto la sagoma e sta al centro', () => {
    const r = F.inquadra({ w: 1000, h: 1000 });
    assert.deepEqual([r.h, r.w, r.y, r.x], [640, 640, 0, 0]);
});
test('inquadra: zoom nei limiti e foto mai trascinata fuori del tutto', () => {
    assert.equal(F.inquadra({ w: 100, h: 100 }, { zoom: 99 }).zoom, 3);
    assert.equal(F.inquadra({ w: 100, h: 100 }, { zoom: 0 }).zoom, .3);
    const r = F.inquadra({ w: 400, h: 800 }, { x: 1e6, y: -1e6 });
    assert.ok(r.x < 640 && r.y + r.h > 0);
});
test('posa: la persona ritagliata poggia sul fondo ed entra tutta in larghezza', () => {
    for (const d of [{ w: 470, h: 335 }, { w: 300, h: 400 }]) {
        const r = F.inquadra(d, F.posa(d));
        assert.ok(Math.abs(r.y + r.h - 640) < 1 && r.x >= 0 && r.x + r.w <= 640 && r.y >= 0, JSON.stringify(r));
    }
    const intera = F.inquadra({ w: 300, h: 1200 }, F.posa({ w: 300, h: 1200 }));      // figura intera: mezzo busto
    assert.ok(intera.y > 0 && intera.y < 40 && intera.y + intera.h > 900);
});
test('ritaglio: contorni appoggiati alla foto, e nessuno se la foto è vuota', async () => {
    const { rifinisci, riquadro } = await import('../../assets/magazzino/ritaglio.js');
    const w = 60, h = 60, luce = new Float32Array(w * h), maschera = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        luce[y * w + x] = x < 30 ? .1 : .9;                                                // il bordo vero è a 30
        maschera[y * w + x] = Math.min(1, Math.max(0, (33 - x) / 6 + .5));                 // il modello lo sfuma e lo sposta
    }
    const o = rifinisci(maschera, luce, w, h);
    assert.ok(o[30 * w + 10] === 1 && o[30 * w + 50] === 0);
    assert.deepEqual(riquadro(o, w, h).y, 0);
    assert.equal(riquadro(new Float32Array(w * h), w, h), null);
});
test('MediaPipe: la nostra copia non manda statistiche, e si scarica solo da foto.js', () => {
    const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
    assert.match(leggi('assets/vendor/mediapipe/vision_bundle.mjs'), /flush\(t,e\)\{\/\* oakvx: niente statistiche a Google \*\/return this\.j=\[\],void t\?\.\(\);/);
    assert.ok(!leggi('magazzino/index.html').includes('ritaglio.js') && !leggi('magazzino/index.html').includes('mediapipe'));
});
for (const g of ['scopa', 'briscola', 'scala-40', 'texas-holdem', 'blackjack']) test(`${g}: la foto arriva al tavolo`, () => {
    assert.ok(readFileSync(new URL(`../../magazzino/${g}/index.html`, import.meta.url), 'utf8').includes('magazzino/foto.js'));
});
test('la foto non finisce nel profilo pubblico, e online siede sempre l’avatar', () => {
    const leggi = f => readFileSync(new URL('../../assets/magazzino/' + f, import.meta.url), 'utf8');
    assert.ok(!/supabase|fetch\(/.test(leggi('foto.js')));
    assert.match(leggi('scopa.js'), /!online && window\.OAKVX\.foto/);
});
for (const file of ['magazzino/index.html', 'en/magazzino/index.html']) test(`${file}: caricare la foto non chiede il conto`, () => {
    const html = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    const fuori = html.slice(html.indexOf('data-conto-fuori'), html.indexOf('data-conto-dentro'));
    assert.ok(fuori.includes('data-foto-apri') && html.includes('data-foto-editor'));
});
