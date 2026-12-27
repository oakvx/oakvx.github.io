import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENE, oreDi, scenaCasa, riva, metaCasa, leggiAcqua, apertura, metaCaso, ora } from '../../assets/sito/scene.js';

const NOMI = ['ora', 'lavori', 'yag', 'synk', 'piko', 'brat', 'percorso', 'contatti'];
const H = 900;
/* una Home finta: apertura lunga, poi sezioni alte uno schermo con mezzo schermo d'acqua fra l'una e l'altra */
const RIVE = (() => {
    let su = 0;
    return NOMI.map((nome, i) => {
        const alto = i ? H : H * 2.3, r = riva({ nome, su, alto }, H);
        su += alto + (i > 1 ? H / 2 : 0);
        return r;
    });
})();
const FONDO = RIVE.at(-1).giu;

test('le scene sono quelle del progetto', () => {
    const riga = (n, hh, meteo, v, velo) => {
        if (hh) assert.equal(ora(SCENE[n].m), hh, n); else assert.equal(SCENE[n].m, undefined, n);
        assert.equal(SCENE[n].meteo, meteo, n); assert.deepEqual(SCENE[n].v, v, n); assert.equal(SCENE[n].velo, velo, n);
    };
    riga('ora', null, null, [0, 0, 1], 0);
    riga('lavori', '17:50', 'sereno', [-0.3, -0.3, 0.84], 0.35);
    riga('yag', '18:35', 'sereno', [-0.7, -0.6, 0.55], 0.42);
    riga('synk', '23:00', 'pioggia', [0.8, -0.5, 0.55], 0.18);
    riga('piko', '07:00', 'nebbia', [0, 0.6, 0.5], 0.42);
    riga('brat', '12:30', 'sereno', [-0.8, 0.7, 0.55], 0.47);
    riga('percorso', '19:42', 'sereno', [0.6, 0.6, 0.6], 0.46);
    riga('contatti', null, null, [0, 0, 1], 0.54);
});
test('le ore vanno solo avanti, a qualunque ora si apra il sito', () => {
    for (let a = 0; a < 1440; a++) {
        const o = oreDi(a);
        for (let i = 1; i < NOMI.length; i++) assert.ok(o[NOMI[i]] > o[NOMI[i - 1]], `${a}: ${NOMI[i]}`);
        for (const n of NOMI) assert.equal(((o[n] % 1440) + 1440) % 1440, SCENE[n].m ?? a, `${a}: ${n}`);
    }
});
test('sul telefono il velo è più scuro di 0,10, ma solo dove c’è già', () => {
    for (const n of NOMI) {
        const v = SCENE[n].velo, t = scenaCasa(n, { telefono: true }).velo;
        assert.ok(Math.abs(t - (v > 0.15 ? v + 0.1 : v)) < 1e-9, n);
    }
});
test('l’apertura e i contatti hanno il tempo vero', () => {
    assert.equal(scenaCasa('ora', { meteoVero: 'neve' }).meteo, 'neve');
    assert.equal(scenaCasa('contatti', { meteoVero: 'neve' }).meteo, 'neve');
    assert.equal(scenaCasa('synk', { meteoVero: 'neve' }).meteo, 'pioggia');
});
test('scorrendo la Home niente salta e le ore non tornano indietro', () => {
    for (const adesso of [0, 500, 1069, 1070, 1090, 1115, 1150, 1182, 1439]) {
        const opz = { adesso, meteoVero: 'sereno', telefono: false };
        let p = metaCasa(0, H, RIVE, opz);
        assert.equal(p.m, adesso); assert.deepEqual(p.v, [0, 0, 1]); assert.equal(p.velo, 0);
        for (let y = 1; y < FONDO; y++) {
            const q = metaCasa(y, H, RIVE, opz);
            assert.ok(Math.abs(q.velo - p.velo) < 0.01, `velo a ${y}`);
            q.v.forEach((v, i) => assert.ok(Math.abs(v - p.v[i]) < 0.02, `inquadratura a ${y}`));
            assert.ok(q.m >= p.m - 1e-9, `ora a ${y} aprendo alle ${ora(adesso)}`);
            p = q;
        }
    }
});
test('l’ora al centro si vede solo nell’acqua fra un progetto e l’altro', () => {
    const viste = new Set();
    for (let y = 0; y < FONDO; y++) {
        const q = metaCasa(y, H, RIVE, { adesso: 600 });
        if (!q.passa) continue;
        const c = y + H / 2, i = RIVE.findIndex((r, k) => c >= r.giu && c < (RIVE[k + 1]?.su ?? 0));
        assert.ok(i >= 2, `ora visibile a ${y}`);
        viste.add(RIVE[i].nome);
    }
    assert.deepEqual([...viste], ['yag', 'synk', 'piko', 'brat', 'percorso']);
});
test('data-acqua si legge, e se è sbagliata lo dice', () => {
    assert.deepEqual(leggiAcqua('.8 -.4 .42 0 .5 pioggia'), { v: [0.8, -0.4, 0.42], m: 0, velo: 0.5, meteo: 'pioggia' });
    assert.equal(leggiAcqua('.1 .5 .62 35 .5').meteo, null);
    assert.throws(() => leggiAcqua('.1 .5'), /data-acqua/);
});
test('un caso studio parte dalla sua sezione, più vicino e più scuro, e arriva all’ultima scena', () => {
    const inizio = apertura('synk', { adesso: 600 });
    assert.ok(inizio.velo >= 0.5); assert.equal(inizio.v[2], 0.42); assert.equal(ora(inizio.m), '23:00'); assert.equal(inizio.meteo, 'pioggia');
    const rive = [['.8 -.4 .42 0 .5 pioggia', 900, 2400], ['0 .1 .66 60 .52 pioggia', 2400, 6000], ['.3 .8 .46 190 .5 sereno', 6000, 7500]].map(([t, su, giu]) => ({ ...leggiAcqua(t), su, giu }));
    assert.deepEqual(metaCaso(0, H, inizio, rive).v, inizio.v);
    const fine = metaCaso(6600, H, inizio, rive);
    assert.equal(ora(fine.m), '02:10'); assert.equal(fine.meteo, 'sereno');
    let p = metaCaso(0, H, inizio, rive);
    for (let y = 1; y < 6600; y++) {
        const q = metaCaso(y, H, inizio, rive);
        assert.ok(Math.abs(q.velo - p.velo) < 0.01 && q.m >= p.m - 1e-9, `a ${y}`);
        q.v.forEach((v, i) => assert.ok(Math.abs(v - p.v[i]) < 0.02, `inquadratura a ${y}`));
        p = q;
    }
});
test('l’ora si scrive sempre su due cifre', () => {
    assert.equal(ora(0), '00:00'); assert.equal(ora(1440 + 425), '07:05'); assert.equal(ora(-1), '23:59');
});
