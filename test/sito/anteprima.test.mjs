import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { anteprima } = await carica(['assets/nero/calcoli.js', 'assets/nero/anteprima.js']);

test('posto: in alto a sinistra la scheda resta a 16 px dai bordi', () => {
    assert.equal(JSON.stringify(anteprima.posto(10, 10, 300, 200, 1000, 800)), JSON.stringify({ x: 16, y: 16 }));
});

test('posto: in basso a destra la scheda resta a 16 px dai bordi', () => {
    assert.equal(JSON.stringify(anteprima.posto(990, 790, 300, 200, 1000, 800)), JSON.stringify({ x: 684, y: 584 }));
});

test('posto: dentro la finestra non tocca niente', () => {
    assert.equal(JSON.stringify(anteprima.posto(400, 300, 300, 200, 1000, 800)), JSON.stringify({ x: 400, y: 300 }));
});

test('posto: se la scheda è più grande della finestra vince il margine sinistro/alto', () => {
    assert.equal(JSON.stringify(anteprima.posto(50, 50, 2000, 2000, 1000, 800)), JSON.stringify({ x: 16, y: 16 }));
});
