import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carica } from './carica.mjs';

const { skylineCalcoli: k } = await carica('assets/nero/skyline-calcoli.js');
const uguale = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));

test('altezze: radice quadrata del rapporto col massimo', () => {
    uguale(k.altezze([0, 4, 16], 10), [0, 5, 10]);
});
test('altezze: array vuoto', () => {
    uguale(k.altezze([], 10), []);
});
test('altezze: niente NaN quando il massimo è 0', () => {
    uguale(k.altezze([0, 0], 10), [0, 0]);
});

const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
for (const file of ['index.html', 'en/index.html']) {
    test(`${file}: carica lo skyline dei commit`, () => {
        const html = leggi(file);
        assert.match(html, /<script src="[^"]*nero\/skyline-calcoli\.js" defer><\/script>/);
        assert.match(html, /<script type="module" src="[^"]*nero\/skyline\.js"><\/script>/);
        assert.ok(html.includes('data-skyline'), 'contenitore della scena');
    });
}

test('griglia: un giorno per cella, settimane da lunedì', () => {
    // 2026-11-04 è mercoledì, 2026-11-10 martedì
    const g = k.griglia({ '2026-11-04': 3, '2026-11-09': 1 }, '2026-11-10');
    assert.equal(g.length, 7);
    uguale(g[0], { data: '2026-11-04', c: 3, x: 0, z: 2 });
    uguale(g[5], { data: '2026-11-09', c: 1, x: 1, z: 0 });
    uguale(g[6], { data: '2026-11-10', c: 0, x: 1, z: 1 });
    uguale(k.griglia({}, '2026-11-10'), []);
});

test('griglia: al massimo le ultime 53 settimane, colonne ricontate da 0', () => {
    // oggi 2026-11-10 (martedì): la settimana corrente parte lunedì 2026-11-09, la prima ammessa 52 settimane prima
    const g = k.griglia({ '2020-01-01': 5, '2025-11-10': 2, '2025-11-09': 9, '2026-11-10': 1 }, '2026-11-10');
    assert.equal(g[0].data, '2025-11-10');
    uguale([g[0].x, g[0].z], [0, 0]);
    assert.ok(!g.some(c => c.data < '2025-11-10'), 'niente celle più vecchie');
    assert.equal(g.length, 52 * 7 + 2);
    assert.equal(g[g.length - 1].x, 52);
    assert.equal(g.find(c => c.data === '2025-11-09'), undefined);
    uguale(g[g.length - 1], { data: '2026-11-10', c: 1, x: 52, z: 1 });
});
test('griglia: la storia corta non cambia', () => {
    const g = k.griglia({ '2026-10-01': 1 }, '2026-11-10');
    assert.equal(g[0].data, '2026-10-01');
    assert.equal(g[0].x, 0);
});
