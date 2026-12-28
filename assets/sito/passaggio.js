/* Dentro la «o»: la lettera cresce da dove si è cliccato finché dal suo foro si vede tutto lo schermo,
   oppure si richiude sulla porta di partenza. Qui si muovono solo la lettera e i ritagli degli strati:
   cosa c'è negli strati lo decide rotte.js. */
import { tra } from './conti.js';
import { bordo, intera, passo } from './lettera-o.js';

export const DURATA = 1250;

function attraversa(dove, avanti, strati, { durata = DURATA, ogni } = {}) {
    const svg = document.querySelector('.anello'), segno = svg.firstElementChild;
    let inizio = 0, raf = 0, risolvi;
    const fine = new Promise(ok => { risolvi = ok; });
    function disegna(t) {
        const W = innerWidth, H = innerHeight, porta = typeof dove === 'function' ? dove() : dove;
        const { cx, cy, u, e } = passo(avanti ? t : 1 - t, porta, W, H);
        // la lettera dondola mentre cresce, e il ritaglio con lei; un filo più largo, così il suo bordo resta sotto
        const gradi = Math.sin(e * Math.PI) * (avanti ? -8 : 8), taglio = bordo(cx, cy, u * 1.012, gradi);
        for (const s of strati) s.style.clipPath = taglio;
        segno.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${gradi.toFixed(2)}) scale(${u.toFixed(4)})`);
        ogni?.(e);
    }
    function finisci() {
        cancelAnimationFrame(raf);
        if (!risolvi) return;
        svg.style.visibility = 'hidden';
        risolvi(); risolvi = null;
    }
    function giro(ora) {
        if (!risolvi) return;
        inizio ||= ora;
        const t = tra((ora - inizio) / durata, 0, 1);
        disegna(t);
        if (t < 1) raf = requestAnimationFrame(giro); else finisci();
    }
    disegna(0);
    svg.style.visibility = 'visible';
    raf = requestAnimationFrame(giro);
    return { fine, finisci };
}

/** dove: [centro x, centro y, scala] (lettera-o.js, daRiquadro) o una funzione che lo dice a ogni fotogramma.
    strati: gli elementi che si vedono solo dentro la «o». → { fine: Promise, finisci() } per chiuderla prima */
export const apri = (dove, strati, opz) => attraversa(dove, true, strati, opz);
export const chiudi = (dove, strati, opz) => attraversa(dove, false, strati, opz);
/** il ritaglio che lascia vedere tutto: da qui parte la «o» che si chiude */
export const tuttoAperto = () => bordo(innerWidth / 2, innerHeight / 2, intera(innerWidth, innerHeight));
