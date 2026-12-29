import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { pacchetti: p } = await carica('assets/nero/pacchetti.js');

test('esito: uno ogni quattro è respinto', () => {
    [0, 1, 2].forEach(i => assert.equal(p.esito(i), 'passa'));
    assert.equal(p.esito(3), 'respinto');
    assert.equal(p.esito(7), 'respinto');
    assert.equal(p.esito(4), 'passa');
});

test('posizione: i passanti attraversano il cancello, i respinti tornano indietro', () => {
    const passa = p.posizione(0, 100), respinto = p.posizione(3, 100);
    assert.ok(passa.x > p.CANCELLO && !passa.rosso);
    assert.ok(respinto.x < p.CANCELLO && respinto.rosso);
    assert.equal(p.posizione(0, 0).x, 0);
});

test('posizione: x resta in [0, 1] per ogni istante', () => {
    for (let i = 0; i < 8; i++) for (let t = 0; t < 12; t += 0.1) {
        const { x } = p.posizione(i, t);
        assert.ok(x >= 0 && x <= 1, `${i} ${t} ${x}`);
    }
});

test('corsia: i respinti restano fuori dal varco del cancello (mai nel vuoto), per i primi 400 pacchetti', async () => {
    const { pacchetti: q } = await carica(['assets/nero/calcoli.js', 'assets/nero/pacchetti.js']);
    let respinti = 0;
    for (let i = 0; i < 400; i++) {
        const y = q.corsia(i);
        assert.ok(y >= 0 && y <= 1, `${i} ${y}`);
        if (q.esito(i) === 'respinto') {
            respinti++;
            assert.ok(Math.abs(y - 0.5) >= q.VARCO, `corsia ${i} = ${y} dentro il varco`);
        }
    }
    assert.equal(respinti, 100);
});
