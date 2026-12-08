import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { rotta } = await carica('assets/nero/rotta.js');

test('tratto: tutto da disegnare a 0, niente a 1, lineare in mezzo, limitato', () => {
    assert.equal(rotta.tratto(0, 500), 500);
    assert.equal(rotta.tratto(1, 500), 0);
    assert.equal(rotta.tratto(0.5, 500), 250);
    assert.equal(rotta.tratto(2, 500), 0);
    assert.equal(rotta.tratto(-1, 500), 500);
});
