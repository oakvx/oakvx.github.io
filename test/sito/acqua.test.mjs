import test from 'node:test';
import assert from 'node:assert/strict';
import { modoFoto, creaOnde, testoOra } from '../../assets/sito/acqua.js';
import { FERMO } from '../../assets/lago/ritmo.js';

test('si passa alle foto senza WebGL, da fermi, per i crawler e quando il computer non ce la fa', () => {
    const bene = { webgl: true, calmo: false, robot: false, livello: 0 };
    assert.equal(modoFoto(bene), false);
    assert.equal(modoFoto({ ...bene, livello: FERMO - 1 }), false);
    for (const male of [{ webgl: false }, { calmo: true }, { robot: true }, { livello: FERMO }]) assert.equal(modoFoto({ ...bene, ...male }), true, JSON.stringify(male));
});

test('un’onda spinge quando passa e dopo tre secondi non c’è più', () => {
    const o = creaOnde();
    assert.deepEqual(o.spinta(300, 100, 1), [0, 0]);
    o.onda(100, 100, 1, 10);
    assert.ok(o.spinta(330, 100, 11)[0] > 5);          // a 230 pixel al secondo è arrivata lì
    assert.ok(o.spinta(330, 100, 11)[1] > 0 && o.spinta(-130, 100, 11)[1] < 0);
    assert.ok(o.spinta(1500, 100, 11)[0] < .01);
    assert.deepEqual(o.spinta(330, 100, 13.1), [0, 0]);
    for (let i = 0; i < 40; i++) o.onda(i, 0, 1, 20);
    assert.ok(o.quante <= 14);
});

test('l’ora nell’indirizzo vale, quella sbagliata no', () => {
    assert.equal(testoOra('?ora=19:30'), 19 * 60 + 30);
    assert.equal(testoOra('?ora=boh'), null);
    assert.equal(testoOra(''), null);
});
