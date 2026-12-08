/* Lavori: anteprima inclinata. Sopra una riga con [data-anteprima] compare una scheda
   con l'immagine, che segue il cursore con un po' di ritardo e si inclina. Solo con mouse e senza calma. */
(function () {
    'use strict';

    const MARGINE = 16;

    /* tiene la scheda (w × h) dentro la finestra, con 16 px di margine */
    function posto(x, y, w, h, vw, vh) {
        const massimo = (v, d) => Math.max(MARGINE, v - d - MARGINE);
        return {
            x: Math.max(MARGINE, Math.min(x, massimo(vw, w))),
            y: Math.max(MARGINE, Math.min(y, massimo(vh, h)))
        };
    }

    function avvia() {
        const calcoli = window.OAKVX && window.OAKVX.calcoli;
        if (!calcoli || !window.matchMedia || !window.matchMedia('(hover: hover)').matches) return;
        const righe = document.querySelectorAll('[data-anteprima]');
        if (!righe.length) return;
        const html = document.documentElement;
        const calmo = () => html.classList.contains('calm');

        const scheda = document.createElement('div');
        scheda.className = 'anteprima';
        scheda.setAttribute('aria-hidden', 'true');
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        scheda.appendChild(img);
        document.body.appendChild(scheda);

        let puntatore = { x: 0, y: 0 };
        let pos = null, ultimo = 0, giro = 0, su = false;

        const bersaglio = () => posto(puntatore.x - scheda.offsetWidth / 2, puntatore.y - scheda.offsetHeight - 24,
            scheda.offsetWidth, scheda.offsetHeight, window.innerWidth, window.innerHeight);

        function disegna(b) {
            const w = scheda.offsetWidth, h = scheda.offsetHeight;
            /* il ritardo sposta il punto di riferimento: più la scheda arranca, più si piega */
            const r = calcoli.inclinazione(b.x + w / 2, b.y + h / 2,
                { left: pos.x, top: pos.y, width: w, height: h }, 12);
            scheda.style.transform = 'translate3d(' + pos.x.toFixed(1) + 'px,' + pos.y.toFixed(1) + 'px,0) perspective(800px) rotateX(' +
                r.rx.toFixed(2) + 'deg) rotateY(' + r.ry.toFixed(2) + 'deg)';
        }

        function ciclo(t) {
            giro = 0;
            if (!su || calmo()) return;
            const dt = Math.min(.05, (t - ultimo) / 1000 || .016);
            ultimo = t;
            const b = bersaglio();
            pos = { x: calcoli.smorza(pos.x, b.x, dt, 9), y: calcoli.smorza(pos.y, b.y, dt, 9) };
            disegna(b);
            giro = requestAnimationFrame(ciclo);
        }

        let pronta = false;
        img.addEventListener('load', function () { pronta = true; if (su) scheda.classList.add('anteprima--su'); });

        function mostra(e) {
            if (calmo() || e.pointerType === 'touch') return;
            const src = e.currentTarget.getAttribute('data-anteprima');
            if (img.getAttribute('src') !== src) { pronta = false; img.src = src; }
            else if (img.complete && img.naturalWidth) pronta = true;
            puntatore = { x: e.clientX, y: e.clientY };
            if (!su) {
                su = true;
                pos = bersaglio();     /* parte già sotto il cursore: niente volo da un angolo */
                ultimo = performance.now();
                disegna(pos);
            }
            /* la scheda compare solo a immagine caricata: niente cornice vuota */
            if (pronta) scheda.classList.add('anteprima--su');
            if (!giro) giro = requestAnimationFrame(ciclo);
        }
        function nascondi() {
            su = false;
            scheda.classList.remove('anteprima--su');
            if (giro) { cancelAnimationFrame(giro); giro = 0; }
        }
        function muovi(e) {
            if (!su) mostra(e);     /* dopo lo scroll la scheda torna al primo movimento */
            else { puntatore = { x: e.clientX, y: e.clientY }; if (!giro && !calmo()) giro = requestAnimationFrame(ciclo); }
        }

        righe.forEach(function (riga) {
            riga.addEventListener('pointerenter', mostra);
            riga.addEventListener('pointermove', muovi);
            riga.addEventListener('pointerleave', nascondi);
        });
        window.addEventListener('scroll', nascondi, { passive: true });
        window.addEventListener('nero:movimento', function () { if (calmo()) nascondi(); else if (su && !giro) giro = requestAnimationFrame(ciclo); });
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.anteprima = { posto, avvia };

    if (typeof document !== 'undefined' && document.querySelector) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia);
        else avvia();
    }
})();
