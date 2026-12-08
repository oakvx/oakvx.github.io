import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { stop } = await carica(['assets/nero/stop.js']);
const j = JSON.stringify;

test('passo: tre scorri portano al passo tuo e lì aspettano', () => {
    let s = { attivo: 0, attesa: null };
    for (let i = 0; i < 3; i++) s = stop.passo(s, 'scorri', 5, 3);
    assert.equal(j(s), j({ attivo: 3, attesa: 3 }));
    assert.equal(j(stop.passo(s, 'scorri', 5, 3)), j({ attivo: 3, attesa: 3 }));
});

test('passo: si sblocca, poi scorri si ferma a totale - 1', () => {
    let s = stop.passo({ attivo: 3, attesa: 3 }, 'si', 5, 3);
    assert.equal(j(s), j({ attivo: 4, attesa: null }));
    assert.equal(j(stop.passo(s, 'scorri', 5, 3)), j({ attivo: 4, attesa: null }));
});

test('passo: si senza attesa non cambia nulla e lo stato non viene mutato', () => {
    const s = { attivo: 1, attesa: null };
    assert.equal(j(stop.passo(s, 'si', 5, 3)), j({ attivo: 1, attesa: null }));
    stop.passo({ attivo: 2, attesa: null }, 'scorri', 5, 3);
    assert.equal(j(s), j({ attivo: 1, attesa: null }));
});

test('passo: configurazione della pagina (tuo = 2), il sì è limitato a totale - 1', () => {
    let s = { attivo: 0, attesa: null };
    for (let i = 0; i < 2; i++) s = stop.passo(s, 'scorri', 5, 2);
    assert.equal(j(s), j({ attivo: 2, attesa: 2 }));
    assert.equal(j(stop.passo(s, 'scorri', 5, 2)), j(s));
    s = stop.passo(s, 'si', 5, 2);
    assert.equal(j(s), j({ attivo: 3, attesa: null }));
    assert.equal(j(stop.passo(s, 'scorri', 5, 2)), j({ attivo: 4, attesa: null }));
    assert.equal(j(stop.passo({ attivo: 4, attesa: 4 }, 'si', 5, 4)), j({ attivo: 4, attesa: null }));
});
