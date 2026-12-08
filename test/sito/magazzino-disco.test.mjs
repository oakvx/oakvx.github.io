import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carica } from './carica.mjs';

const { disco: D } = await carica('assets/magazzino/disco.js');

test('urlAscolti e urlInCorso: utente codificato, limite, nessuna chiave', () => {
    const u = D.urlAscolti('u');
    assert.ok(u.startsWith('https://api.listenbrainz.org/1/user/u/listens'));
    assert.ok(u.includes('count=6'));
    assert.ok(D.urlAscolti('u', 3).includes('count=3'));
    const c = D.urlAscolti('a b&c');
    assert.ok(c.includes('a%20b%26c') && !c.includes('a b&c'));
    assert.ok(!/api_key|token/.test(u));
    assert.equal(D.urlInCorso('u'), 'https://api.listenbrainz.org/1/user/u/playing-now');
});

const MBID = '0a1b2c3d-0000-4000-8000-0123456789ab';
const lb = (titolo, artista, extra = {}) => ({ listened_at: 1700000000, track_metadata: { track_name: titolo, artist_name: artista, ...extra } });
const risposta = (...listens) => ({ payload: { count: listens.length, listens } });

test('leggiAscolti: il brano in corso viene prima degli ultimi ascolti', () => {
    const r = D.leggiAscolti(
        risposta(lb('B', 'Y'), { ...lb('C', 'Z', { mbid_mapping: { caa_release_mbid: MBID } }), listened_at: 1699999000 }),
        risposta({ track_metadata: { track_name: 'A', artist_name: 'X' }, playing_now: true }));
    assert.equal(r.inAscolto, true);
    assert.equal(r.brani.length, 3);
    assert.equal(r.brani[0].titolo, 'A');
    assert.equal(r.brani[0].artista, 'X');
    assert.equal(r.brani[0].ts, null);
    assert.equal(r.brani[1].ts, 1700000000);
    assert.equal(r.brani[1].copertina, null);
    assert.equal(r.brani[2].copertina, `https://coverartarchive.org/release/${MBID}/front-250`);
});

test('leggiAscolti: una copertina con mbid strano non diventa un indirizzo', () => {
    const r = D.leggiAscolti(risposta(lb('A', 'X', { mbid_mapping: { caa_release_mbid: '../x' } })), null);
    assert.equal(r.brani[0].copertina, null);
});

test('leggiAscolti: risposte vuote o rotte non lanciano', () => {
    for (const x of [risposta(), {}, null, { error: 'x' }, { payload: {} }]) {
        assert.equal(JSON.stringify(D.leggiAscolti(x, x)), JSON.stringify({ inAscolto: false, brani: [] }));
    }
});

test('leggiAscolti: senza brano in corso il primo ha il suo ts', () => {
    const r = D.leggiAscolti(risposta(lb('B', 'Y')), risposta());
    assert.equal(r.inAscolto, false);
    assert.equal(typeof r.brani[0].ts, 'number');
});

test('poseDisco: riposo, sopra, calma', () => {
    assert.equal(JSON.stringify(D.poseDisco({ sopra: false, calma: false })), JSON.stringify({ inclina: 0.95, braccio: 0.1 }));
    assert.equal(JSON.stringify(D.poseDisco({ sopra: true, calma: false })), JSON.stringify({ inclina: 0.5, braccio: 0.42 }));
    assert.equal(JSON.stringify(D.poseDisco({ sopra: true, calma: true })), JSON.stringify({ inclina: 0.95, braccio: 0.1 }));
});

test('quandoFa: it e en', () => {
    assert.equal(D.quandoFa(1000, 1030, 'it'), 'adesso');
    assert.equal(D.quandoFa(1000, 1000 + 5 * 60, 'it'), '5 min fa');
    assert.equal(D.quandoFa(1000, 1000 + 3 * 3600, 'it'), '3 h fa');
    assert.equal(D.quandoFa(1000, 1000 + 2 * 86400, 'it'), '2 g fa');
    assert.equal(D.quandoFa(1000, 1030, 'en'), 'just now');
    assert.equal(D.quandoFa(1000, 1000 + 5 * 60, 'en'), '5 min ago');
    assert.equal(D.quandoFa(1000, 1000 + 3 * 3600, 'en'), '3 h ago');
    assert.equal(D.quandoFa(1000, 1000 + 2 * 86400, 'en'), '2 d ago');
});

test('daRipiego: ascolti.json già pronto, vuoto o sporco', () => {
    assert.equal(JSON.stringify(D.daRipiego({ inAscolto: false, brani: [] })), JSON.stringify({ inAscolto: false, brani: [] }));
    assert.equal(JSON.stringify(D.daRipiego(null)), JSON.stringify({ inAscolto: false, brani: [] }));
    const r = D.daRipiego({ inAscolto: true, brani: [{ titolo: 'A', artista: 'X', ts: 5 }, { artista: 'senza titolo' }, null] });
    assert.equal(r.inAscolto, true);
    assert.equal(JSON.stringify(r.brani), JSON.stringify([{ titolo: 'A', artista: 'X', copertina: null, ts: 5 }]));
    assert.equal(D.daRipiego({ inAscolto: true, brani: [] }).inAscolto, false);
});

/* markup del disco nelle pagine generate */
const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

for (const [file, base] of [['magazzino/index.html', '../assets/'], ['en/magazzino/index.html', '/assets/']]) {
    test(`${file}: markup del disco, script e stili`, () => {
        const html = leggi(file);
        for (const c of ['data-disco', 'data-disco-apri', 'data-disco-tela', 'aria-controls="disco-pannello"', 'magazzino/disco.js', 'magazzino/disco.css', 'data-ripiego=', 'data-listenbrainz-user="oakvx"']) assert.ok(html.includes(c), c);
        assert.ok(html.includes(`<script type="module" src="${base}magazzino/disco3d.js"`), 'modulo della scena');
        assert.ok(html.includes(`data-ripiego="${base}magazzino/ascolti.json"`), 'ripiego');
        const bottone = html.match(/<button[^>]*data-disco-apri[^>]*>/)?.[0] || '';
        assert.ok(bottone.includes('aria-expanded="false"'), 'aria-expanded');
        const pannello = html.match(/<div[^>]*id="disco-pannello"[^>]*>/)?.[0] || '';
        assert.ok(/\shidden[\s>]/.test(pannello), 'pannello nascosto');
        for (const c of ['data-disco-titolo', 'data-disco-artista', 'data-disco-quando', 'data-disco-lista', 'data-disco-ferma', 'class="disco__vinile"', 'class="disco__copertina"', 'class="disco__braccio"']) assert.ok(html.includes(c), c);
        // il modulo della scena viene dopo disco.js
        assert.ok(html.indexOf('magazzino/disco3d.js') > html.indexOf('magazzino/disco.js'));
    });
}

test('en/magazzino: i testi del disco sono tradotti', () => {
    const html = leggi('en/magazzino/index.html');
    const disco = html.slice(html.indexOf('<aside class="disco"'), html.indexOf('</aside>', html.indexOf('<aside class="disco"')));
    assert.ok(disco.length > 0);
    for (const it of ['In ascolto adesso', 'Ultimo ascolto', 'Prima di questo', 'Ferma il disco', 'Ultimi ascolti', 'Nessun ascolto']) assert.ok(!disco.includes(it), it);
    for (const en of ['Now playing', 'Last played']) assert.ok(disco.includes(en), en);
});

test('disco.css: il riquadro non cattura i clic, solo il disco e il pannello aperto', () => {
    const css = leggi('assets/magazzino/disco.css').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.match(css, /\.disco\s*\{[^}]*pointer-events:\s*none/, '.disco ignora il puntatore');
    assert.match(css, /\.disco__pannello\s*\{[^}]*pointer-events:\s*auto/, 'il pannello lo riprende');
});
