/* ==========================================================================
   Carta e inchiostro: i bordi strappati dei pannelli che galleggiano sul laghetto.
   Ogni pannello disegna il suo fondo in ::before (carta.css); qui si calcola il
   contorno irregolare, con un seme fisso per pannello, e lo si passa a CSS come
   clip-path in --strappo. Il fondo sborda dal pannello (--fuori-x, --fuori-y),
   quindi l'impaginazione non cambia di un pixel.
   bordo() è puro (test/sito/carta.test.mjs); avvia() tocca il DOM.
   ========================================================================== */
(function () {
    'use strict';

    /* pezzi di carta: etichette, note, schede brevi */
    const CARTA = [
        '.sezione-testa > .t-meta', '.muro__nota', '.chi-apertura__nota', '.lume__nota', '.ventaglio__nota',
        '.aperta', '.parola-giorno', '.caso-scheda', '.promessa', '.materia--carta',
        // nel menu: il foglietto con casi studio e altri link
        '.indice__lato'
    ];
    /* macchie d'inchiostro: i blocchi di testo che stanno sopra l'acqua */
    const INCHIOSTRO = [
        '.muro__frase', '.muro__chi', '.ritratto__testo', '.scheda', '.chi-apertura__stato', '.capitolo', '.modulo', '.passo', '.servizio', '.repo', '.principio', '.sezione-nota',
        '.caso-capo__testo', '.caso-capo__lato', '.caso-nota', '.caso-apertura__intro', '.risultato__note', '.idioma', '.oggetto', 
        '.chi-apertura__coda', '.fo-apertura__testo', '.term', '.lyric', '.flusso', '.orari', '.profilo', '.tecnologie',
        '.scrivimi__elenco', '.materia--inchiostro', '.tracce__fatti > div', '.archivio__elenco > li', '.lavoro', '.lato', '.adesso', '.commit',
        '.crediti__voce', '.privacy p', '.stile__blocco'
    ];

    /* le macchie stanno accanto a questo file */
    const QUI = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
    const MACCHIE = [1, 2, 3].map(n => (QUI ? new URL(`macchie/macchia-${n}.svg`, QUI).href : `macchie/macchia-${n}.svg`));

    /* numeri pseudo-casuali ripetibili */
    function generatore(seme) {
        let s = (seme >>> 0) || 1;
        return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
    }
    function semeDi(testo, indice) {
        let h = 2166136261 ^ indice;
        for (let i = 0; i < testo.length; i++) { h ^= testo.charCodeAt(i); h = Math.imul(h, 16777619); }
        return h >>> 0;
    }

    /** Il contorno di un rettangolo w×h con i bordi strappati, come lista di punti [x, y] in px.
        tipo 'carta': dentini fitti e qualche strappo più profondo; 'inchiostro': bordo morbido e gonfio. */
    function bordo(w, h, seme, tipo = 'carta') {
        const r = generatore(seme);
        const carta = tipo === 'carta';
        const passo = carta ? 7 : 16;
        const ampiezza = carta ? Math.min(3.2, Math.min(w, h) * 0.08) : Math.min(7, Math.min(w, h) * 0.06);
        const punti = [];
        // il valore liscio lungo il bordo: somma di due onde con fase casuale, più i dentini
        const f1 = r() * 6.28, f2 = r() * 6.28, k1 = 0.012 + r() * 0.01, k2 = 0.04 + r() * 0.03;
        let strappo = 0;
        const lati = [[0, 0, w, 0, 0, 1], [w, 0, w, h, -1, 0], [w, h, 0, h, 0, -1], [0, h, 0, 0, 1, 0]];
        let s = 0;
        for (const [x0, y0, x1, y1, nx, ny] of lati) {
            const lung = Math.hypot(x1 - x0, y1 - y0);
            const n = Math.max(2, Math.round(lung / passo));
            for (let i = 0; i < n; i++, s += lung / n) {
                const t = i / n;
                let d = (Math.sin(s * k1 + f1) * 0.5 + 0.5) * 0.55 + (Math.sin(s * k2 + f2) * 0.5 + 0.5) * 0.25;
                if (carta) {
                    d += r() * 0.45;                                   // fibre strappate
                    if (strappo <= 0 && r() < 0.025) strappo = 3 + (r() * 4 | 0);
                    if (strappo > 0) { d += 0.9 * Math.sin(Math.PI * strappo / 6); strappo--; }
                } else {
                    d += r() * 0.12;
                }
                const off = d * ampiezza;
                punti.push([x0 + (x1 - x0) * t + nx * off, y0 + (y1 - y0) * t + ny * off]);
            }
        }
        return punti;
    }

    const poligono = punti => 'polygon(' + punti.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',') + ')';

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.carta = { bordo, generatore, semeDi, poligono, CARTA, INCHIOSTRO };

    if (typeof document === 'undefined') return;

    /* --fuori-x può essere in px o in rem: letta senza unità, il foglio veniva più stretto del suo testo */
    const lunghezza = v => (parseFloat(v) || 0) * (/rem\s*$/.test(v) ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 1);
    function aggiorna(el) {
        const st = getComputedStyle(el);
        const fx = lunghezza(st.getPropertyValue('--fuori-x'));
        const fy = lunghezza(st.getPropertyValue('--fuori-y'));
        const w = el.offsetWidth + fx * 2, h = el.offsetHeight + fy * 2;
        if (w < 4 || h < 4) return;
        const chiave = `${Math.round(w)}x${Math.round(h)}`;
        if (el.dataset.strappo === chiave) return;
        el.dataset.strappo = chiave;
        el.style.setProperty('--strappo', poligono(bordo(w, h, Number(el.dataset.seme), el.classList.contains('pezzo--carta') ? 'carta' : 'inchiostro')));
    }

    function avvia() {
        const visti = new Set();
        const marca = (sel, tipo) => {
            document.querySelectorAll(sel).forEach(el => {
                if (visti.has(el) || el.closest('.lago, .sparo, [data-no-carta]')) return;
                // una sezione intera non diventa un pannello: sarebbe un muro, e nelle pagine a nastro
                // il fondo che sborda la farebbe sembrare più alta dello schermo
                if (el.tagName === 'SECTION' || el.tagName === 'MAIN') return;
                // un pannello dentro un altro pannello dello stesso tipo resta nudo
                if (el.parentElement && el.parentElement.closest('.pezzo--' + tipo)) return;
                visti.add(el);
                el.classList.add('pezzo', 'pezzo--' + tipo);
                const seme = semeDi(el.textContent.slice(0, 60), visti.size);
                el.dataset.seme = String(seme);
                // il fondo in ::before si appoggia al pannello: serve un riferimento, se non ce n'è già uno
                if (getComputedStyle(el).position === 'static') el.classList.add('pezzo--rel');
                // una macchia d'inchiostro ogni tanto, mai uguale
                if (tipo === 'inchiostro' && seme % 3 === 0) { el.classList.add('pezzo--macchia'); el.style.setProperty('--macchia', `url("${MACCHIE[seme % MACCHIE.length]}")`); }
                if (tipo === 'carta') el.style.setProperty('--giro', ((seme % 13) / 13 * 2.4 - 1.2).toFixed(2) + 'deg');
            });
        };
        CARTA.forEach(s => marca(s, 'carta'));
        INCHIOSTRO.forEach(s => marca(s, 'inchiostro'));
        const ro = 'ResizeObserver' in window ? new ResizeObserver(voci => voci.forEach(v => aggiorna(v.target))) : null;
        visti.forEach(el => { aggiorna(el); ro?.observe(el); });
        document.documentElement.classList.add('con-carta');
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia, { once: true });
    else avvia();
})();
