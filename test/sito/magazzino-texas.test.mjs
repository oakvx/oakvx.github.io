import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const w = {};
const { carte: C } = await carica('assets/magazzino/carte.js', w);
const { texas: X } = await carica('assets/magazzino/texas.js', w);
const j = x => JSON.parse(JSON.stringify(x));

// 'As Kh' → carte; T = 10, A = asso
const SEMI = { c: 'cuori', q: 'quadri', f: 'fiori', p: 'picche' };
const VAL = { A: 1, K: 13, Q: 12, J: 11, T: 10 };
const k = s => s.split(' ').map(x => ({ seme: SEMI[x[1]], valore: VAL[x[0]] || Number(x[0]) }));
const v = s => X.valuta(k(s));

test('valuta: ogni categoria, le migliori cinque su sette', () => {
    assert.equal(v('Ac Kc Qc Jc Tc 2p 3q').rango, 8);
    assert.equal(v('9c 9q 9f 9p Kc 2p 3q').rango, 7);
    assert.equal(v('9c 9q 9f Kp Kc 2p 3q').rango, 6);
    assert.equal(v('2c 7c 9c Jc Kc 2p 3q').rango, 5);
    assert.equal(v('5c 6q 7f 8p 9c Kp Kq').rango, 4);
    assert.equal(v('5c 5q 5f 8p 9c Kp 2q').rango, 3);
    assert.equal(v('5c 5q 8f 8p 9c Kp 2q').rango, 2);
    assert.equal(v('5c 5q 7f 8p Tc Kp 2q').rango, 1);
    assert.equal(v('3c 5q 7f 8p Tc Kp 2q').rango, 0);
});

test('scala: l’asso vale anche uno, ma non gira (Q-K-A-2-3 no)', () => {
    assert.deepEqual(j(v('Ac 2q 3f 4p 5c Kp Kq').valori), [5]);
    assert.equal(v('Ac 2q 3f 4p 5c 6p Kq').valori[0], 6);
    assert.notEqual(v('Qc Kq Af 2p 3c 8p 9q').rango, 4);
    assert.equal(v('Ac 2c 3c 4c 5c 9p 9q').rango, 8);
});

test('spareggi: kicker, doppia coppia con la quinta carta, due tris fanno full', () => {
    assert.ok(v('Ac Aq Kf 7p 5c 3p 2q').punti > v('Ac Aq Qf 7p 5c 3p 2q').punti);
    assert.ok(v('Kc Kq 9f 9p Ac 3p 2q').punti > v('Kc Kq 9f 9p Qc 3p 2q').punti);
    // tre coppie: contano le due più alte e la carta più alta che resta
    assert.deepEqual(j(v('Kc Kq 9f 9p 4c 4p 2q').valori), [13, 9, 4]);
    assert.deepEqual(j(v('Kc Kq Kf 9p 9c 9q 2q').valori), [13, 9]);
    // colore contro colore: decide la quinta carta
    assert.ok(v('Ac Jc 9c 7c 5c 2p 3q').punti > v('Ac Jc 9c 7c 4c 2p 3q').punti);
    assert.equal(X.nomeMano(v('9c 9q 9f Kp Kc 2p 3q')), 'Full');
    assert.equal(X.nomeMano(v('9c 9q 9f Kp Kc 2p 3q'), 'en'), 'Full house');
});

// un mazzo in ordine noto: le prime carte vanno ai giocatori a partire da sinistra del mazziere
const mazzoCon = (...prime) => {
    const davanti = prime.flatMap(k);
    const resto = C.mazzoFrancese().filter(c => !davanti.some(d => d.seme === c.seme && d.valore === c.valore));
    return [...davanti, ...resto];
};
const tavolo4 = (gettoni = [200, 1000, 1000, 1000]) => X.tavolo(gettoni.map((g, i) => ({ nome: 'g' + i, gettoni: g })));

test('mano nuova: bottone, bui, due carte a testa, parla chi è a sinistra del buio grande', () => {
    const s = X.nuovaMano(tavolo4(), C.mazzoFrancese());
    assert.equal(s.dealer, 0);
    assert.equal(s.giocatori[1].puntata, 5);
    assert.equal(s.giocatori[2].puntata, 10);
    assert.equal(s.turno, 3);
    assert.ok(s.giocatori.every(g => g.mano.length === 2));
    assert.equal(X.piatto(s), 15);
    assert.equal(s.mazzo.length, 52 - 8);
    const s2 = X.nuovaMano({ ...s, fase: 'fine' }, C.mazzoFrancese());
    assert.equal(s2.dealer, 1);
});

test('in due il mazziere mette il buio piccolo e parla per primo prima del flop, per secondo dopo', () => {
    let s = X.nuovaMano(X.tavolo([{ nome: 'a', gettoni: 100 }, { nome: 'b', gettoni: 100 }]), C.mazzoFrancese());
    assert.equal(s.dealer, 0);
    assert.equal(s.giocatori[0].puntata, 5);
    assert.equal(s.turno, 0);
    s = X.agisci(s, { tipo: 'chiama' });
    assert.equal(s.turno, 1, 'il buio grande ha ancora la parola');
    s = X.agisci(s, { tipo: 'passa' });
    assert.equal(s.fase, 'flop');
    assert.equal(s.tavolo.length, 3);
    assert.equal(s.turno, 1);
});

test('giro di puntate: rilancio minimo, chi ha già parlato deve rispondere, tutti lasciano e uno vince', () => {
    let s = X.nuovaMano(tavolo4(), C.mazzoFrancese());
    assert.deepEqual(j(X.lecite(s)), { chiama: 10, passa: false, min: 20, max: 1000, rilancia: true });
    s = X.agisci(s, { tipo: 'rilancia', a: 30 });       // 3 rilancia di 20
    assert.equal(X.lecite(s).min, 50);
    s = X.agisci(s, { tipo: 'chiama' });                // 0
    s = X.agisci(s, { tipo: 'lascia' });                // 1
    s = X.agisci(s, { tipo: 'rilancia', a: 100 });      // 2 rilancia: 3 e 0 devono rispondere
    assert.equal(s.turno, 3);
    s = X.agisci(s, { tipo: 'lascia' });
    assert.equal(s.turno, 0);
    s = X.agisci(s, { tipo: 'lascia' });
    assert.equal(s.fase, 'fine');
    assert.equal(s.esito.mostra, false);
    assert.equal(s.giocatori[2].gettoni, 1000 + 30 + 30 + 5);
    assert.equal(s.giocatori.reduce((a, g) => a + g.gettoni, 0), 3200, 'i gettoni non si creano né spariscono');
});

test('tutti dentro: si scoprono le carte fino al river e vince la mano migliore', () => {
    // dealer 0; carte: 1, 2, 3, 0, poi di nuovo 1, 2, 3, 0
    const m = mazzoCon('2c', '7q', '8f', 'Ac', '3c', '7p', '9f', 'Aq', '4f', 'Kc', '5p', '9q', 'Jq', '6c', '2p', 'Qp');
    let s = X.nuovaMano(tavolo4([200, 1000, 1000, 1000]), m);
    assert.deepEqual(j(s.giocatori[0].mano.map(c => c.valore)), [1, 1]);
    s = X.agisci(s, { tipo: 'lascia' });                // 3
    s = X.agisci(s, { tipo: 'rilancia', a: 200 });      // 0 tutto dentro
    s = X.agisci(s, { tipo: 'chiama' });                // 1
    s = X.agisci(s, { tipo: 'lascia' });                // 2
    assert.equal(s.fase, 'fine');
    assert.equal(s.tavolo.length, 5);
    assert.equal(s.esito.mostra, true);
    assert.equal(s.giocatori[0].gettoni, 410);
});

test('piatti laterali: chi è dentro per meno vince solo quello che può coprire', () => {
    const s = X.tavolo([{ nome: 'a', gettoni: 0 }, { nome: 'b', gettoni: 0 }, { nome: 'c', gettoni: 0 }]);
    s.giocatori[0] = { ...s.giocatori[0], mano: k('Ac Aq'), messo: 50 };
    s.giocatori[1] = { ...s.giocatori[1], mano: k('Kc Kq'), messo: 200 };
    s.giocatori[2] = { ...s.giocatori[2], mano: k('2c 7q'), messo: 200, fuori: true };
    assert.deepEqual(j(X.piatti(s)), [{ importo: 150, chi: [0, 1] }, { importo: 300, chi: [1] }]);
});

test('pareggio: il piatto si divide', () => {
    // il tavolo fa scala, nessuno la migliora
    const m = mazzoCon('2c', '3q', '2q', '3c', 'X', 'Tc', 'Jq', 'Qf', 'X', 'Kp', 'X', 'Ac');
    const vero = m.map(c => c.valore ? c : null);
    // le 'X' sono carte bruciate: qualunque carta va bene
    const resto = C.mazzoFrancese().filter(c => !m.some(d => d.valore && d.seme === c.seme && d.valore === c.valore));
    const finale = vero.map(c => c || resto.pop());
    let s = X.nuovaMano(X.tavolo([{ nome: 'a', gettoni: 100 }, { nome: 'b', gettoni: 100 }]), finale);
    s = X.agisci(s, { tipo: 'chiama' });
    s = X.agisci(s, { tipo: 'rilancia', a: 15 });
    s = X.agisci(s, { tipo: 'chiama' });
    for (let i = 0; i < 6 && s.fase !== 'fine'; i++) s = X.agisci(s, { tipo: 'passa' });
    assert.equal(s.fase, 'fine');
    assert.deepEqual(j(s.esito.vinte), [20, 20]);
});

test('forza e decidi: una coppia d’assi vince quasi sempre contro una mano, i bot non fanno mosse illegali', () => {
    const rnd = C.generatore(7);
    const f = X.forza(k('Ac Aq'), [], 1, rnd, 400);
    assert.ok(f > .78 && f < .92, String(f));
    assert.ok(X.forza(k('7c 2q'), [], 1, rnd, 400) < .4);
    // cento mani tra bot: i gettoni restano 3200 e ogni mano finisce
    let s = tavolo4([800, 800, 800, 800]);
    const caratteri = ['prudente', 'aggressivo', 'calcolatore', 'calcolatore'];
    for (let mano = 0; mano < 60; mano++) {
        s.giocatori.forEach(g => { if (g.gettoni <= 0) g.gettoni = 800; });
        const totale = s.giocatori.reduce((a, g) => a + g.gettoni, 0);
        s = X.nuovaMano(s, C.mischia(C.mazzoFrancese(), rnd));
        for (let passi = 0; s.fase !== 'fine' && passi < 200; passi++) s = X.agisci(s, X.decidi(s, caratteri[s.turno], rnd));
        assert.equal(s.fase, 'fine');
        assert.equal(s.giocatori.reduce((a, g) => a + g.gettoni, 0), totale);
        assert.ok(s.giocatori.every(g => g.gettoni >= 0));
    }
});
