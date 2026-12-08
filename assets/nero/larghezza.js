/* Stile: il carattere cambia larghezza col puntatore, il rosso compare avvicinandosi.
   I calcoli sono puri; avvia() li applica ai [data-larghezza] e ai [data-rosso]. */
(function () {
    'use strict';
    window.OAKVX = window.OAKVX || {};

    /* asse di larghezza di Archivo dichiarato in nero.css (font-stretch: 62% 125%) */
    const MIN = 62, MAX = 125;

    function limita(v, a, b) { return v < a ? a : v > b ? b : v; }

    /* lineare da min (sinistra) a max (destra), limitato */
    function stretch(x, vw, min, max) {
        const t = vw > 0 ? limita(x / vw, 0, 1) : 0;
        return min + (max - min) * t;
    }

    /* 1 al centro del rettangolo, 0 a distanza `raggio` o più, lineare */
    function vicinanza(px, py, rect, raggio) {
        const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
        const d = Math.hypot(px - cx, py - cy);
        return raggio > 0 ? limita(1 - d / raggio, 0, 1) : 0;
    }

    /* ogni campione ha la sua risposta: il puntatore è sfasato e l'ammorbidimento diverso,
       così le tre "Aa" non si muovono all'unisono (i = posizione tra i [data-larghezza]) */
    const SFASO = [0, -.15, .15], RIGIDEZZA = [8, 5, 3];
    function bersaglio(x, vw, min, max, i) {
        return stretch(x + SFASO[i % 3] * vw, vw, min, max);
    }
    function rigidezza(i) { return RIGIDEZZA[i % 3]; }

    function avvia() {
        if (typeof document === 'undefined' || !document.querySelectorAll) return;
        const larghi = [...document.querySelectorAll('[data-larghezza]')];
        const rossi = [...document.querySelectorAll('[data-rosso]')];
        if (!larghi.length && !rossi.length) return;
        const { smorza } = window.OAKVX.calcoli;
        const html = document.documentElement;
        const calmo = () => html.classList.contains('calm');

        /* sul telefono il massimo è più basso: tre "Aa" larghi non devono uscire dalla colonna */
        const massimo = () => (window.innerWidth < 600 ? 100 : MAX);

        /* si parte dalla larghezza a riposo dichiarata dal CSS (62 / 100 / 125), non da un valore unico */
        const riposo = el => {
            const n = parseFloat(window.getComputedStyle ? window.getComputedStyle(el).fontStretch : '');
            return n > 0 ? n : 100;
        };
        const voci = larghi.map((el, i) => { const r = riposo(el); return { el, i, v: r, meta: r }; });
        const rosse = rossi.map(el => ({ el, v: 0, meta: 0 }));
        let punto = null, attivo = false, prima = 0;

        function fisso() {
            voci.forEach(s => s.el.style.removeProperty('font-stretch'));
            rosse.forEach(s => s.el.style.removeProperty('--rosso'));
        }

        function passo(ora) {
            const dt = Math.min(.05, (ora - prima) / 1000 || .016);
            prima = ora;
            if (calmo()) { attivo = false; fisso(); return; }
            let mosso = false;
            voci.forEach(s => {
                s.v = smorza(s.v, s.meta, dt, rigidezza(s.i));
                if (Math.abs(s.meta - s.v) < .05) s.v = s.meta; else mosso = true;
                s.el.style.fontStretch = s.v.toFixed(1) + '%';
            });
            rosse.forEach(s => {
                s.v = smorza(s.v, s.meta, dt, 8);
                if (Math.abs(s.meta - s.v) < .002) s.v = s.meta; else mosso = true;
                s.el.style.setProperty('--rosso', s.v.toFixed(3));
            });
            if (mosso) requestAnimationFrame(passo); else attivo = false;
        }

        function muovi(x, y) {
            if (calmo()) return;
            punto = [x, y];
            const max = massimo();
            voci.forEach(s => { s.meta = bersaglio(x, window.innerWidth, MIN, max, s.i); });
            rosse.forEach(s => { s.meta = vicinanza(x, y, s.el.getBoundingClientRect(), 160); });
            if (!attivo) { attivo = true; prima = performance.now(); requestAnimationFrame(passo); }
        }

        /* il mouse e il tocco passano entrambi dai pointer events */
        window.addEventListener('pointermove', e => muovi(e.clientX, e.clientY), { passive: true });
        window.addEventListener('pointerdown', e => muovi(e.clientX, e.clientY), { passive: true });
        /* sul tocco, alzato il dito il rosso si spegne e la larghezza resta dov'è */
        const alzato = e => {
            if (e.pointerType === 'mouse') return;
            punto = null; /* lo scorrimento a inerzia non deve riaccendere il rosso */
            rosse.forEach(s => { s.meta = 0; });
            if (!attivo && !calmo()) { attivo = true; prima = performance.now(); requestAnimationFrame(passo); }
        };
        window.addEventListener('pointerup', alzato, { passive: true });
        window.addEventListener('pointercancel', alzato, { passive: true });
        /* la pagina scorre sotto un puntatore fermo: il rosso va ricalcolato */
        window.addEventListener('scroll', () => { if (punto) muovi(punto[0], punto[1]); }, { passive: true });

        /* "Ferma animazioni" / movimento ridotto: valori fissi */
        new MutationObserver(() => { if (calmo()) fisso(); }).observe(html, { attributes: true, attributeFilter: ['class'] });
    }

    window.OAKVX.larghezza = { stretch, vicinanza, bersaglio, rigidezza, avvia };

    if (typeof document !== 'undefined' && document.addEventListener) {
        const parti = () => { if (window.OAKVX.calcoli) avvia(); };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti);
        else parti();
    }
})();
