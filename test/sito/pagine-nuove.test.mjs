// Le pagine che vivono sul laghetto (scripts/genera_sito.py): si leggono senza JavaScript, parlano due lingue
// e non dicono quello che non devono.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const radice = new URL('../../', import.meta.url);
const leggi = f => fs.readFileSync(new URL(f, radice), 'utf8');
// le ha scritte genera_sito.py quelle che hanno il laghetto dietro
const pagine = ['', ...fs.readdirSync(radice, { recursive: true }).filter(f => /^(?!en\/|test\/|node_modules\/|scripts\/|docs\/).*\/index\.html$/.test(f))]
    .map(f => f || 'index.html').concat('404.html').filter(f => leggi(f).includes('data-acqua-strato')).sort();
const tutte = pagine.flatMap(f => [f, 'en/' + f]);
const testo = h => h.replace(/<head>[^]*?<\/head>/, '').replace(/<(script|style|svg)[^]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');

test('ci sono pagine da controllare', () => { for (const f of ['index.html', 'projects/yag/index.html', 'projects/synk/index.html', 'projects/piko/index.html', 'projects/brat-animator/index.html']) assert.ok(pagine.includes(f), f); });

for (const f of tutte) {
    const h = leggi(f);
    test(`${f}: un solo h1, un solo main, un contenuto da scambiare`, () => {
        assert.equal((h.match(/<h1[\s>]/g) || []).length, 1);
        assert.equal((h.match(/<main[\s>]/g) || []).length, 1);
        assert.match(h, /<div class="pagina [\w -]+" id="pagina" data-modulo="\w+">/);
        const id = [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
        assert.deepEqual(id.filter((x, i) => id.indexOf(x) !== i), [], 'id ripetuti');
    });
    test(`${f}: gli indirizzi sono assoluti`, () => {
        for (const [, u] of h.matchAll(/\s(?:href|src)="([^"]*)"/g)) assert.match(u, /^(\/|#|https:|mailto:)/, u);
        for (const [, u] of h.matchAll(/url\((?!#)([^)]+)\)/g)) { assert.match(u, /^\//, u); assert.ok(fs.existsSync(new URL('.' + u, radice)), u); }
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

/* ---------------------------------------------------------------- i casi studio */
const CASI = { yag: 'synk', synk: 'piko', piko: 'brat-animator', 'brat-animator': 'yag', beautify: 'autoofficina', autoofficina: 'middleman', middleman: null };
const MINORI = ['beautify', 'autoofficina', 'middleman'];
for (const [caso, dopo] of Object.entries(CASI)) {
    for (const lingua of ['', 'en/']) {
        const h = leggi(`${lingua}projects/${caso}/index.html`), t = testo(h);
        test(`${lingua}${caso}: problema, scelta, prova, cosa manca, poi il caso dopo`, () => {
            const titoli = [...h.matchAll(/<h2[^>]* id="t-(\w+)"/g)].map(m => m[1]);
            assert.deepEqual(titoli, ['problema', 'scelta', 'prova', 'manca']);
            for (const id of titoli) assert.ok(h.includes(`aria-labelledby="t-${id}"`), id);
            assert.match(h, new RegExp(`data-porta="[^"]+" href="/${lingua}${dopo ? `projects/${dopo}` : 'lavori'}/"`));
            // si torna da dove si è partiti: la Home per i quattro grandi, l'archivio per gli altri
            const su = MINORI.includes(caso) ? `/${lingua}lavori/(?:#\\w+)?` : `/${lingua}#\\w+`;
            assert.match(h, new RegExp(`data-torna[^>]*href="${su}"|href="${su}"[^>]*data-torna`));
        });
        test(`${lingua}${caso}: le schermate esistono, hanno misure vere e una descrizione`, () => {
            const foto = [...h.matchAll(/<img [^>]*>/g)].map(m => m[0]);
            assert.ok(foto.length);
            for (const i of foto) {
                const [, src] = i.match(/src="([^"]+)"/);
                assert.ok(fs.existsSync(new URL('.' + src, radice)), src);
                assert.match(i, /width="\d+"/); assert.match(i, /height="\d+"/);
                // la stessa schermata di notte sta sopra quella di giorno: la racconta la prima
                if (/aria-hidden="true"/.test(i)) { assert.match(i, /alt=""/); continue; }
                assert.ok(i.match(/alt="([^"]*)"/)[1].length > 20, src);
            }
        });
        test(`${lingua}${caso}: ogni sezione dice al laghetto dove guardare`, async () => {
            const { leggiAcqua } = await import('../../assets/sito/scene.js');
            const scene = [...h.matchAll(/data-acqua="([^"]+)"/g)].map(m => leggiAcqua(m[1]));
            assert.equal(scene.length, 4);
            scene.reduce((a, b) => { assert.ok(b.m >= a.m, 'le ore vanno solo avanti'); return b; });
        });
        test(`${lingua}${caso}: niente promesse che il codice non mantiene`, () => {
            assert.doesNotMatch(t, /MediaRecorder|open to work|disponibile per/i);
            if (caso === 'synk') assert.match(t, lingua ? /Nineteen[^.]*8 November 2026/ : /Diciannove[^.]*8 novembre 2026/);
        });
    }
}

test('yag: ventiquattro prove, scritte come nel registro', () => {
    const it = leggi('projects/yag/index.html').match(/data-prove>([^]*?)<\/ul>/)[1], en = leggi('en/projects/yag/index.html').match(/data-prove>([^]*?)<\/ul>/)[1];
    assert.equal((it.match(/<li/g) || []).length, 24);
    assert.match(it, />8,98 s</); assert.match(en, />8\.98 s</);
});

test('synk: undici boe rosa e otto gialle', () => {
    const b = leggi('projects/synk/index.html').match(/data-boe19[^]*?<\/div>/)[0];
    assert.equal((b.match(/var\(--loto\)/g) || []).length, 11);
    assert.equal((b.match(/var\(--giallo\)/g) || []).length, 8);
});

test('ogni frase delle pagine nuove ha il suo inglese, e nessuna traduzione è orfana', () => {
    const en = JSON.parse(leggi('scripts/pagine/sito/inglese.json'));
    const usate = new Set(pagine.flatMap(f => [...leggi(f).matchAll(/data-i18n(?:-html|-aria|-alt)?="([\w.-]+)"/g)].map(m => m[1])));
    assert.deepEqual([...usate].filter(k => !(k in en)), [], 'senza inglese');
    assert.deepEqual(Object.keys(en).filter(k => !usate.has(k)), [], 'mai usate');
});

test('quello che cambia da solo riparte dalla frase scritta nella pagina', async () => {
    const { creaDice } = await import('../../assets/sito/parole.js');
    for (const [lingua, cartella] of [['it', ''], ['en', 'en/']]) {
        const dice = creaDice(lingua);
        for (const [caso, chiavi] of [['yag', ['yag.allarga', 'yag.ripesca']], ['synk', ['synk.stacca', 'synk.libero', 'synk.daccordo']], ['piko', ['piko.consenti', 'piko.aspetto', 'piko.dico']], ['brat-animator', ['brat.errori']]]) {
            for (const k of chiavi) assert.ok(testo(leggi(`${cartella}projects/${caso}/index.html`)).includes(dice(k)), `${lingua} ${k}`);
        }
    }
});
