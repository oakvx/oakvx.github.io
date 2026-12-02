import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const w = {};
await carica('assets/magazzino/carte.js', w);
const { roulette: R } = await carica('assets/magazzino/roulette.js', w);

test('ruota: 37 numeri, tutti una volta; 18 rossi; i colori si alternano sulla ruota', () => {
    assert.equal(R.RUOTA.length, 37);
    assert.equal(new Set(R.RUOTA).size, 37);
    assert.equal(R.ROSSI.size, 18);
    for (let i = 1; i < 36; i++) assert.notEqual(R.colore(R.RUOTA[i]), R.colore(R.RUOTA[i + 1]));
    assert.equal(R.colore(0), 'verde');
});

test('tappeto: ogni unità della griglia ha al massimo una casella, ogni numero ha la sua', () => {
    const viste = new Map();
    for (let col = 0; col < R.COLONNE; col++) for (let riga = 0; riga < R.RIGHE; riga++) {
        const c = R.casellaIn(col, riga);
        if (c) viste.set(c.id, (viste.get(c.id) || 0) + 1);
    }
    for (const c of R.TAPPETO) assert.equal(viste.get(c.id), c.w * c.h, c.id);
    assert.equal(R.casellaIn(0, 3), null, 'sotto lo zero non c’è niente');
    assert.equal(R.casellaIn(1, 0).n, 3);
    assert.equal(R.casellaIn(12, 2).n, 34);
});

test('copre: pieno, colonne, dozzine e semplici; lo zero fa perdere tutto tranne il pieno sullo zero', () => {
    assert.ok(R.copre('n17', 17) && !R.copre('n17', 18));
    assert.ok(R.copre('col1', 1) && R.copre('col1', 34) && !R.copre('col1', 2) && R.copre('col3', 36));
    assert.ok(R.copre('doz2', 13) && R.copre('doz2', 24) && !R.copre('doz2', 25));
    assert.ok(R.copre('rosso', 1) && R.copre('nero', 2) && R.copre('pari', 2) && R.copre('dispari', 35) && R.copre('manque', 18) && R.copre('passe', 19));
    for (const id of ['col1', 'doz1', 'rosso', 'nero', 'pari', 'dispari', 'manque', 'passe']) assert.equal(R.copre(id, 0), false, id);
    assert.ok(R.copre('n0', 0));
});

test('ritorno: 35 a 1 sul pieno, 2 a 1 su dozzine e colonne, 1 a 1 sulle semplici', () => {
    assert.equal(R.ritorno({ n7: 10 }, 7), 360);
    assert.equal(R.ritorno({ doz1: 10 }, 7), 30);
    assert.equal(R.ritorno({ col1: 10 }, 7), 30);
    assert.equal(R.ritorno({ rosso: 10, nero: 10 }, 7), 20);
    assert.equal(R.ritorno({ rosso: 10, n0: 5 }, 0), 180);
    assert.equal(R.totale({ a: 5, b: 10 }), 15);
});

test('estrai e fiches: il generatore sceglie sulla ruota; le pile si scompongono dalle grandi', () => {
    assert.equal(R.estrai(() => 0), 0);
    assert.equal(R.estrai(() => .9999), 26);
    assert.deepEqual([...R.fiches(640)], [500, 100, 25, 10, 5]);
    assert.deepEqual([...R.fiches(15)], [10, 5]);
});

test('vantaggio del banco: in media su 37 numeri torna 36/37 di ogni puntata', () => {
    for (const p of [{ n5: 37 }, { rosso: 37 }, { doz3: 37 }, { col2: 37 }]) {
        const tot = R.RUOTA.reduce((a, n) => a + R.ritorno(p, n), 0);
        assert.equal(tot, 36 * 37, JSON.stringify(p));
    }
});
