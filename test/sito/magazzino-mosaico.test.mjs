import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { aggiorna } from '../../scripts/album.mjs';
import { carica } from './carica.mjs';

const { mosaico: M } = await carica('assets/magazzino/mosaico.js');
const MBID = '0a1b2c3d-0000-4000-8000-0123456789ab';
const lb = (brano, album, artista, { disco = artista, caa } = {}) => ({ track_metadata: {
    track_name: brano, release_name: album, artist_name: artista,
    additional_info: { release_artist_name: disco }, mbid_mapping: caa ? { caa_release_mbid: caa } : null } });
const risposta = (...listens) => ({ payload: { listens } });
const titoli = r => JSON.stringify(r.map(a => a.titolo));

test('ultimiAlbum: conta l’album, non la canzone, dal più recente', () => {
    const r = M.ultimiAlbum(risposta(
        lb('Ay No Puedo', 'Submarine', 'The Marías'), lb('Heaven or Las Vegas', 'Heaven or Las Vegas', 'Cocteau Twins'),
        lb('Cherry-coloured Funk', 'Heaven or Las Vegas', 'Cocteau Twins'), lb('Lose Control', 'Lose Control', 'Teddy Swims'),
        lb('Jane!', 'Jane!', 'The Long Faces'), lb('Sienna', 'Submarine', 'The Marías')));
    assert.equal(titoli(r), JSON.stringify(['Submarine', 'Heaven or Las Vegas', 'Lose Control', 'Jane!']));
});

test('ultimiAlbum: gli ospiti di un brano non sdoppiano il disco, due dischi omonimi restano due', () => {
    const r = M.ultimiAlbum(risposta(
        lb('VeLDÁ', 'DtMF', 'Bad Bunny, Omar Courtz', { disco: 'Bad Bunny' }), lb('DtMF', 'DtMF', 'Bad Bunny'),
        lb('A', 'Greatest Hits', 'Queen'), lb('B', 'Greatest Hits', 'Willie Colón')));
    assert.equal(r.length, 3);
    assert.equal(r[0].artista, 'Bad Bunny');
});

test('ultimiAlbum: copertina presa dal primo brano che ce l’ha, mai da un mbid strano', () => {
    const r = M.ultimiAlbum(risposta(lb('A', 'X', 'Y'), lb('B', 'X', 'Y', { caa: MBID }), lb('C', 'Z', 'Y', { caa: '../x' })));
    assert.equal(r[0].copertina, `https://coverartarchive.org/release/${MBID}/front-250`);
    assert.equal(r[1].copertina, null);
});

test('ultimiAlbum: 24 al massimo, brani senza album saltati, risposte rotte vuote', () => {
    assert.equal(M.ultimiAlbum(risposta(...Array.from({ length: 40 }, (_, i) => lb('a', `album ${i}`, 'x')))).length, 24);
    assert.equal(M.ultimiAlbum(risposta(lb('A', '', 'Y'), lb('B', undefined, 'Y'), null, {})).length, 0);
    for (const x of [null, {}, { payload: {} }]) assert.equal(M.ultimiAlbum(x).length, 0);
});

for (const file of ['magazzino/index.html', 'en/magazzino/index.html']) {
    test(`${file}: mosaico nascosto finché non ha album, subito prima del link finale; niente saracinesca`, () => {
        const html = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
        assert.match(html, /<section class="mosaico"[^>]* hidden>[\s\S]*?<\/section>\s*<a class="prossimo"/);
        // l'indirizzo dell'elenco parte dallo script: scritto nella pagina, in inglese puntava a /en/assets
        assert.match(html, /<section class="mosaico" data-mosaico aria/);
        assert.match(readFileSync(new URL('../../assets/magazzino/mosaico.js', import.meta.url), 'utf8'), /new URL\('album\/', doc\.currentScript\.src\)/);
        assert.ok(!html.includes('saracinesca'));
    });
}

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1]);
const VECCHIA = '11111111-0000-4000-8000-000000000000.jpg', C = '22222222-0000-4000-8000-000000000000', MANCA = '33333333-0000-4000-8000-000000000000';
const finto = (listens, chieste = []) => async url => {
    if (url.includes('listenbrainz')) return listens ? Response.json(risposta(...listens)) : new Response('', { status: 429 });
    chieste.push(url);
    return url.includes(MANCA) ? new Response('', { status: 404 }) : new Response(JPEG);
};

test('album.mjs: scarica solo le copertine che mancano e toglie quelle vecchie', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'album-'));
    writeFileSync(path.join(dir, MBID + '.jpg'), JPEG); writeFileSync(path.join(dir, VECCHIA), JPEG);
    const chieste = [];
    const r = await aggiorna({ dir, scarica: finto([lb('a', 'A', 'x', { caa: MBID }), lb('b', 'B', 'x', { caa: C }), lb('c', 'C', 'x', { caa: MANCA })], chieste) });
    assert.equal(chieste.length, 2, 'quella già presente non si richiede');
    assert.deepEqual(r.map(a => a.copertina), [MBID + '.jpg', C + '.jpg', null]);
    assert.deepEqual(readdirSync(dir).sort(), [MBID + '.jpg', C + '.jpg', 'album.json'].sort());
});

test('album.mjs: se ListenBrainz non risponde resta tutto com’era', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'album-'));
    writeFileSync(path.join(dir, VECCHIA), JPEG);
    await assert.rejects(aggiorna({ dir, scarica: finto(null) }), /429/);
    await assert.rejects(aggiorna({ dir, scarica: finto([]) }), /nessun album/);
    assert.deepEqual(readdirSync(dir), [VECCHIA]);
});

test('gli album nel repository hanno la loro copertina', () => {
    const dir = new URL('../../assets/magazzino/album/', import.meta.url);
    const album = JSON.parse(readFileSync(new URL('album.json', dir), 'utf8'));
    assert.ok(album.length);
    for (const a of album) assert.ok(a.titolo && (!a.copertina || existsSync(new URL(a.copertina, dir))), a.titolo);
});
