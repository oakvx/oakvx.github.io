import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const w = {};
await carica('assets/magazzino/carte.js', w);
const { solitario: S } = await carica('assets/magazzino/solitario.js', w);
const k = (seme, valore, scoperta = true) => ({ id: `${seme}-${valore}`, seme, valore, scoperta });
// gli oggetti arrivano da un altro contesto (vm): si confrontano come JSON
const j = x => JSON.parse(JSON.stringify(x));
const vuoto = (extra = {}) => ({ mazzo: [], scarti: [], basi: [[], [], [], []], colonne: [[], [], [], [], [], [], []], pesca: 1, mosse: 0, giri: 0, fase: 'gioco', ...extra });

test('nuova: sette colonne da 1 a 7, solo l’ultima scoperta, 24 nel mazzo', () => {
    const s = S.nuova(3);
    assert.deepEqual(j(s.colonne.map(c => c.length)), [1, 2, 3, 4, 5, 6, 7]);
    assert.ok(s.colonne.every(c => c.every((x, i) => x.scoperta === (i === c.length - 1))));
    assert.equal(s.mazzo.length, 24);
    const ids = new Set([...s.mazzo, ...s.colonne.flat()].map(c => c.id));
    assert.equal(ids.size, 52);
});

test('gira: una o tre carte; a mazzo finito lo scarto torna mazzo nello stesso ordine', () => {
    let s = vuoto({ mazzo: [k('cuori', 1, false), k('cuori', 2, false), k('cuori', 3, false), k('cuori', 4, false)] });
    s = S.gira(s);
    assert.deepEqual(j(s.scarti.map(c => c.valore)), [1]);
    s = S.gira(S.gira(S.gira(s)));
    assert.equal(s.mazzo.length, 0);
    s = S.gira(s);
    assert.deepEqual(j(s.mazzo.map(c => c.valore)), [1, 2, 3, 4]);
    assert.equal(s.giri, 1);
    const t = S.gira({ ...s, pesca: 3 });
    assert.deepEqual(j(t.scarti.map(c => c.valore)), [1, 2, 3]);
});

test('basi: asso su base vuota, poi lo stesso seme in salita; un altro seme no', () => {
    const s = vuoto({ scarti: [k('picche', 2)], basi: [[k('picche', 1)], [], [], []] });
    assert.ok(S.puo(s, { zona: 'scarti' }, { zona: 'base', i: 0 }));
    assert.ok(!S.puo(s, { zona: 'scarti' }, { zona: 'base', i: 1 }));
    const t = vuoto({ scarti: [k('cuori', 2)], basi: [[k('picche', 1)], [], [], []] });
    assert.ok(!S.puo(t, { zona: 'scarti' }, { zona: 'base', i: 0 }));
});

test('colonne: si scende alternando i colori; in una colonna vuota solo il re', () => {
    const s = vuoto({ colonne: [[k('fiori', 8)], [k('cuori', 7)], [k('quadri', 7)], [k('picche', 13)], [], [], []] });
    assert.ok(S.puo(s, { zona: 'colonna', i: 1, k: 0 }, { zona: 'colonna', i: 0 }));
    assert.ok(!S.puo(s, { zona: 'colonna', i: 0, k: 0 }, { zona: 'colonna', i: 1 }));
    assert.ok(S.puo(s, { zona: 'colonna', i: 3, k: 0 }, { zona: 'colonna', i: 4 }));
    assert.ok(!S.puo(s, { zona: 'colonna', i: 1, k: 0 }, { zona: 'colonna', i: 4 }));
});

test('sposta: una pila intera passa di colonna e la carta sotto si scopre', () => {
    const s = vuoto({ colonne: [[k('fiori', 3, false), k('cuori', 9), k('picche', 8)], [k('fiori', 10)], [], [], [], [], []] });
    const t = S.sposta(s, { zona: 'colonna', i: 0, k: 1 }, { zona: 'colonna', i: 1 });
    assert.deepEqual(j(t.colonne[1].map(c => c.valore)), [10, 9, 8]);
    assert.equal(t.colonne[0].length, 1);
    assert.equal(t.colonne[0][0].scoperta, true);
    assert.equal(t.mosse, 1);
    // una carta coperta non si prende
    assert.equal(S.sposta(s, { zona: 'colonna', i: 0, k: 0 }, { zona: 'colonna', i: 2 }), s);
});

test('meta: prima la base, poi una colonna con carte, il re già in cima non salta in una colonna vuota', () => {
    const s = vuoto({ scarti: [k('cuori', 1)], colonne: [[k('picche', 13)], [k('fiori', 6)], [k('cuori', 5)], [], [], [], []] });
    assert.deepEqual(j(S.meta(s, { zona: 'scarti' })), { zona: 'base', i: 0 });
    assert.deepEqual(j(S.meta(s, { zona: 'colonna', i: 2, k: 0 })), { zona: 'colonna', i: 1 });
    assert.equal(S.meta(s, { zona: 'colonna', i: 0, k: 0 }), null);
});

test('vittoria: l’ultimo re sulla base chiude la partita; metti a posto risolve una partita scoperta', () => {
    const semi = ['cuori', 'quadri', 'fiori', 'picche'];
    const colonne = [[], [], [], [], [], [], []];
    semi.forEach((seme, i) => { for (let v = 13; v >= 1; v--) colonne[i].push(k(seme, v)); });
    let s = vuoto({ colonne });
    assert.ok(S.risolvibile(s));
    let m, giri = 0;
    while ((m = S.versoBase(s)) && giri++ < 60) s = S.sposta(s, m.da, m.a);
    assert.equal(s.fase, 'vinta');
    assert.ok(s.basi.every(b => b.length === 13));
});

test('mosse e posizioni: elenco delle mosse possibili e posto di ogni carta', () => {
    const s = S.nuova(42);
    for (const m of S.mosse(s)) assert.ok(S.puo(s, m.da, m.a));
    const p = S.posizioni(s);
    assert.equal(p.size, 52);
    assert.equal(p.get(s.colonne[6][6].id).zona, 'colonna');
});
