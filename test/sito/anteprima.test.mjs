import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { anteprima } = await carica(['assets/nero/calcoli.js', 'assets/nero/anteprima.js']);

test('posto: in alto a sinistra la scheda resta a 16 px dai bordi', () => {
    assert.equal(JSON.stringify(anteprima.posto(10, 10, 300, 200, 1000, 800)), JSON.stringify({ x: 16, y: 16 }));
});

test('posto: in basso a destra la scheda resta a 16 px dai bordi', () => {
    assert.equal(JSON.stringify(anteprima.posto(990, 790, 300, 200, 1000, 800)), JSON.stringify({ x: 684, y: 584 }));
});

test('posto: dentro la finestra non tocca niente', () => {
    assert.equal(JSON.stringify(anteprima.posto(400, 300, 300, 200, 1000, 800)), JSON.stringify({ x: 400, y: 300 }));
});

test('posto: se la scheda è più grande della finestra vince il margine sinistro/alto', () => {
    assert.equal(JSON.stringify(anteprima.posto(50, 50, 2000, 2000, 1000, 800)), JSON.stringify({ x: 16, y: 16 }));
});

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

for (const [pagina, aspetto] of [['lavori/index.html', 'it'], ['en/lavori/index.html', 'en']]) {
    test(`data-anteprima in ${pagina} punta a file che esistono`, () => {
        const html = fs.readFileSync(path.join(RADICE, pagina), 'utf8');
        const percorsi = [...html.matchAll(/data-anteprima="([^"]+)"/g)].map(m => m[1]);
        assert.equal(percorsi.length, 6, aspetto);
        for (const p of percorsi) {
            const file = p.startsWith('/') ? path.join(RADICE, p) : path.join(RADICE, path.dirname(pagina), p);
            assert.ok(fs.existsSync(file), `${p} -> ${file}`);
        }
    });
}
