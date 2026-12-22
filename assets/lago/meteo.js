/* Il tempo che fa a Sassuolo, sul laghetto.
   tempoDaCodice() traduce il codice di Open-Meteo (WMO) in quanto è coperto, piove, nevica e c'è
   nebbia (0..1); conMeteo() cambia la luce dell'ora (giorno.js) di conseguenza.
   Funzioni pure, senza three.js: le prova test/sito/meteo.test.mjs. */

export const SERENO = Object.freeze({ nuvole: 0, pioggia: 0, neve: 0, nebbia: 0 });
const tempo = (nuvole, pioggia = 0, neve = 0, nebbia = 0) => Object.freeze({ nuvole, pioggia, neve, nebbia });

const CODICI = {
    0: SERENO, 1: tempo(.1), 2: tempo(.35), 3: tempo(.75),
    45: tempo(.6, 0, 0, .8), 48: tempo(.6, 0, 0, 1),
    51: tempo(.7, .2), 53: tempo(.75, .3), 55: tempo(.8, .4), 56: tempo(.75, .25), 57: tempo(.8, .4),
    61: tempo(.8, .45), 63: tempo(.9, .7), 65: tempo(1, 1), 66: tempo(.85, .5), 67: tempo(1, .9),
    71: tempo(.75, 0, .4), 73: tempo(.85, 0, .7), 75: tempo(.95, 0, 1), 77: tempo(.75, 0, .35),
    80: tempo(.7, .5), 81: tempo(.85, .75), 82: tempo(1, 1), 85: tempo(.8, 0, .6), 86: tempo(.95, 0, 1),
    95: tempo(1, .9), 96: tempo(1, 1), 99: tempo(1, 1)
};
/* i nomi che si possono scrivere nell'indirizzo: ?meteo=pioggia */
const NOMI = { sereno: 0, nuvole: 3, nebbia: 48, pioviggine: 53, pioggia: 63, temporale: 99, neve: 75 };

/** codice WMO → tempo; un codice sconosciuto o assente vale sereno */
export function tempoDaCodice(codice) {
    return CODICI[codice] || SERENO;
}

/** nome scritto nell'indirizzo → tempo, oppure null */
export function leggiMeteo(nome) {
    const k = String(nome || '').trim().toLowerCase();
    return Object.hasOwn(NOMI, k) ? tempoDaCodice(NOMI[k]) : null;
}

/** da un tempo all'altro: t da 0 a 1 */
export function mescolaTempo(a, b, t) {
    const out = {};
    for (const k of Object.keys(SERENO)) out[k] = a[k] + (b[k] - a[k]) * t;
    return out;
}

/* verso il grigio della stessa luminosità, un po' più scuro */
const spegni = (c, q, buio) => {
    const l = c[0] * .3 + c[1] * .59 + c[2] * .11;
    return c.map((v, i) => (v + (l * [.94, 1, 1.05][i] - v) * q * .8) * (1 - q * buio));
};

/** la luce dell'ora con sopra il tempo che fa; non tocca l'oggetto ricevuto */
export function conMeteo(L, M) {
    const n = M.nuvole, cade = Math.max(M.pioggia, M.neve);
    return {
        ...L,
        lampadaForza: L.lampadaForza * (1 - .92 * n),
        soleForza: L.soleForza * (1 - .45 * n), soleSottoForza: L.soleSottoForza * (1 - .45 * n),
        sole: spegni(L.sole, n, 0), soleSotto: spegni(L.soleSotto, n, 0),
        emiCielo: spegni(L.emiCielo, n, 0), sottoCielo: spegni(L.sottoCielo, n, .1),
        cieloOrizzonte: spegni(L.cieloOrizzonte, n, .2), cieloZenit: spegni(L.cieloZenit, n, .1), nuvole: spegni(L.nuvole, n, .2),
        stelle: L.stelle * (1 - n), bagliore: L.bagliore * (1 - .6 * n),
        esposizione: L.esposizione * (1 - .08 * n),
        nebbia: Math.max(L.nebbia, L.nebbia + (.52 - L.nebbia) * M.nebbia) + .05 * cade,
        nebbiaColore: spegni(L.nebbiaColore, Math.max(n, M.nebbia), .12),
        lucciole: L.lucciole * (1 - .95 * cade), pollini: L.pollini * (1 - cade) * (1 - .5 * n)
    };
}
