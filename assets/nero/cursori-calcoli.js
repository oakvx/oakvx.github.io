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

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.cursoriCalcoli = { normalizza, limita };
})();
