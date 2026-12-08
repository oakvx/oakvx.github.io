import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { carica } from './carica.mjs';

const { lineaTempo: l } = await carica('assets/nero/linea-tempo.js');
const parole = [{ t: 0, testo: 'a' }, { t: 1, testo: 'b' }, { t: 2, testo: 'c' }];

test('parolaAl: prima, sopra, in mezzo, oltre la fine, vuoto', () => {
    assert.equal(l.parolaAl(-1, parole), -1);
    assert.equal(l.parolaAl(0, parole), 0);
    assert.equal(l.parolaAl(1, parole), 1);
    assert.equal(l.parolaAl(1.5, parole), 1);
    assert.equal(l.parolaAl(5, parole), 2);
    assert.equal(l.parolaAl(3, []), -1);
});

test('la pagina brat carica lo script e ha il comando con etichetta tradotta', () => {
    for (const p of ['projects/brat-animator/index.html', 'en/projects/brat-animator/index.html']) {
        const html = fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
        const m = html.match(/<script src="([^"]*linea-tempo\.js)" defer>/);
        assert.ok(m, p + ': script mancante');
        const base = new URL('../../' + p, import.meta.url);
        const file = m[1].startsWith('/') ? new URL('../..' + m[1], import.meta.url) : new URL(m[1], base);
        assert.ok(fs.existsSync(file), p + ': file inesistente ' + m[1]);
        const i = html.indexOf('linea-tempo.js'), n = html.indexOf('nero/nero.js');
        assert.ok(i > 0 && i < n, p + ': linea-tempo.js deve stare prima di nero.js');
        assert.match(html, /<input[^>]*type="range"[^>]*data-lyric-range/);
    }
    assert.match(fs.readFileSync(new URL('../../assets/nero/i18n-en.js', import.meta.url), 'utf8'), /'brat\.lyricRange'/);
});
