import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { scaffaleCalcoli: S } = await carica('assets/magazzino/scaffale.js');

test('nota: solo numeri veri', () => {
    assert.match(S.nota('scopa', { giocate: 6, vinte: 0 }), /^6 partite, 0 vinte/);
    assert.match(S.nota('roulette', { giocate: 10, vinte: 5 }), /^5 vinte su 10/);
    assert.match(S.nota('campo-minato', { giocate: 4, vinte: 1, migliorTempo: 65 }), /Record 1:05\./);
    assert.match(S.nota('scala-40', undefined), /mai acceso/);
    assert.match(S.nota('scopa', { giocate: 1, vinte: 0 }, 'en'), /^One game, lost/);
});
test('nota: solitario, sudoku e Wrapped non contano le partite perse, quindi niente «mai» né «persa»', () => {
    for (const id of ['solitario', 'sudoku', 'wrapped']) for (const s of [undefined, { giocate: 3, vinte: 0 }]) assert.doesNotMatch(S.nota(id, s), /mai acceso|pers|0 vinte/);
    assert.match(S.nota('sudoku', { giocate: 2, vinte: 2, migliorTempo: 372 }), /2 finiti.*Record 6:12/);
});
