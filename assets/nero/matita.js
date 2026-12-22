/* Il tratto a matita: contorni a pillola, sottolineature e frecce disegnate
   a mano in SVG. I calcoli dei percorsi sono puri; avvia() li applica al DOM. */
(function () {
    'use strict';

    const { rumore, seme: semeDi } = window.OAKVX.calcoli;
    const NS = 'http://www.w3.org/2000/svg';
    const n1 = v => String(Math.round(v * 10) / 10);
    const limita = (v, a, b) => v < a ? a : v > b ? b : v;

    /* punti → curva morbida: quadratiche passanti per i punti medi */
    function curva(p) {
        let d = `M${n1(p[0][0])} ${n1(p[0][1])}`;
        for (let i = 1; i < p.length - 1; i++) {
            const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
            d += `Q${n1(p[i][0])} ${n1(p[i][1])} ${n1(mx)} ${n1(my)}`;
        }
        const u = p[p.length - 1];
        return d + `L${n1(u[0])} ${n1(u[1])}`;
    }

    /* punto e normale uscente sul contorno di un rettangolo arrotondato, a distanza s */
    function sulBordo(w, h, r, s) {
        const a = w - 2 * r, b = h - 2 * r, q = Math.PI * r / 2;
        const tratti = [
            [a, t => [r + t, 0, 0, -1]],
            [q, t => arco(w - r, r, -Math.PI / 2 + t / r)],
            [b, t => [w, r + t, 1, 0]],
            [q, t => arco(w - r, h - r, t / r)],
            [a, t => [w - r - t, h, 0, 1]],
            [q, t => arco(r, h - r, Math.PI / 2 + t / r)],
            [b, t => [0, h - r - t, -1, 0]],
            [q, t => arco(r, r, Math.PI + t / r)]
        ];
        const L = 2 * a + 2 * b + 4 * q;
        s = ((s % L) + L) % L;
        for (const [lung, f] of tratti) {
            if (s <= lung) return f(s);
            s -= lung;
        }
        return tratti[0][1](0);
        function arco(cx, cy, ang) {
            const c = Math.cos(ang), si = Math.sin(ang);
            return [cx + r * c, cy + r * si, c, si];
        }
    }

    function percorso(w, h, opz = {}) {
        const { seme = 0, passate = 2, tremore = 1.1 } = opz;
        const r = Math.max(0, Math.min(opz.raggio ?? Math.min(w, h) / 2, w / 2, h / 2));
        const L = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * Math.PI * r;
        const fuori = [];
        for (let k = 0; k < passate; k++) {
            const sp = (seme * 7 + k * 101) | 0;
            const inizio = L * (rumore(sp, 3) + 1) / 2 + k * L / passate;
            const eccedenza = 4 + 1.5 * (rumore(sp, 5) + 1);   // 4–7 px oltre il punto di partenza
            const totale = L + eccedenza;
            const n = Math.max(12, Math.ceil(totale / 6));
            const scarto = .25 * tremore * rumore(sp, 7);
            const verso = rumore(sp, 9) < 0 ? -1 : 1;
            const p = [];
            for (let i = 0; i <= n; i++) {
                const t = i / n, s = inizio + totale * t;
                const [x, y, nx, ny] = sulBordo(w, h, r, s);
                // vicino alle estremità la linea si sposta in versi opposti: si incrociano
                const coda = t < .1 ? 1 - t / .1 : t > .9 ? (.9 - t) / .1 : 0;
                const o = tremore * rumore(sp, s / 35) + scarto + coda * 1.2 * tremore * verso;
                p.push([limita(x + nx * o, -8, w + 8), limita(y + ny * o, -8, h + 8)]);
            }
            fuori.push(curva(p));
        }
        return fuori;
    }

    function sottolinea(w, opz = {}) {
        const { seme = 0, tremore = 1.2 } = opz;
        const n = Math.max(2, Math.ceil(w / 10));
        const p = [];
        for (let i = 0; i <= n; i++) {
            const x = w * i / n;
            p.push([x, tremore * rumore(seme, x / 28) + .4 * tremore * rumore(seme + 1, x / 9)]);
        }
        return curva(p);
    }

    function freccia(da, a, opz = {}) {
        const { seme = 0 } = opz;
        const [x1, y1] = da, [x2, y2] = a;
        const dx = x2 - x1, dy = y2 - y1, lung = Math.hypot(dx, dy) || 1;
        const piega = (rumore(seme, 1) < 0 ? -1 : 1) * lung * (.14 + .06 * Math.abs(rumore(seme, 2)));
        const cx = (x1 + x2) / 2 - dy / lung * piega, cy = (y1 + y2) / 2 + dx / lung * piega;
        const tl = Math.hypot(x2 - cx, y2 - cy) || 1, tx = (x2 - cx) / tl, ty = (y2 - cy) / tl;
        const punta = Math.min(10, 4 + lung * .12);
        const tratto = ang => {
            const c = Math.cos(ang), s = Math.sin(ang);
            return `M${n1(x2)} ${n1(y2)}L${n1(x2 - (tx * c - ty * s) * punta)} ${n1(y2 - (tx * s + ty * c) * punta)}`;
        };
        return `M${n1(x1)} ${n1(y1)}Q${n1(cx)} ${n1(cy)} ${n1(x2)} ${n1(y2)}`
            + tratto(.48 + .08 * rumore(seme, 4)) + tratto(-.48 + .08 * rumore(seme, 6));
    }

    /* ---------------------------------------------------------------- DOM */

    function filtro() {
        if (document.getElementById('matita-grana')) return;
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'matita-filtri');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.innerHTML = '<filter id="matita-grana" filterUnits="userSpaceOnUse" x="-400" y="-400" width="3200" height="1400">'
            + '<feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="grana"/>'
            + '<feColorMatrix in="grana" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3 -1.15" result="soglia"/>'
            + '<feComposite in="SourceGraphic" in2="soglia" operator="in"/>'
            + '</filter>';
        document.body.append(svg);
    }

    function nuovoSvg(el, tipo) {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', `matita matita--${tipo}`);
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        el.prepend(svg);
        el.setAttribute('data-matita-pronta', '');
        el.closest('.testata__azioni')?.classList.add('con-matita');
        svg.addEventListener('animationend', finito);
        return svg;
    }

    function tracce(svg, d, trasformazioni = []) {
        const vecchi = svg.querySelectorAll('path');
        d.forEach((s, i) => {
            const p = vecchi[i] || svg.appendChild(document.createElementNS(NS, 'path'));
            p.setAttribute('d', s);
            p.setAttribute('pathLength', '1');
            p.style.setProperty('--passata', i);
            if (trasformazioni[i]) p.setAttribute('transform', trasformazioni[i]);
            else p.removeAttribute('transform');
        });
        for (let i = d.length; i < vecchi.length; i++) vecchi[i].remove();
    }

    /* una riga per linea di testo, larga quanto il testo (non quanto la cella della griglia) */
    function righeDi(el) {
        // un elemento in linea ha già un rettangolo per riga, e non risente delle parole
        // ancora spostate dall'animazione di entrata
        if (getComputedStyle(el).display === 'inline') return [...el.getClientRects()].filter(q => q.width > 2);
        const r = document.createRange();
        r.selectNodeContents(el);
        const righe = [];
        for (const q of r.getClientRects()) {
            if (q.width < 2 || q.height < 2) continue;
            const stessa = righe.find(x => Math.abs(x.bottom - q.bottom) < q.height / 2);
            if (stessa) { stessa.left = Math.min(stessa.left, q.left); stessa.right = Math.max(stessa.right, q.right); stessa.bottom = Math.max(stessa.bottom, q.bottom); }
            else righe.push({ left: q.left, right: q.right, bottom: q.bottom, height: q.height });
        }
        return righe.map(x => ({ ...x, width: x.right - x.left }));
    }

    /* il tratto a riposo è pieno; il tratteggio serve solo durante il disegno */
    function disegna(svg, senzaAttesa = false) {
        if (senzaAttesa) svg.style.removeProperty('--matita-ritardo');   // al passaggio niente attesa
        svg.classList.remove('matita--disegna', 'matita--attesa');
        void svg.getBoundingClientRect();   // riparte l'animazione
        svg.classList.add('matita--disegna');
    }
    function finito(e) {
        const svg = e.currentTarget;
        if (e.target === svg.lastElementChild) svg.classList.remove('matita--disegna');
    }

    function avvia(radice = document) {
        if (!radice.querySelectorAll) return;
        filtro();
        const voci = [];
        const contorni = [...radice.querySelectorAll('[data-matita]')];
        const sotto = [...radice.querySelectorAll('[data-matita-sotto], .sezione-titolo em')];
        const note = [...radice.querySelectorAll('[data-matita-nota][data-matita-freccia]')];
        const semeDa = (el, i) => el.dataset.matitaSeme ? Number(el.dataset.matitaSeme) >>> 0 : semeDi(el.textContent.trim() + i);

        contorni.forEach((el, i) => {
            if (el.querySelector(':scope > .matita')) return;
            const svg = nuovoSvg(el, 'contorno');
            const seme = semeDa(el, i);
            const ridisegna = () => {
                const r = svg.getBoundingClientRect();
                if (!r.width || !r.height) return;
                svg.setAttribute('viewBox', `0 0 ${n1(r.width)} ${n1(r.height)}`);
                tracce(svg, percorso(r.width, r.height, { seme }));
            };
            svg.style.setProperty('--matita-ritardo', `${i * 60}ms`);
            voci.push({ el, svg, ridisegna, subito: true });
        });

        sotto.forEach((el, i) => {
            if (el.querySelector(':scope > .matita')) return;
            const svg = nuovoSvg(el, 'sotto');
            const passaggio = el.dataset.matitaSotto === 'passaggio';
            if (passaggio) svg.classList.add('matita--passaggio');
            const seme = semeDa(el, i);
            const ondulata = el.matches('.sezione-titolo em');
            const ridisegna = () => {
                const o = svg.getBoundingClientRect();
                const righe = righeDi(el);
                tracce(svg,
                    righe.map((r, k) => sottolinea(r.width, { seme: seme + k, tremore: ondulata ? 1.8 : 1.2 })),
                    // nell'indice le voci sono ritagliate (overflow): la linea sta appena sotto la linea di base
                    righe.map(r => `translate(${n1(r.left - o.left)} ${n1(r.bottom - o.top + (passaggio ? -r.height * .12 : ondulata ? 2 : 4))})`));
            };
            voci.push({ el, svg, ridisegna, subito: false, passaggio });
        });

        note.forEach((el, i) => {
            if (el.querySelector(':scope > .matita')) return;
            const svg = nuovoSvg(el, 'nota');
            const seme = semeDa(el, i);
            const ridisegna = () => {
                const [x1, y1, x2, y2] = el.dataset.matitaFreccia.split(',').map(Number);
                tracce(svg, [freccia([x1, y1], [x2, y2], { seme })]);
            };
            voci.push({ el, svg, ridisegna, subito: false });
        });

        voci.forEach(v => v.ridisegna());

        // la testata si disegna al caricamento, il resto quando entra in vista
        const io = 'IntersectionObserver' in window && new IntersectionObserver(entries => entries.forEach(e => {
            if (!e.isIntersecting) return;
            io.unobserve(e.target);
            const v = voci.find(x => x.el === e.target);
            if (v) disegna(v.svg);
        }), { rootMargin: '0px 0px -10% 0px' });
        voci.forEach(v => {
            if (!v.passaggio) {
                if (v.subito || !io) disegna(v.svg);
                else { v.svg.classList.add('matita--attesa'); io.observe(v.el); }
            }
            // riparte al passaggio e col fuoco da tastiera
            const di = v.el.closest('a, button') || v.el;
            di.addEventListener('pointerenter', () => disegna(v.svg, true));
            di.addEventListener('focus', () => { if (v.passaggio || di.matches(':focus-visible')) disegna(v.svg, true); });
        });

        // ridisegna quando cambiano le misure: finestra, caratteri, lingua
        let timer = 0;
        const tutto = () => { clearTimeout(timer); timer = setTimeout(() => voci.forEach(v => v.ridisegna()), 120); };
        // un elemento in linea (le em dei titoli) per ResizeObserver non cambia mai misura:
        // si osserva anche il blocco che lo contiene, e la finestra resta come rete
        if ('ResizeObserver' in window) {
            const ro = new ResizeObserver(tutto);
            voci.forEach(v => { ro.observe(v.el); if (v.el.parentElement) ro.observe(v.el.parentElement); });
        }
        addEventListener('resize', tutto);
        document.fonts?.ready.then(tutto);
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.matita = { percorso, sottolinea, freccia, avvia };

    if (typeof document !== 'undefined' && document.addEventListener) {
        // al DOMContentLoaded, prima dell'init di nero.js (registrato dopo): lo spezzare i titoli
        // in parole sostituisce solo i nodi di testo e lascia al suo posto l'svg già inserito
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => avvia());
        else avvia();
    }
})();
