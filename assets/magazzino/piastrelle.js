/* Le piastrelle dietro il Magazzino: siamo a Sassuolo, il pavimento non poteva essere di cartone.
   Maioliche siciliane, perché se si fanno le cose si fanno colorate.
   - la trama (8×8 piastrelle dipinte, ognuna un po' diversa) si disegna una volta su un canvas e si ripete
   - ogni tanto una piastrella in vista si crepa, o fa un giro su se stessa; dopo un po' quella crepata la cambiano
   - un clic su una piastrella scoperta la fa girare
   Con «riduci movimento» (html.calm) stanno ferme. Senza script resta la griglia disegnata in CSS (mgp.css). */
(() => {
    'use strict';

    const doc = window.document;
    const mgp = doc && doc.querySelector && doc.querySelector('.mgp');
    if (!mgp || !doc.createElement('canvas').getContext) return;
    const radice = doc.documentElement;
    const calmo = () => radice.classList.contains('calm');

    const strato = doc.createElement('div');
    strato.className = 'mgp-piastrelle';
    strato.setAttribute('aria-hidden', 'true');
    mgp.prepend(strato);

    const N = 8;                     // la trama si ripete ogni N×N piastrelle
    const MAX_CREPE = 6;
    let lato = 0, trama = '';
    const occupate = new Map();      // "c,r" -> elemento sopra la trama

    /* numeri a caso ma sempre gli stessi: il pavimento non cambia a ogni visita */
    function seme(n) {
        return () => {
            n = (n + 0x6D2B79F5) | 0;
            let t = Math.imul(n ^ (n >>> 15), 1 | n);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    /* ------------------------------------------------ la trama: maioliche siciliane
       Fondo bianco smaltato, decori dipinti a mano in blu cobalto, giallo, verde e arancio.
       Gli angoli e i bordi sono uguali in ogni disegno: accostate, le piastrelle chiudono i cerchi fra loro. */
    const C = { fondo: '#f2ead8', blu: '#1d4f96', blu2: '#5f86c4', giallo: '#e2a62e', verde: '#3f8758', arancio: '#cc5a2c' };
    function disegna(px) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const t = Math.round(px * dpr), f = Math.max(2, Math.round(t * .025));
        const c = doc.createElement('canvas');
        c.width = c.height = t * N;
        const g = c.getContext('2d');
        const caso = seme(1983);
        const tremo = v => v + (caso() - .5) * t * .012;      // la mano del pittore non è un compasso
        g.fillStyle = '#c9bfae';                              // la fuga
        g.fillRect(0, 0, c.width, c.height);
        g.lineCap = g.lineJoin = 'round';

        const cerchio = (x, y, r, riempi, traccia, spessore) => {
            g.beginPath(); g.arc(tremo(x), tremo(y), r, 0, Math.PI * 2);
            if (riempi) { g.fillStyle = riempi; g.fill(); }
            if (traccia) { g.strokeStyle = traccia; g.lineWidth = spessore; g.stroke(); }
        };
        const petalo = (cx, cy, a, lung, larg, colore) => {
            g.save(); g.translate(tremo(cx), tremo(cy)); g.rotate(a);
            g.beginPath(); g.moveTo(0, 0);
            g.quadraticCurveTo(lung * .5, -larg, lung, 0);
            g.quadraticCurveTo(lung * .5, larg, 0, 0);
            g.fillStyle = colore; g.fill(); g.restore();
        };

        for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) {
            const x = k * t + f / 2, y = r * t + f / 2, l = t - f, m = l / 2;
            const cx = x + m, cy = y + m, s = Math.max(1, l * .022);
            g.save();
            g.beginPath(); g.rect(x, y, l, l); g.clip();
            g.fillStyle = C.fondo; g.fillRect(x, y, l, l);

            // angoli: quarto di cerchio arancio con l'anello blu (quattro piastrelle fanno un cerchio intero)
            for (const [ax, ay] of [[x, y], [x + l, y], [x, y + l], [x + l, y + l]]) {
                cerchio(ax, ay, l * .2, C.arancio);
                cerchio(ax, ay, l * .26, null, C.blu, s * 1.6);
                cerchio(ax, ay, l * .09, C.giallo);
            }
            // bordi: mezza foglia verde a metà di ogni lato (si chiude con la vicina)
            for (const [bx, by, a] of [[cx, y, Math.PI / 2], [cx, y + l, -Math.PI / 2], [x, cy, 0], [x + l, cy, Math.PI]]) {
                petalo(bx, by, a, l * .17, l * .07, C.verde);
            }

            // il centro: tre disegni, alternati a scacchiera, ogni tanto il rosone
            const disegno = caso() < .12 ? 2 : (k + r) % 2;
            if (disegno === 0) {            // fiore a otto petali
                for (let p = 0; p < 8; p++) petalo(cx, cy, p * Math.PI / 4 + Math.PI / 8, l * .3, l * .085, p % 2 ? C.blu2 : C.blu);
                cerchio(cx, cy, l * .08, C.giallo, C.arancio, s);
            } else if (disegno === 1) {     // stella a otto punte
                g.beginPath();
                for (let p = 0; p < 16; p++) {
                    const a = p * Math.PI / 8, rr = p % 2 ? l * .14 : l * .3;
                    const px = tremo(cx + Math.cos(a) * rr), py = tremo(cy + Math.sin(a) * rr);
                    p ? g.lineTo(px, py) : g.moveTo(px, py);
                }
                g.closePath();
                g.fillStyle = C.giallo; g.fill();
                g.strokeStyle = C.blu; g.lineWidth = s * 1.4; g.stroke();
                cerchio(cx, cy, l * .07, C.blu);
            } else {                        // rosone: cerchi concentrici e foglie verso gli angoli
                for (let p = 0; p < 4; p++) petalo(cx, cy, p * Math.PI / 2 + Math.PI / 4, l * .33, l * .07, C.verde);
                cerchio(cx, cy, l * .17, C.fondo, C.blu, s * 2);
                cerchio(cx, cy, l * .11, C.arancio);
                cerchio(cx, cy, l * .05, C.giallo);
            }

            // lo smalto: lucido in alto a sinistra, qualcuna più consumata
            const luce = g.createLinearGradient(x, y, x + l, y + l);
            luce.addColorStop(0, 'rgb(255 255 255 / .3)');
            luce.addColorStop(.5, 'rgb(255 255 255 / 0)');
            luce.addColorStop(1, 'rgb(60 40 20 / .08)');
            g.fillStyle = luce; g.fillRect(x, y, l, l);
            if (caso() < .25) { g.fillStyle = `rgb(242 234 216 / ${.15 + caso() * .2})`; g.fillRect(x, y, l, l); }
            for (let i = 0; i < 10; i++) {
                g.fillStyle = `rgb(70 50 30 / ${.05 + caso() * .07})`;
                g.fillRect(x + caso() * l, y + caso() * l, dpr, dpr);
            }
            g.restore();
            g.strokeStyle = 'rgb(80 60 40 / .18)';
            g.lineWidth = dpr;
            g.beginPath();
            g.moveTo(x + l - dpr / 2, y); g.lineTo(x + l - dpr / 2, y + l - dpr / 2); g.lineTo(x, y + l - dpr / 2);
            g.stroke();
        }
        return new Promise(ok => {
            if (c.toBlob) c.toBlob(b => ok(b ? URL.createObjectURL(b) : c.toDataURL()), 'image/webp', .9);
            else ok(c.toDataURL());
        });
    }

    async function prepara() {
        const nuovo = innerWidth < 720 ? 116 : 96;
        if (nuovo === lato) return;
        lato = nuovo;
        occupate.forEach(el => el.remove());
        occupate.clear();
        const url = await disegna(lato);
        if (trama.startsWith('blob:')) URL.revokeObjectURL(trama);
        trama = url;
        strato.style.setProperty('--trama', `url("${trama}")`);
        strato.style.setProperty('--trama-lato', N * lato + 'px');
        strato.classList.add('pronta');
    }

    /* ------------------------------------------------ una piastrella sopra la trama */
    function pezzo(c, r, classe) {
        const el = doc.createElement('div');
        el.className = 'piastrella ' + classe;
        el.style.cssText = `left:${c * lato}px;top:${r * lato}px;width:${lato}px;height:${lato}px;` +
            `background-position:${-(c % N) * lato}px ${-(r % N) * lato}px`;
        strato.append(el);
        return el;
    }

    function gira(c, r) {
        const chiave = c + ',' + r;
        if (occupate.has(chiave)) return;
        const buco = pezzo(c, r, 'piastrella--buco');
        const el = pezzo(c, r, 'piastrella--gira');
        el.style.setProperty('--asse', Math.random() < .5 ? '0, 1, 0' : '1, 0, 0');
        el.style.setProperty('--verso', Math.random() < .5 ? '1' : '-1');
        occupate.set(chiave, el);
        el.addEventListener('animationend', () => { el.remove(); buco.remove(); occupate.delete(chiave); }, { once: true });
    }

    const NS = 'http://www.w3.org/2000/svg';
    function crepa(c, r) {
        const chiave = c + ',' + r;
        if (occupate.has(chiave)) return;
        if ([...occupate.values()].filter(e => e.classList.contains('piastrella--crepata')).length >= MAX_CREPE) return;
        const el = pezzo(c, r, 'piastrella--crepata');
        const svg = doc.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 100 100');
        // dal punto d'urto partono tre o quattro rami, spezzati, fino al bordo
        const ox = 25 + Math.random() * 50, oy = 25 + Math.random() * 50;
        const rami = 3 + Math.floor(Math.random() * 2);
        const a0 = Math.random() * Math.PI * 2;
        let d = '';
        for (let i = 0; i < rami; i++) {
            let a = a0 + i * (Math.PI * 2 / rami) + (Math.random() - .5) * .9;
            let x = ox, y = oy;
            d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
            while (x > 0 && x < 100 && y > 0 && y < 100) {
                a += (Math.random() - .5) * .8;
                const passo = 8 + Math.random() * 12;
                x += Math.cos(a) * passo; y += Math.sin(a) * passo;
                d += `L${Math.max(-1, Math.min(101, x)).toFixed(1)} ${Math.max(-1, Math.min(101, y)).toFixed(1)}`;
            }
        }
        for (const cl of ['luce', 'segno']) {
            const p = doc.createElementNS(NS, 'path');
            p.setAttribute('d', d);
            p.setAttribute('class', 'crepa__' + cl);
            p.setAttribute('pathLength', '1');
            svg.append(p);
        }
        el.append(svg);
        occupate.set(chiave, el);
        // dopo un po' passa qualcuno e la cambia
        setTimeout(() => {
            el.classList.add('cambiata');
            el.addEventListener('transitionend', () => { el.remove(); occupate.delete(chiave); }, { once: true });
            setTimeout(() => { if (el.isConnected) { el.remove(); occupate.delete(chiave); } }, 1500);
        }, 25000 + Math.random() * 35000);
    }

    /* ------------------------------------------------ quale piastrella: una che si vede */
    function scegli() {
        const b = strato.getBoundingClientRect();
        const x0 = Math.max(0, -b.left), x1 = Math.min(b.width, innerWidth - b.left);
        const y0 = Math.max(0, -b.top), y1 = Math.min(b.height, innerHeight - b.top);
        if (x1 - x0 < lato || y1 - y0 < lato) return null;
        for (let i = 0; i < 16; i++) {
            const c = Math.floor((x0 + Math.random() * (x1 - x0)) / lato);
            const r = Math.floor((y0 + Math.random() * (y1 - y0)) / lato);
            if (occupate.has(c + ',' + r)) continue;
            const cx = b.left + (c + .5) * lato, cy = b.top + (r + .5) * lato;
            if (cx < 0 || cy < 110 + lato / 2 || cx > innerWidth || cy > innerHeight) continue;   // non sotto la testata
            if (doc.elementFromPoint(cx, cy) === strato) return [c, r];
        }
        return null;
    }

    function tic() {
        setTimeout(tic, 3500 + Math.random() * 5000);
        if (calmo() || doc.hidden || !lato || !strato.classList.contains('pronta')) return;
        const p = scegli();
        if (!p) return;
        if (Math.random() < .6) gira(p[0], p[1]); else crepa(p[0], p[1]);
    }

    strato.addEventListener('click', e => {
        if (calmo() || !lato) return;
        const b = strato.getBoundingClientRect();
        gira(Math.floor((e.clientX - b.left) / lato), Math.floor((e.clientY - b.top) / lato));
    });

    let attesa = 0;
    window.addEventListener('resize', () => { clearTimeout(attesa); attesa = setTimeout(prepara, 200); });
    prepara().then(() => setTimeout(tic, 2500));
})();
