#!/usr/bin/env node
/* Gli ultimi album ascoltati, per il mosaico in fondo al Magazzino. Lo lancia .github/workflows/social.yml ogni mezz'ora:
 * chi visita il sito legge file già pronti, senza chiedere niente a ListenBrainz o a Cover Art Archive.
 *
 * Scrive assets/magazzino/album/album.json e una copertina per disco (<mbid>.jpg). Scarica solo quelle che mancano e
 * toglie quelle dei dischi usciti dall'elenco. Se ListenBrainz non risponde resta tutto com'era. Node 22, nessuna dipendenza.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'assets/magazzino/album');
const ASCOLTI = 'https://api.listenbrainz.org/1/user/oakvx/listens?count=100';
const MASSIMO = 400_000;

/** La stessa ultimiAlbum della pagina: una regola sola per dire che cosa è un album. */
export async function regola() {
    const window = {}; window.window = window;
    vm.runInNewContext(await fs.readFile(path.join(ROOT, 'assets/magazzino/mosaico.js'), 'utf8'), window);
    return window.OAKVX.mosaico.ultimiAlbum;
}

const eJpeg = b => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

/** Aggiorna la cartella `dir`; `scarica` è fetch, sostituibile nei test. */
export async function aggiorna({ dir = DIR, scarica = fetch } = {}) {
    const chiedi = url => scarica(url, { headers: { 'user-agent': 'album-mosaic/1.0' }, signal: AbortSignal.timeout(20_000) });
    const r = await chiedi(ASCOLTI);
    if (!r.ok) throw new Error('ListenBrainz ' + r.status);
    const album = (await regola())(await r.json());
    if (!album.length) throw new Error('nessun album nella risposta');

    await fs.mkdir(dir, { recursive: true });
    const presenti = new Set(await fs.readdir(dir));
    const righe = await Promise.all(album.map(async ({ titolo, artista, copertina }) => {
        const file = copertina && copertina.match(/release\/([0-9a-f-]{36})\//i)[1].toLowerCase() + '.jpg';
        if (!file || presenti.has(file)) return { titolo, artista, copertina: file };
        try {
            const c = await chiedi(copertina);
            const dati = c.ok ? Buffer.from(await c.arrayBuffer()) : Buffer.alloc(0);
            if (!eJpeg(dati) || dati.length > MASSIMO) return { titolo, artista, copertina: null };
            await fs.writeFile(path.join(dir, file), dati);
            return { titolo, artista, copertina: file };
        } catch { return { titolo, artista, copertina: null }; }      // si riprova al giro dopo
    }));
    await fs.writeFile(path.join(dir, 'album.json'), JSON.stringify(righe, null, 1) + '\n');
    const servono = new Set(righe.map(a => a.copertina));
    for (const f of presenti) if (f.endsWith('.jpg') && !servono.has(f)) await fs.unlink(path.join(dir, f));
    return righe;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
    const righe = await aggiorna();
    console.log(`${righe.length} album, ${righe.filter(a => a.copertina).length} con la copertina`);
}
