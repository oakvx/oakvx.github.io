/* Le piastrelle dietro il Magazzino: siamo a Sassuolo, il pavimento non poteva essere di cartone.
   Una maiolica blu e bianca vera, perché se si fanno le cose si fanno colorate.
   - la trama è piccola: 2×2 piastrelle specchiate (il disegno si ripete ogni due), composte una volta su un canvas;
     lo smalto diverso da piastrella a piastrella è un'immagine di 8×8 pixel ingrandita sopra, senza sfumare
   - ogni tanto una piastrella in vista si crepa, o fa un giro su se stessa; dopo un po' quella crepata la cambiano
   - un clic su una piastrella scoperta la fa girare
   Con «riduci movimento» (html.calm) stanno ferme. Senza script le stesse maioliche, in fila, dal CSS (mgp.css). */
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

    const N = 2;                     // la trama si ripete ogni N×N piastrelle
    const NS_SMALTO = 8;             // lo smalto, ogni 8×8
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

    /* ------------------------------------------------ la trama: la maiolica
       Una sola piastrella (vedi /crediti/), posata ovunque. Specchiata a coppie perché gli angoli si incontrino e chiudano il disegno fra vicine,
       ognuna con lo smalto un po' diverso, come un pavimento vero. */
    const radiceArte = (doc.querySelector('script[src*="piastrelle.js"]') || {}).src || '';
    const FOTO = [radiceArte.replace(/piastrelle\.js.*$/, 'arte/maiolica.webp')];
    let foto = null;
    const carica = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });

    async function disegna(px) {
        if (!foto) foto = await Promise.all(FOTO.map(carica));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const t = Math.round(px * dpr), f = Math.max(2, Math.round(t * .022));
        const c = doc.createElement('canvas');
        c.width = c.height = t * N;
        const g = c.getContext('2d');
        g.fillStyle = '#b5ab9a';                              // la fuga
        g.fillRect(0, 0, c.width, c.height);
        for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) {
            const x = k * t + f / 2, y = r * t + f / 2, l = t - f;
            g.save();
            g.translate(x + l / 2, y + l / 2);
            // il disegno parte dall'angolo in basso a sinistra: si specchia a coppie, così i quattro angoli si incontrano in una rosetta
            g.scale(k % 2 ? 1 : -1, r % 2 ? -1 : 1);
            g.drawImage(foto[0], -l / 2, -l / 2, l, l);
            g.restore();
            // il bordo della piastrella: un filo d'ombra in basso a destra, un filo di luce in alto a sinistra
            g.lineWidth = dpr;
            g.strokeStyle = 'rgb(60 40 20 / .22)';
            g.beginPath(); g.moveTo(x + l - dpr / 2, y); g.lineTo(x + l - dpr / 2, y + l - dpr / 2); g.lineTo(x, y + l - dpr / 2); g.stroke();
            g.strokeStyle = 'rgb(255 255 255 / .35)';
            g.beginPath(); g.moveTo(x + dpr / 2, y + l); g.lineTo(x + dpr / 2, y + dpr / 2); g.lineTo(x + l, y + dpr / 2); g.stroke();
        }
        return c.toDataURL('image/png');
    }

    /* smalto: chi più chiaro, chi più cotto. Un pixel per piastrella, sempre lo stesso a ogni visita */
    function smalto() {
        const c = doc.createElement('canvas');
        c.width = c.height = NS_SMALTO;
        const g = c.getContext('2d'), caso = seme(1983);
        for (let r = 0; r < NS_SMALTO; r++) for (let k = 0; k < NS_SMALTO; k++) {
            const v = caso();
            if (v < .3) g.fillStyle = `rgb(255 250 240 / ${.06 + caso() * .08})`;
            else if (v > .75) g.fillStyle = `rgb(90 60 30 / ${.04 + caso() * .06})`;
            else continue;
            g.fillRect(k, r, 1, 1);
        }
        return c.toDataURL('image/png');
    }

    async function prepara() {
        const nuovo = innerWidth < 720 ? 116 : 96;
        if (nuovo === lato) return;
        lato = nuovo;
        occupate.forEach(el => el.remove());
        occupate.clear();
        trama = await disegna(lato);
        strato.style.setProperty('--trama', `url("${trama}")`);
        strato.style.setProperty('--trama-lato', N * lato + 'px');
        strato.style.setProperty('--smalto', `url("${smalto()}")`);
        strato.style.setProperty('--smalto-lato', NS_SMALTO * lato + 'px');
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
