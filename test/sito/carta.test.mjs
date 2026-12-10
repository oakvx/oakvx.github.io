import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { carta: c } = await carica('assets/nero/carta.js');

test('bordo: stesso seme stesso contorno, seme diverso contorno diverso', () => {
    assert.deepEqual(c.bordo(300, 120, 7), c.bordo(300, 120, 7));
    assert.notDeepEqual(c.bordo(300, 120, 7), c.bordo(300, 120, 8));
});
test('bordo: i punti restano dentro il rettangolo, a pochi pixel dal bordo', () => {
    for (const tipo of ['carta', 'inchiostro']) {
        for (const [w, h] of [[40, 20], [300, 120], [1200, 500]]) {
            const p = c.bordo(w, h, 42, tipo);
            assert.ok(p.length >= 8);
            for (const [x, y] of p) {
                assert.ok(x >= -0.01 && x <= w + 0.01 && y >= -0.01 && y <= h + 0.01, `${tipo} ${w}x${h}: ${x},${y}`);
                const dentro = Math.min(x, y, w - x, h - y);
                assert.ok(dentro <= 16, `${tipo}: troppo lontano dal bordo (${dentro})`);
            }
        }
    }
});
test('bordo: la carta ha più dentini dell’inchiostro', () => {
    assert.ok(c.bordo(400, 200, 3, 'carta').length > c.bordo(400, 200, 3, 'inchiostro').length);
});
test('poligono: una stringa clip-path valida', () => {
    const s = c.poligono([[0, 0], [10.25, 0], [10, 5]]);
    assert.match(s, /^polygon\(0\.0px 0\.0px,10\.3px 0\.0px,10\.0px 5\.0px\)$/);
});
test('semeDi: ripetibile e diverso per indice', () => {
    assert.equal(c.semeDi('ciao', 1), c.semeDi('ciao', 1));
    assert.notEqual(c.semeDi('ciao', 1), c.semeDi('ciao', 2));
});
