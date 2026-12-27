// Le pagine che vivono sul laghetto (scripts/genera_sito.py): si leggono senza JavaScript, parlano due lingue
// e non dicono quello che non devono.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const radice = new URL('../../', import.meta.url);
const leggi = f => fs.readFileSync(new URL(f, radice), 'utf8');
const pagine = [...leggi('scripts/genera_sito.py').matchAll(/dict\(file='([^']+)'/g)].map(m => m[1]);
const tutte = pagine.flatMap(f => [f, 'en/' + f]);
const testo = h => h.replace(/<head>[^]*?<\/head>/, '').replace(/<(script|style|svg)[^]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');

test('ci sono pagine da controllare', () => assert.ok(pagine.includes('index.html')));

for (const f of tutte) {
    const h = leggi(f);
    test(`${f}: un solo h1, un solo main, un contenuto da scambiare`, () => {
        assert.equal((h.match(/<h1[\s>]/g) || []).length, 1);
        assert.equal((h.match(/<main[\s>]/g) || []).length, 1);
        assert.match(h, /<div class="pagina \w+" id="pagina" data-modulo="\w+">/);
        const id = [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
        assert.deepEqual(id.filter((x, i) => id.indexOf(x) !== i), [], 'id ripetuti');
    });
    test(`${f}: gli indirizzi sono assoluti`, () => {
        for (const [, u] of h.matchAll(/\s(?:href|src)="([^"]*)"/g)) assert.match(u, /^(\/|#|https:|mailto:)/, u);
        for (const [, u] of h.matchAll(/url\(([^)]+)\)/g)) { assert.match(u, /^\//, u); assert.ok(fs.existsSync(new URL('.' + u, radice)), u); }
    });
    test(`${f}: niente Sassuolo e niente lineette lunghe`, () => {
        assert.doesNotMatch(h, /Sassuolo/i);
        assert.doesNotMatch(testo(h), /—/);
    });
}

test('il cambio di lingua porta all’altra lingua, da tutte e due', () => {
    for (const f of tutte) {
        const h = leggi(f), dove = '/' + f.replace(/^en\//, '').replace(/index\.html$/, '');
        assert.ok(h.includes(`href="${dove}" hreflang="it"`), f);
        assert.ok(h.includes(`href="/en${dove}" hreflang="en"`), f);
    }
});

test('l’ora che sceglie la foto d’attesa è quella di giorno.js', async () => {
    const { luceDelGiorno } = await import('../../assets/lago/giorno.js');
    const riga = leggi('index.html').match(/<script>(\(\(\)=>\{const r=document\.documentElement;r\.classList\.add\('js'\)[^]*?)<\/script>/)[1];
    for (let m = 0; m < 1440; m += 10) {
        const r = { dataset: {}, lang: 'it', classList: { add() {} } }, ora = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
        new Function('document', 'location', 'localStorage', 'navigator', 'matchMedia', riga)(
            { documentElement: r }, { search: '?ora=' + ora }, { getItem: () => 'it', setItem() {} }, { language: 'it' }, () => ({ matches: false }));
        assert.equal(r.dataset.momento, luceDelGiorno(m).momento, ora);
    }
});

test('la «o» delle porte è la stessa che si apre', async () => {
    const { DISEGNO } = await import('../../assets/sito/lettera-o.js');
    assert.ok(leggi('index.html').includes(`<svg class="anello" aria-hidden="true"><path d="${DISEGNO}">`));
});

test('ogni progetto ha la sua porta, il suo ancoraggio e la sua prova', () => {
    const h = leggi('index.html');
    for (const [id, dove, prova] of [['yag', 'yag', 'pacchi'], ['synk', 'synk', 'prenota'], ['piko', 'piko', 'piano'], ['brat', 'brat-animator', 'testo']]) {
        assert.match(h, new RegExp(`<section[^>]* id="${id}"`));
        assert.ok(h.includes(`data-porta="${id}" href="/projects/${dove}/"`), id);
        assert.ok(h.includes(`data-prova="${prova}"`), prova);
    }
});
