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
    const schede = capitoli ? Array.from(capitoli.querySelectorAll('.capitolo')) : [];
    const main = document.querySelector('main.pagina');
    if (!linea || !capitoli || !linea.getTotalLength) return;

    const calmo = () => radice.classList.contains('calm');
    const MARGINE = 24; // px dal bordo mentre il disegno resta fermo in vista
    let lunghezza = 0, attesa = false, spostamento = 0;

    /* la lunghezza si legge quando l'SVG ha una misura: se prima era 0 si riprova */
    function misura() {
        if (lunghezza) return true;
        lunghezza = linea.getTotalLength();
        if (lunghezza) linea.style.strokeDasharray = String(lunghezza);
        return !!lunghezza;
    }

    /* in verticale il disegno non si ferma (i capitoli a tutta larghezza gli passerebbero
       sopra): resta nella testa della sezione e avanza col proprio scorrimento, da quando la
       sua cima è al 90% dell'altezza a quando è al 25%, ben prima che esca */
    function resta(C) {
        spostamento = 0;
        scena.style.translate = '';
        scena.classList.remove('rotta--sotto');
        const b = scena.getBoundingClientRect(), V = innerHeight, tot = V + b.height;
        const p0 = 0.1 * V / tot, p1 = 0.75 * V / tot;
        return (C.progresso(b.top, b.height, V) - p0) / (p1 - p0);
    }

    /* nel nastro orizzontale il disegno resta fermo in vista (translate, come il lucchetto) finché i capitoli passano,
       poi se ne va con l'ultimo; la linea arriva in fondo prima che esca. Ritorna p in [0, 1] */
    function avanza(C, orizzontale) {
        if (!orizzontale) return resta(C);
        const r = capitoli.getBoundingClientRect(), b = scena.getBoundingClientRect();
        const pos = orizzontale ? b.left : b.top, dim = orizzontale ? b.width : b.height;
        const naturale = pos - spostamento;
        // con la parallasse del nastro: conta dove si vede l'ultimo capitolo
        const ultimo = schede.length ? schede[schede.length - 1].getBoundingClientRect() : r;
        const fine = orizzontale ? ultimo.right : ultimo.bottom;
        const bordo = orizzontale ? MARGINE : MARGINE * 4;
        const voluto = bordo - naturale;
        const massimo = fine - dim - naturale;
        spostamento = Math.max(0, Math.min(voluto, Math.max(0, massimo)));
        scena.style.translate = orizzontale ? spostamento + 'px 0' : '0 ' + spostamento + 'px';
        // dove un capitolo gli passa sopra il disegno si spegne: il testo resta leggibile
        const m = scena.getBoundingClientRect();
        scena.classList.toggle('rotta--sotto', schede.some((c) => {
            const q = c.getBoundingClientRect();
            return q.left < m.right - 4 && q.right > m.left + 4 && q.top < m.bottom - 4 && q.bottom > m.top + 4;
        }));
        const S = orizzontale ? r.width : r.height, V = orizzontale ? innerWidth : innerHeight;
        const praw = orizzontale ? C.progresso(r.left, S, V) : C.progresso(r.top, S, V);
        const pfine = (V + S - dim - 2 * bordo) / (V + S);
        return pfine > 0 ? praw / pfine : praw;
    }

    function disegna() {
        attesa = false;
        const C = window.OAKVX && window.OAKVX.calcoli;
        if (calmo() || !C) {
            spostamento = 0; scena.style.translate = ''; scena.classList.remove('rotta--sotto');
            linea.style.strokeDashoffset = '0'; return;
        }
        if (!misura()) return;
        const orizzontale = !!main && main.classList.contains('orizzontale');
        linea.style.strokeDashoffset = String(tratto(avanza(C, orizzontale), lunghezza));
    }
    function richiedi() {
        if (attesa) return;
        attesa = true;
        requestAnimationFrame(disegna);
    }

    disegna();
    addEventListener('scroll', richiedi, { passive: true });
    addEventListener('resize', richiedi);
    addEventListener('nero:movimento', richiedi);
    addEventListener('nero:nastro', richiedi);
    new MutationObserver(richiedi).observe(radice, { attributes: true, attributeFilter: ['class'] });
})();
