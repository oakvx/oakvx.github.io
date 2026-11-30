import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { saracinesca: S } = await carica('assets/magazzino/saracinesca.js');

test('modo: quando, e quale saracinesca', () => {
    const base = { calm: false, vista: false, forza: false, webgl: true, fine: true, larghezza: 1440 };
    assert.equal(S.modo(base), '3d');
    assert.equal(S.modo({ ...base, calm: true }), 'nessuna');
    assert.equal(S.modo({ ...base, calm: true, forza: true }), 'nessuna');
    assert.equal(S.modo({ ...base, vista: true }), 'nessuna');
    assert.equal(S.modo({ ...base, vista: true, forza: true }), '3d');
    assert.equal(S.modo({ ...base, fine: false }), 'css');
    assert.equal(S.modo({ ...base, larghezza: 800 }), 'css');
    assert.equal(S.modo({ ...base, webgl: false }), 'css');
});

test('ritardoStecca: dal basso verso l’alto, tutto entro 1500 ms', () => {
    const n = 14;
    const r = Array.from({ length: n }, (_, i) => S.ritardoStecca(i, n));
    // la stecca 0 è quella in basso e parte per prima
    assert.equal(r[0], 0);
    for (let i = 1; i < n; i++) assert.ok(r[i] > r[i - 1]);
    assert.ok(r[n - 1] + S.DURATA_STECCA <= 1500);
});
