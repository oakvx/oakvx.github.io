import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const css = leggi('assets/nero/nero.css');

for (const file of ['metodo/index.html', 'en/metodo/index.html']) {
    test(`${file}: ogni principio e' una riga di diff`, () => {
        const html = leggi(file);
        for (const c of ['diff__riga--piu', 'diff__riga--meno', 'diff__riga--ctx']) {
            assert.equal(html.match(new RegExp('class="diff__riga ' + c, 'g'))?.length, 5, c);
        }
        assert.equal(html.match(/<div class="diff rivela">/g)?.length, 5);
        // i segni sono decorazione, il testo no
        assert.ok(html.includes('class="diff__segno" aria-hidden="true">+</span>'));
        assert.ok(html.includes('class="diff__segno" aria-hidden="true">-</span>'));
    });
}

test('il CSS: verde, calma e niente testo nascosto senza JS', () => {
    assert.ok(css.includes('html.calm .diff'));
    assert.ok(css.includes('#2fbf71'));
    assert.ok(css.includes('var(--cremisi-testo)'));
    assert.ok(css.includes('steps('));
    // il ritaglio esiste solo sotto .js
    for (const m of css.matchAll(/^([^{}\n]*)\{[^}]*clip-path:\s*inset\(0 100% 0 0\)/gm)) {
        assert.ok(m[1].trim().startsWith('.js '), m[1]);
    }
});

test('le traduzioni inglesi dei nuovi testi esistono', () => {
    const en = leggi('assets/nero/i18n-en.js');
    for (const k of ['me.diffMeno', 'me.diffPiu', 'me.r1x', 'me.r2x', 'me.r3x', 'me.r4x', 'me.r5x']) assert.ok(en.includes(`'${k}'`), k);
});
