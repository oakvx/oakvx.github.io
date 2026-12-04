import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { carica } from './carica.mjs';

const w = { TextDecoder, Blob, Response, DecompressionStream };
const { wrapped: W } = await carica('assets/magazzino/wrapped.js', w);
const j = x => JSON.parse(JSON.stringify(x));

/** Zip minimo: voci [{nome, testo, metodo}] (metodo 0 = stored, 8 = deflate). */
function zip(voci) {
    const locali = [], centrali = [];
    let offset = 0;
    for (const { nome, testo, metodo = 8, flag = 0 } of voci) {
        const dati = Buffer.from(testo);
        const corpo = metodo === 8 ? zlib.deflateRawSync(dati) : dati;
        const n = Buffer.from(nome);
        const loc = Buffer.alloc(30);
        loc.writeUInt32LE(0x04034b50, 0); loc.writeUInt16LE(20, 4); loc.writeUInt16LE(flag, 6); loc.writeUInt16LE(metodo, 8);
        loc.writeUInt32LE(corpo.length, 18); loc.writeUInt32LE(dati.length, 22); loc.writeUInt16LE(n.length, 26);
        const cen = Buffer.alloc(46);
        cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(flag, 8); cen.writeUInt16LE(metodo, 10);
        cen.writeUInt32LE(corpo.length, 20); cen.writeUInt32LE(dati.length, 24); cen.writeUInt16LE(n.length, 28); cen.writeUInt32LE(offset, 42);
        locali.push(loc, n, corpo); centrali.push(cen, n);
        offset += 30 + n.length + corpo.length;
    }
    const cd = Buffer.concat(centrali);
    const fine = Buffer.alloc(22);
    fine.writeUInt32LE(0x06054b50, 0); fine.writeUInt16LE(voci.length, 8); fine.writeUInt16LE(voci.length, 10);
    fine.writeUInt32LE(cd.length, 12); fine.writeUInt32LE(offset, 16);
    return new Uint8Array(Buffer.concat([...locali, cd, fine]));
}

const rapido = [
    { endTime: '2024-03-05 21:14', artistName: 'Calcutta', trackName: 'Paracetamolo', msPlayed: 200000 },
    { endTime: '2024-03-06 21:20', artistName: 'Calcutta', trackName: 'Paracetamolo', msPlayed: 180000 },
    { endTime: '2024-03-07 08:00', artistName: 'Calcutta', trackName: 'Frosinone', msPlayed: 120000 },
    { endTime: '2024-03-07 09:00', artistName: 'Cosmo', trackName: 'L’ultima festa', msPlayed: 240000 },
    { endTime: '2024-03-09 22:00', artistName: 'Cosmo', trackName: 'Sei la mia città', msPlayed: 10000 },   // sotto i 30 s
    { endTime: '2024-03-09 22:05', artistName: 'Un podcast', trackName: null, msPlayed: 900000 },
];
const esteso = anno => [
    { ts: `${anno}-01-01T23:30:00Z`, ms_played: 300000, master_metadata_track_name: 'A', master_metadata_album_artist_name: 'X', master_metadata_album_album_name: 'Album X', skipped: false },
    { ts: `${anno}-01-02T23:30:00Z`, ms_played: 60000, master_metadata_track_name: 'B', master_metadata_album_artist_name: 'Y', master_metadata_album_album_name: 'Album Y', skipped: true },
    { ts: `${anno}-01-02T10:00:00Z`, ms_played: 600000, master_metadata_track_name: null, master_metadata_album_artist_name: null, episode_name: 'Puntata' },
];

test('tipoFile riconosce i due export e ignora il resto', () => {
    assert.equal(W.tipoFile('Spotify Account Data/StreamingHistory_music_0.json'), 'rapido');
    assert.equal(W.tipoFile('MyData/StreamingHistory0.json'), 'rapido');
    assert.equal(W.tipoFile('Spotify Extended Streaming History/Streaming_History_Audio_2023-2024_3.json'), 'esteso');
    assert.equal(W.tipoFile('MyData/endsong_0.json'), 'esteso');
    assert.equal(W.tipoFile('Spotify Account Data/StreamingHistory_podcast_0.json'), null);
    assert.equal(W.tipoFile('Spotify Account Data/Userdata.json'), null);
    assert.equal(W.tipoFile('Streaming_History_Video_2024.json'), null);
});

test('leggiZip: export rapido compresso, podcast scartati, righe in ordine', async () => {
    const z = zip([{ nome: 'Spotify Account Data/Userdata.json', testo: '{}' }, { nome: 'Spotify Account Data/StreamingHistory_music_0.json', testo: JSON.stringify(rapido) }]);
    const { tipo, righe } = await W.leggiZip(z);
    assert.equal(tipo, 'rapido');
    assert.equal(righe.length, 5);
    assert.ok(righe.every((r, i) => !i || righe[i - 1].ts <= r.ts));
    assert.equal(righe[0].album, null);
    assert.equal(righe[0].saltato, null);
});

test('leggiZip: il nome viene da Identity.json, se c’è', async () => {
    const storia = { nome: 'D/StreamingHistory_music_0.json', testo: JSON.stringify(rapido) };
    const con = await W.leggiZip(zip([storia, { nome: 'D/Identity.json', testo: JSON.stringify({ displayName: 'Marta' }) }]));
    assert.equal(con.nome, 'Marta');
    assert.equal((await W.leggiZip(zip([storia]))).nome, null);
    assert.equal((await W.leggiZip(zip([storia, { nome: 'D/Identity.json', testo: 'rotto' }]))).nome, null);
});

test('leggiZip: export esteso, file non compressi e più file uniti', async () => {
    const z = zip([
        { nome: 'H/Streaming_History_Audio_2023.json', testo: JSON.stringify(esteso(2023)), metodo: 0 },
        { nome: 'H/Streaming_History_Audio_2024.json', testo: JSON.stringify(esteso(2024)) },
    ]);
    const { tipo, righe } = await W.leggiZip(z);
    assert.equal(tipo, 'esteso');
    assert.equal(righe.length, 4);
    assert.deepEqual(j(W.anni(righe)), [2023, 2024]);
});

test('leggiZip: errori con un codice per la UI', async () => {
    const codice = c => e => e instanceof W.ErroreWrapped && e.codice === c;
    await assert.rejects(W.leggiZip(new Uint8Array([1, 2, 3, 4])), codice('nonZip'));
    await assert.rejects(W.leggiZip(zip([{ nome: 'a.txt', testo: 'ciao' }])), codice('vuoto'));
    await assert.rejects(W.leggiZip(zip([{ nome: 'StreamingHistory_music_0.json', testo: 'non json' }])), codice('json'));
    await assert.rejects(W.leggiZip(zip([{ nome: 'StreamingHistory_music_0.json', testo: '[]', flag: 1 }])), codice('cifrato'));
    await assert.rejects(W.leggiZip(zip([{ nome: 'StreamingHistory_music_0.json', testo: '[]' }])), codice('vuoto'));
});

test('calcola: minuti, classifiche, soglia dei 30 secondi, ora e giorno di punta', async () => {
    const { righe } = await W.leggiZip(zip([{ nome: 'StreamingHistory_music_0.json', testo: JSON.stringify(rapido) }]));
    const s = W.calcola(righe, 2024, { tipo: 'rapido' });
    assert.equal(s.ascolti, 4);
    assert.equal(s.minuti, Math.round((200000 + 180000 + 120000 + 240000) / 60000));
    assert.deepEqual(j(s.topArtisti.map(a => a.nome)), ['Calcutta', 'Cosmo']);
    assert.equal(s.topBrani[0].nome, 'Paracetamolo');
    assert.equal(s.topBrani[0].ascolti, 2);
    assert.equal(s.branoDelPrimo, 'Paracetamolo');
    assert.equal(s.oraTop, 21);
    assert.equal(s.fascia, 'sera');
    assert.equal(s.giornoTop.data, '2024-03-07');
    assert.equal(s.serie, 3);
    assert.equal(s.topAlbum, null, 'il rapido non ha gli album');
    assert.equal(s.saltati, null, 'né i salti');
    assert.equal(s.nuovi, null);
    assert.equal(s.ore.length, 24);
    assert.equal(W.calcola(righe, 2019), null, 'anno senza ascolti');
});

test('calcola: il fuso orario sposta ore e anno', async () => {
    const { righe } = await W.leggiZip(zip([{ nome: 'Streaming_History_Audio_2023.json', testo: JSON.stringify(esteso(2023)) }]));
    // 23:30 UTC del 1° gennaio, a Roma (+60) è già il 2 alle 00:30
    const s = W.calcola(righe, 2023, { fuso: 60 });
    assert.equal(s.oraTop, 0);
    assert.equal(s.fascia, 'notte');
    // a New York (-300) gli stessi ascolti cadono alle 18:30
    assert.equal(W.calcola(righe, 2023, { fuso: -300 }).oraTop, 18);
});

test('calcola: con la cronologia estesa ci sono album, salti e artisti nuovi', async () => {
    const piu = [...esteso(2023), ...esteso(2024), { ts: '2024-05-01T12:00:00Z', ms_played: 100000, master_metadata_track_name: 'C', master_metadata_album_artist_name: 'Z', skipped: false }];
    const { righe } = await W.leggiZip(zip([{ nome: 'Streaming_History_Audio_2023-2024.json', testo: JSON.stringify(piu) }]));
    const s = W.calcola(righe, 2024, { tipo: 'esteso' });
    assert.deepEqual(j(s.topAlbum), { nome: 'Album X', artista: 'X', minuti: 5 });
    assert.equal(s.saltati, 33);
    assert.equal(s.nuovi, 1, 'Z non c’era nel 2023');
    assert.equal(W.calcola(righe, 2023, { tipo: 'esteso' }).nuovi, null, 'niente anni prima, niente confronto');
});
