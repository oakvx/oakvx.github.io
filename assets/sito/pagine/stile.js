/* Stile: le regole che si toccano. I colori tingono l'acqua, le ore cambiano il laghetto, il carattere si allarga col puntatore. */
import { tra } from '../conti.js';
import { zattere } from '../mosse.js';
import { piuVicina } from '../scene.js';
import { piccola } from './piccola.js';

const MIN = 62, MAX = 125, MAX_TELEFONO = 100;
/* ogni «Aa» ha la sua risposta, così le tre non si muovono all'unisono */
const SFASO = [0, -0.15, 0.15], RIGIDEZZA = [8, 5, 3];

/** la larghezza del carattere col puntatore in x: stretto a sinistra, largo a destra */
export const stretch = (x, vw, min, max) => min + (max - min) * (vw > 0 ? tra(x / vw, 0, 1) : 0);
/** la meta della «Aa» numero i, sfasata dalle altre */
export const bersaglio = (x, vw, min, max, i) => stretch(x + SFASO[i % 3] * vw, vw, min, max);

/** «#RRGGBB» → la tinta scura che quell'acqua può prendere: il colore resta, la luce no. Sotto ci si deve leggere in bianco */
export function tinta(hex) {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), forte = Math.max(...c, 1);
    return c.map(v => Math.round(v / forte * 46));
}

export function monta(radice, sito) {
    const { c, inizio, scena, fotogramma } = piccola(radice, sito), { acqua } = sito;
    const galleggia = zattere(radice, sito);

    let tinge = null, oraScelta = null;
    const foglie = c.qq('[data-tinte] button');
    foglie.forEach(b => b.addEventListener('click', () => {
        const hex = b.querySelector('span').textContent, spegni = tinge === hex;
        tinge = spegni ? null : hex;
        foglie.forEach(x => x.setAttribute('aria-pressed', !spegni && x === b));
        acqua.sotto(b, 0.55, 0.08);
    }));

    const ore = c.qq('[data-ora]'), adesso = c.q('[data-adesso]');
    const scegli = b => {
        // un'ora si guarda col suo colore, non con quello di una foglia
        if (b) { tinge = null; foglie.forEach(x => x.setAttribute('aria-pressed', 'false')); }
        oraScelta = b ? piuVicina(+b.dataset.ora, acqua.qui?.m ?? acqua.adesso) : null;
        ore.forEach(x => x.setAttribute('aria-pressed', x === b));
    };
    ore.forEach(b => b.addEventListener('click', () => { scegli(b.getAttribute('aria-pressed') === 'true' ? null : b); acqua.sotto(b, 0.5, 0.08); }));
    adesso.addEventListener('click', () => scegli(null));

    const lettere = c.qq('[data-larghezza]').map((el, i) => ({ el, i, v: [62, 100, 125][i], meta: [62, 100, 125][i] }));
    const segue = e => { for (const l of lettere) l.meta = bersaglio(e.clientX, innerWidth, MIN, sito.telefono() ? MAX_TELEFONO : MAX, l.i); };
    radice.addEventListener('pointermove', segue, { passive: true });
    radice.addEventListener('pointerdown', segue, { passive: true });

    return {
        scena(y, H) {
            const s = scena(y, H);
            if (tinge) { s.tinta = tinta(tinge); s.velo += 0.06; }
            if (oraScelta !== null) { s.m = oraScelta; s.meteo = 'sereno'; }
            else s.m = piuVicina(inizio.m, acqua.qui?.m ?? inizio.m);
            return s;
        },
        fotogramma(t, dt, H, calmo) {
            fotogramma(t, dt, H, calmo);
            galleggia(t, H, calmo);
            for (const l of lettere) {
                if (calmo) { if (l.scritta) { l.el.style.fontStretch = ''; l.scritta = 0; } continue; }
                l.v += (l.meta - l.v) * (1 - Math.exp(-dt * RIGIDEZZA[l.i]));
                const v = l.v.toFixed(1);
                if (v !== l.scritta) { l.scritta = v; l.el.style.fontStretch = `${v}%`; }
            }
        }
    };
}
