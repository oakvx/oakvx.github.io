// Le pagine dei progetti: collegamenti al codice, traduzioni e testi che non devono tornare indietro.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const leggi = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const REPO = {
    'brat-animator': 'oakvx/bratAnimator', synk: 'oakvx/synkris', beautify: 'oakvxish/maturita',
    autoofficina: 'oakvx/autoOfficina', piko: 'oakvx/piko', yag: 'oakvx/yag', middleman: 'oakvx/middleManPS4',
};

for (const [pagina, repo] of Object.entries(REPO)) {
    test(`${pagina}: il codice è raggiungibile, in italiano e in inglese`, () => {
        for (const f of [`projects/${pagina}/index.html`, `en/projects/${pagina}/index.html`]) {
            assert.ok(leggi(f).includes(`href="https://github.com/${repo}"`), `${f}: manca il link a ${repo}`);
            // i linguaggi presi da GitHub stanno dove c'erano: nei tre casi minori
            if (['beautify', 'autoofficina', 'middleman'].includes(pagina)) assert.ok(leggi(f).includes(`data-repo="${repo}"`), `${f}: mancano i linguaggi di ${repo}`);
        }
    });
}

test('una chiave di traduzione non copre due testi italiani diversi nella stessa pagina', () => {
    for (const f of fs.readdirSync(new URL('../../scripts/pagine/sito/corpi/', import.meta.url))) {
        const visti = new Map();
        for (const [, , chiave, testo] of leggi('scripts/pagine/sito/corpi/' + f).matchAll(/<(\w+)[^>]*?data-i18n(?:-html)?="([\w.]+)"[^>]*>([^]*?)<\/\1>/g)) {
            const t = testo.replace(/\s+/g, ' ').trim();
            if (visti.has(chiave)) assert.equal(t, visti.get(chiave), `${f}: ${chiave}`);
            visti.set(chiave, t);
        }
    }
});

test('le stelle di GitHub non sono scritte a mano: le mette la pagina dal vivo', () => {
    for (const pagina of Object.keys(REPO)) {
        const scheda = leggi(`projects/${pagina}/index.html`).match(/<dl class="caso-scheda[^]*?<\/dl>/)[0];
        assert.doesNotMatch(scheda, /★/, pagina);
    }
});

test('i linguaggi restano nascosti finché GitHub non risponde', () => {
    for (const p of ['beautify', 'autoofficina', 'middleman']) assert.match(leggi(`projects/${p}/index.html`), /<[^>]*data-repo="[^"]+"[^>]*\shidden/, p);
});
