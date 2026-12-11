import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { carica } from './carica.mjs';

const inv = JSON.parse(fs.readFileSync(new URL('../../assets/magazzino/dati/inventario.json', import.meta.url), 'utf8'));
const { ricerca: { cerca, normalizza, distanza } } = await carica('assets/magazzino/ricerca.js', {});
const ids = (q, l = 'it') => JSON.parse(JSON.stringify(cerca(q, inv, l).map(r => r.id)));

test('normalizza e distanza', () => {
    assert.equal(normalizza('  Scopà, l’Asso!  '), 'scopa l asso');
    assert.equal(distanza('sudocu', 'sudoku'), 1);
    assert.equal(distanza('brsicola', 'briscola'), 1);
});

test('esempi del brief', () => {
    assert.equal(ids('Scopa')[0], 'scopa');
    assert.deepEqual(new Set(ids('Giochi di carte')), new Set(inv.giochi.filter(g => g.mazzo && g.stato === 'aperta').map(g => g.id)));
    assert.deepEqual(new Set(ids('carte siciliane')), new Set(['briscola', 'scopa']));
    assert.ok(!ids('carte siciliane').includes('scala-40'));
    assert.equal(ids('Voglio giocare a briscola')[0], 'briscola');
});

test('refusi e prefissi', () => {
    assert.equal(ids('brisc')[0], 'briscola');
    assert.equal(ids('sudocu')[0], 'sudoku');
    assert.equal(ids('scopà')[0], 'scopa');
    assert.equal(ids('brsicola')[0], 'briscola');
    assert.equal(ids('campo minato')[0], 'campo-minato');
    assert.equal(ids('vorrei fare una partita a campo minato')[0], 'campo-minato');
});

test('sinonimi e inglese', () => {
    assert.ok(ids('poker').includes('texas'));
    assert.ok(ids('casinò').includes('roulette'));
    assert.equal(ids('minesweeper', 'en')[0], 'campo-minato');
    assert.equal(ids('I want to play solitaire', 'en')[0], 'solitario');
    assert.ok(ids('musica').includes('wrapped'));
    assert.ok(ids('una carta').includes('briscola'));
});

test('niente rumore', () => {
    assert.deepEqual(ids(''), []);
    assert.deepEqual(ids('voglio giocare'), []);
    assert.deepEqual(ids('xqzw'), []);
    assert.ok(!ids('carte').includes('sudoku'));
    assert.ok(!ids('carte').includes('roulette'));
});

test('le casse in arrivo si trovano, e dopo le aperte a parità', () => {
    assert.equal(ids('dama')[0], 'dama');
    assert.equal(ids('connect 4', 'en')[0], 'forza-4');
});
