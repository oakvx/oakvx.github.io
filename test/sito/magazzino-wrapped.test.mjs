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

test('calcola: i salti sotto i 30 secondi contano tra i salti', async () => {
    const r = (ts, ms, skipped) => ({ ts, ms_played: ms, master_metadata_track_name: 'T', master_metadata_album_artist_name: 'A', skipped });
    const voci = [r('2024-03-01T10:00:00Z', 200000, false), r('2024-03-01T10:05:00Z', 8000, true), r('2024-03-01T10:06:00Z', 9000, true), r('2024-03-01T10:07:00Z', 200000, false)];
    const { righe } = await W.leggiZip(zip([{ nome: 'Streaming_History_Audio_2024.json', testo: JSON.stringify(voci) }]));
    assert.equal(W.calcola(righe, 2024, { tipo: 'esteso' }).saltati, 50);
});

/* ------------------------------------------------------------ le statistiche "ma come lo sai" */

const riga = (iso, brano, artista, ms = 200000, altro = {}) => ({
    ts: iso, ms_played: ms, master_metadata_track_name: brano, master_metadata_album_artist_name: artista,
    master_metadata_album_album_name: artista + ' LP', skipped: false, ...altro,
});

test('approfondisci: prima canzone, ossessione con il dopo, loop, sessione, notte', async () => {
    const r = [
        riga('2026-01-01T00:14:00Z', 'Primo', 'A'),
        // ossessione: 6 volte tra il 3 e il 9 marzo, poi niente per un mese
        ...[3, 4, 5, 6, 8, 9].map(g => riga(`2026-03-0${g}T18:00:00Z`, 'Fissa', 'B')),
        // loop: 4 di fila il 2 giugno, una sessione di tre ore e mezza
        ...Array.from({ length: 4 }, (_, i) => riga(`2026-06-02T21:${String(i * 4 + 4).padStart(2, '0')}:00Z`, 'Giro', 'C', 230000)),
        ...Array.from({ length: 50 }, (_, i) => riga(new Date(Date.UTC(2026, 5, 2, 21, 20) + i * 240000).toISOString(), 'Lunga ' + i, 'D', 230000)),
        // la notte: tre volte alle 3
        ...[10, 11, 12].map(g => riga(`2026-07-${g}T03:10:00Z`, 'Insonnia', 'E')),
    ];
    const { righe } = await W.leggiZip(zip([{ nome: 'Streaming_History_Audio_2026.json', testo: JSON.stringify(r) }]));
    const s = W.calcola(righe, 2026, { tipo: 'esteso' });
    assert.equal(s.primo.brano, 'Primo');
    assert.equal(new Date(s.primo.quando).toISOString(), '2026-01-01T00:14:00.000Z');
    assert.equal(s.ossessione.brano, 'Fissa');
    assert.equal(s.ossessione.volte, 6);
    assert.equal(s.ossessione.dopo, 0);
    assert.equal(s.loop.brano, 'Giro');
    assert.equal(s.loop.volte, 4);
    assert.ok(s.sessione.minuti >= 200 && s.sessione.minuti <= 220, `sessione di ${s.sessione.minuti} minuti`);
    assert.equal(s.sessione.brani, 54);
    assert.equal(s.notte.brano, 'Insonnia');
    assert.equal(s.notte.volte, 3);
    assert.equal(s.mesi.length, 12);
    assert.equal(s.mesi[1], null, 'a febbraio niente');
    assert.equal(s.mesi[5].artista, 'D');
    assert.equal(s.meseTop.mese, 5);
    assert.equal(s.settimana.length, 7);
    assert.equal(s.personalita, 'fedele', 'D fa quasi tutti i minuti');
});

test('approfondisci: la più saltata conta anche gli ascolti brevi del rapido; segreti solo con l’esteso', async () => {
    const rap = [
        ...[1, 2, 3, 4].map(g => ({ endTime: `2026-02-0${g} 10:00`, artistName: 'X', trackName: 'Basta', msPlayed: 4000 })),
        { endTime: '2026-02-05 10:00', artistName: 'X', trackName: 'Basta', msPlayed: 200000 },
        { endTime: '2026-02-06 10:00', artistName: 'Y', trackName: 'Altro', msPlayed: 200000 },
    ];
    const a = await W.leggiZip(zip([{ nome: 'StreamingHistory_music_0.json', testo: JSON.stringify(rap) }]));
    const s = W.calcola(a.righe, 2026, { tipo: 'rapido' });
    assert.deepEqual(j(s.saltata), { brano: 'Basta', artista: 'X', volte: 4, intere: 1 });
    assert.equal(s.segreti, null);
    assert.equal(s.ossessione, null, 'servono almeno 5 ascolti in una settimana');
    assert.equal(s.loop, null);

    const est = [
        riga('2026-04-01T10:00:00Z', 'Uno', 'P', 200000, { shuffle: true, incognito_mode: true, conn_country: 'IT', offline: false }),
        riga('2026-04-02T10:00:00Z', 'Due', 'P', 200000, { shuffle: false, incognito_mode: false, conn_country: 'ES', offline: true }),
        riga('2026-04-03T10:00:00Z', 'Tre', 'Q', 200000, { shuffle: true, incognito_mode: false, conn_country: 'IT', offline: false }),
    ];
    const b = await W.leggiZip(zip([{ nome: 'Streaming_History_Audio_2026.json', testo: JSON.stringify(est) }]));
    const e = W.calcola(b.righe, 2026, { tipo: 'esteso' });
    assert.deepEqual(j(e.segreti), { shuffle: 67, paesi: ['ES', 'IT'], privati: 1, offline: 1 });
    assert.equal(e.quotaPrimo, 67);
    assert.equal(e.giornoPrimo.data, '2026-04-01');
    assert.equal(e.mediaGiorno, 3);
});

test('calcola: la scoperta dell’anno è un artista mai sentito prima, con almeno mezz’ora', async () => {
    const r = [
        riga('2025-05-01T10:00:00Z', 'Vecchio', 'V'),
        ...Array.from({ length: 12 }, (_, i) => riga(`2026-09-${String(i + 1).padStart(2, '0')}T10:00:00Z`, 'Nuovo', 'N', 200000)),
        riga('2026-03-01T10:00:00Z', 'Vecchio', 'V'),
    ];
    const { righe } = await W.leggiZip(zip([{ nome: 'Streaming_History_Audio_2025-2026.json', testo: JSON.stringify(r) }]));
    const s = W.calcola(righe, 2026, { tipo: 'esteso' });
    assert.equal(s.scoperta.nome, 'N');
    assert.equal(new Date(s.scoperta.dal).toISOString().slice(0, 10), '2026-09-01');
    assert.equal(W.calcola(righe, 2025, { tipo: 'esteso' }).scoperta, null);
});

test('normalizza: identificativo Spotify e dispositivo dall’export esteso', () => {
    const [r] = W.normalizza([{ ts: '2024-01-01T10:00:00Z', ms_played: 100000, master_metadata_track_name: 'A', master_metadata_album_artist_name: 'X',
        spotify_track_uri: 'spotify:track:4cOdK2wGLETKBW3PvgPWqT', platform: 'Android OS 14 API 34 (Google, Pixel 8)' }], 'esteso');
    assert.equal(r.uri, 'spotify:track:4cOdK2wGLETKBW3PvgPWqT');
    assert.equal(r.dispositivo, 'telefono');
    assert.equal(W.normalizza([{ ts: '2024-01-01T10:00:00Z', ms_played: 1, master_metadata_track_name: 'A', master_metadata_album_artist_name: 'X', spotify_track_uri: 'javascript:alert(1)' }], 'esteso')[0].uri, null);
    assert.equal(W.dispositivo('OS X 14.1 [x86 8]'), 'computer');
    assert.equal(W.dispositivo('web_player windows 10;chrome 120'), 'web');
    assert.equal(W.dispositivo('Partner sonos_speaker'), 'cassa');
    assert.equal(W.dispositivo(''), null);
});

test('calcola: estate, artista mollato, primo ascolto, dispositivi e brani da cercare', async () => {
    const r = (ts, artista, brano, extra = {}) => ({ ts, ms_played: 200000, master_metadata_track_name: brano, master_metadata_album_artist_name: artista, platform: 'iOS 17', conn_country: 'IT', ...extra });
    const voci = [];
    for (let i = 0; i < 25; i++) voci.push(r(`2023-0${1 + (i % 9)}-1${i % 9}T10:00:00Z`, 'Vecchio', 'V' + (i % 3)));
    for (let i = 0; i < 20; i++) voci.push(r(`2023-10-${String(1 + i).padStart(2, '0')}T10:00:00Z`, 'Vecchio', 'V0'));
    for (let i = 0; i < 6; i++) voci.push(r(`2024-07-0${1 + i}T10:00:00Z`, 'Nuovo', 'Estiva', { spotify_track_uri: 'spotify:track:4cOdK2wGLETKBW3PvgPWqT' }));
    voci.push(r('2024-03-01T10:00:00Z', 'Nuovo', 'Altra', { platform: 'Windows 10' }));
    const { righe } = await W.leggiZip(zip([{ nome: 'Streaming_History_Audio_2023-2024.json', testo: JSON.stringify(voci) }]));
    const s = W.calcola(righe, 2024, { tipo: 'esteso' });
    assert.deepEqual(j(s.estate), { brano: 'Estiva', artista: 'Nuovo', volte: 6 });
    assert.equal(s.mollato.nome, 'Vecchio');
    assert.equal(s.mollato.ora, 0);
    assert.equal(s.inizio.artista, 'Vecchio');
    assert.deepEqual(j(s.dispositivi), [{ nome: 'telefono', quota: 86 }, { nome: 'computer', quota: 14 }]);
    assert.equal(s.paese, 'IT');
    const estiva = s.campione.find(c => c.nome === 'Estiva');
    assert.equal(estiva.uri, 'spotify:track:4cOdK2wGLETKBW3PvgPWqT');
    assert.equal(new Set(s.campione.map(c => c.chiave)).size, s.campione.length, 'niente doppioni');
});

test('scegliRisultato: prende il brano giusto, non il primo che capita', () => {
    const ris = [
        { kind: 'song', trackName: 'Brividi', artistName: 'Murciano' },
        { kind: 'song', trackName: 'Paracetamolo (Live)', artistName: 'Calcutta' },
        { kind: 'music-video', trackName: 'Paracetamolo', artistName: 'Calcutta' },
    ];
    assert.equal(W.scegliRisultato(ris, 'Paracetamolo', 'Calcutta').trackName, 'Paracetamolo (Live)');
    assert.equal(W.scegliRisultato(ris, 'Frosinone', 'Calcutta'), null);
    assert.equal(W.pulisci('Città – Remastered 2011'), 'citta remastered 2011');
    assert.equal(W.pulisci('Pink + White - 2016 Remaster'), 'pink white');
});

test('riassumiMeta: generi pesati sui minuti, età, decennio, il più vecchio', () => {
    const campione = [
        { chiave: 'a', nome: 'A', artista: 'X', ms: 600 },
        { chiave: 'b', nome: 'B', artista: 'Y', ms: 300 },
        { chiave: 'c', nome: 'C', artista: 'Z', ms: 100 },
        { chiave: 'd', nome: 'D', artista: 'W', ms: 50 },
    ];
    const meta = { a: { genere: 'Pop', anno: 2020, esplicito: false }, b: { genere: 'Rock', anno: 2010, esplicito: true }, c: { genere: 'Pop', anno: 1977, esplicito: false } };
    const m = W.riassumiMeta(campione, meta, 2026);
    assert.deepEqual(j(m.generi), [{ nome: 'Pop', quota: 70 }, { nome: 'Rock', quota: 30 }]);
    assert.equal(m.decennio, 2020);
    assert.equal(m.vecchio.anno, 1977);
    assert.equal(m.esplicito, 30);
    assert.equal(m.eta, Math.round(2026 - (2020 * 600 + 2010 * 300 + 1977 * 100) / 1000));
    assert.equal(W.riassumiMeta(campione, { a: meta.a }, 2026), null, 'troppo pochi');
});
