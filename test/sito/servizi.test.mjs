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
