/* Le pagine a fondo sito: l'acqua di adesso, col tempo che fa, e i titoli che emergono. */
import { tra } from '../conti.js';
import { metaPiccola } from '../scene.js';
import { comune } from './caso.js';

/** c: gli aiuti di caso.js; scena e fotogramma: quelli che bastano a una pagina senza giochi */
export function piccola(radice, sito) {
    const c = comune(radice, sito), inizio = c.scena(0, innerHeight);
    return {
        c, inizio,
        scena: (y, H) => metaPiccola(inizio, tra(y / Math.max(1, radice.scrollHeight - H), 0, 1)),
        fotogramma: (t, dt, H, calmo) => c.fotogramma(H, calmo)
    };
}
