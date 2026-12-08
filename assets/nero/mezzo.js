/* middleManPS4: tre nodi in fila; ogni pacchetto passa dal nodo centrale, all'andata e al ritorno. */
(function () {
    'use strict';

    const CORSA = 3;         /* secondi per attraversare i tre nodi */
    const INTERVALLO = 0.9;  /* secondi tra un pacchetto e il successivo */
    const VITA = CORSA + 0.4;
    const NODI_X = [0.14, 0.5, 0.86]; /* console, mezzo, rete, in frazione della larghezza */

    /* indici dei nodi attraversati dal pacchetto i: pari all'andata, dispari al ritorno */
    function percorso(i) { return i % 2 === 0 ? [0, 1, 2] : [2, 1, 0]; }

    /* x in [0,1] (frazione della larghezza, ai nodi in NODI_X) del pacchetto i a `eta` secondi dalla partenza */
    function posizione(i, eta) {
        const t = Math.max(0, Math.min(1, eta / CORSA));
        const p = percorso(i);
        const tratto = Math.min(1, Math.floor(t * 2));
        const u = t * 2 - tratto;
        const a = NODI_X[p[tratto]], b = NODI_X[p[tratto + 1]];
        const x = a + (b - a) * u;
        const alfa = eta > CORSA ? Math.max(0, 1 - (eta - CORSA) / (VITA - CORSA)) : 1;
        return { x, alfa };
    }

    function colore(el, nome, base) {
        const v = el && window.getComputedStyle ? window.getComputedStyle(el).getPropertyValue(nome).trim() : '';
        return v || base;
    }

    function disegna(ctx, w, h, t, colori) {
        ctx.clearRect(0, 0, w, h);
        const y = h * 0.5, lato = Math.min(h * 0.34, w * 0.1);
        ctx.lineWidth = 2;
        ctx.strokeStyle = colori.linea;
        ctx.beginPath();
        ctx.moveTo(w * NODI_X[0], y); ctx.lineTo(w * NODI_X[2], y);
        ctx.stroke();
        /* console: rettangolo; mezzo: rombo; rete: tre cerchietti */
        ctx.fillStyle = colori.sfondo;
        ctx.strokeStyle = colori.nodo;
        const cx0 = w * NODI_X[0], cx1 = w * NODI_X[1], cx2 = w * NODI_X[2];
        ctx.beginPath(); ctx.rect(cx0 - lato * 0.7, y - lato * 0.45, lato * 1.4, lato * 0.9); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx1, y - lato * 0.7); ctx.lineTo(cx1 + lato * 0.7, y); ctx.lineTo(cx1, y + lato * 0.7); ctx.lineTo(cx1 - lato * 0.7, y);
        ctx.closePath(); ctx.fillStyle = colori.accento; ctx.fill(); ctx.stroke();
        ctx.fillStyle = colori.sfondo;
        [[0, -0.5], [-0.5, 0.35], [0.5, 0.35]].forEach(([dx, dy]) => {
            ctx.beginPath(); ctx.arc(cx2 + dx * lato, y + dy * lato, lato * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        const r = Math.max(3, h * 0.03);
        const da = Math.floor((t - VITA) / INTERVALLO), a = Math.floor(t / INTERVALLO);
        for (let i = Math.max(0, da); i <= a; i++) {
            const p = posizione(i, t - i * INTERVALLO);
            if (p.alfa <= 0) continue;
            ctx.globalAlpha = p.alfa;
            ctx.fillStyle = colori.punto;
            ctx.beginPath(); ctx.arc(p.x * w, y, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    function avvia(box) {
        const canvas = box.querySelector('canvas');
        if (!canvas || !canvas.getContext) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const colori = {
            linea: colore(box, '--bianco-40', 'rgba(232,230,225,.55)'),
            nodo: colore(box, '--bianco-40', 'rgba(232,230,225,.55)'),
            punto: colore(box, '--cremisi', '#E5243B'),
            accento: colore(box, '--cremisi', '#E5243B'),
            sfondo: 'rgba(5,5,5,1)'
        };
        let w = 0, h = 0, t = 0, ultimo = 0, raf = 0, visibile = true;
        const html = document.documentElement;
        const calmo = () => html.classList.contains('calm') ||
            (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        function misura() {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            const r = canvas.getBoundingClientRect();
            w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height));
            canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        /* fermo: un pacchetto fra console e mezzo, uno fra mezzo e rete */
        function fermo() { disegna(ctx, w, h, INTERVALLO + CORSA * 0.25, colori); }
        function passo(ms) {
            raf = 0;
            if (!visibile || document.hidden || calmo()) { ultimo = 0; return; }
            t += ultimo ? Math.min((ms - ultimo) / 1000, 0.1) : 0;
            ultimo = ms;
            disegna(ctx, w, h, t, colori);
            raf = requestAnimationFrame(passo);
        }
        function aggiorna() {
            if (calmo()) { if (raf) cancelAnimationFrame(raf); raf = 0; ultimo = 0; fermo(); return; }
            if (!raf && visibile && !document.hidden) raf = requestAnimationFrame(passo);
        }

        misura();
        if ('ResizeObserver' in window) new ResizeObserver(() => { misura(); calmo() ? fermo() : disegna(ctx, w, h, t, colori); }).observe(canvas);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(es => { visibile = es[es.length - 1].isIntersecting; aggiorna(); }).observe(box);
        }
        document.addEventListener('visibilitychange', aggiorna);
        window.addEventListener('nero:movimento', aggiorna);
        if (window.MutationObserver) new MutationObserver(aggiorna).observe(html, { attributes: true, attributeFilter: ['class'] });
        aggiorna();
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.mezzo = { percorso, posizione, CORSA, INTERVALLO, VITA, NODI_X };

    if (typeof document !== 'undefined' && document.querySelectorAll) {
        const go = () => document.querySelectorAll('[data-mezzo]').forEach(avvia);
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    }
})();
