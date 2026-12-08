/* Com'era, la maschera di luce: il nero nuovo sta sopra l'azzurro vecchio e un
   cerchio che segue il cursore (o il dito) scopre l'azzurro. */
(function () {
    'use strict';

    const BASE = 0.3; /* raggio a riposo: 30% del lato corto */
    const VICINO = 1.4;

    function raggio(vicino, base) {
        return base * (vicino ? VICINO : 1);
    }

    function avvia(el) {
        const C = window.OAKVX && window.OAKVX.calcoli;
        const html = document.documentElement;
        const calmo = () => html.classList.contains('calm');
        let w = 0, h = 0;
        let x = 0, y = 0, r = 0;      /* stato disegnato */
        let tx = 0, ty = 0, tr = 0;   /* meta */
        let sopra = false, partito = false, premuto = false;
        let raf = 0, ultimo = 0, visibile = true;

        function misura() {
            const b = el.getBoundingClientRect();
            w = b.width; h = b.height;
            tr = raggio(premuto, BASE * Math.min(w, h));
            if (!sopra) { tx = w / 2; ty = h / 2; }
        }
        function scrivi() {
            el.style.setProperty('--x', x.toFixed(1) + 'px');
            el.style.setProperty('--y', y.toFixed(1) + 'px');
            el.style.setProperty('--r', r.toFixed(1) + 'px');
        }
        function pulisci() {
            ['--x', '--y', '--r'].forEach(n => el.style.removeProperty(n));
        }
        function passo(t) {
            raf = 0;
            if (calmo() || !visibile || document.hidden) return;
            const dt = ultimo ? Math.min(0.05, (t - ultimo) / 1000) : 0.016;
            ultimo = t;
            x = C.smorza(x, tx, dt, 14);
            y = C.smorza(y, ty, dt, 14);
            r = C.smorza(r, tr, dt, 10);
            scrivi();
            const fermo = Math.abs(x - tx) < 0.3 && Math.abs(y - ty) < 0.3 && Math.abs(r - tr) < 0.3;
            if (fermo) { ultimo = 0; return; }
            raf = requestAnimationFrame(passo);
        }
        function sveglia() {
            if (calmo()) { if (raf) cancelAnimationFrame(raf); raf = 0; ultimo = 0; pulisci(); return; }
            if (!raf && visibile && !document.hidden) raf = requestAnimationFrame(passo);
        }
        let inizio = null; /* dito appoggiato: si muove solo se il gesto è orizzontale */
        function punta(e) {
            const b = el.getBoundingClientRect();
            tx = e.clientX - b.left;
            ty = e.clientY - b.top;
            sopra = true;
            if (!partito) { partito = true; x = tx; y = ty; r = tr; } /* la prima volta il cerchio parte dal punto */
            sveglia();
        }
        function mossa(e) {
            if (e.pointerType === 'touch') {
                if (!inizio) return;
                if (!premuto) {
                    if (Math.abs(e.clientX - inizio.x) < 8 || Math.abs(e.clientX - inizio.x) < Math.abs(e.clientY - inizio.y)) return;
                    premuto = true; tr = raggio(true, BASE * Math.min(w, h));
                }
            }
            punta(e);
        }
        function giu(e) {
            if (e.pointerType === 'touch') { inizio = { x: e.clientX, y: e.clientY }; return; }
            premuto = true; tr = raggio(true, BASE * Math.min(w, h)); punta(e);
        }
        function esce(e) {
            if (e.pointerType === 'touch') return;
            sopra = false; tx = w / 2; ty = h / 2; sveglia();
        }

        misura();
        x = tx; y = ty; r = tr;
        if (!calmo()) scrivi();

        el.addEventListener('pointermove', mossa);
        el.addEventListener('pointerdown', giu);
        el.addEventListener('pointerleave', esce);
        const su = () => { inizio = null; premuto = false; tr = raggio(false, BASE * Math.min(w, h)); sveglia(); };
        el.addEventListener('pointerup', su);
        el.addEventListener('pointercancel', su);
        if ('ResizeObserver' in window) new ResizeObserver(() => { misura(); sveglia(); }).observe(el);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(es => { visibile = es[es.length - 1].isIntersecting; sveglia(); }).observe(el);
        }
        document.addEventListener('visibilitychange', sveglia);
        window.addEventListener('nero:movimento', sveglia);
        if (window.MutationObserver) new MutationObserver(sveglia).observe(html, { attributes: true, attributeFilter: ['class'] });
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.maschera = { raggio, BASE, VICINO };

    if (typeof document !== 'undefined' && document.querySelectorAll) {
        const go = () => document.querySelectorAll('[data-maschera]').forEach(avvia);
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    }
})();
