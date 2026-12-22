import test from 'node:test';
import assert from 'node:assert/strict';
import { FERMO, LIVELLI, ULTIMO, creaRitmo, densita, partenza } from '../../assets/lago/ritmo.js';

/* un computer finto: a ogni livello ci mette `costo[livello]` ms; lo schermo ne mostra uno ogni 16,7 */
function gira(costo, secondi, livello = 1) {
    const r = creaRitmo(livello), storia = [livello];
    let t = 0;
    while (t < secondi && livello !== FERMO) {
        const atteso = 1 / LIVELLI[livello].fps;
        const dt = Math.max(atteso, Math.ceil(costo[livello] / 16.7 - 0.01) / 60);
        t += dt;
        const l = r.campione(dt, t, atteso);
        if (l !== null) { livello = l; storia.push(l); }
    }
    return { livello, storia };
}

test('un computer veloce arriva alla qualità piena e ci resta', () => {
    assert.deepEqual(gira([4, 3, 2, 2, 1, 1], 60).storia, [1, 0]);
});

test('uno lento scende in fretta a un livello che regge, senza andare su e giù', () => {
    const patata = [90, 45, 28, 15, 11, 9];
    const { livello, storia } = gira(patata, 60);
    assert.equal(livello, 3);
    assert.ok(storia.length <= 7, `troppi cambi: ${storia}`);
    assert.ok(patata[gira(patata, 3.5).livello] < 16.7);     // in tre secondi e mezzo è già fluido, compreso il beneficio del dubbio all'apertura
    // un tentativo in più all'inizio, mentre la pagina carica; poi in dieci minuti ci riprova solo qualche volta, sempre più di rado
    assert.ok(gira(patata, 600).storia.length <= 12);
});

test('se non regge niente resta la foto ferma; se l’ultimo livello basta, no', () => {
    assert.equal(gira([900, 500, 300, 200, 150, 90], 60).livello, FERMO);
    assert.equal(gira([300, 150, 90, 60, 40, 24], 60).livello, ULTIMO);
});

test('un singhiozzo isolato e la scheda nascosta non fanno cambiare niente', () => {
    const r = creaRitmo(0);
    for (let i = 0; i < 2000; i++) assert.equal(r.campione(i % 40 === 0 ? 0.08 : i % 333 === 0 ? 5 : 1 / 60, i / 60, 1 / 60), null);
});

test('quando cambia quello che si chiede, le misure vecchie non contano', () => {
    const r = creaRitmo(0);
    for (let i = 0; i < 40; i++) r.campione(1 / 30, i / 30, 1 / 30);   // sotto il velo: 30 al secondo, va bene così
    r.scorda();
    for (let i = 0; i < 200; i++) assert.equal(r.campione(i < 8 ? 1 / 30 : 1 / 60, 2 + i / 60, 1 / 60), null);
});

test('sotto il velo si può scendere ma non salire, e un livello ricordato non riprova subito quello sopra', () => {
    const v = creaRitmo(3);
    for (let i = 0; i < 3000; i++) assert.equal(v.campione(1 / 30, i / 30, 1 / 30, true), null);
    const lento = creaRitmo(3); let sceso = null;
    for (let i = 0; i < 100 && sceso === null; i++) sceso = lento.campione(1 / 12, i / 12, 1 / 30, true);
    assert.ok(sceso > 3);
    const r = creaRitmo(3, 0, true); let t = 0, salito = null;
    while (salito === null && t < 300) { t += 1 / 60; salito = r.campione(1 / 60, t, 1 / 60); }
    assert.equal(salito, 2);
    assert.ok(t > 115, `ha riprovato dopo ${t} s`);
});

test('un momento storto mentre la pagina si apre non abbassa la qualità, due di fila sì', () => {
    const r = creaRitmo(0); let t = 0;
    const giri = (n, dt) => { for (let i = 0; i < n; i++) { t += dt; const l = r.campione(dt, t, 1 / 60); if (l !== null) return l; } return null; };
    assert.equal(giri(44, 1 / 20), null);
    assert.equal(giri(24, 1 / 60), null);
    assert.equal(giri(24, 1 / 20), null);
    assert.ok(giri(24, 1 / 20) > 0);
});

test('ogni livello costa meno del precedente e nessuno passa il suo tetto di pixel', () => {
    for (let i = 1; i < LIVELLI.length; i++) for (const k of ['pixel', 'acqua', 'sotto', 'onde', 'passi']) assert.ok(LIVELLI[i][k] <= LIVELLI[i - 1][k], `${k} ${i}`);
    for (const [w, h, m] of [[1920, 1080, 1.75], [3840, 2160, 1.75], [390, 844, 1.5]]) for (let l = 0; l < LIVELLI.length; l++) {
        const d = densita(l, w, h, m);
        assert.ok(d <= m && w * h * d * d <= LIVELLI[l].pixel * 1.001);
    }
});

test('si riparte dall’ultima volta, ma la foto ferma scade in un’ora', () => {
    const ora = 1e12;
    assert.equal(partenza(`3,${ora - 864e5}`, '', ora), 3);
    assert.equal(partenza(`3,${ora - 30 * 864e5}`, '', ora), 1);
    assert.equal(partenza(`${FERMO},${ora - 6e5}`, '', ora), FERMO);
    assert.notEqual(partenza(`${FERMO},${ora - 72e5}`, '', ora), FERMO);
    for (const brutto of [null, '', 'x', '9,1', '3']) assert.equal(partenza(brutto, '', ora), 1);
    assert.equal(partenza(null, 'Google SwiftShader', ora), ULTIMO);
    assert.equal(partenza(null, 'ANGLE (Intel, Intel(R) HD Graphics 4000)', ora), 2);
});
