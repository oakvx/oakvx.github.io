import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { agenda: a } = await carica('assets/nero/agenda.js');

function sovrapposti(x, y) {
    return x.corsia === y.corsia && x.inizio < y.inizio + y.durata && y.inizio < x.inizio + x.durata;
}

test('incastra: [2, 3, 2] in 5 non si sovrappone, resta in ordine e usa due corsie', () => {
    const r = a.incastra([2, 3, 2], 5);
    assert.equal(r.length, 3);
    assert.equal(JSON.stringify(r.map((b) => b.durata)), JSON.stringify([2, 3, 2]));
    for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
        assert.ok(!sovrapposti(r[i], r[j]), `${i} ${j}`);
    }
    assert.ok(Math.max(...r.map((b) => b.corsia)) + 1 <= 2);
});

test('incastra: ogni blocco sta dentro la giornata e nella prima corsia utile', () => {
    const r = a.incastra([2, 3, 2], 5);
    assert.equal(JSON.stringify(r), JSON.stringify([
        { inizio: 0, durata: 2, corsia: 0 },
        { inizio: 2, durata: 3, corsia: 0 },
        { inizio: 0, durata: 2, corsia: 1 },
    ]));
    r.forEach((b) => assert.ok(b.inizio + b.durata <= 5));
});

test('incastra: casi generici senza sovrapposizioni, anche con blocchi più lunghi della giornata', () => {
    const r = a.incastra([4, 4, 1, 6, 2, 3, 3, 1], 5);
    assert.equal(r.length, 8);
    for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) assert.ok(!sovrapposti(r[i], r[j]));
    assert.equal(JSON.stringify(a.incastra([], 5)), '[]');
});

test('fase: normalizza in [0, 1]', () => {
    assert.equal(a.fase(0, 1, 3), 0);
    assert.equal(a.fase(2, 1, 3), 0.5);
    assert.equal(a.fase(9, 1, 3), 1);
    assert.equal(a.fase(5, 2, 2), 1);
});

test('lo script dell\'agenda si risolve a un file vero nelle pagine it e en', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const radice = path.resolve(import.meta.dirname, '../..');
    for (const pagina of ['projects/beautify/index.html', 'en/projects/beautify/index.html']) {
        const html = fs.readFileSync(path.join(radice, pagina), 'utf8');
        const m = html.match(/<script src="([^"]*agenda\.js)"/);
        assert.ok(m, pagina);
        const file = m[1].startsWith('/') ? path.join(radice, m[1]) : path.resolve(radice, path.dirname(pagina), m[1]);
        assert.ok(fs.existsSync(file), `${pagina} -> ${file}`);
    }
});
