import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { carica } from './carica.mjs';

const { matita: m } = await carica(['assets/nero/calcoli.js', 'assets/nero/matita.js']);

// coppie [x, y] di tutti i numeri del path
const punti = d => {
    const n = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    const p = [];
    for (let i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]);
    return p;
};

test('percorso: due passate predefinite, path che iniziano con M', () => {
    const d = m.percorso(200, 44, { seme: 1 });
    assert.equal(d.length, 2);
    d.forEach(s => assert.match(s, /^M/));
});
test('percorso: stesso seme stesse stringhe, seme diverso stringhe diverse', () => {
    assert.deepEqual(m.percorso(200, 44, { seme: 1 }), m.percorso(200, 44, { seme: 1 }));
    assert.notDeepEqual(m.percorso(200, 44, { seme: 1 }), m.percorso(200, 44, { seme: 2 }));
});
test('percorso: passate: 3 restituisce 3 stringhe', () => {
    assert.equal(m.percorso(200, 44, { seme: 1, passate: 3 }).length, 3);
});
test('percorso: coordinate dentro [-8, w + 8] × [-8, h + 8]', () => {
    for (const w of [40, 200, 900]) {
        const h = 44;
        for (let seme = 0; seme < 20; seme++) {
            for (const d of m.percorso(w, h, { seme, passate: 3 })) {
                for (const [x, y] of punti(d)) {
                    assert.ok(x >= -8 && x <= w + 8, `w=${w} seme=${seme} x=${x}`);
                    assert.ok(y >= -8 && y <= h + 8, `w=${w} seme=${seme} y=${y}`);
                }
            }
        }
    }
});
test('sottolinea: parte da M e finisce intorno a w', () => {
    const d = m.sottolinea(120, { seme: 2 });
    assert.match(d, /^M/);
    const p = punti(d);
    assert.ok(Math.abs(p.at(-1)[0] - 120) <= 4, `ultima x ${p.at(-1)[0]}`);
});
test('freccia: tre sottopercorsi (corpo e due tratti della punta)', () => {
    const d = m.freccia([0, 0], [80, 30], { seme: 3 });
    assert.equal((d.match(/M/g) || []).length, 3);
});
test('markup: data-matita su marchio, Magazzino, lingue e indice', async () => {
    for (const f of ['magazzino/index.html', 'en/magazzino/index.html', 'en/magazzino/scopa/index.html']) {
        const html = await fs.readFile(new URL(`../../${f}`, import.meta.url), 'utf8');
        for (const cls of ['testata__marchio', 'testata__magazzino', 'lingue', 'testata__indice']) {
            assert.match(html, new RegExp(`class="${cls}[^"]*"[^>]*data-matita[\\s>]`), `${f}: ${cls}`);
        }
    }
});
