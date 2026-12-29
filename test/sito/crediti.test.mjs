import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const corpo = readFileSync('scripts/pagine/corpi/crediti.html', 'utf8');
const css = readFileSync('assets/nero/nero.css', 'utf8');

test('la pagina ha la coda decorativa nascosta alle tecnologie assistive', () => {
    assert.match(corpo, /class="crediti__coda" aria-hidden="true"/);
});

test('le voci vere restano nel DOM normale', () => {
    assert.match(corpo, /class="voce-crediti" id="tipografia"/);
    assert.match(corpo, /<h1 id="crediti-titolo"/);
});

test('la coda scorre una volta sola, 14s lineare', () => {
    assert.match(css, /\.js \.crediti__coda \{[^}]*animation: coda 14s linear 1 forwards/);
});

test('in calma la coda non anima', () => {
    assert.match(css, /html\.calm \.crediti__coda[^{]*\{[^}]*animation: none/);
});

test('niente decorazione senza JS', () => {
    assert.match(css, /\.crediti__coda \{ display: none; \}/);
});

test('pagina generata presente in italiano e inglese', () => {
    for (const f of ['crediti/index.html', 'en/crediti/index.html']) {
        assert.ok(existsSync(f), f);
        assert.match(readFileSync(f, 'utf8'), /crediti__coda/);
    }
});

test('la coda è fuori dal flusso e svanisce senza toccare il layout', () => {
    assert.match(css, /\.js \.crediti__coda \{[^}]*position: absolute/);
    const kf = css.match(/@keyframes coda \{[^\n]*/)[0];
    assert.doesNotMatch(kf, /height|padding|margin/);
    assert.match(kf, /100% \{ opacity: 0/);
});

test('le chiavi inglesi cr.coda* esistono per ogni testo della coda', () => {
    const en = readFileSync('assets/nero/i18n-en.js', 'utf8');
    const chiavi = [...corpo.matchAll(/data-i18n="(cr\.coda[^"]+)"/g)].map(m => m[1]);
    assert.equal(chiavi.length, 6);
    for (const k of chiavi) assert.ok(en.includes("'" + k + "'"), k);
});
