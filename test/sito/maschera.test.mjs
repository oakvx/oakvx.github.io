import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { carica } from './carica.mjs';

const { maschera: m } = await carica(['assets/nero/calcoli.js', 'assets/nero/maschera.js']);
const leggi = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const css = leggi('assets/nero/nero.css');

test('raggio: vicino allarga del 40%', () => {
    assert.equal(m.raggio(false, 100), 100);
    assert.equal(m.raggio(true, 100), 140);
});

for (const p of ['com-era/index.html', 'en/com-era/index.html']) {
    test(`${p}: markup della maschera`, () => {
        const html = leggi(p);
        assert.match(html, /data-maschera/);
        assert.match(html, /maschera\.js/);
        // lo strato che sta sotto duplica il testo: nascosto agli screen reader
        assert.match(html, /class="maschera__vecchio"[^>]*aria-hidden="true"/);
        assert.doesNotMatch(html, /class="maschera__nuovo"[^>]*aria-hidden/);
    });
}

test('la maschera usa il radial-gradient della brief e la calma la ferma al centro', () => {
    assert.match(css, /radial-gradient\(circle at var\(--x\) var\(--y\), transparent var\(--r\), #000 calc\(var\(--r\) \+ 1px\)\)/);
    assert.match(css, /html\.calm \.maschera\s*\{[^}]*--x:\s*50%\s*!important[^}]*--y:\s*50%\s*!important[^}]*--r:\s*30cqmin\s*!important/);
});

test('la maschera è legata a .js: senza script resta il cerchio fisso', () => {
    assert.match(css, /\.maschera__nuovo\s*\{[^}]*mask-image/);
    assert.doesNotMatch(css, /\.js \.maschera__nuovo/);
});

test('gli asset della pagina esistono anche per en/', () => {
    for (const p of ['com-era/index.html', 'en/com-era/index.html']) {
        const base = new URL('../../' + p, import.meta.url);
        for (const [, src] of leggi(p).matchAll(/(?:src|href)="(\.\.\/[^"#?]+|\.\.\/\.\.\/[^"#?]+)"/g)) {
            if (!/\.(js|css|webp)$/.test(src)) continue;
            assert.ok(fs.existsSync(new URL(src, base)), `${p}: ${src}`);
        }
    }
});

test('i due strati hanno le stesse chiavi data-i18n e lo stesso testo (IT ed EN)', () => {
    const strato = (html, nome) => {
        const m = html.match(new RegExp(`<div class="maschera__${nome}"[^>]*>([\\s\\S]*?)</div>`));
        assert.ok(m, nome);
        return [...m[1].matchAll(/<p [^>]*data-i18n="([^"]+)"[^>]*>([^<]*)<\/p>/g)].map(([, k, t]) => [k, t.trim()]);
    };
    for (const p of ['com-era/index.html', 'en/com-era/index.html']) {
        const html = leggi(p);
        const v = strato(html, 'vecchio'), n = strato(html, 'nuovo');
        assert.ok(v.length >= 3, p);
        assert.equal(JSON.stringify(v), JSON.stringify(n), p);
    }
});

test('su touch il cerchio non si sposta al solo pointerdown; col mouse torna al centro', () => {
    const js = leggi('assets/nero/maschera.js');
    assert.match(js, /pointerType === 'touch'/);
    assert.match(js, /addEventListener\('pointerleave'/);
});
