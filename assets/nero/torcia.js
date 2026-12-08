/* La torcia di Fuori orario: un cerchio che segue il cursore scopre le note a matita
   del livello [data-lume]. Il livello è decorativo; solo avvia() tocca il DOM. */
(function () {
    'use strict';

    const RAGGIO = 150;
    const limita = (v, a, b) => v < a ? a : v > b ? b : v;

    /* centro del cerchio relativo al rettangolo, limitato ai suoi bordi */
    function cerchio(x, y, rect, raggio) {
        return {
            x: limita(x - rect.left, 0, rect.width),
            y: limita(y - rect.top, 0, rect.height),
            r: raggio
        };
    }

    function avvia(radice = document) {
        const livello = radice.querySelector('[data-lume]');
        const zona = livello && livello.parentElement;
        if (!zona || !window.matchMedia) return;
        const mouse = window.matchMedia('(hover: hover)');
        const html = document.documentElement;
        let attiva = false, quadro = 0, ultimo = null;

        const posa = () => {
            quadro = 0;
            if (!ultimo) return;
            const c = cerchio(ultimo.x, ultimo.y, zona.getBoundingClientRect(), RAGGIO);
            livello.style.setProperty('--tx', c.x + 'px');
            livello.style.setProperty('--ty', c.y + 'px');
            livello.style.setProperty('--tr', c.r + 'px');
        };
        const spegni = () => {
            ultimo = null;
            livello.style.removeProperty('--tx');
            livello.style.removeProperty('--ty');
        };
        const aggiorna = () => {
            attiva = mouse.matches && !html.classList.contains('calm');
            livello.classList.toggle('lume--attiva', attiva);
            if (!attiva) spegni();
        };
        zona.addEventListener('pointermove', e => {
            if (!attiva || e.pointerType === 'touch') return;
            ultimo = { x: e.clientX, y: e.clientY };
            if (!quadro) quadro = requestAnimationFrame(posa);
        });
        zona.addEventListener('pointerleave', spegni);
        // scorrendo la sezione si sposta sotto il cursore fermo: si ricalcola dall'ultimo punto
        addEventListener('scroll', () => { if (attiva && ultimo && !quadro) quadro = requestAnimationFrame(posa); }, { passive: true });
        if ('MutationObserver' in window) new MutationObserver(aggiorna).observe(html, { attributes: true, attributeFilter: ['class'] });
        mouse.addEventListener?.('change', aggiorna);
        aggiorna();
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.torcia = { cerchio, avvia };

    if (typeof document !== 'undefined' && document.addEventListener) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => avvia());
        else avvia();
    }
})();
