/* yag: pacchetti che attraversano un cancello; uno ogni quattro viene respinto. */
(function () {
    'use strict';

    const CANCELLO = 0.55;   /* posizione del cancello, in frazione della larghezza */
    const CORSA = 3.2;       /* secondi per attraversare tutto il canvas */
    const INTERVALLO = 0.7;  /* secondi tra un pacchetto e il successivo */
    const VARCO = 0.16;      /* mezza altezza del varco nel cancello, in frazione dell'altezza */
    const VITA = 5;          /* secondi dopo cui un pacchetto sparisce */

    function esito(i) { return i % 4 === 3 ? 'respinto' : 'passa'; }

    /* x in [0,1], rosso, alfa: stato del pacchetto i a `eta` secondi dalla partenza */
    function posizione(i, eta) {
        const t = eta < 0 ? 0 : eta;
        const arrivo = CORSA * CANCELLO;
        if (esito(i) === 'passa') {
            return { x: Math.min(1, t / CORSA), rosso: false, alfa: t > VITA - 1 ? Math.max(0, VITA - t) : 1 };
        }
        if (t <= arrivo) return { x: t / CORSA, rosso: t > arrivo - 0.15, alfa: 1 };
        const s = t - arrivo;
        /* piccolo rimbalzo: indietro e un'oscillazione che si spegne */
        const x = CANCELLO - 0.16 * (1 - Math.exp(-s * 5) * Math.cos(s * 9));
        return { x: Math.max(0, Math.min(CANCELLO - 0.001, x)), rosso: true, alfa: s > 1.4 ? Math.max(0, 1 - (s - 1.4) / 0.8) : 1 };
    }

    function corsia(i) {
        const n = (window.OAKVX.calcoli ? window.OAKVX.calcoli.rumore(7, i * 3.7) : 0);
        const y = 0.5 + n * 0.28;
        if (esito(i) === 'passa') return y;
        /* i respinti sbattono contro il muro: la corsia sta fuori dal varco (mezzo ± VARCO), mai nel vuoto */
        const fuori = VARCO + 0.04;
        return y < 0.5 ? Math.min(y, 0.5 - fuori) : Math.max(y, 0.5 + fuori);
    }

    function disegna(ctx, w, h, t, colori) {
        ctx.clearRect(0, 0, w, h);
        const gx = w * CANCELLO, mezzo = h * 0.5, varco = h * VARCO;
        ctx.lineWidth = 2;
        ctx.strokeStyle = colori.linea;
        ctx.beginPath();
        ctx.moveTo(gx, 0); ctx.lineTo(gx, mezzo - varco);
        ctx.moveTo(gx, mezzo + varco); ctx.lineTo(gx, h);
        ctx.stroke();
        const r = Math.max(3, h * 0.028);
        const da = Math.floor((t - VITA) / INTERVALLO), a = Math.floor(t / INTERVALLO);
        for (let i = Math.max(0, da); i <= a; i++) {
            const p = posizione(i, t - i * INTERVALLO);
            if (p.alfa <= 0) continue;
            let y = h * corsia(i);
            /* i passanti si infilano nel varco mentre superano il cancello */
            if (!p.rosso) {
                const d = Math.abs(p.x - CANCELLO);
                if (d < 0.12) y += (mezzo - y) * (1 - d / 0.12);
            }
            ctx.globalAlpha = p.alfa;
            ctx.fillStyle = p.rosso ? colori.rosso : colori.punto;
            ctx.beginPath();
            ctx.arc(p.x * w, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    function avvia(box) {
        const canvas = box.querySelector('canvas');
        if (!canvas || !canvas.getContext) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const colori = { linea: 'rgba(232,230,225,.55)', punto: '#E8E6E1', rosso: '#E5243B' };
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
        function fermo() { disegna(ctx, w, h, 3 * INTERVALLO + CORSA * CANCELLO + 0.5, colori); }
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
    window.OAKVX.pacchetti = { esito, posizione, corsia, VARCO, CANCELLO, CORSA, INTERVALLO, VITA };

    if (typeof document !== 'undefined' && document.querySelectorAll) {
        const go = () => document.querySelectorAll('[data-pacchetti]').forEach(avvia);
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    }
})();
