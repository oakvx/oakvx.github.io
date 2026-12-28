import test from 'node:test';
import assert from 'node:assert/strict';
import { luceDelGiorno, leggiOra, minutiASassuolo, MOMENTI, TAPPE } from '../../assets/lago/giorno.js';

test('i quattro momenti cadono alle ore giuste', () => {
    assert.equal(luceDelGiorno(7 * 60).momento, 'alba');
    assert.equal(luceDelGiorno(12 * 60).momento, 'giorno');
    assert.equal(luceDelGiorno(18.5 * 60).momento, 'tramonto');
    assert.equal(luceDelGiorno(23 * 60).momento, 'notte');
    assert.equal(luceDelGiorno(3 * 60).momento, 'notte');
});
test('la luce viene da sinistra all’alba e da destra al tramonto', () => {
    assert.ok(luceDelGiorno(7 * 60).dir[0] < -0.4);
    assert.ok(luceDelGiorno(18.5 * 60).dir[0] > 0.4);
    assert.ok(luceDelGiorno(12 * 60).dir[1] > 0.9);
});
test('la direzione è sempre lunga 1 e punta in alto', () => {
    for (let m = 0; m < 1440; m += 17) {
        const d = luceDelGiorno(m).dir;
        assert.ok(Math.abs(Math.hypot(...d) - 1) < 1e-9);
        assert.ok(d[1] > 0.5);
    }
});
test('nessun salto: minuto dopo minuto i valori cambiano poco', () => {
    for (let m = 0; m < 1440; m++) {
        const a = luceDelGiorno(m), b = luceDelGiorno(m + 1);
        assert.ok(Math.abs(a.nebbia - b.nebbia) < 0.01, `nebbia a ${m}`);
        assert.ok(Math.abs(a.lucciole - b.lucciole) < 0.02, `lucciole a ${m}`);
        assert.ok(Math.abs(a.esposizione - b.esposizione) < 0.01, `esposizione a ${m}`);
    }
});
test('mezzanotte vale come le 24 e i minuti fuori scala si riportano nel giorno', () => {
    assert.deepEqual(luceDelGiorno(0), luceDelGiorno(1440));
    assert.deepEqual(luceDelGiorno(-60), luceDelGiorno(23 * 60));
});
test('lucciole: tante di notte, poche di giorno', () => {
    assert.ok(luceDelGiorno(23 * 60).lucciole > 0.9);
    assert.ok(luceDelGiorno(12 * 60).lucciole < 0.3);
});
test('ogni momento ha gli stessi campi e le tappe sono in ordine', () => {
    const chiavi = Object.keys(MOMENTI.notte).sort();
    for (const m of Object.values(MOMENTI)) assert.deepEqual(Object.keys(m).sort(), chiavi);
    for (let i = 1; i < TAPPE.length; i++) assert.ok(TAPPE[i][0] >= TAPPE[i - 1][0]);
});
test('leggiOra accetta HH:MM, H, HH.MM e scarta il resto', () => {
    assert.equal(leggiOra('19:30'), 19 * 60 + 30);
    assert.equal(leggiOra('7'), 7 * 60);
    assert.equal(leggiOra('06.05'), 6 * 60 + 5);
    assert.equal(leggiOra('24:00'), null);
    assert.equal(leggiOra('12:61'), null);
    assert.equal(leggiOra('mezzogiorno'), null);
    assert.equal(leggiOra(null), null);
});
test('minutiASassuolo usa il fuso di Roma', () => {
    // 10 dicembre, 11:15 UTC = 12:15 a Sassuolo (ora solare)
    assert.equal(minutiASassuolo(new Date('2026-12-10T11:15:00Z')), 12 * 60 + 15);
    // 10 luglio, 11:15 UTC = 13:15 (ora legale)
    assert.equal(minutiASassuolo(new Date('2026-07-10T11:15:00Z')), 13 * 60 + 15);
});
test('alba, tramonto e notte hanno i colori caldi scelti per le scene del sito', () => {
    assert.deepEqual(MOMENTI.tramonto.diffusione, [0.34, 0.115, 0.03]);
    assert.deepEqual(MOMENTI.alba.diffusione, [0.27, 0.13, 0.2]);
    assert.deepEqual(MOMENTI.notte.diffusione, [0.035, 0.05, 0.27]);
    assert.deepEqual(MOMENTI.giorno.diffusione, [0.03, 0.2, 0.14]);
    assert.equal(MOMENTI.tramonto.esposizione, 1.3);
    assert.equal(MOMENTI.alba.esposizione, 1.3);
});
