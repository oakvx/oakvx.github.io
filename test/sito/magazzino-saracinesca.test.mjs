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

test('corsa: strattone, salita continua, arrivo nel cassonetto a tempo con la registrazione', () => {
    assert.equal(S.corsa(0), 0);
    assert.ok(S.corsa(70) > 0 && S.corsa(70) < .02, 'lo strattone è piccolo');
    let prima = S.corsa(140);
    for (let t = 160; t <= S.ARRIVO; t += 20) {
        const p = S.corsa(t);
        assert.ok(p >= prima - 1e-9, `non torna indietro a ${t} ms`);
        prima = p;
    }
    assert.ok(Math.abs(S.corsa(S.ARRIVO) - 1) < 1e-9, 'all’arrivo è tutta dentro');
    assert.ok(S.corsa(S.ARRIVO + 60) < 1 && S.corsa(S.ARRIVO + 60) > .99, 'rimbalza appena');
    assert.equal(S.corsa(S.DURATA), 1);
    assert.equal(S.corsa(S.DURATA + 500), 1);
});
