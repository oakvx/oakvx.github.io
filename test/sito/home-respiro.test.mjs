import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

for (const file of ['index.html', 'en/index.html']) {
    test(`${file}: apertura essenziale`, () => {
        const html = leggi(file);
        for (const via of ['apertura__mirino', 'apertura__vivi', 'apertura__meta', 'apertura__ruoli', 'data-tieni=', 'class="segnapagina', 'data-carica', 'carica__pct', 'lago/sfondo.js']) {
            assert.ok(!html.includes(via), `${via} dovrebbe essere sparito`);
        }
    });

    test(`${file}: numeri nella sezione dei commit`, () => {
        const html = leggi(file);
        const inizio = html.indexOf('id="commit-sito"');
        assert.ok(inizio > 0);
        const sezione = html.slice(inizio, html.indexOf('</section>', inizio));
        for (const c of ['data-vivo="tiktok"', 'data-api="repo"', 'data-api="attivita"']) assert.ok(sezione.includes(c), c);
    });

    test(`${file}: firma del metodo con due link`, () => {
        const html = leggi(file);
        assert.equal(html.match(/class="manifesto__link"/g)?.length, 2);
    });
}

test('le altre pagine non hanno il segnapagina', () => {
    assert.ok(!leggi('chi-sono/index.html').includes('class="segnapagina'));
});

test('la home non aspetta il laghetto per mostrare il contenuto', () => {
    const js = leggi('assets/muro/home.js');
    assert.doesNotMatch(js, /function caricamento|oakvx-carica|^import\s.*sfondo/m);
    assert.ok(js.includes("await import('../lago/sfondo.js')"));
    assert.ok(js.includes('requestIdleCallback'));
    assert.doesNotMatch(leggi('scripts/pagine/corpi/index.html'), /data-carica/);
});
