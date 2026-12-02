import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const w = {};
await carica('assets/magazzino/carte.js', w);
const { sudoku: S } = await carica('assets/magazzino/sudoku.js', w);

const valida = g => {
    for (let k = 0; k < 9; k++) {
        const r = new Set(), c = new Set(), b = new Set();
        for (let x = 0; x < 9; x++) {
            r.add(g[k * 9 + x]); c.add(g[x * 9 + k]);
            b.add(g[(Math.floor(k / 3) * 3 + Math.floor(x / 3)) * 9 + (k % 3) * 3 + (x % 3)]);
        }
        if (r.size !== 9 || c.size !== 9 || b.size !== 9) return false;
    }
    return g.every(v => v >= 1 && v <= 9);
};

test('parenti: ogni casella ne vede venti', () => {
    assert.ok(S.PARENTI.every(p => p.length === 20));
    assert.ok(S.PARENTI[0].includes(8) && S.PARENTI[0].includes(72) && S.PARENTI[0].includes(20) && !S.PARENTI[0].includes(30));
});

test('nuova: soluzione valida, dati coerenti, soluzione unica, numeri dati per livello', () => {
    for (const [livello, dati] of [['facile', 40], ['medio', 32], ['difficile', 26]]) {
        const t0 = Date.now();
        const s = S.nuova(17, { livello });
        assert.ok(valida(s.soluzione));
        assert.ok(s.dati.every((v, i) => !v || v === s.soluzione[i]));
        assert.equal(S.soluzioni(s.dati), 1);
        const quanti = s.dati.filter(Boolean).length;
        assert.ok(quanti >= dati && quanti <= dati + 6, `${livello}: ${quanti} numeri dati`);
        assert.ok(Date.now() - t0 < 4000, 'si genera in fretta');
    }
    assert.deepEqual([...S.nuova(5).dati], [...S.nuova(5).dati], 'stesso seme, stessa griglia');
});

test('metti: niente sui numeri dati; toglie la nota dai parenti; partita vinta con l’ultimo numero', () => {
    let s = S.nuova(3);
    const data = s.dati.findIndex(Boolean), vuota = s.dati.findIndex(v => !v);
    assert.equal(S.metti(s, data, 1), s);
    const v = s.soluzione[vuota], parente = S.PARENTI[vuota].find(j => !s.dati[j]);
    s = S.nota(s, parente, v);
    assert.ok(s.note[parente] & (1 << v));
    s = S.metti(s, vuota, v, 1000);
    assert.equal(s.valori[vuota], v);
    assert.equal(s.note[parente] & (1 << v), 0);
    assert.equal(s.inizio, 1000);
    for (let i = 0; i < 81; i++) if (!s.valori[i]) s = S.metti(s, i, s.soluzione[i], 9000);
    assert.equal(s.fase, 'vinta');
    assert.equal(S.secondi(s, 99999), 8);
});

test('conflitti: un numero ripetuto in riga, colonna o riquadro si vede', () => {
    let s = S.nuova(4);
    const i = s.dati.findIndex(v => !v);
    const parenteDato = S.PARENTI[i].find(j => s.dati[j]);
    s = S.metti(s, i, s.dati[parenteDato]);
    const c = S.conflitti(s);
    assert.ok(c.has(i) && c.has(parenteDato));
    s = S.metti(s, i, 0);
    assert.equal(S.conflitti(s).size, 0);
});

test('nota e aiuto: le note solo su caselle vuote; l’aiuto scrive il numero giusto e si conta', () => {
    let s = S.nuova(6);
    const i = s.dati.findIndex(v => !v);
    s = S.nota(S.nota(s, i, 4), i, 7);
    assert.deepEqual([...S.bit(s.note[i])], [4, 7]);
    s = S.aiuto(s, i);
    assert.equal(s.valori[i], s.soluzione[i]);
    assert.equal(s.note[i], 0);
    assert.equal(s.aiuti, 1);
    assert.equal(S.nota(s, i, 2), s, 'su un numero non si prendono appunti');
    assert.equal(S.conti(s)[s.soluzione[i]], s.dati.filter(v => v === s.soluzione[i]).length + 1);
});
