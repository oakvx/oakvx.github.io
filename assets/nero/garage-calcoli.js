/* Calcoli puri del garage di Spinotto Felice (garage.js): nessun accesso al DOM. */
(function () {
    'use strict';

    /* fari: intensità delle due luci davanti ed emissivo dei vetri, spenti o accesi */
    function fari(acceso) {
        return acceso ? { intensita: 2.2, emissivo: 1.6 } : { intensita: 0, emissivo: 0 };
    }

    if (typeof window !== 'undefined') {
        window.OAKVX = window.OAKVX || {};
        window.OAKVX.garageCalcoli = { fari };
    }
})();
