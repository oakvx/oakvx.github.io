import test from 'node:test';
import assert from 'node:assert/strict';
import { PAROLE, creaDice } from '../../assets/sito/parole.js';

const chiavi = (o, p = '') => Object.entries(o).flatMap(([k, v]) => typeof v === 'object' && !Array.isArray(v) ? chiavi(v, p + k + '.') : [p + k]).sort();

test('italiano e inglese dicono le stesse cose', () => {
    assert.deepEqual(chiavi(PAROLE.en), chiavi(PAROLE.it));
    for (const l of ['it', 'en']) assert.doesNotMatch(JSON.stringify(PAROLE[l]), /—|Sassuolo/);
});

test('dice: trova la frase, riempie i vuoti e si lamenta se la chiave non c’è', () => {
    const it = creaDice('it');
    assert.match(it('synk.preso', { ora: '15:00', chi: 'Taglio' }), /15:00.*Taglio/);
    assert.throws(() => it('synk.boh'), /synk\.boh/);
    assert.notEqual(creaDice('en')('piko.fatto'), it('piko.fatto'));
});
