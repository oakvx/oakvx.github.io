/* Chi sono: la linea che va da un punto in Sicilia a uno vicino a Sassuolo. Si disegna con
   lo scorrimento dei sei capitoli (stroke-dashoffset). Il disegno è decorativo (aria-hidden):
   il testo resta tutto nel DOM. In calma, o senza il calcolo condiviso, la linea resta
   disegnata per intero. */
(function () {
    'use strict';

    /* valore di stroke-dashoffset: tutta la lunghezza a p = 0, zero a p = 1 */
    function tratto(p, lunghezza) {
        const q = p < 0 ? 0 : p > 1 ? 1 : p;
        return lunghezza * (1 - q);
    }

    if (typeof window !== 'undefined') {
        window.OAKVX = window.OAKVX || {};
        window.OAKVX.rotta = { tratto };
    }
    if (typeof document === 'undefined') return;

    const radice = document.documentElement;
    const scena = document.querySelector('[data-rotta]');
    const linea = scena && scena.querySelector('[data-rotta-linea]');
    const capitoli = document.querySelector('.capitoli');
    const main = document.querySelector('main.pagina');
    if (!linea || !capitoli || !linea.getTotalLength) return;

    const calmo = () => radice.classList.contains('calm');
    let lunghezza = 0, attesa = false;

    function disegna() {
        attesa = false;
        const C = window.OAKVX && window.OAKVX.calcoli;
        if (!lunghezza) return;
        if (calmo() || !C) { linea.style.strokeDashoffset = '0'; return; }
        const r = capitoli.getBoundingClientRect();
        const orizzontale = !!main && main.classList.contains('orizzontale');
        const p = orizzontale
            ? C.progresso(r.left, r.width, innerWidth)
            : C.progresso(r.top, r.height, innerHeight);
        linea.style.strokeDashoffset = String(tratto(p, lunghezza));
    }
    function richiedi() {
        if (attesa) return;
        attesa = true;
        requestAnimationFrame(disegna);
    }

    lunghezza = linea.getTotalLength();
    linea.style.strokeDasharray = String(lunghezza);
    disegna();
    addEventListener('scroll', richiedi, { passive: true });
    addEventListener('resize', richiedi);
    addEventListener('nero:movimento', richiedi);
    new MutationObserver(richiedi).observe(radice, { attributes: true, attributeFilter: ['class'] });
})();
