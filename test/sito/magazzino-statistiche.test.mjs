import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const memoria = (iniziale = {}) => {
    const m = new Map(Object.entries(iniziale));
    return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m };
};
const nuove = async storage => {
    const { statistiche } = await carica('assets/magazzino/statistiche.js', { CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } }, dispatchEvent() {} });
    return statistiche.crea(storage);
};

test('i record vecchi del sudoku si leggono senza toccarli', async () => {
    const st = memoria({ 'oakvx-partita-sudoku-record-v1': '{"facile":312,"medio":540}' });
    const s = await nuove(st);
    assert.equal(s.tutte().sudoku.migliorTempo, 312);
    assert.equal(st.getItem('oakvx-partita-sudoku-record-v1'), '{"facile":312,"medio":540}');
});

test('partita: giocate, vinte, tempo migliore, gettoni', async () => {
    const s = await nuove(memoria());
    s.partita('briscola', { vinta: true });
    s.partita('briscola', { vinta: false });
    s.partita('campo-minato', { vinta: true, tempo: 90 });
    s.partita('campo-minato', { vinta: true, tempo: 70 });
    s.partita('campo-minato', { vinta: false, tempo: 10 });
    s.partita('blackjack', { vinta: true, gettoni: 50 });
    const t = s.tutte();
    assert.equal(t.briscola.giocate, 2); assert.equal(t.briscola.vinte, 1);
    assert.equal(t['campo-minato'].migliorTempo, 70, 'una partita persa non fa record');
    assert.equal(t.blackjack.gettoniVinti, 50);
});

test('perSql: righe ordinate per gioco, nel formato di player_stats', async () => {
    const s = await nuove(memoria());
    s.partita('sudoku', { vinta: true, tempo: 300 });
    s.partita('briscola', { vinta: true });
    const r = JSON.parse(JSON.stringify(s.perSql()));
    assert.deepEqual(r.map(x => x[0]), ['briscola', 'sudoku']);
    assert.deepEqual(r[1].slice(0, 5), ['sudoku', 1, 1, 300, 0]);
});

test('storage bloccato: si continua in memoria', async () => {
    const rotto = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
    const s = await nuove(rotto);
    s.partita('scopa', { vinta: true });
    assert.equal(s.tutte().scopa.vinte, 1);
});
