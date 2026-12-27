// I conti dei casi studio: quello che si muove dice il vero sui progetti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { esito, peso, scriviPeso } from '../../assets/sito/pagine/yag.js';
import { carte, passoDi, momento, PEZZI } from '../../assets/sito/pagine/synk.js';
import { fin } from '../../assets/sito/pagine/piko.js';
import { caduti } from '../../assets/sito/pagine/brat.js';

const MIB = 1048576;

test('yag: la porta parte da 1 MiB e si allarga fino a 8, non oltre', () => {
    assert.equal(esito(MIB), 'passa');
    assert.equal(esito(MIB + 1), 'allarga');
    assert.equal(esito(8 * MIB), 'allarga');
    assert.equal(esito(8 * MIB + 1), 'troppo');
});
test('yag: il cursore va da 1 KiB a 16 MiB e il disegno resta in scala', () => {
    assert.equal(peso(0).byte, 1024); assert.equal(peso(1).byte, 16 * MIB);
    assert.equal(peso(0).esito, 'passa'); assert.equal(peso(1).esito, 'troppo'); assert.equal(peso(0.775).esito, 'allarga');
    // il quadrato è grande quanto pesa: 8 MiB riempiono la porta aperta tutta
    assert.ok(Math.abs(peso(13 / 14).lato - 100) < 1e-9);
    assert.ok(Math.abs(peso(10 / 14).lato - 35.355) < 0.01);
    for (let v = 0.01; v <= 1; v += 0.01) assert.ok(peso(v).byte > peso(v - 0.01).byte);
});
test('yag: il peso si scrive con la virgola in italiano e col punto in inglese', () => {
    assert.equal(scriviPeso(512 * 1024, 'it'), '512 KiB');
    assert.equal(scriviPeso(1.94 * MIB, 'it'), '1,9 MiB'); assert.equal(scriviPeso(1.94 * MIB, 'en'), '1.9 MiB');
});

test('synk: quattro passi, ognuno per un quarto della scena', () => {
    assert.deepEqual([0, 0.24, 0.26, 0.5, 0.74, 0.76, 1].map(passoDi), [0, 0, 1, 2, 2, 3, 3]);
});
test('synk: prima BEGIN poi COMMIT, e Google si chiama solo dopo', () => {
    assert.equal(momento(0.3), 'BEGIN'); assert.equal(momento(0.46), 'COMMIT');
    const lontano = p => { const c = carte(p); return Math.hypot(c.lavoro[0] - c.google[0], c.lavoro[1] - c.google[1]); };
    const chiusa = carte(0.45), buste = chiusa.busta;
    for (const nome of ['app', 'lavoro']) assert.ok(Math.abs(chiusa[nome][0] - buste[0]) < 28 && Math.abs(chiusa[nome][1] - buste[1]) < 35, `${nome} è nella busta quando si chiude`);
    assert.ok(lontano(0.5) > lontano(0.7), 'il lavoro va da Google solo dopo il COMMIT');
    assert.ok(carte(0.5).google[3] < 1 && carte(0.7).google[3] === 1);
});
test('synk: chi arriva col gettone vecchio non si vede prima dell’ultimo passo', () => {
    for (let p = 0; p <= 0.77; p += 0.01) assert.equal(carte(p).tardi[3], 0, `a ${p.toFixed(2)}`);
    assert.ok(carte(0.86).tardi[3] > 0.9);
});
test('synk: a ogni punto della scena ci sono tutti i pezzi, e niente salta', () => {
    let prima = carte(0);
    assert.deepEqual(Object.keys(prima), PEZZI);
    for (let p = 0; p <= 1; p += 0.001) {
        const c = carte(p);
        for (const n of PEZZI) assert.ok(Math.abs(c[n][0] - prima[n][0]) < 2 && Math.abs(c[n][1] - prima[n][1]) < 2, `${n} a ${p.toFixed(3)}`);
        prima = c;
    }
});

test('piko: la strada non passa «Aspetta te» senza il sì', () => {
    const l = [0, 200, 400, 600, 800];
    for (let e = 0; e <= 1; e += 0.05) assert.ok(fin(l, { si: false, entrato: e }) <= l[2]);
    assert.equal(fin(l, { si: false, entrato: 1 }), l[2]);
    assert.equal(fin(l, { si: true, entrato: 0.2 }), l[4]);
});

test('brat: le parole cadono salendo nello schermo, si possono buttare e ripescare', () => {
    assert.deepEqual(caduti([900, 1000, 1100], 900), [false, false, false]);
    assert.deepEqual(caduti([100, 200, 300], 900), [true, true, true]);
    assert.deepEqual(caduti([900, 1000, 1100], 900, { buttate: new Set([1]) }), [false, true, false]);
    assert.deepEqual(caduti([100, 200, 300], 900, { tenute: new Set([0]) }), [false, true, true]);
});
