import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { avatar: A } = await carica('assets/magazzino/avatar.js');
const j = x => JSON.parse(JSON.stringify(x));

test('normalizza: valori mancanti o fuori scala tornano alla base', () => {
    assert.deepEqual(j(A.normalizza(null)), j(A.BASE));
    assert.deepEqual(j(A.normalizza({ pelle: 99, capelli: -1, maglia: 2, cappello: '1' })), { pelle: 1, capelli: 0, coloreCapelli: 1, maglia: 2, cappello: 0 });
});

test('svg: è un SVG con il titolo e i colori scelti', () => {
    const s = A.svg({ pelle: 0, maglia: 3, cappello: 3 }, 'Avatar di <oak>');
    assert.ok(s.startsWith('<svg'));
    assert.ok(s.includes('<title>Avatar di &lt;oak></title>'));
    assert.ok(s.includes(A.SCELTE.pelle[0]));
    assert.ok(s.includes(A.SCELTE.maglia[3]));
    assert.ok(s.includes('#f2c230'), 'la corona');
});

test('aCaso: sempre dentro le scelte', () => {
    let k = 0;
    const r = () => [0, .999, .5, .2, .7][k++ % 5];
    const a = j(A.aCaso(r));
    assert.deepEqual(j(A.normalizza(a)), a);
});
