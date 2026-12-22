/* Calcoli puri del prisma della home (prisma.js): nessun accesso al DOM. */
(function () {
    'use strict';

    /* il solido: almeno tre facce, anche se le sezioni sono meno (le altre restano vuote).
       θ = 360° / M; apotema R = (H / 2) / tan(π / M): le facce restano alte H e a filo. */
    function geometria(n, h) {
        const m = Math.max(3, Math.floor(n) || 0);
        const theta = 360 / m;
        const r = (h / 2) / Math.tan(Math.PI / m);
        // si guarda da dentro: l'occhio sta poco dietro il centro del prisma (prospettiva ≈ 1,1·R),
        // sempre dentro il solido (mai oltre 1,8·R) e mai così vicino da deformare tutto
        const prospettiva = Math.min(Math.max(r * 1.1, h * 0.8), r * 1.8);
        return { n: Math.max(0, Math.floor(n) || 0), m, theta, r, prospettiva };
    }

    /* trasformazioni, viste da dentro: le facce guardano verso il centro (translateZ(-R)) e il
       centro del prisma sta tra l'occhio e la faccia davanti (translateZ(R)). La faccia i sta
       davanti quando il progresso vale i; scorrendo giù la faccia vista sale sopra la testa e
       la successiva arriva da sotto i piedi. */
    const faccia = (i, g) => `rotateX(${(i * g.theta).toFixed(4)}deg) translateZ(${(-g.r).toFixed(3)}px)`;
    const solido = (p, g) => `translateZ(${g.r.toFixed(3)}px) rotateX(${(-p * g.theta).toFixed(4)}deg)`;

    /* dove assestarsi quando lo scorrimento si ferma.
       p: progresso in facce; verso: +1 giù, -1 su; forza: punta di velocità del gesto
       (facce al secondo, con segno). Oltre un terzo verso la faccia successiva, o con una
       spinta decisa nel verso del movimento, si va avanti; altrimenti si torna. */
    function scegli(p, verso, forza, n, soglia = 1.2) {
        const max = Math.max(0, n - 1);
        p = Math.min(max, Math.max(0, p));
        const base = Math.floor(p + 1e-4), frac = p - base;
        if (frac < 0.002 || frac > 0.998) return Math.min(max, Math.round(p));
        const decisa = Math.abs(forza) > soglia;
        let meta;
        if (verso >= 0) meta = (frac > 1 / 3 || (decisa && forza > 0)) ? base + 1 : base;
        else meta = (frac < 2 / 3 || (decisa && forza < 0)) ? base : base + 1;
        return Math.min(max, Math.max(0, meta));
    }

    /* durata del movimento verso una faccia: tra 500 e 700 ms, un po' di più se è lontana */
    const durata = facce => Math.min(700, Math.max(500, 480 + Math.abs(facce) * 160));

    /* molla smorzata, integrata a passi piccoli (semi-implicito, stabile anche con fotogrammi lenti):
       x insegue meta con rigidità k e smorzamento c. Restituisce [x, v]. */
    function molla(x, v, meta, k, c, dt) {
        let resto = Math.min(0.1, Math.max(0, dt));
        while (resto > 1e-6) {
            const h = Math.min(1 / 120, resto);
            v += (-k * (x - meta) - c * v) * h;
            x += v * h;
            resto -= h;
        }
        return [x, v];
    }
    /* smorzamento per un rapporto ζ dato: c = 2ζ√k (ζ < 1 rimbalza un po') */
    const smorza = (k, zeta) => 2 * zeta * Math.sqrt(k);

    /* Il computer regge la rotazione? Si danno le durate dei fotogrammi (in secondi) mentre si gira:
       risponde true quando, su venti di fila, più di metà durano oltre 28 ms (meno di 36 al secondo). */
    function creaLentezza() {
        let visti = 0, lenti = 0;
        return dt => {
            if (dt > 0.6) return false;                 // la scheda era nascosta
            visti++;
            if (dt > 0.028) lenti++;
            if (visti < 20) return false;
            const si = lenti > 10;
            visti = lenti = 0;
            return si;
        };
    }

    if (typeof window !== 'undefined') {
        window.OAKVX = window.OAKVX || {};
        window.OAKVX.prismaCalcoli = { creaLentezza, geometria, faccia, solido, scegli, durata, molla, smorza };
    }
})();
