import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { calcoli: c } = await carica('assets/nero/calcoli.js');

test('smorza: parte ferma, converge, cresce col tempo', () => {
    assert.equal(c.smorza(0, 10, 0, 6), 0);
    assert.ok(Math.abs(c.smorza(0, 10, 100, 6) - 10) < 1e-6);
    assert.ok(c.smorza(0, 10, .1, 6) < c.smorza(0, 10, .2, 6));
});
test('progresso: 0 sotto lo schermo, 1 sopra, limitato', () => {
    assert.equal(c.progresso(900, 300, 900), 0);
    assert.equal(c.progresso(-300, 300, 900), 1);
    assert.equal(c.progresso(300, 300, 900), 0.5);
    assert.equal(c.progresso(2000, 300, 900), 0);
    assert.equal(c.progresso(-2000, 300, 900), 1);
});
test('rumore: deterministico, in [-1, 1], morbido, dipende dal seme', () => {
    assert.equal(c.rumore(7, 1.3), c.rumore(7, 1.3));
    for (let t = 0; t <= 20; t += 0.37) {
        const v = c.rumore(7, t);
        assert.ok(v >= -1 && v <= 1, `t=${t} v=${v}`);
    }
    assert.ok(Math.abs(c.rumore(7, 2) - c.rumore(7, 2.001)) < 0.01);
    assert.notEqual(c.rumore(7, 2), c.rumore(8, 2));
});
test('seme: stabile, diverso per testi diversi, intero senza segno', () => {
    assert.equal(c.seme('a'), c.seme('a'));
    assert.notEqual(c.seme('a'), c.seme('b'));
    const v = c.seme('');
    assert.ok(Number.isInteger(v) && v >= 0 && v <= 0xFFFFFFFF);
});

test('inclinazione: centro, bordi, fuori dal rettangolo, rettangolo vuoto', () => {
    const J = JSON.stringify, r = { left: 0, top: 0, width: 100, height: 100 };
    assert.equal(J(c.inclinazione(50, 50, r, 8)), J({ rx: 0, ry: 0 }));
    assert.equal(c.inclinazione(100, 50, r, 8).ry, 8);
    assert.equal(c.inclinazione(0, 50, r, 8).ry, -8);
    assert.equal(c.inclinazione(50, 0, r, 8).rx, 8);
    assert.equal(c.inclinazione(500, 50, r, 8).ry, 8);
    assert.equal(J(c.inclinazione(10, 10, { left: 0, top: 0, width: 0, height: 100 }, 8)), J({ rx: 0, ry: 0 }));
});
test('puoScorrere: il riquadro tiene la rotella solo finché ha strada in quel verso', () => {
    const r = { alto: 0, visibile: 620, totale: 1192 };
    assert.equal(c.puoScorrere(r, 100), true);
    assert.equal(c.puoScorrere(r, -100), false, 'in cima, verso l’alto scorre la pagina');
    assert.equal(c.puoScorrere({ ...r, alto: 572 }, 100), false, 'in fondo, verso il basso scorre la pagina');
    assert.equal(c.puoScorrere({ ...r, alto: 571.5 }, 100), false, 'frazioni di pixel con lo zoom');
    assert.equal(c.puoScorrere({ ...r, alto: 572 }, -100), true);
    assert.equal(c.puoScorrere({ alto: 0, visibile: 620, totale: 620 }, 100), false, 'niente da scorrere');
});
