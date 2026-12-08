import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../../servizi/index.html', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../../assets/nero/nero.css', import.meta.url), 'utf8');

test('servizi: quattro segni aria-hidden', () => {
    for (const n of ['sito', 'software', 'grafica', 'assistenza']) {
        assert.match(html, new RegExp(`<span class="servizi__segno servizi__segno--${n}" aria-hidden="true">`), n);
    }
});

test('servizi: la calma ferma i segni', () => {
    assert.ok(css.includes('html.calm .servizi__segno'));
    assert.match(css, /prefers-reduced-motion: reduce\) \{ \.servizi__segno/);
});

/* specificità (id, classi+pseudo, tag) di un selettore semplice senza :not/:is */
const peso = sel => {
    const s = sel.trim();
    return [0, (s.match(/[.:\[](?!:)[\w-]+/g) || []).length, (s.replace(/[.:\[][\w()+-]+/g, ' ').match(/(^|\s)[a-z][\w-]*/gi) || []).length];
};
const maggiore = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

test('servizi: la regola della calma batte quella dei led', () => {
    const calma = css.match(/html\.calm [^{,]*\.s-led\s*\{\s*animation:\s*none/);
    assert.ok(calma, 'regola esplicita per i led');
    const sel = calma[0].replace(/\s*\{.*$/, '');
    const led = '.servizi__segno--software .s-unita:nth-child(2) .s-led';
    assert.ok(maggiore(peso(sel), peso(led)) > 0, `${sel} deve pesare più di ${led}`);
});
