import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { scia } = await carica('assets/nero/scia.js');
test('scia: niente righe dritte quando la pagina è occupata e i movimenti arrivano radi', () => {
    const da = { x: 250, y: 100, t: 0 };
    assert.ok(scia.salto(da, { x: 600, y: 330, t: 120 }));          // ricaricando la home
    assert.ok(!scia.salto(da, { x: 600, y: 330, t: 16 }));          // colpo veloce ma fluido
    assert.ok(!scia.salto(da, { x: 270, y: 110, t: 400 }));         // ripartenza da fermo
});
