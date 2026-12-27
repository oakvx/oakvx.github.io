/* La «o» di Archivo: i suoi due contorni e i conti per passarci dentro.
   Coordinate centrate sullo zero; la lettera intera è larga 770 unità e alta 580, contando un po' di margine.
   Funzioni pure: le prova test/sito/lettera-o.test.mjs. Chi muove la lettera è passaggio.js. */
import { mix } from './conti.js';

export const LARGA = 770, ALTA = 580;
/* mezza larghezza e mezza altezza del foro */
export const FORO = [138, 135];
export const FUORI = ['M', 0, 276, 'Q', -109, 276, -192, 246, 'Q', -275, 215, -322, 154, 'Q', -369, 93, -369, 0, 'Q', -369, -93, -322, -154, 'Q', -275, -216, -192, -246, 'Q', -109, -276, 0, -276, 'Q', 109, -276, 192, -246, 'Q', 275, -216, 322, -154, 'Q', 369, -93, 369, 0, 'Q', 369, 93, 322, 154, 'Q', 275, 215, 192, 246, 'Q', 109, 276, 0, 276, 'Z'];
export const DENTRO = ['M', 0, 135, 'Q', 49, 135, 79, 118, 'Q', 110, 101, 124, 72, 'Q', 138, 44, 138, 10, 'L', 138, -10, 'Q', 138, -44, 124, -72, 'Q', 110, -101, 79, -118, 'Q', 49, -135, 0, -135, 'Q', -49, -135, -79, -118, 'Q', -110, -101, -124, -72, 'Q', -138, -44, -138, -10, 'L', -138, 10, 'Q', -138, 44, -124, 72, 'Q', -110, 101, -79, 118, 'Q', -49, 135, 0, 135, 'Z'];

/** il disegno della lettera per un <path>, anello e foro */
export const DISEGNO = [...FUORI, ...DENTRO].join(' ');

/** il foro come clip-path, con il centro in (cx, cy), u pixel per unità e girato come la lettera */
export function bordo(cx, cy, u, gradi = 0) {
    const c = Math.cos(gradi * Math.PI / 180) * u, s = Math.sin(gradi * Math.PI / 180) * u;
    let d = '';
    for (let i = 0; i < DENTRO.length;) {
        if (typeof DENTRO[i] === 'string') { d += DENTRO[i++]; continue; }
        const x = DENTRO[i++], y = DENTRO[i++];
        d += (cx + x * c - y * s).toFixed(1) + ' ' + (cy + x * s + y * c).toFixed(1) + ' ';
    }
    return `path("${d}")`;
}

/** da un rettangolo che contiene la lettera → [centro x, centro y, scala] */
export const daRiquadro = ({ left, top, width, height }) => [left + width / 2, top + height / 2, width / LARGA];

/** quanto deve crescere la lettera perché dal foro si veda tutto lo schermo */
export const intera = (W, H) => Math.max(W / 2 / FORO[0], H / 2 / FORO[1]) * 1.32;

/** a che punto è la lettera: q da 0 (la porta di partenza) a 1 (il foro copre lo schermo) */
export function passo(q, [x, y, u0], W, H) {
    const S = intera(W, H) / u0;
    const e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
    const s = Math.exp(Math.log(S) * e), k = (1 - 1 / s) / (1 - 1 / S);
    return { cx: mix(x, W / 2, k), cy: mix(y, H / 2, k), u: u0 * s, e };
}
