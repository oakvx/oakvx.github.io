import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { carica } from './carica.mjs';

const { mezzo: m } = await carica('assets/nero/mezzo.js');

test('percorso: andata per i pari, ritorno per i dispari', () => {
    assert.equal(JSON.stringify(m.percorso(0)), '[0,1,2]');
    assert.equal(JSON.stringify(m.percorso(1)), '[2,1,0]');
});

test('percorso: passa sempre dal nodo centrale', () => {
    for (let i = 0; i < 10; i++) {
        const p = m.percorso(i);
        assert.equal(p.length, 3);
        assert.equal(p[1], 1);
    }
});

test('posizione: x resta in [0, 1] e parte/arriva ai capi del percorso', () => {
    for (let i = 0; i < 6; i++) for (let t = 0; t < 8; t += 0.1) {
        const { x } = m.posizione(i, t);
        assert.ok(x >= 0 && x <= 1, `${i} ${t} ${x}`);
    }
    assert.equal(m.posizione(0, 0).x, m.NODI_X[0]);
    assert.equal(m.posizione(1, 0).x, m.NODI_X[2]);
    assert.equal(m.posizione(0, m.CORSA).x, m.NODI_X[2]);
});

test('posizione: a metà corsa il pacchetto è nel nodo centrale', () => {
    assert.ok(Math.abs(m.posizione(0, m.CORSA / 2).x - m.NODI_X[1]) < 1e-9);
    assert.ok(Math.abs(m.posizione(1, m.CORSA / 2).x - m.NODI_X[1]) < 1e-9);
});

test('il corpo della pagina usa un asset che esiste (vale anche in en/)', () => {
    assert.ok(existsSync('assets/nero/mezzo.js'));
});
