/* Wrapped: apre lo zip dei dati Spotify nel browser e ne tira fuori le statistiche dell'anno.
   Funzioni pure in window.OAKVX.wrapped (testate in test/sito/magazzino-wrapped.test.mjs); la UI sta in wrapped-ui.js.
   Niente rete, niente librerie: lo zip si legge a mano (central directory, metodo 0 o 8 con DecompressionStream). */
(() => {
    'use strict';
    const W = window.OAKVX = window.OAKVX || {};

    const SOGLIA_MS = 30000;   // come Spotify: sotto i 30 secondi non è un ascolto

    class ErroreWrapped extends Error {
        constructor(codice) { super(codice); this.codice = codice; }
    }

    /* ---------- zip ---------- */

    const u16 = (v, o) => v.getUint16(o, true);
    const u32 = (v, o) => v.getUint32(o, true);

    /** Legge la central directory. `byte` è un Uint8Array con tutto lo zip. */
    function vociZip(byte) {
        const v = new DataView(byte.buffer, byte.byteOffset, byte.byteLength);
        // l'End Of Central Directory sta negli ultimi 22 + 65535 byte
        let eocd = -1;
        for (let i = byte.length - 22; i >= Math.max(0, byte.length - 22 - 65535); i--) {
            if (u32(v, i) === 0x06054b50) { eocd = i; break; }
        }
        if (eocd < 0) throw new ErroreWrapped('nonZip');
        const quante = u16(v, eocd + 10), inizio = u32(v, eocd + 16);
        if (quante === 0xffff || inizio === 0xffffffff) throw new ErroreWrapped('zip64');
        const voci = [];
        let p = inizio;
        const dec = new TextDecoder();
        for (let k = 0; k < quante; k++) {
            if (p + 46 > byte.length || u32(v, p) !== 0x02014b50) throw new ErroreWrapped('rotto');
            const flag = u16(v, p + 8), metodo = u16(v, p + 10);
            const compressa = u32(v, p + 20), lunga = u32(v, p + 24);
            const ln = u16(v, p + 28), le = u16(v, p + 30), lc = u16(v, p + 32);
            const locale = u32(v, p + 42);
            const nome = dec.decode(byte.subarray(p + 46, p + 46 + ln));
            voci.push({ nome, metodo, compressa, lunga, locale, cifrata: !!(flag & 1) });
            p += 46 + ln + le + lc;
        }
        return voci;
    }

    async function estrai(byte, voce) {
        const v = new DataView(byte.buffer, byte.byteOffset, byte.byteLength);
        const l = voce.locale;
        if (l + 30 > byte.length || u32(v, l) !== 0x04034b50) throw new ErroreWrapped('rotto');
        const dati = l + 30 + u16(v, l + 26) + u16(v, l + 28);
        const pezzo = byte.subarray(dati, dati + voce.compressa);
        if (voce.cifrata) throw new ErroreWrapped('cifrato');
        if (voce.metodo === 0) return pezzo;
        if (voce.metodo !== 8) throw new ErroreWrapped('metodo');
        const flusso = new Blob([pezzo]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return new Uint8Array(await new Response(flusso).arrayBuffer());
    }

    /* ---------- i due export ---------- */

    const base = n => n.split('/').pop();
    /** 'rapido' (Dati dell'account), 'esteso' (cronologia estesa) o null. */
    function tipoFile(nome) {
        const b = base(nome);
        if (/^StreamingHistory_?music_?\d*\.json$/i.test(b) || /^StreamingHistory\d+\.json$/i.test(b)) return 'rapido';
        if (/^Streaming_History_Audio_.*\.json$/i.test(b) || /^endsong_?\d*\.json$/i.test(b)) return 'esteso';
        return null;
    }

    /** endTime del rapido: "2024-03-05 21:14" in UTC. */
    function dataRapido(s) {
        const m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)/.exec(s || '');
        return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : NaN;
    }

    /** Righe grezze di un file → righe normalizzate {ts, ms, artista, brano, album, saltato}. */
    function normalizza(righe, tipo) {
        const fuori = [];
        if (!Array.isArray(righe)) return fuori;
        for (const r of righe) {
            if (!r || typeof r !== 'object') continue;
            let x;
            if (tipo === 'rapido') {
                if (!r.trackName || !r.artistName) continue;
                x = { ts: dataRapido(r.endTime), ms: +r.msPlayed || 0, artista: String(r.artistName), brano: String(r.trackName), album: null, saltato: null };
            } else {
                const brano = r.master_metadata_track_name, artista = r.master_metadata_album_artist_name;
                if (!brano || !artista) continue;   // podcast, audiolibri, video
                x = {
                    ts: Date.parse(r.ts), ms: +r.ms_played || 0, artista: String(artista), brano: String(brano),
                    album: r.master_metadata_album_album_name ? String(r.master_metadata_album_album_name) : null,
                    saltato: typeof r.skipped === 'boolean' ? r.skipped : (r.skipped == null ? null : !!r.skipped),
                };
            }
            if (Number.isFinite(x.ts)) fuori.push(x);
        }
        return fuori;
    }

    /** Da Uint8Array dello zip a {tipo, righe}. Lancia ErroreWrapped con un codice leggibile dalla UI. */
    async function leggiZip(byte) {
        const voci = vociZip(byte).filter(v => tipoFile(v.nome) && !v.nome.startsWith('__MACOSX/'));
        if (!voci.length) throw new ErroreWrapped('vuoto');
        // se ci sono entrambi, vince l'esteso: ha più dati
        const estesi = voci.filter(v => tipoFile(v.nome) === 'esteso');
        const scelte = estesi.length ? estesi : voci;
        const tipo = estesi.length ? 'esteso' : 'rapido';
        const dec = new TextDecoder();
        const righe = [];
        for (const v of scelte) {
            let json;
            try { json = JSON.parse(dec.decode(await estrai(byte, v))); }
            catch (e) { if (e instanceof ErroreWrapped) throw e; throw new ErroreWrapped('json'); }
            for (const r of normalizza(json, tipo)) righe.push(r);
        }
        if (!righe.length) throw new ErroreWrapped('vuoto');
        righe.sort((a, b) => a.ts - b.ts);
        return { tipo, righe, nome: await nomeProfilo(byte) };
    }

    /** Il nome visualizzato, da Identity.json (solo nei «Dati dell'account»). Se manca o non si legge: null. */
    async function nomeProfilo(byte) {
        const voce = vociZip(byte).find(v => base(v.nome) === 'Identity.json');
        if (!voce) return null;
        try {
            const j = JSON.parse(new TextDecoder().decode(await estrai(byte, voce)));
            const n = String(j.displayName || j.firstName || '').trim();
            return n ? n.slice(0, 40) : null;
        } catch { return null; }
    }

    /* ---------- statistiche ---------- */

    const anno = ts => new Date(ts).getUTCFullYear();
    function anni(righe) {
        return [...new Set(righe.filter(r => r.ms >= SOGLIA_MS).map(r => anno(r.ts)))].sort((a, b) => a - b);
    }

    const chiaveBrano = r => r.brano + '\u0000' + r.artista;
    function classifica(mappa, n) {
        return [...mappa.values()].sort((a, b) => b.ms - a.ms || b.ascolti - a.ascolti || (a.nome < b.nome ? -1 : 1)).slice(0, n);
    }
    function somma(mappa, chiave, dati, r) {
        let x = mappa.get(chiave);
        if (!x) mappa.set(chiave, x = { ...dati, ms: 0, ascolti: 0 });
        x.ms += r.ms; x.ascolti++;
        return x;
    }
    const giorno = ts => new Date(ts).toISOString().slice(0, 10);

    function fascia(ora) {
        if (ora < 6) return 'notte';
        if (ora < 12) return 'mattina';
        if (ora < 18) return 'pomeriggio';
        return 'sera';
    }

    /**
     * Statistiche di un anno. `fuso` è lo scarto in minuti da UTC (come -getTimezoneOffset()):
     * ore e giorni si contano nell'ora locale di chi guarda.
     */
    function calcola(righe, quale, { fuso = 0, tipo = 'esteso' } = {}) {
        const sposta = fuso * 60000;
        const tutte = righe.filter(r => r.ms >= SOGLIA_MS).map(r => ({ ...r, loc: r.ts + sposta }));
        const qui = tutte.filter(r => anno(r.loc) === quale);
        if (!qui.length) return null;

        const artisti = new Map(), brani = new Map(), album = new Map(), giorni = new Map();
        const ore = new Array(24).fill(0);
        let ms = 0, saltati = 0, conSalto = 0;
        for (const r of qui) {
            ms += r.ms;
            somma(artisti, r.artista, { nome: r.artista }, r);
            somma(brani, chiaveBrano(r), { nome: r.brano, artista: r.artista }, r);
            if (r.album) somma(album, r.album + '\u0000' + r.artista, { nome: r.album, artista: r.artista }, r);
            ore[new Date(r.loc).getUTCHours()] += r.ms;
            const g = giorno(r.loc);
            giorni.set(g, (giorni.get(g) || 0) + r.ms);
            if (r.saltato !== null && r.saltato !== undefined) { conSalto++; if (r.saltato) saltati++; }
        }

        const topArtisti = classifica(artisti, 5);
        const primo = topArtisti[0];
        let branoDelPrimo = null;
        for (const b of brani.values()) if (b.artista === primo.nome && (!branoDelPrimo || b.ms > branoDelPrimo.ms)) branoDelPrimo = b;

        const oraTop = ore.indexOf(Math.max(...ore));
        let giornoTop = null;
        for (const [g, m] of giorni) if (!giornoTop || m > giornoTop.ms || (m === giornoTop.ms && g < giornoTop.data)) giornoTop = { data: g, ms: m };

        // serie più lunga di giorni consecutivi con almeno un ascolto
        const elenco = [...giorni.keys()].sort();
        let serie = 0, corrente = 0, prima = null;
        for (const g of elenco) {
            const t = Date.parse(g + 'T00:00:00Z');
            corrente = prima !== null && t - prima === 86400000 ? corrente + 1 : 1;
            serie = Math.max(serie, corrente);
            prima = t;
        }

        // artisti nuovi: mai sentiti negli anni prima (ha senso solo con la cronologia estesa)
        let nuovi = null;
        const precedenti = tutte.filter(r => anno(r.loc) < quale);
        if (tipo === 'esteso' && precedenti.length) {
            const visti = new Set(precedenti.map(r => r.artista));
            nuovi = [...artisti.keys()].filter(a => !visti.has(a)).length;
        }

        return {
            anno: quale,
            tipo,
            minuti: Math.round(ms / 60000),
            ascolti: qui.length,
            artistiDiversi: artisti.size,
            braniDiversi: brani.size,
            topArtisti: topArtisti.map(a => ({ nome: a.nome, minuti: Math.round(a.ms / 60000), ascolti: a.ascolti })),
            topBrani: classifica(brani, 5).map(b => ({ nome: b.nome, artista: b.artista, minuti: Math.round(b.ms / 60000), ascolti: b.ascolti })),
            branoDelPrimo: branoDelPrimo && branoDelPrimo.nome,
            topAlbum: album.size ? (a => ({ nome: a.nome, artista: a.artista, minuti: Math.round(a.ms / 60000) }))(classifica(album, 1)[0]) : null,
            ore: ore.map(m => Math.round(m / 60000)),
            oraTop,
            fascia: fascia(oraTop),
            giornoTop: { data: giornoTop.data, minuti: Math.round(giornoTop.ms / 60000) },
            giorniAttivi: giorni.size,
            serie,
            saltati: conSalto ? Math.round(saltati / conSalto * 100) : null,
            nuovi,
        };
    }

    W.wrapped = { SOGLIA_MS, ErroreWrapped, vociZip, estrai, tipoFile, normalizza, leggiZip, anni, calcola, fascia };
})();
