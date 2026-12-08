import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { larghezza: l } = await carica(['assets/nero/calcoli.js', 'assets/nero/larghezza.js']);

test('stretch: lineare da min a sinistra a max a destra', () => {
    assert.equal(l.stretch(0, 1000, 62, 125), 62);
    assert.equal(l.stretch(1000, 1000, 62, 125), 125);
    assert.equal(l.stretch(500, 1000, 62, 125), 93.5);
});

test('stretch: fuori scala limitato', () => {
    assert.equal(l.stretch(-50, 1000, 62, 125), 62);
    assert.equal(l.stretch(5000, 1000, 62, 125), 125);
    assert.equal(l.stretch(10, 0, 62, 125), 62);
});

test('vicinanza: 1 al centro, 0 a raggio o più, lineare', () => {
    const r = { left: 0, top: 0, width: 100, height: 100 };
    assert.equal(l.vicinanza(50, 50, r, 160), 1);
    assert.equal(l.vicinanza(1000, 50, r, 160), 0);
    assert.equal(l.vicinanza(210, 50, r, 160), 0);
    assert.equal(l.vicinanza(130, 50, r, 160), 0.5);
});

test('avvia esiste ed è sicuro senza DOM', () => {
    assert.equal(typeof l.avvia, 'function');
});
