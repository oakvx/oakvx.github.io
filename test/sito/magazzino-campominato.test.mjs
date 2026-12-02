import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const w = {};
await carica('assets/magazzino/carte.js', w);
const { campominato: M } = await carica('assets/magazzino/campominato.js', w);
const j = x => JSON.parse(JSON.stringify(x));

/** Una griglia piccola con le mine dove si vuole (già posate). */
function griglia(righe, colonne, mine) {
    const s = M.nuova(1);
    s.righe = righe; s.colonne = colonne; s.mine = mine.length; s.posate = true; s.inizio = 0;
    s.celle = Array.from({ length: righe * colonne }, (_, i) => ({ mina: mine.includes(i), aperta: false, bandiera: false, vicine: 0 }));
    s.celle.forEach((x, i) => { x.vicine = M.vicini(s, i).filter(k => s.celle[k].mina).length; });
    return s;
}

test('nuova: tre livelli, tutto coperto, mine non ancora posate', () => {
    for (const [l, L] of Object.entries(j(M.LIVELLI))) {
        const s = M.nuova(5, { livello: l });
        assert.equal(s.celle.length, L.righe * L.colonne);
        assert.ok(s.celle.every(x => !x.aperta && !x.mina));
        assert.equal(s.posate, false);
    }
    assert.equal(M.nuova(5, { livello: 'boh' }).livello, 'facile');
});

test('vicini: otto in mezzo, tre nell’angolo, cinque sul bordo', () => {
    const s = M.nuova(1);
    assert.equal(M.vicini(s, 40).length, 8);
    assert.equal(M.vicini(s, 0).length, 3);
    assert.equal(M.vicini(s, 4).length, 5);
});

test('primo tocco: mai una mina, né lì né intorno; numero giusto di mine; stesso seme, stesso campo', () => {
    for (let seme = 1; seme < 40; seme++) {
        const s = M.apri(M.nuova(seme, { livello: 'medio' }), 70, 1000);
        assert.equal(s.celle.filter(x => x.mina).length, 24);
        assert.ok(!s.celle[70].mina && M.vicini(s, 70).every(k => !s.celle[k].mina));
        assert.equal(s.fase === 'persa', false);
        assert.equal(s.inizio, 1000);
    }
    const a = M.apri(M.nuova(9), 0), b = M.apri(M.nuova(9), 0);
    assert.deepEqual(j(a.celle.map(x => x.mina)), j(b.celle.map(x => x.mina)));
});

test('cascata: uno zero apre tutto fino ai numeri, le mine restano coperte', () => {
    // 3x4, mina in fondo a destra
    const s = M.apri(griglia(3, 4, [11]), 0);
    assert.ok(s.celle.filter((_, i) => i !== 11).every(x => x.aperta));
    assert.equal(s.celle[11].aperta, false);
    assert.equal(s.fase, 'vinta');
    assert.equal(s.celle[11].bandiera, true, 'a fine partita le mine si segnano da sole');
});

test('mina: la partita finisce e si ricorda dove è scoppiata', () => {
    const s = M.apri(griglia(3, 3, [4, 0]), 4, 5000);
    assert.equal(s.fase, 'persa');
    assert.equal(s.scoppio, 4);
    assert.equal(s.fine, 5000);
    // a partita finita non si tocca più niente
    assert.equal(M.apri(s, 8), s);
    assert.equal(M.bandiera(s, 8), s);
});

test('bandierina: si mette e si toglie; una casella con bandierina non si apre; conta le mine restanti', () => {
    let s = griglia(3, 3, [0]);
    s = M.bandiera(s, 0);
    assert.equal(s.celle[0].bandiera, true);
    assert.equal(M.restanti(s), 0);
    assert.equal(M.apri(s, 0), s);
    s = M.bandiera(s, 0);
    assert.equal(s.celle[0].bandiera, false);
    assert.equal(M.restanti(s), 1);
});

test('accordo: sul numero con le bandierine giuste si aprono le altre vicine', () => {
    // riga di 3x3: mine in 0; il 4 ha un numero 1
    let s = griglia(3, 3, [0, 8]);
    s = M.apri(s, 1);
    assert.equal(s.celle[1].vicine, 1);
    // senza bandierina il tocco sul numero non fa niente
    assert.equal(M.apri(s, 1), s);
    s = M.bandiera(s, 0);
    s = M.apri(s, 1);
    assert.ok([2, 3, 4, 5].every(i => s.celle[i].aperta));
    assert.equal(s.fase, 'gioco');
});

test('secondi: zero prima di cominciare, poi il tempo fino alla fine', () => {
    const s = M.nuova(1);
    assert.equal(M.secondi(s, 99999), 0);
    const t = M.apri(s, 40, 1000);
    assert.equal(M.secondi(t, 4500), 3);
    const f = { ...t, fine: 11000 };
    assert.equal(M.secondi(f, 99999), 10);
});
