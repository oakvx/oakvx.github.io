/* Brat Animator: la timeline da trascinare. Funzione pura, nessun DOM. */
(function () {
    'use strict';

    /* indice dell'ultima parola con t <= tempo, -1 se il tempo precede la prima */
    function parolaAl(t, parole) {
        let r = -1;
        for (let i = 0; i < parole.length; i++) {
            if (parole[i].t <= t) r = i; else break;
        }
        return r;
    }

    const api = { parolaAl };
    const w = typeof window !== 'undefined' ? window : null;
    if (w) { w.OAKVX = w.OAKVX || {}; w.OAKVX.lineaTempo = api; }
})();
