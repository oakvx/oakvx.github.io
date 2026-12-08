import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carica } from './carica.mjs';

const { lucchettoCalcoli: l } = await carica('assets/nero/lucchetto-calcoli.js');

test('arco: aperto a 0.9 prima dell’elenco, chiuso a 0 dopo', () => {
    assert.equal(l.arco(0), 0.9);
    assert.equal(l.arco(1), 0);
    assert.equal(l.arco(-1), 0.9);
    assert.equal(l.arco(2), 0);
});
test('arco: a metà elenco, metà apertura (smoothstep)', () => {
    assert.ok(Math.abs(l.arco(0.5) - 0.45) < 1e-9, `arco(0.5) = ${l.arco(0.5)}`);
});
test('arco: decrescente lungo l’elenco', () => {
    const v = Array.from({ length: 10 }, (_, i) => l.arco(i / 9));
    for (let i = 1; i < v.length; i++) assert.ok(v[i] < v[i - 1], `arco(${i}/9) = ${v[i]} non scende da ${v[i - 1]}`);
});

const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
for (const file of ['sicurezza/index.html', 'en/sicurezza/index.html']) {
    test(`${file}: carica il lucchetto`, () => {
        const html = leggi(file);
        assert.ok(html.includes('lucchetto.js'), 'lucchetto.js');
        assert.match(html, /<script src="[^"]*nero\/lucchetto-calcoli\.js" defer><\/script>/);
        assert.match(html, /<script type="module" src="[^"]*nero\/lucchetto\.js"><\/script>/);
        assert.ok(html.includes('data-lucchetto'), 'sezione del lucchetto');
    });
}
