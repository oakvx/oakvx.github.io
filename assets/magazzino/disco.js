/* Disco del Magazzino: lettura degli ultimi ascolti da Last.fm e pose del disco 3D.
   Funzioni pure (test in test/sito/magazzino-disco.test.mjs); la scena le applica. */
(() => {
    'use strict';

    const RIPOSO = { inclina: 0.95, braccio: 0.1 };
    const SOPRA = { inclina: 0.5, braccio: 0.42 };

    /** Indirizzo dell'API Last.fm per gli ultimi brani ascoltati. */
    function urlLastfm(utente, chiave, limite = 6) {
        const q = [
            ['method', 'user.getrecenttracks'], ['user', utente], ['api_key', chiave],
            ['format', 'json'], ['limit', limite]
        ].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
        return `https://ws.audioscrobbler.com/2.0/?${q}`;
    }

    /** Dalla risposta di Last.fm ai brani; il primo è quello in corso o l'ultimo ascoltato. */
    function leggiAscolti(risposta) {
        const vuoto = { inAscolto: false, brani: [] };
        const grezzi = risposta && risposta.recenttracks && risposta.recenttracks.track;
        if (!grezzi) return vuoto;
        let inAscolto = false;
        const brani = [].concat(grezzi).filter(t => t && t.name).map((t, i) => {
            const incorso = !!(t['@attr'] && String(t['@attr'].nowplaying) === 'true');
            if (i === 0 && incorso) inAscolto = true;
            const img = [].concat(t.image || []).find(x => x && x.size === 'large');
            const uts = t.date && Number(t.date.uts);
            return {
                titolo: String(t.name),
                artista: String((t.artist && (t.artist['#text'] || t.artist.name)) || ''),
                copertina: img && img['#text'] ? img['#text'] : null,
                ts: incorso ? null : (Number.isFinite(uts) ? uts : null)
            };
        });
        return brani.length ? { inAscolto, brani } : vuoto;
    }

    /** "5 min fa" / "5 min ago"; ts e ora in secondi. */
    function quandoFa(ts, ora, lingua) {
        const en = lingua === 'en';
        const s = Math.max(0, ora - ts);
        if (s < 60) return en ? 'just now' : 'adesso';
        if (s < 3600) { const n = Math.floor(s / 60); return en ? `${n} min ago` : `${n} min fa`; }
        if (s < 86400) { const n = Math.floor(s / 3600); return en ? `${n} h ago` : `${n} h fa`; }
        const n = Math.floor(s / 86400);
        return en ? `${n} d ago` : `${n} g fa`;
    }

    /** Angoli (radianti) del disco e del braccio; con la calma sempre a riposo. */
    function poseDisco({ sopra, calma }) {
        return { ...(sopra && !calma ? SOPRA : RIPOSO) };
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.disco = { urlLastfm, leggiAscolti, quandoFa, poseDisco };
})();
