/* Calcoli puri dello skyline dei commit in home (skyline.js): nessun accesso al DOM. */
(function () {
    'use strict';

    /* altezza di ogni colonna: radice del rapporto col giorno record, così i giorni da un
       commit si vedono ancora accanto a quello da duecento; 0 resta 0, anche con tutto a 0 */
    function altezze(conteggi, hMax) {
        const max = conteggi.length ? Math.max(...conteggi) : 0;
        return conteggi.map(c => (c > 0 && max > 0 ? hMax * Math.sqrt(c / max) : 0));
    }

    /* 'AAAA-MM-GG' <-> giorni dall'epoca, in UTC: niente sorprese con l'ora legale */
    const giorno = (k) => Math.round(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / 864e5);
    const chiave = (n) => new Date(n * 864e5).toISOString().slice(0, 10);

    const SETTIMANE = 53;

    /* un giorno per cella, dal primo commit a oggi ma al massimo le ultime 53 settimane
       (così le colonne restano un numero fisso e non si riducono a strisce): colonna =
       settimana (da lunedì), riga = giorno della settimana (0 lunedì … 6 domenica) */
    function griglia(giorni, oggi) {
        const date = Object.keys(giorni || {}).sort();
        if (!date.length) return [];
        const primo = giorno(date[0]), ultimo = Math.max(giorno(oggi), giorno(date[date.length - 1]));
        const lunediDi = (n) => n - ((new Date(n * 864e5).getUTCDay() + 6) % 7);
        const lunedi = Math.max(lunediDi(primo), lunediDi(ultimo) - (SETTIMANE - 1) * 7);
        const celle = [];
        for (let n = Math.max(primo, lunedi); n <= ultimo; n++) {
            const data = chiave(n);
            celle.push({ data, c: giorni[data] || 0, x: Math.floor((n - lunedi) / 7), z: (n - lunedi) % 7 });
        }
        return celle;
    }

    if (typeof window !== 'undefined') {
        window.OAKVX = window.OAKVX || {};
        window.OAKVX.skylineCalcoli = { altezze, griglia, SETTIMANE };
    }
})();
