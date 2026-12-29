import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { carica } from './carica.mjs';
import { fileURLToPath } from 'node:url';

const { prismaCalcoli: k } = await carica('assets/prisma/prisma-calcoli.js');
const vicino = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('geometria: θ = 360/N e apotema dal numero di facce e dall’altezza', () => {
    const g = k.geometria(7, 900);
    assert.equal(g.m, 7);
    vicino(g.theta, 360 / 7);
    vicino(g.r, 450 / Math.tan(Math.PI / 7));
});

test('geometria: le facce restano a filo, qualunque N', () => {
    // il lato del poligono di apotema R è 2·R·tan(π/M): deve valere H
    for (const n of [3, 4, 7, 12, 30]) {
        const g = k.geometria(n, 768);
        vicino(2 * g.r * Math.tan(Math.PI / g.m), 768, 1e-6);
    }
});

test('geometria: con meno di tre sezioni il solido ha comunque tre facce', () => {
    for (const n of [0, 1, 2]) {
        const g = k.geometria(n, 800);
        assert.equal(g.m, 3);
        vicino(g.theta, 120);
        assert.equal(g.n, n);
    }
});

test('geometria: si guarda da dentro, l’occhio resta nel prisma', () => {
    for (const n of [3, 4, 7, 12, 30]) {
        const g = k.geometria(n, 900);
        // l'occhio (a distanza «prospettiva» dalla faccia davanti) sta oltre il centro ma dentro il solido
        assert.ok(g.prospettiva > g.r && g.prospettiva <= g.r * 1.8 + 1e-9, `${n}: ${g.prospettiva} / ${g.r}`);
    }
    assert.ok(k.geometria(20, 900).prospettiva > k.geometria(4, 900).prospettiva);
});

test('trasformazioni: la faccia i sta davanti quando il progresso vale i', () => {
    const g = k.geometria(6, 900);
    assert.equal(k.faccia(2, g), `rotateX(120.0000deg) translateZ(${(-g.r).toFixed(3)}px)`);
    assert.equal(k.solido(2, g), `translateZ(${g.r.toFixed(3)}px) rotateX(-120.0000deg)`);
});

test('snap: oltre un terzo si va avanti, prima si torna', () => {
    assert.equal(k.scegli(2.30, 1, 0, 7), 2);
    assert.equal(k.scegli(2.36, 1, 0, 7), 3);
    // verso l'alto il terzo si conta dall'altra parte
    assert.equal(k.scegli(2.70, -1, 0, 7), 3);
    assert.equal(k.scegli(2.64, -1, 0, 7), 2);
});

test('snap: una spinta decisa basta anche sotto il terzo, ma solo nel suo verso', () => {
    assert.equal(k.scegli(1.15, 1, 2.5, 7), 2);
    assert.equal(k.scegli(1.85, -1, -2.5, 7), 1);
    assert.equal(k.scegli(1.15, 1, -2.5, 7), 1);
    assert.equal(k.scegli(1.15, 1, 1.0, 7), 1);
});

test('snap: ai bordi non si esce dal prisma e a riposo non si muove niente', () => {
    assert.equal(k.scegli(6, 1, 9, 7), 6);
    assert.equal(k.scegli(0, -1, -9, 7), 0);
    assert.equal(k.scegli(3.0005, 1, 9, 7), 3);
    assert.equal(k.scegli(-1, -1, 0, 7), 0);
    assert.equal(k.scegli(99, 1, 0, 7), 6);
});

test('durata: tra 500 e 700 ms', () => {
    assert.equal(k.durata(0.1), 500);
    assert.equal(k.durata(-6), 700);
    assert.ok(k.durata(1) >= 500 && k.durata(1) <= 700);
});

test('molla: arriva al bersaglio e si ferma', () => {
    let [x, v] = [0, 0];
    for (let i = 0; i < 240; i++) [x, v] = k.molla(x, v, 1, 190, k.smorza(190, 0.62), 1 / 60);
    vicino(x, 1, 1e-3);
    vicino(v, 0, 1e-2);
});

test('molla: elastica, rimbalza poco oltre il bersaglio', () => {
    let [x, v] = [0, 0], max = 0;
    for (let i = 0; i < 240; i++) { [x, v] = k.molla(x, v, 1, 190, k.smorza(190, 0.62), 1 / 60); max = Math.max(max, x); }
    assert.ok(max > 1.01 && max < 1.12, `picco ${max}`);
});

test('molla: stabile anche con fotogrammi lenti', () => {
    let [x, v] = [0, 0];
    for (let i = 0; i < 40; i++) [x, v] = k.molla(x, v, 1, 300, k.smorza(300, 0.55), 0.25);
    assert.ok(Number.isFinite(x) && Math.abs(x - 1) < 1e-2, `${x}`);
});

for (const file of ['index.html', 'en/index.html']) {
    test(`${file}: carica il prisma prima di nero.js`, () => {
        const html = leggi(file);
        const calcoli = html.indexOf('prisma/prisma-calcoli.js'), prisma = html.indexOf('prisma/prisma.js'), nero = html.indexOf('nero/nero.js');
        assert.ok(calcoli > 0 && prisma > calcoli && nero > prisma, 'ordine degli script');
        assert.match(html, /<link rel="stylesheet" href="[^"]*prisma\/prisma\.css">/);
        assert.ok(html.indexOf('prisma/prisma.css') > html.indexOf('muro/muro.css'), 'prisma.css dopo muro.css');
    });

    test(`${file}: ultimi commit scritti a mano, senza merge né bot`, () => {
        const html = leggi(file);
        const i = html.indexOf('data-prism-log');
        assert.ok(i > 0);
        const elenco = html.slice(i, html.indexOf('</ol>', i));
        const voci = elenco.match(/class="prism-log__voce"/g) || [];
        assert.ok(voci.length >= 1 && voci.length <= 5, `${voci.length} voci`);
        assert.doesNotMatch(elenco, /Merge pull request|Update public social counts/);
    });
}

// il magazzino resta fuori: nessuna sua pagina carica il prisma
const magazzino = [];
const giu = d => readdirSync(d).forEach(f => { const p = path.join(d, f); if (statSync(p).isDirectory()) giu(p); else if (f.endsWith('.html')) magazzino.push(p); });
for (const d of ['magazzino', 'en/magazzino']) giu(fileURLToPath(new URL('../../' + d, import.meta.url)));
test('il magazzino non carica il prisma', () => {
    assert.ok(magazzino.length > 0);
    for (const f of magazzino) assert.ok(!readFileSync(f, 'utf8').includes('prisma/'), f);
});

test('versione leggera: scatta se la rotazione arranca, non per un singhiozzo', () => {
    const giri = (n, dt, l) => { let si = false; for (let i = 0; i < n; i++) si = l(typeof dt === 'function' ? dt(i) : dt) || si; return si; };
    assert.equal(giri(400, 1 / 60, k.creaLentezza()), false);
    assert.equal(giri(400, i => (i % 9 === 0 ? 0.2 : 1 / 60), k.creaLentezza()), false);
    assert.equal(giri(400, 5, k.creaLentezza()), false);
    assert.equal(giri(20, 1 / 25, k.creaLentezza()), true);
});

test('i contenitori del prisma lasciano passare i clic: <main> sta fra chi guarda e la faccia davanti', () => {
    const css = leggi('assets/prisma/prisma.css').replace(/\/\*[^]*?\*\//g, '');
    const regola = (sel, val) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].some(([, s, corpo]) =>
        s.split(',').some(x => x.trim() === sel) && new RegExp(`pointer-events:\\s*${val}\\b`).test(corpo));
    for (const c of ['.prism-solido', '.prism-main']) assert.ok(regola(`.prism-on ${c}`, 'none'), `${c} si prende i clic`);
    assert.ok(regola('.prism-on .prism-faccia--attiva', 'auto'), 'la faccia davanti deve potersi toccare');
});
