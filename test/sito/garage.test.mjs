import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carica } from './carica.mjs';

const { garageCalcoli: g } = await carica('assets/nero/garage-calcoli.js');

test('fari: spenti a zero', () => {
    assert.equal(JSON.stringify(g.fari(false)), JSON.stringify({ intensita: 0, emissivo: 0 }));
});
test('fari: accesi a 2.2 di intensità e 1.6 di emissivo', () => {
    assert.equal(JSON.stringify(g.fari(true)), JSON.stringify({ intensita: 2.2, emissivo: 1.6 }));
});

const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
for (const file of ['projects/autoofficina/index.html', 'en/projects/autoofficina/index.html']) {
    test(`${file}: carica il garage`, () => {
        const html = leggi(file);
        assert.ok(html.includes('garage.js'), 'garage.js');
        assert.ok(!html.includes('nero/ventaglio.js'), 'ventaglio.js non serve più');
        assert.match(html, /<script src="[^"]*nero\/calcoli\.js" defer><\/script>/);
        assert.match(html, /<script src="[^"]*nero\/garage-calcoli\.js" defer><\/script>/);
        assert.match(html, /<script type="module" src="[^"]*nero\/garage\.js"><\/script>/);
        assert.ok(html.includes('garage__serranda'), 'serranda');
        assert.ok(html.includes('data-garage'), 'scena del garage');
    });
}
