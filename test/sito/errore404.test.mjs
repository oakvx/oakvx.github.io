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
    assert.ok(!url.includes('gioco/'), 'copia dedicata, non la texture del gioco');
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

function poligoni() {
    const out = [];
    for (const m of css.matchAll(/clip-path:\s*polygon\(evenodd,([^;]*)\);/g)) {
        out.push(m[1].split(',').map(c => c.trim().split(/\s+/).map(v => v === '0' ? 0 : parseFloat(v))));
    }
    return out;
}
function dentro(pt, poly) {
    let d = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) d = !d;
    }
    return d;
}

test('404: il buco e uno solo, il resto del muro e opaco (desktop e verticale)', () => {
    const p = poligoni();
    assert.equal(p.length, 2);
    const centri = [[68, 35], [50, 38]];
    p.forEach((poly, i) => {
        assert.deepEqual(poly[poly.length - 1], [0, 0], 'chiusura sul bordo');
        for (const pt of [[10, 10], [25, 12], [5, 50], [95, 90], [30, 3]]) {
            assert.ok(dentro(pt, poly), `opaco ${pt} (variante ${i})`);
        }
        assert.ok(!dentro(centri[i], poly), `buco al centro (variante ${i})`);
    });
});
