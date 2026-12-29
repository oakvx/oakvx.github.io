/* Synk: una bolla di chat cade su uno slot del calendario; se è occupato rimbalza al successivo. */
(function () {
    'use strict';

    const COLONNE = 6, RIGHE = 3, TOTALE = COLONNE * RIGHE;
    const OCCUPATI = [2, 3, 4, 8, 9, 13, 14];
    const PARTENZE = [2, 8, 13, 3];   /* da dove prova ogni ciclo */
    const CADUTA = 0.8, SALTO = 0.5, SOSTA = 2;   /* secondi */

    function puoPrenotare(occupati, slot) { return occupati.indexOf(slot) === -1; }

    function primoLibero(occupati, da, totale) {
        for (let s = Math.max(0, da); s < totale; s++) if (puoPrenotare(occupati, s)) return s;
        return -1;
    }

    /* gli slot provati dalla bolla, l'ultimo è quello libero (se esiste) */
    function tentativi(occupati, da, totale) {
        const fine = primoLibero(occupati, da, totale);
        const out = [];
        for (let s = da; s < totale && (fine === -1 || s <= fine); s++) out.push(s);
        return out;
    }

    function durata(k) {
        const n = tentativi(OCCUPATI, PARTENZE[k % PARTENZE.length], TOTALE).length;
        return CADUTA + (n - 1) * SALTO + SOSTA;
    }

    /* stato della bolla a t secondi: slot corrente, avanzamento del salto, se è posata */
    function scena(t) {
        let k = 0, r = t < 0 ? 0 : t;
        while (r >= durata(k)) { r -= durata(k); k++; }
        const prove = tentativi(OCCUPATI, PARTENZE[k % PARTENZE.length], TOTALE);
        const libero = prove[prove.length - 1];
        if (r < CADUTA) return { slot: prove[0], da: prove[0], u: r / CADUTA, caduta: true, posato: false, libero, ciclo: k };
        r -= CADUTA;
        const i = Math.min(prove.length - 1, Math.floor(r / SALTO));
        if (i < prove.length - 1) return { slot: prove[i + 1], da: prove[i], u: (r - i * SALTO) / SALTO, caduta: false, posato: false, libero, ciclo: k, occupato: !puoPrenotare(OCCUPATI, prove[i + 1]) };
        return { slot: libero, da: libero, u: 1, caduta: false, posato: true, libero, ciclo: k };
    }

    /* istante in cui il primo ciclo è posato: il fotogramma fermo della modalità calma */
    function fermo() { return durata(0) - 0.1; }

    function disegna(ctx, w, h, t, c) {
        ctx.clearRect(0, 0, w, h);
        const m = Math.min(w, h) * 0.08, cw = (w - 2 * m) / COLONNE, ch = (h - 2 * m) / RIGHE;
        const s = scena(t);
        const pos = slot => ({ x: m + (slot % COLONNE + 0.5) * cw, y: m + (Math.floor(slot / COLONNE) + 0.5) * ch });
        ctx.lineWidth = 1.5; ctx.strokeStyle = c.linea;
        for (let i = 0; i < TOTALE; i++) {
            const x = m + (i % COLONNE) * cw, y = m + Math.floor(i / COLONNE) * ch;
            ctx.fillStyle = OCCUPATI.indexOf(i) !== -1 ? c.occupato : (s.posato && i === s.libero ? c.preso : 'rgba(0,0,0,0)');
            ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);
            ctx.strokeRect(x + 3, y + 3, cw - 6, ch - 6);
        }
        const r = Math.max(8, Math.min(cw, ch) * 0.3);
        let x, y;
        if (s.caduta) {
            const b = pos(s.slot), u = 1 - s.u;
            x = b.x; y = b.y - u * u * (b.y + r);
        } else {
            const a = pos(s.da), b = pos(s.slot);
            x = a.x + (b.x - a.x) * s.u;
            y = a.y + (b.y - a.y) * s.u - Math.sin(Math.PI * s.u) * ch * 0.55 * (s.posato ? 0 : 1);
        }
        const rimbalzo = !s.posato && !s.caduta && s.occupato;
        ctx.fillStyle = rimbalzo ? c.rosso : c.bolla;
        ctx.beginPath();
        ctx.moveTo(x - r, y - r * 0.6);
        ctx.lineTo(x + r, y - r * 0.6); ctx.lineTo(x + r, y + r * 0.5);
        ctx.lineTo(x - r * 0.2, y + r * 0.5); ctx.lineTo(x - r * 0.6, y + r * 0.95); ctx.lineTo(x - r * 0.6, y + r * 0.5);
        ctx.lineTo(x - r, y + r * 0.5);
        ctx.closePath(); ctx.fill();
    }

    function avvia(box) {
        const canvas = box.querySelector('canvas');
        if (!canvas || !canvas.getContext) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const colori = { linea: 'rgba(232,230,225,.4)', occupato: 'rgba(232,230,225,.12)', preso: 'rgba(232,230,225,.3)', bolla: '#E8E6E1', rosso: '#EE6B9B' };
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
        function ferma() { disegna(ctx, w, h, fermo(), colori); }
        function passo(ms) {
            raf = 0;
            if (!visibile || document.hidden || calmo()) { ultimo = 0; return; }
            t += ultimo ? Math.min((ms - ultimo) / 1000, 0.1) : 0;
            ultimo = ms;
            disegna(ctx, w, h, t, colori);
            raf = requestAnimationFrame(passo);
        }
        function aggiorna() {
            if (calmo()) { if (raf) cancelAnimationFrame(raf); raf = 0; ultimo = 0; ferma(); return; }
            if (!raf && visibile && !document.hidden) raf = requestAnimationFrame(passo);
        }

        misura();
        if ('ResizeObserver' in window) new ResizeObserver(() => { misura(); calmo() ? ferma() : disegna(ctx, w, h, t, colori); }).observe(canvas);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(es => { visibile = es[es.length - 1].isIntersecting; aggiorna(); }).observe(box);
        }
        document.addEventListener('visibilitychange', aggiorna);
        window.addEventListener('nero:movimento', aggiorna);
        const mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
        if (mq && mq.addEventListener) mq.addEventListener('change', aggiorna);
        if (window.MutationObserver) new MutationObserver(aggiorna).observe(html, { attributes: true, attributeFilter: ['class'] });
        aggiorna();
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.prenota = { puoPrenotare, primoLibero, tentativi, scena, fermo, TOTALE, OCCUPATI };

    if (typeof document !== 'undefined' && document.querySelectorAll) {
        const go = () => document.querySelectorAll('[data-prenota]').forEach(avvia);
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    }
})();
