/* Contatti: l'aeroplanino del pulsante "Invia" parte all'invio del modulo,
   senza fermarlo: il modulo si spedisce come sempre. */
(function () {
    'use strict';

    function avvia() {
        const campo = document.querySelector('[data-spray-campo]');
        const form = campo && campo.form;
        if (!form) return;
        const radice = document.documentElement;
        form.addEventListener('submit', () => {
            const aereo = form.querySelector('[data-aereo]');
            if (!aereo || radice.classList.contains('calm')) return;
            aereo.classList.remove('parte');
            void aereo.offsetWidth;
            aereo.classList.add('parte');
        });
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.spray = { avvia };
    if (typeof document !== 'undefined' && document.querySelector) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia);
        else avvia();
    }
})();
