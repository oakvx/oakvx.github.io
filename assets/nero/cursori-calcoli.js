/* Calcoli puri dei cursori condivisi: nessun DOM, nessuna rete. */
(function () {
    'use strict';

    const limite = v => Math.min(1, Math.max(0, v));

    /* posizione del puntatore in [0, 1] rispetto alla finestra: è tutto ciò che esce dal browser */
    function normalizza(x, y, vw, vh) {
        const a = vw > 0 ? x / vw : 0;
        const b = vh > 0 ? y / vh : 0;
        return { x: limite(Number.isFinite(a) ? a : 0), y: limite(Number.isFinite(b) ? b : 0) };
    }

    /* le chiavi più recenti (campo t più alto), al massimo max */
    function limita(mappa, max) {
        return Object.keys(mappa || {})
            .sort((a, b) => mappa[b].t - mappa[a].t)
            .slice(0, Math.max(0, max));
    }

    const RITMO_MIN = 40;        // ms: un mittente più veloce di così viene ignorato
    const CAPIENZA = 48;         // cursori ricordati: pieno, i nuovi si ignorano
    const RE_CODICE = /^[a-z0-9]{1,16}$/;

    /* controlla un messaggio ricevuto: restituisce { k, x, y, off } o null. Puro, provato nei test. */
    function valida(payload, percorsoQui) {
        if (!payload || typeof payload !== 'object') return null;
        const { k, x, y, p, off } = payload;
        if (typeof k !== 'string' || !RE_CODICE.test(k)) return null;
        if (typeof p !== 'string' || p.length > 200 || p !== percorsoQui) return null;
        if (off === 1) return { k, off: true };
        if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null;
        if (x < 0 || x > 1 || y < 0 || y > 1) return null;
        return { k, x, y, off: false };
    }

    /* tiene i cursori degli altri: Map, rate limit per chiave, capienza fissa. Puro (l'orologio arriva da fuori). */
    function archivio(capienza = CAPIENZA, ritmoMin = RITMO_MIN) {
        const m = new Map();
        return {
            m,
            aggiungi(v, ora) {
                if (v.off) return m.delete(v.k);
                const c = m.get(v.k);
                if (c) {
                    if (ora - c.r < ritmoMin) return false;
                    c.r = ora; c.t = ora; c.x = v.x; c.y = v.y;
                    return true;
                }
                if (m.size >= capienza) return false;
                m.set(v.k, { r: ora, t: ora, x: v.x, y: v.y, el: null });
                return true;
            },
            scaduti(ora, scadenza) {
                const via = [];
                for (const [k, c] of m) if (ora - c.t > scadenza) via.push(k);
                return via;
            }
        };
    }

    const INTERVALLO_MIN = 100;  // ms tra due invii, battito compreso: al massimo dieci al secondo
    const PING = 5000;           // ms tra due invii quando nessun altro è in vista (presenza) e tra due battiti
    const PRESENZA = 10000;      // ms: un altro cursore visto da meno di così vale "c'è qualcuno"

    /* percorso della pagina com'è nel canale e nei messaggi; la 404 risponde a qualsiasi indirizzo digitato,
       quindi si manda sempre un percorso fisso */
    function percorsoPagina(pathname, e404) {
        if (e404) return '/404/';
        return String(pathname || '/').replace(/^\/en(?=\/|$)/, '').replace(/index\.html$/, '').replace(/\/?$/, '/');
    }

    /* un canale per pagina: i messaggi arrivano solo a chi guarda la stessa pagina */
    function nomeCanale(percorso) {
        return 'cursori:' + String(percorso || '/').slice(0, 120);
    }

    /* quanti ms aspettare prima del prossimo invio. Orologio unico (ora, ultimoInvio, ultimoAltro nello stesso riferimento).
       Con qualcun altro in vista: pieno ritmo (min. 100 ms); da soli: un solo invio ogni 5 s. */
    function attesaInvio(ora, ultimoInvio, ultimoAltro) {
        const compagnia = ora - ultimoAltro <= PRESENZA;
        const passo = compagnia ? INTERVALLO_MIN : PING;
        return Math.max(0, passo - (ora - ultimoInvio));
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.cursoriCalcoli = { normalizza, limita, valida, archivio, percorsoPagina, nomeCanale, attesaInvio, INTERVALLO_MIN, PING, PRESENZA };
})();
