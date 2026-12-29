/* Calcoli puri del lucchetto di Sicurezza (lucchetto.js): nessun accesso al DOM. */
(function () {
    'use strict';

    const APERTO = 0.9; // radianti: l'arco girato fuori, prima della prima scelta

    /* angolo dell'arco dalla porzione di elenco già superata: 0.9 prima, 0 dopo l'ultima
       scelta, in mezzo uno smoothstep che parte e arriva piano */
    function arco(p) {
        if (!(p > 0)) return APERTO;
        if (p >= 1) return 0;
        return APERTO * (1 - p * p * (3 - 2 * p));
    }

    if (typeof window !== 'undefined') {
        window.OAKVX = window.OAKVX || {};
        window.OAKVX.lucchettoCalcoli = { arco };
    }
})();
