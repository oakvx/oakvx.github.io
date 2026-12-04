/* Wrapped, copertine, generi e anni di uscita. È l'unica parte del tool che usa la rete, e parte solo
   quando lo si chiede con il pulsante: manda titolo e artista dei brani più ascoltati al catalogo di Apple
   (iTunes Search) e, se lo zip li ha, gli identificativi dei brani a Spotify (oEmbed). Niente passa da oakvx,
   niente resta salvato: le immagini vivono nella pagina finché è aperta. */

const ITUNES = 'https://itunes.apple.com/search';
const OEMBED = 'https://open.spotify.com/oembed';
// da dove accettiamo immagini: tutte servono CORS, così il canvas resta esportabile
const IMMAGINI = /^https:\/\/([a-z0-9-]+\.mzstatic\.com|i\.scdn\.co|[a-z0-9-]+\.spotifycdn\.com)\//i;

const opzioni = { credentials: 'omit', referrerPolicy: 'no-referrer', mode: 'cors' };

async function json(url, segnale) {
    const r = await fetch(url, { ...opzioni, signal: segnale });
    if (r.status === 403 || r.status === 429) { const e = new Error('limite'); e.limite = true; throw e; }
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
}

function immagine(url) {
    if (!url || !IMMAGINI.test(url)) return Promise.resolve(null);
    return new Promise(risolvi => {
        const i = new Image();
        i.crossOrigin = 'anonymous';
        i.referrerPolicy = 'no-referrer';
        i.decoding = 'async';
        i.onload = () => risolvi(i);
        i.onerror = () => risolvi(null);
        i.src = url;
    });
}

/** La copertina da Spotify, a 640 px: oEmbed la dà a 300, ma l'indirizzo cambia solo nel prefisso della misura. */
async function daSpotify(uri, segnale) {
    const id = uri && uri.split(':')[2];
    if (!id) return null;
    const d = await json(`${OEMBED}?url=${encodeURIComponent('https://open.spotify.com/track/' + id)}`, segnale);
    return typeof d.thumbnail_url === 'string' ? d.thumbnail_url.replace('ab67616d00001e02', 'ab67616d0000b273') : null;
}

/**
 * Cerca copertine e metadati per i brani di `s.campione` (da calcola).
 * Restituisce { img(chiave), riassunto, galleria, trovate, cercate } e chiama `avanza(fatti, totale)` lungo la strada.
 */
export async function arricchisci(W, s, { lingua = 'it', avanza = () => {}, segnale } = {}) {
    const paese = (s.paese || (lingua === 'en' ? 'US' : 'IT')).toLowerCase();
    const campione = s.campione || [];
    const immagini = new Map(), meta = {};
    let fatti = 0, itunesFermo = false, spotifyFermo = false;

    async function uno(c) {
        let url = null;
        if (c.uri && !spotifyFermo) {
            try { url = await daSpotify(c.uri, segnale); } catch (e) { if (e.limite) spotifyFermo = true; if (e.name === 'AbortError') throw e; }
        }
        if (!itunesFermo) {
            try {
                const q = new URLSearchParams({ term: `${c.artista} ${c.nome}`, media: 'music', entity: 'song', limit: '10', country: paese });
                if (lingua === 'en') q.set('lang', 'en_us');
                const d = await json(`${ITUNES}?${q}`, segnale);
                const r = W.scegliRisultato(d.results, c.nome, c.artista);
                if (r) {
                    const a = parseInt(String(r.releaseDate || '').slice(0, 4), 10);
                    meta[c.chiave] = {
                        genere: typeof r.primaryGenreName === 'string' ? r.primaryGenreName : null,
                        anno: a > 1900 && a <= s.anno ? a : null,
                        esplicito: r.trackExplicitness === 'explicit' ? true : r.trackExplicitness === 'notExplicit' ? false : null,
                    };
                    if (!url && typeof r.artworkUrl100 === 'string') url = r.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.');
                }
            } catch (e) { if (e.limite) itunesFermo = true; if (e.name === 'AbortError') throw e; }
        }
        const im = await immagine(url);
        if (im) immagini.set(c.chiave, im);
        avanza(++fatti, campione.length);
    }

    // tre alla volta: abbastanza per non aspettare, poco per non farsi fermare
    const coda = campione.slice();
    await Promise.all([0, 1, 2].map(async () => { while (coda.length) await uno(coda.shift()); }));

    return {
        img: k => immagini.get(k) || null,
        riassunto: W.riassumiMeta(campione, meta, s.anno),
        galleria: immagini.size >= 3 ? [...immagini.values()] : null,
        trovate: immagini.size,
        cercate: campione.length,
        fermato: itunesFermo,
    };
}
