import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { carica } from './carica.mjs';

const { spray } = await carica(['assets/nero/calcoli.js', 'assets/nero/spray.js']);

test('punti: n elementi dentro il raggio con r in [0.4, 1.6]', () => {
    const p = spray.punti(1, 50, 10);
    assert.equal(p.length, 50);
    for (const { dx, dy, r } of p) {
        assert.ok(dx * dx + dy * dy <= 100);
        assert.ok(r >= 0.4 && r <= 1.6);
    }
});
test('punti: deterministico, seme diverso cambia', () => {
    assert.equal(JSON.stringify(spray.punti(1, 20, 10)), JSON.stringify(spray.punti(1, 20, 10)));
    assert.notEqual(JSON.stringify(spray.punti(1, 20, 10)), JSON.stringify(spray.punti(2, 20, 10)));
});
test('punti: zero puntini', () => {
    assert.equal(JSON.stringify(spray.punti(1, 0, 10)), '[]');
});
test('punti: molti semi restano nel raggio', () => {
    for (let s = 0; s < 200; s++) for (const { dx, dy } of spray.punti(s, 30, 2.4)) assert.ok(dx * dx + dy * dy <= 2.4 * 2.4);
});

for (const [file, pre] of [['contatti/index.html', ''], ['en/contatti/index.html', '../']]) {
    test(`${file}: texture dei mattoni e script raggiungibili, canvas decorativo`, () => {
        const html = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
        assert.match(html, /<textarea[^>]*data-spray-campo/);
        assert.match(html, /<div[^>]*data-spray[^>]*aria-hidden="true"/);
        const tex = html.match(/src="([^"]*texture\/mattoni\/diff\.jpg)"/);
        assert.ok(tex, 'texture');
        assert.ok(html.includes('nero/spray.js'));
        // il percorso, risolto dalla cartella della pagina, deve cadere su un file vero
        const dir = new URL('../../' + file.replace(/[^/]*$/, ''), import.meta.url);
        assert.ok(existsSync(new URL(tex[1].startsWith('/') ? '../..' + tex[1] : tex[1], tex[1].startsWith('/') ? import.meta.url : dir)), tex[1]);
    });
}
