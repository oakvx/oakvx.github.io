/* La scia di luce dietro al cursore: una striscia cremisi che si assottiglia e svanisce.
   punti() è puro; avvia() crea il canvas e disegna con un solo ciclo, fermo quando il mouse sta fermo. */
(function () {
    'use strict';

    const DURATA = 650;      // ms di vita di un punto
    const FERMO = 1200;      // ms senza movimento prima di spegnere il ciclo
    const ALFA_MAX = .55;
    const LARGO = 6, STRETTO = .5;
    const COLORE = '238 107 155';

    /* tiene i punti non scaduti, dal più vecchio al più nuovo, con opacità a ∈ (0, 1] */
    function punti(storia, ora, durata) {
        const fuori = [];
        for (const p of storia) {
            const eta = ora - p.t;
            if (eta < durata) fuori.push({ x: p.x, y: p.y, a: 1 - eta / durata });
        }
        return fuori;
    }

    /* Mentre la pagina carica i movimenti arrivano radi: unirli farebbe righe dritte da una parte all'altra dello schermo.
       Un colpo di mouse veloce ma fluido (un evento a fotogramma) resta una scia. */
    const salto = (a, b) => b.t - a.t > 45 && Math.hypot(b.x - a.x, b.y - a.y) > 90;

    function avvia() {
        if (!matchMedia('(pointer: fine)').matches) return;
        const root = document.documentElement;
        const canvas = document.createElement('canvas');
        canvas.className = 'scia';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);
        const ctx = canvas.getContext('2d');
        if (!ctx) { canvas.remove(); return; }

        let storia = [], dpr = 1, w = 0, h = 0, giro = 0, ultimo = 0;
        const calma = () => root.classList.contains('calm');
        const visibile = () => !document.hidden && !calma();

        function misura() {
            dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            w = innerWidth; h = innerHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
        }

        function pulisci() {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }

        function ferma() {
            cancelAnimationFrame(giro);
            giro = 0;
            storia = [];
            pulisci();
            canvas.hidden = true;
        }

        function disegna(ora) {
            giro = 0;
            storia = storia.filter(p => ora - p.t < DURATA);
            pulisci();
            if (!storia.length || ora - ultimo > FERMO + DURATA) { storia = []; canvas.hidden = true; return; }   // spenta: il browser non la fonde più con la pagina
            const p = punti(storia, ora, DURATA);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.lineCap = 'round';
            for (let i = 1; i < p.length; i++) {
                const k = i / (p.length - 1);   // 0 in coda, 1 sul puntatore
                ctx.strokeStyle = `rgb(${COLORE} / ${(ALFA_MAX * p[i].a).toFixed(3)})`;
                ctx.lineWidth = STRETTO + (LARGO - STRETTO) * k;
                ctx.beginPath();
                ctx.moveTo(p[i - 1].x, p[i - 1].y);
                ctx.lineTo(p[i].x, p[i].y);
                ctx.stroke();
            }
            giro = requestAnimationFrame(disegna);
        }

        addEventListener('pointermove', e => {
            if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
            if (!visibile()) return;
            ultimo = performance.now();
            const nuovo = { x: e.clientX, y: e.clientY, t: ultimo };
            if (storia.length && salto(storia[storia.length - 1], nuovo)) storia = [];
            storia.push(nuovo);
            if (storia.length > 120) storia.shift();
            canvas.hidden = false;
            if (!giro) giro = requestAnimationFrame(disegna);
        }, { passive: true });

        const controlla = () => { if (!visibile()) ferma(); };
        new MutationObserver(controlla).observe(root, { attributes: true, attributeFilter: ['class'] });
        document.addEventListener('visibilitychange', controlla);
        addEventListener('resize', misura);
        misura();
        canvas.hidden = true;
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.scia = { punti, salto, avvia };

    if (typeof document !== 'undefined' && typeof matchMedia === 'function' && document.addEventListener) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => avvia());
        else avvia();
    }
})();
