import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { prenota: p } = await carica('assets/nero/prenota.js');

test('puoPrenotare: vero solo se lo slot non è occupato', () => {
    assert.equal(p.puoPrenotare([1, 2], 3), true);
    assert.equal(p.puoPrenotare([1, 2], 2), false);
    assert.equal(p.puoPrenotare([], 0), true);
});

test('primoLibero: il primo slot libero da `da` in poi, -1 se non c\'è', () => {
    assert.equal(p.primoLibero([1, 2], 1, 5), 3);
    assert.equal(p.primoLibero([1, 2], 0, 5), 0);
    assert.equal(p.primoLibero([1, 2, 3, 4], 1, 5), -1);
    assert.equal(p.primoLibero([], 4, 5), 4);
    assert.equal(p.primoLibero([], 5, 5), -1);
});

test('tentativi: gli slot provati finiscono su quello libero', () => {
    assert.equal(JSON.stringify(p.tentativi([1, 2], 1, 5)), JSON.stringify([1, 2, 3]));
    assert.equal(JSON.stringify(p.tentativi([1, 2, 3, 4], 1, 5)), JSON.stringify([1, 2, 3, 4]));
});

test('scena: ogni ciclo atterra su uno slot libero, anche a tempo avanzato', () => {
    for (let t = 0; t < 120; t += 0.37) {
        const s = p.scena(t);
        assert.ok(s.slot >= 0 && s.slot < p.TOTALE);
        assert.ok(p.puoPrenotare(p.OCCUPATI, s.libero));
    }
    assert.ok(p.scena(p.fermo()).posato);
});

test('rimbalzo: ogni ciclo parte da uno slot occupato, rimbalza e finisce su uno libero', () => {
    const rimbalzi = new Set();
    for (let t = 0; t < 120; t += 0.05) {
        const s = p.scena(t);
        if (!s.caduta && !s.posato) rimbalzi.add(s.ciclo);
        if (s.posato) assert.ok(p.puoPrenotare(p.OCCUPATI, s.slot));
    }
    assert.ok(rimbalzi.size >= 4);
    assert.ok(p.tentativi(p.OCCUPATI, 2, p.TOTALE).length > 1);
});

test('scena: rossa solo se il salto atterra su uno slot occupato', () => {
    let rosso = false, ultimoLibero = false;
    for (let t = 0; t < 30; t += 0.02) {
        const s = p.scena(t);
        if (!s.caduta && !s.posato) {
            if (s.occupato) rosso = true; else ultimoLibero = true;
            assert.equal(s.occupato, !p.puoPrenotare(p.OCCUPATI, s.slot));
        }
    }
    assert.ok(rosso && ultimoLibero);
});
