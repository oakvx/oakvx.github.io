import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { vedo } = await carica(['assets/nero/vedo.js']);
const nav = { language: 'it-IT', hardwareConcurrency: 8 };
const scr = { width: 1440, height: 900 };

test('leggi: sei voci nell’ordine, con i valori attesi', () => {
    const v = vedo.leggi(nav, scr, () => 'Europe/Rome', new Date('2026-12-05T10:30:00'), true);
    assert.equal(v.length, 6);
    assert.equal(JSON.stringify(v.map(x => x.chiave)), JSON.stringify(['lingua', 'fuso', 'schermo', 'ora', 'schema', 'core']));
    const per = k => v.find(x => x.chiave === k).valore;
    assert.equal(per('schermo'), '1440 × 900');
    assert.equal(per('lingua'), 'it-IT');
    assert.equal(per('fuso'), 'Europe/Rome');
    assert.equal(per('ora'), '10:30');
    assert.equal(per('schema'), 'scuro');
    assert.equal(per('core'), '8');
    assert.equal(vedo.leggi(nav, scr, () => 'x', new Date(), false)[4].valore, 'chiaro');
});

test('leggi: con valori mancanti non lancia e usa il trattino', () => {
    const v = vedo.leggi(undefined, undefined, () => { throw new Error('no'); }, undefined, undefined);
    assert.equal(v.length, 6);
    v.forEach(x => assert.equal(x.valore, '—'));
    assert.doesNotThrow(() => vedo.leggi(null, null, null, null, null));
});
