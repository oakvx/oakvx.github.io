import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

for (const file of ['metodo/index.html', 'en/metodo/index.html']) {
    test(`${file}: cinque regole, ognuna con la scusa e una prova`, () => {
        const html = leggi(file);
        for (const c of ['class="promessa rivela"', 'class="promessa__scusa"', 'class="promessa__prova"']) assert.equal(html.split(c).length - 1, 5, c);
        for (const id of ['onesta', 'permesso', 'locale', 'noioso', 'incertezza']) assert.ok(html.includes(`id="${id}"`), id);
        assert.doesNotMatch(html, /diff__/);
    });
}
test('nel nastro ogni elemento in fila ha una larghezza vera, non solo la base flex (Firefox)', () => {
    const css = leggi('assets/nero/nero.css').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/(\.pagina[^{}]*orizzontale[^{}]*)\{([^}]*flex: 0 0 [^}]*)\}/g)) assert.match(m[2], /[;\s]width:/, m[1].trim());
});
