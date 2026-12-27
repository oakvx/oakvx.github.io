// Chi sono e Fuori orario: sul laghetto, ma con tutto quello che c'era prima.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { apertura, leggiAcqua, metaCaso, ora } from '../../assets/sito/scene.js';
import { disponi, tratto } from '../../assets/sito/pagine/chi.js';
import { cerchio } from '../../assets/sito/pagine/fuori.js';
import { fa, traccia, meseFa } from '../../assets/sito/profili.js';
import { scritta, puntini, COLONNE, RIGHE } from '../../assets/sito/commit.js';

const radice = new URL('../../', import.meta.url);
const leggi = f => fs.readFileSync(new URL(f, radice), 'utf8');
const quante = (h, re) => (h.match(re) || []).length;
const testo = h => h.replace(/<head>[^]*?<\/head>/, '').replace(/<(script|style|svg)[^]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');

for (const [l, nome] of [['', 'chi-sono'], ['en/', 'chi-sono'], ['', 'fuori-orario'], ['en/', 'fuori-orario']]) {
    const h = leggi(`${l}${nome}/index.html`), pagina = `${l}${nome}`;
    test(`${pagina}: ogni sezione dice al laghetto dove guardare, e le ore vanno solo avanti`, () => {
        const scene = [...h.matchAll(/data-acqua="([^"]+)"/g)].map(m => leggiAcqua(m[1]));
        assert.ok(scene.length >= 7, String(scene.length));
        scene.reduce((a, b) => { assert.ok(b.m >= a.m, `${a.m} → ${b.m}`); return b; });
        // le sezioni non si somigliano: ognuna ha la sua inquadratura
        assert.equal(new Set(scene.map(s => s.v.join())).size, scene.length);
    });
    test(`${pagina}: le immagini esistono e hanno misure e descrizione`, () => {
        for (const [i] of h.matchAll(/<img [^>]*>/g)) {
            const src = i.match(/src="([^"]+)"/)[1];
            assert.ok(fs.existsSync(new URL('.' + src, radice)), src);
            assert.match(i, /width="\d+"/); assert.match(i, /height="\d+"/); assert.match(i, /alt="/);
        }
    });
}

/* ------------------------------------------------------------------ Chi sono */
for (const l of ['', 'en/']) {
    const h = leggi(`${l}chi-sono/index.html`);
    test(`${l}chi-sono: i sei capitoli con i loro ancoraggi, e ognuno la sua frase`, () => {
        for (const id of ['inizio', 'siti-web', 'grafica', 'siviglia', 'automazione', 'oggi', 'progetti-personali', 'interessi']) assert.ok(h.includes(` id="${id}"`), id);
        assert.equal(quante(h, /data-capitolo/g), 6);
        assert.equal(quante(h, /class="c-cita"/g), 6);
        for (const dove of ['beautify', 'piko', 'brat-animator']) assert.match(h, new RegExp(`href="/${l}projects/${dove}/"`));
    });
    test(`${l}chi-sono: il metodo sta qui, con scuse, regole e prove`, () => {
        assert.match(h, /<section id="metodo"/);
        for (const id of ['onesta', 'permesso', 'locale', 'noioso', 'incertezza']) assert.ok(h.includes(` id="${id}"`), id);
        assert.equal(quante(h, /class="c-scusa"/g), 5);
        assert.equal(quante(h, /class="c-prova"/g), 5);
        assert.equal(quante(h, /data-passo/g), 4);
    });
    test(`${l}chi-sono: scheda, mappa, promesse, passioni e lingue ci sono ancora`, () => {
        assert.match(h, /<dl class="c-scheda">/);
        assert.match(h, /data-rotta-linea/);
        assert.match(testo(h), /Motor Valley/);
        assert.equal(quante(h, /data-promessa/g), 3);
        assert.equal(quante(h, /class="c-passione"/g), 3);
        for (const [lang, nome] of [['it', 'Italiano'], ['en', 'English'], ['es', 'Español'], ['el', 'Ελληνικά'], ['zh', '中文']]) assert.match(h, new RegExp(`lang="${lang}"[^>]*>${nome}`));
    });
    test(`${l}chi-sono: ventidue loghi veri, e ogni progetto usa solo quelli che ci sono`, () => {
        const loghi = [...h.matchAll(/data-attrezzo="([\w-]+)"/g)].map(m => m[1]);
        assert.equal(new Set(loghi).size, 22);
        for (const n of loghi) assert.ok(h.includes(`/assets/sito/loghi/${n}.webp`), n);
        const progetti = [...h.matchAll(/data-progetto="([^"]*)"/g)].map(m => m[1]);
        assert.equal(progetti.length, 8);
        for (const p of progetti.slice(1)) for (const n of p.split(' ')) assert.ok(loghi.includes(n), n);
    });
    test(`${l}chi-sono: lavoro e associazione, e niente di più`, () => {
        const t = testo(h);
        assert.match(t, /Software engineer (in|at) TecnoFerrari/);
        assert.match(t, /JEMORE/);
        assert.doesNotMatch(t, /full stack|Fiorano|Scandiano|open to work/i);
    });
}

test('disponi: i loghi stanno nella zattera e non si coprono', () => {
    for (const [W, H] of [[1340, 700], [354, 700]]) {
        const pesi = Array.from({ length: 22 }, (_, i) => 1 + (i % 4) * 0.2);
        const k = Math.sqrt(W * H * 0.6 / pesi.reduce((s, p) => s + Math.PI * p * p, 0));
        const boe = pesi.map(p => ({ r: p * k }));
        const posti = disponi(boe, W, H);
        posti.forEach((a, i) => {
            assert.ok(a.x >= a.r - 1 && a.x <= W - a.r + 1 && a.y >= a.r - 1 && a.y <= H - a.r + 1, `${W}: ${i}`);
            for (const b of posti.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > (a.r + b.r) * 0.86, `${W}: ${i}`);
        });
        boe.forEach((b, i) => { b.cx = posti[i].x; b.cy = posti[i].y; });
        const scelti = [2, 5, 9, 14, 20], raduno = disponi(boe, W, H, scelti);
        const lontano = p => Math.hypot((p.x - W / 2) / W, (p.y - H / 2) / H), media = v => v.reduce((s, x) => s + x, 0) / v.length;
        assert.ok(media(scelti.map(i => lontano(raduno[i]))) < media(raduno.filter((_, i) => !scelti.includes(i)).map(lontano)), 'i scelti si radunano al centro');
        for (const i of scelti) assert.ok(raduno[i].r > boe[i].r);
    }
});
test('tratto: la rotta si disegna tutta fra 0 e 1', () => {
    assert.deepEqual([-1, 0, 0.5, 1, 2].map(p => tratto(p, 500)), [500, 500, 250, 0, 0]);
});

/* -------------------------------------------------------------- Fuori orario */
for (const l of ['', 'en/']) {
    const h = leggi(`${l}fuori-orario/index.html`), t = testo(h);
    test(`${l}fuori-orario: il contatore dei follower è quello di prima`, () => {
        const s = h.slice(h.indexOf('id="social"'));
        assert.equal(quante(s, /<article class="profilo/g), 2);
        for (const a of ['tiktok:oakvx.sh', 'tiktok:uvst.oakvx', 'instagram:oakvx.dev', 'instagram:oakvx']) assert.ok(s.includes(`data-scegli="${a}"`), a);
        for (const c of ['nome', 'handle', 'follower', 'dati', 'link', 'scelte', 'stato']) assert.equal(quante(s, new RegExp(`data-campo="${c}"`, 'g')), 2, c);
        assert.equal(quante(s, /class="profilo__storia"/g), 2);
        for (const f of ['social', 'scelte', 'manuale']) assert.ok(fs.existsSync(new URL(`assets/social/${f}.json`, radice)), f);
    });
    test(`${l}fuori-orario: commit in diretta a puntini, e il quadrante delle ore`, () => {
        assert.match(h, /data-matrice/); assert.match(h, /data-matrice-stato/);
        assert.equal(quante(h, /<g data-ora="\d+"/g), 24);
        const [tutti, fuori] = JSON.parse(leggi('scripts/pagine/sito/ore-commit.json')).ore.reduce((s, [a, b]) => { assert.ok(b <= a); return [s[0] + a, s[1] + b]; }, [0, 0]);
        assert.ok(t.includes(String(tutti)), 'il totale scritto è quello dei dati');
        assert.ok(t.includes(Math.round(fuori / tutti * 100) + '%'));
    });
    test(`${l}fuori-orario: le quattro cose aperte, le note a matita, l’ora`, () => {
        assert.equal(quante(h, /class="f-aperta"/g), 4);
        const note = h.match(/<div class="f-note"[^>]*data-lume[^>]*>([^]*?)<\/div>/);
        assert.ok(note && /aria-hidden="true"/.test(note[0]));
        assert.equal(quante(note[1], /<p/g), 6);
        assert.match(h, /<time data-ora-qui>/);
    });
    test(`${l}fuori-orario: quattro console e cinque giochi a ventaglio`, () => {
        assert.equal(quante(h, /data-relitto=/g), 4);
        const carte = h.match(/<[a-z]+[^>]*\sdata-gioco[\s>=][^>]*>/g) || [];
        assert.equal(carte.length, 5);
        for (const c of carte) assert.ok(c.startsWith('<button'), c);
        assert.equal(quante(h, /<template data-gioco-nota>/g), 5);
        for (const s of ['data-ventaglio-tela', 'data-ventaglio-nota']) assert.ok(h.includes(s), s);
    });
    test(`${l}fuori-orario: i finali dei giochi stanno dietro un comando`, () => {
        const senza = h.replace(/<details[^]*?<\/details>/g, '');
        assert.equal(quante(h, /<details/g), 2);
        for (const s of l ? ['she killed them', 'electric chair'] : ['uccisi lei', 'sedia elettrica']) { assert.ok(h.includes(s), s); assert.ok(!senza.includes(s), s); }
    });
    test(`${l}fuori-orario: ascolti, cinque saluti, le tre lettere e la parola del giorno`, () => {
        assert.match(h, /data-listenbrainz-user="oakvx"/);
        assert.ok(h.includes(`href="/${l}magazzino/"`));
        assert.equal(quante(h, /data-saluto href="mailto:/g), 5);
        assert.equal(quante(h, /mailto:[^"]+\?subject=[^"]+&amp;body=/g), 5);
        assert.equal(quante(h.match(/<div class="f-lettere">([^]*?)<\/div>/)[1], /<p lang="(en|es|el)"/g), 3);
        assert.match(h, /lang="el"[^>]*>ταξίδι</);
    });
}
test('en/fuori-orario: le note delle carte sono in inglese', () => {
    const h = leggi('en/fuori-orario/index.html'), s = h.slice(h.indexOf('data-ventaglio'), h.indexOf('data-ventaglio-nota'));
    assert.ok(s.includes('One of my favourite games.')); assert.ok(!/giochi preferiti/.test(s));
});

test('cerchio: la luce segue il cursore e resta dentro la pagina', () => {
    const r = { left: 100, top: 40, width: 400, height: 300 };
    assert.deepEqual(cerchio(150, 90, r), [50, 50]);
    assert.deepEqual(cerchio(0, 0, r), [0, 0]);
    assert.deepEqual(cerchio(9999, 9999, r), [400, 300]);
});
test('fa: minuti, ore e giorni, al singolare e al plurale', () => {
    const ore = 36e5, adesso = Date.UTC(2026, 11, 27, 12), dopo = ms => fa(new Date(adesso - ms).toISOString(), adesso);
    assert.deepEqual(dopo(0), ['adesso']);
    assert.deepEqual(dopo(60e3), ['minuto', 1]); assert.deepEqual(dopo(59 * 60e3), ['minuti', 59]);
    assert.deepEqual(dopo(ore), ['ora', 1]); assert.deepEqual(dopo(47 * ore), ['ore', 47]);
    assert.deepEqual(dopo(72 * ore), ['giorni', 3]);
    assert.deepEqual(dopo(-5 * ore), ['adesso'], 'un orologio indietro non dice numeri negativi');
});
test('traccia: la storia dei follower a scalini, dal primo giorno a oggi', () => {
    const giorno = 864e5, storia = [[new Date(0).toISOString(), 10], [new Date(5 * giorno).toISOString(), 20]];
    assert.equal(traccia(storia, 10 * giorno), 'M0 38.00 H50.00 V8.00 H100');
    assert.equal(traccia(storia.slice(1), giorno), ''); assert.equal(traccia([], giorno), '');
    assert.match(traccia([[new Date(0).toISOString(), 7], [new Date(giorno).toISOString(), 7]], 2 * giorno), /^M0 38\.00 H50\.00 V38\.00 H100$/);
});
test('meseFa: quanti erano trenta giorni prima, o niente se la storia è più corta', () => {
    const giorno = 864e5, storia = [0, 10, 20, 35].map((g, i) => [new Date(g * giorno).toISOString(), 100 - i]);
    assert.equal(meseFa(storia, 41 * giorno), 99);
    assert.equal(meseFa(storia, 30 * giorno), 100);
    assert.equal(meseFa(storia, 20 * giorno), null);
    assert.equal(meseFa([], 41 * giorno), null);
});
test('commit: il numero si accorcia, sta al centro dei puntini e segue la lingua', () => {
    assert.equal(scritta(545, 'it'), '545'); assert.equal(scritta(12345, 'it'), '12,3K'); assert.equal(scritta(12345, 'en'), '12.3K'); assert.equal(scritta(2500000, 'en'), '2.5M');
    for (const s of ['545', '12,3K', '9.876', '—']) {
        const p = puntini(s), x = [...p].map(i => i % COLONNE), y = [...p].map(i => Math.floor(i / COLONNE));
        assert.ok(p.size > 3, s);
        assert.ok(Math.min(...x) >= 0 && Math.max(...x) < COLONNE && Math.max(...y) < RIGHE, s);
        assert.ok(Math.abs(Math.min(...x) - (COLONNE - 1 - Math.max(...x))) <= 2, `${s} al centro`);
    }
});

/* ------------------------------------------------------------------- le scene */
test('le due pagine si aprono sulla loro acqua, senza tornare indietro nel tempo', () => {
    for (let adesso = 0; adesso < 1440; adesso += 7) {
        const chi = apertura('chi', { adesso }), fuori = apertura('fuori', { adesso });
        assert.equal(ora(chi.m), '07:12'); assert.equal(ora(fuori.m), '23:48');
        assert.ok(chi.m >= adesso && fuori.m >= adesso);
    }
    const chi = apertura('chi', { adesso: 600 }), tel = apertura('chi', { adesso: 600, telefono: true });
    assert.deepEqual(chi.v, [-1, 0.5, 0.28]); assert.ok(chi.velo < 0.1); assert.ok(tel.velo > chi.velo);
    assert.equal(chi.passa, false);
});
test('scorrendo le due pagine l’acqua non salta', () => {
    for (const [nome, file] of [['chi', 'chi-sono/index.html'], ['fuori', 'fuori-orario/index.html']]) {
        const H = 900, inizio = apertura(nome, { adesso: 600 });
        const rive = [...leggi(file).matchAll(/data-acqua="([^"]+)"/g)].map((m, i) => ({ ...leggiAcqua(m[1]), su: 900 + i * 1100, giu: 2000 + i * 1100 }));
        let p = metaCaso(0, H, inizio, rive);
        for (let y = 1; y < rive.at(-1).giu - H; y++) {
            const q = metaCaso(y, H, inizio, rive);
            assert.ok(q.m >= p.m - 1e-9 && Math.abs(q.velo - p.velo) < 0.01, `${nome} a ${y}`);
            q.v.forEach((v, i) => assert.ok(Math.abs(v - p.v[i]) < 0.03, `${nome}: inquadratura a ${y}`));
            p = q;
        }
    }
});
