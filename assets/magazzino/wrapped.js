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

    /** Il dispositivo, dalla stringa `platform` dell'export esteso (che cambia formato negli anni). */
    function dispositivo(p) {
        const x = String(p || '').toLowerCase();
        if (!x) return null;
        if (/cast|chromecast|sonos|speaker|alexa|echo|google_home|homepod|amazon_dash/.test(x)) return 'cassa';
        if (/tv|tizen|webos|roku|fire_?tv|apple_tv|android_tv|sky/.test(x)) return 'tv';
        if (/playstation|ps4|ps5|xbox|nintendo/.test(x)) return 'console';
        if (/car|auto|tesla|carplay/.test(x)) return 'auto';
        if (/watch|wear/.test(x)) return 'orologio';
        if (/ios|iphone|ipad|android|mobile/.test(x)) return 'telefono';
        if (/web|browser|chrome|firefox|safari/.test(x)) return 'web';
        if (/windows|os x|osx|mac|linux|desktop/.test(x)) return 'computer';
        return 'altro';
    }
    const URI = /^spotify:track:[A-Za-z0-9]{22}$/;

    /** Righe grezze di un file → righe normalizzate {ts, ms, artista, brano, album, saltato, shuffle, privata, paese, offline, uri, dispositivo}.
        `ts` è la fine dell'ascolto (in entrambi gli export): l'inizio è ts - ms. */
    function normalizza(righe, tipo) {
        const fuori = [];
        if (!Array.isArray(righe)) return fuori;
        for (const r of righe) {
            if (!r || typeof r !== 'object') continue;
            let x;
            if (tipo === 'rapido') {
                if (!r.trackName || !r.artistName) continue;
                x = { ts: dataRapido(r.endTime), ms: +r.msPlayed || 0, artista: String(r.artistName), brano: String(r.trackName), album: null, saltato: null,
                      shuffle: null, privata: null, paese: null, offline: null, uri: null, dispositivo: null };
            } else {
                const brano = r.master_metadata_track_name, artista = r.master_metadata_album_artist_name;
                if (!brano || !artista) continue;   // podcast, audiolibri, video
                x = {
                    ts: Date.parse(r.ts), ms: +r.ms_played || 0, artista: String(artista), brano: String(brano),
                    album: r.master_metadata_album_album_name ? String(r.master_metadata_album_album_name) : null,
                    saltato: typeof r.skipped === 'boolean' ? r.skipped : (r.skipped == null ? null : !!r.skipped),
                    shuffle: typeof r.shuffle === 'boolean' ? r.shuffle : null,
                    privata: typeof r.incognito_mode === 'boolean' ? r.incognito_mode : null,
                    paese: typeof r.conn_country === 'string' && /^[A-Z]{2}$/.test(r.conn_country) && r.conn_country !== 'ZZ' ? r.conn_country : null,
                    offline: typeof r.offline === 'boolean' ? r.offline : null,
                    uri: URI.test(r.spotify_track_uri) ? r.spotify_track_uri : null,
                    dispositivo: dispositivo(r.platform),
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
        }
        // i salti si contano su tutti gli avvii dell'anno: quelli saltati stanno quasi sempre sotto i 30 secondi
        for (const r of righe) {
            if (r.saltato === null || r.saltato === undefined || anno(r.ts + sposta) !== quale) continue;
            conSalto++;
            if (r.saltato || r.ms < SOGLIA_MS) saltati++;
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

        const extra = approfondisci(qui, righe.map(r => ({ ...r, loc: r.ts + sposta })).filter(r => anno(r.loc) === quale), {
            ms, topArtista: primo, artisti: artisti.size, ascolti: qui.length, ore,
        });
        let scoperta = null;
        if (tipo === 'esteso' && precedenti.length) {
            const visti = new Set(precedenti.map(r => r.artista));
            const nuoviArtisti = [...artisti.values()].filter(a => !visti.has(a.nome)).sort((a, b) => b.ms - a.ms);
            if (nuoviArtisti.length && nuoviArtisti[0].ms >= 30 * 60000) {
                const n = nuoviArtisti[0];
                scoperta = { nome: n.nome, minuti: Math.round(n.ms / 60000), dal: qui.find(r => r.artista === n.nome).loc };
            }
        }

        // gli artisti mollati: nella top 5 dell'anno prima, quest'anno quasi spariti
        let mollato = null;
        if (tipo === 'esteso') {
            const primaAnno = tutte.filter(r => anno(r.loc) === quale - 1);
            if (primaAnno.length) {
                const vecchi = new Map();
                for (const r of primaAnno) somma(vecchi, r.artista, { nome: r.artista }, r);
                classifica(vecchi, 5).forEach((a, i) => {
                    const ora = artisti.get(a.nome);
                    const msOra = ora ? ora.ms : 0;
                    if (a.ms >= 60 * 60000 && msOra < a.ms * 0.2 && (!mollato || a.ms - msOra > mollato.calo)) {
                        mollato = { nome: a.nome, posto: i + 1, prima: Math.round(a.ms / 60000), ora: Math.round(msOra / 60000), calo: a.ms - msOra };
                    }
                });
                if (mollato) delete mollato.calo;
            }
        }

        // il primo ascolto che lo storico ricorda, se è di un anno precedente
        const inizio = precedenti.length ? { quando: precedenti[0].loc, brano: precedenti[0].brano, artista: precedenti[0].artista } : null;

        // la canzone dell'estate: giugno, luglio, agosto
        const estive = conta(qui, r => { const m = new Date(r.loc).getUTCMonth(); return m >= 5 && m <= 7; });
        const estate = estive[0] && estive[0].volte >= 5 ? estive[0] : null;

        // da dove ascolti
        const perDisp = new Map();
        let msDisp = 0;
        for (const r of qui) if (r.dispositivo) { perDisp.set(r.dispositivo, (perDisp.get(r.dispositivo) || 0) + r.ms); msDisp += r.ms; }
        const dispositivi = msDisp ? [...perDisp].sort((a, b) => b[1] - a[1]).map(([nome, m]) => ({ nome, quota: Math.round(m / msDisp * 100) })) : null;

        // il paese da cui ascolti di più: serve a cercare le copertine nel catalogo giusto
        const perPaese = new Map();
        for (const r of qui) if (r.paese) perPaese.set(r.paese, (perPaese.get(r.paese) || 0) + 1);
        const paese = perPaese.size ? [...perPaese].sort((a, b) => b[1] - a[1])[0][0] : null;

        // l'identificativo Spotify di ogni brano (il più frequente, se un brano ne ha più d'uno)
        const uriConte = new Map();
        for (const r of qui) if (r.uri) { const k = chiaveBrano(r); const m = uriConte.get(k) || new Map(); m.set(r.uri, (m.get(r.uri) || 0) + 1); uriConte.set(k, m); }
        const uri = k => { const m = uriConte.get(k); return m ? [...m].sort((a, b) => b[1] - a[1])[0][0] : null; };

        // i brani su cui cercare copertine, generi e anni: i più ascoltati, più quelli citati dalle schede
        const citati = [extra.primo, extra.ossessione, extra.loop, extra.notte, extra.saltata, estate]
            .filter(Boolean).map(x => ({ nome: x.brano, artista: x.artista }));
        const campione = [];
        const vistiC = new Set();
        for (const b of [...classifica(brani, 16), ...citati]) {
            const k = b.nome + '\u0000' + b.artista;
            if (vistiC.has(k)) continue;
            vistiC.add(k);
            const pieno = brani.get(k);
            campione.push({ chiave: k, nome: b.nome, artista: b.artista, ms: pieno ? pieno.ms : 0, uri: uri(k) });
        }

        return {
            ...extra,
            scoperta, mollato, inizio, estate, dispositivi, paese, campione,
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

    const GIORNO = 86400000;
    const chiave = r => r.brano + '\u0000' + r.artista;
    const conta = (righe, filtro = () => true) => {
        const m = new Map();
        for (const r of righe) if (filtro(r)) { const k = chiave(r); const x = m.get(k) || { brano: r.brano, artista: r.artista, volte: 0 }; x.volte++; m.set(k, x); }
        return [...m.values()].sort((a, b) => b.volte - a.volte || (a.brano < b.brano ? -1 : 1));
    };

    /**
     * Le statistiche "ma come lo sai": prima canzone, ossessione, loop, sessione più lunga, canzone della notte,
     * settimana, mesi, la più saltata, i segreti dell'export esteso e la personalità d'ascolto.
     * `qui`: ascolti da 30 s dell'anno, in ordine, con `loc` (ora locale); `tutte`: tutte le righe dell'anno, anche brevi.
     */
    function approfondisci(qui, tutte, { ms, topArtista, artisti, ascolti, ore }) {
        const ora = r => new Date(r.loc).getUTCHours();
        const primo = { quando: qui[0].loc, brano: qui[0].brano, artista: qui[0].artista };

        // l'ossessione: il brano con più ascolti in sette giorni
        const perBrano = new Map();
        for (const r of qui) { const k = chiave(r); (perBrano.get(k) || perBrano.set(k, []).get(k)).push(r); }
        let ossessione = null;
        for (const lista of perBrano.values()) {
            for (let i = 0, j = 0; j < lista.length; j++) {
                while (lista[j].loc - lista[i].loc > 7 * GIORNO) i++;
                const n = j - i + 1;
                if (n >= 5 && (!ossessione || n > ossessione.volte)) ossessione = { brano: lista[j].brano, artista: lista[j].artista, volte: n, dal: lista[i].loc, al: lista[j].loc, i, j, lista };
            }
        }
        if (ossessione) {
            const { lista, j } = ossessione;
            ossessione.dopo = lista.slice(j + 1).filter(r => r.loc - ossessione.al <= 30 * GIORNO).length;
            ossessione.totale = lista.length;
            delete ossessione.lista; delete ossessione.i; delete ossessione.j;
        }

        // il loop: lo stesso brano più volte di fila, nella stessa sessione
        let loop = null;
        for (let i = 0, serie = 1; i < qui.length; i++) {
            const attaccato = i && chiave(qui[i]) === chiave(qui[i - 1]) && (qui[i].loc - qui[i].ms) - qui[i - 1].loc <= 15 * 60000;
            serie = attaccato ? serie + 1 : 1;
            if (serie >= 3 && (!loop || serie > loop.volte)) loop = { brano: qui[i].brano, artista: qui[i].artista, volte: serie, quando: qui[i].loc };
        }

        // la sessione più lunga: ascolti con pause di al massimo un quarto d'ora
        let sessione = null;
        const ordinate = [...tutte].sort((a, b) => a.loc - b.loc);
        let inizio = null, fine = null, quanti = 0;
        const chiudi = () => {
            if (inizio !== null && quanti >= 3 && (!sessione || fine - inizio > sessione.fine - sessione.inizio)) sessione = { inizio, fine, brani: quanti };
        };
        for (const r of ordinate) {
            const parte = r.loc - r.ms;
            if (inizio === null || parte - fine > 15 * 60000) { chiudi(); inizio = parte; quanti = 0; }
            fine = Math.max(fine ?? r.loc, r.loc); quanti++;
        }
        chiudi();
        if (sessione) sessione.minuti = Math.round((sessione.fine - sessione.inizio) / 60000);

        // la canzone della notte (00–05)
        const notturne = conta(qui, r => ora(r) < 5);
        const notte = notturne[0] && notturne[0].volte >= 3 ? notturne[0] : null;
        const msNotte = ore.slice(0, 5).reduce((a, b) => a + b, 0);

        // la settimana (lunedì = 0) e i mesi
        const settimana = new Array(7).fill(0);
        const mesiMs = new Array(12).fill(0), mesiArtisti = Array.from({ length: 12 }, () => new Map());
        for (const r of qui) {
            const d = new Date(r.loc);
            settimana[(d.getUTCDay() + 6) % 7] += r.ms;
            const m = d.getUTCMonth();
            mesiMs[m] += r.ms;
            mesiArtisti[m].set(r.artista, (mesiArtisti[m].get(r.artista) || 0) + r.ms);
        }
        const mesi = mesiMs.map((m, i) => {
            if (!m) return null;
            const [artista] = [...mesiArtisti[i]].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
            return { mese: i, minuti: Math.round(m / 60000), artista };
        });
        const conMusica = mesi.filter(Boolean);
        const voti = new Map();
        for (const m of conMusica) voti.set(m.artista, (voti.get(m.artista) || 0) + 1);
        const [fedeleNome, fedeleMesi] = [...voti].sort((a, b) => b[1] - a[1])[0];
        const meseTop = conMusica.reduce((a, b) => (b.minuti > a.minuti ? b : a));

        // la più saltata: sotto i 30 secondi, o segnata come saltata
        const saltate = conta(tutte, r => r.ms < 30000 || r.saltato === true);
        let saltata = null;
        if (saltate[0] && saltate[0].volte >= 3) {
            const s = saltate[0];
            saltata = { ...s, intere: qui.filter(r => r.brano === s.brano && r.artista === s.artista && r.saltato !== true).length };
        }

        // i segreti dell'export esteso
        const conShuffle = qui.filter(r => r.shuffle !== null && r.shuffle !== undefined);
        const paesi = [...new Set(tutte.map(r => r.paese).filter(Boolean))].sort();
        const privati = tutte.filter(r => r.privata === true).length;
        const offline = tutte.filter(r => r.offline === true).length;
        const haSegreti = conShuffle.length || paesi.length || tutte.some(r => r.privata !== null && r.privata !== undefined);
        const segreti = haSegreti ? {
            shuffle: conShuffle.length ? Math.round(conShuffle.filter(r => r.shuffle).length / conShuffle.length * 100) : null,
            paesi, privati, offline,
        } : null;

        // media al giorno, dal primo all'ultimo giorno con musica
        const giorni = Math.max(1, Math.round((Date.parse(new Date(qui[qui.length - 1].loc).toISOString().slice(0, 10)) - Date.parse(new Date(qui[0].loc).toISOString().slice(0, 10))) / GIORNO) + 1);
        const mediaGiorno = Math.round(ms / 60000 / giorni);

        // quanto pesa l'artista n.1, e il suo giorno
        const quotaPrimo = Math.round(topArtista.ms / ms * 100);
        const giorniPrimo = new Map();
        for (const r of qui) if (r.artista === topArtista.nome) { const g = new Date(r.loc).toISOString().slice(0, 10); giorniPrimo.set(g, (giorniPrimo.get(g) || 0) + r.ms); }
        const [gp, gpMs] = [...giorniPrimo].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];

        // la personalità: il tratto che spicca di più rispetto a una soglia
        const punteggi = {
            nottambulo: msNotte / ms / 0.12,
            fedele: quotaPrimo / 25,
            esploratore: artisti / ascolti / 0.25,
            ripetitore: (loop ? loop.volte : 0) / 6,
            maratoneta: (sessione ? sessione.minuti : 0) / 240,
        };
        const [tipo, voto] = Object.entries(punteggi).sort((a, b) => b[1] - a[1])[0];
        const personalita = voto >= 1 ? tipo : 'abitudinario';

        return {
            primo, ossessione, loop, sessione, notte, quotaNotte: Math.round(msNotte / ms * 100),
            settimana: settimana.map(m => Math.round(m / 60000)), giornoSettimana: settimana.indexOf(Math.max(...settimana)),
            mesi, fedele: { nome: fedeleNome, mesi: fedeleMesi, su: conMusica.length }, meseTop,
            saltata, segreti, mediaGiorno, quotaPrimo, giornoPrimo: { data: gp, minuti: Math.round(gpMs / 60000) },
            personalita, punteggi,
        };
    }

    /* ---------- quello che arriva da fuori (copertine, generi, anni) ---------- */

    /** Per confrontare titoli e nomi tra cataloghi diversi: minuscole, senza accenti, senza "(feat. …)" e "- Remastered". */
    function pulisci(s) {
        return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
            .replace(/\s*[([].*?[)\]]/g, '').replace(/\s+-\s+.*$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
    }
    /** Tra i risultati di iTunes, quello che è davvero il brano cercato (o null). */
    function scegliRisultato(risultati, brano, artista) {
        const a = pulisci(artista), b = pulisci(brano);
        const stessoArtista = r => { const x = pulisci(r.artistName); return x && (x === a || x.includes(a) || a.includes(x)); };
        const stessoBrano = r => { const x = pulisci(r.trackName); return x && (x === b || x.startsWith(b) || b.startsWith(x)); };
        const lista = (risultati || []).filter(r => r && r.kind === 'song');
        return lista.find(r => stessoArtista(r) && stessoBrano(r)) || null;
    }
    /**
     * Dai metadati trovati (chiave → {genere, anno, esplicito}) al riassunto: generi pesati sui minuti,
     * età media della musica, decennio, brano più vecchio, quota di esplicito. Null se i dati sono troppo pochi.
     */
    function riassumiMeta(campione, meta, annoCorrente) {
        const con = campione.map(c => ({ ...c, m: meta[c.chiave] })).filter(c => c.m && c.ms > 0);
        if (con.length < 3) return null;
        const tot = con.reduce((a, c) => a + c.ms, 0);
        const generi = new Map();
        for (const c of con) if (c.m.genere) generi.set(c.m.genere, (generi.get(c.m.genere) || 0) + c.ms);
        const conAnno = con.filter(c => c.m.anno);
        const msAnno = conAnno.reduce((a, c) => a + c.ms, 0);
        const decenni = new Map();
        for (const c of conAnno) { const d = Math.floor(c.m.anno / 10) * 10; decenni.set(d, (decenni.get(d) || 0) + c.ms); }
        const vecchio = conAnno.slice().sort((a, b) => a.m.anno - b.m.anno || b.ms - a.ms)[0];
        const conEsp = con.filter(c => typeof c.m.esplicito === 'boolean');
        return {
            generi: [...generi].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nome, m]) => ({ nome, quota: Math.round(m / tot * 100) })).filter(g => g.quota >= 1),
            eta: msAnno ? Math.max(0, Math.round(annoCorrente - conAnno.reduce((a, c) => a + c.m.anno * c.ms, 0) / msAnno)) : null,
            decennio: decenni.size ? [...decenni].sort((a, b) => b[1] - a[1])[0][0] : null,
            vecchio: vecchio ? { brano: vecchio.nome, artista: vecchio.artista, anno: vecchio.m.anno, chiave: vecchio.chiave } : null,
            esplicito: conEsp.length >= 3 ? Math.round(conEsp.filter(c => c.m.esplicito).reduce((a, c) => a + c.ms, 0) / conEsp.reduce((a, c) => a + c.ms, 0) * 100) : null,
            trovati: con.length,
        };
    }

    W.wrapped = { SOGLIA_MS, ErroreWrapped, vociZip, estrai, tipoFile, normalizza, leggiZip, anni, calcola, fascia, approfondisci, dispositivo, pulisci, scegliRisultato, riassumiMeta };
})();
