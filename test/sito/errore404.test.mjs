import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const html = readFileSync('404.html', 'utf8');
const css = readFileSync('assets/nero/nero.css', 'utf8');

test('404: muro404 e campo di punti presenti', () => {
    assert.ok(html.includes('muro404'));
    assert.ok(html.includes('data-campo'));
    assert.ok(html.includes('Qui non c’è niente.'));
});

test('404: il CSS ha il clip-path per .muro404', () => {
    const m = css.match(/\.muro404\s*\{[^}]*\}/);
    assert.ok(m && /clip-path:\s*polygon/.test(m[0]));
});

test('404: il foglio di stile e la texture si risolvono a qualsiasi profondita', () => {
    const href = html.match(/href="([^"]*nero\.css)"/)[1];
    assert.ok(href.startsWith('/'), 'il CSS deve essere root-assoluto');
    const cssFile = resolve('.', href.slice(1));
    const url = css.match(/\.muro404\s*\{[^}]*url\("([^"]+)"\)/)[1];
    const file = url.startsWith('/') ? resolve('.', url.slice(1)) : resolve(dirname(cssFile), url);
    assert.ok(existsSync(file), file);
    for (const f of ['404.html', 'en/404.html']) {
        const h = readFileSync(f, 'utf8');
        for (const [, v] of h.matchAll(/(?:src|href)="([^"#]+)"/g)) {
            if (/^(https?:|mailto:|data:|tel:)/.test(v)) continue;
            assert.ok(v.startsWith('/'), `${f}: percorso relativo ${v}`);
        }
    }
});
