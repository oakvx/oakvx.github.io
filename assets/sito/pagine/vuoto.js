/* La pagina che non c'è: due 4 che galleggiano e, in mezzo, una «o» che riporta a casa. */
import { piccola } from './piccola.js';

export function monta(radice, sito) {
    const { inizio, fotogramma } = piccola(radice, sito), { acqua } = sito;
    const quattro = radice.querySelector('[data-quattro]'), cifre = [...quattro.querySelectorAll('i')].filter(i => i.textContent === '4');
    let px = -1e4, py = -1e4;
    radice.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; });
    quattro.addEventListener('pointerdown', e => { const i = e.target.closest('i'); if (cifre.includes(i)) acqua.sotto(i, 0.6, 0.08); });
    return {
        // poco velo: qui da leggere c'è poco, e almeno si guarda il laghetto
        scena: () => ({ ...inizio, v: [0, 0, 0.8], velo: 0.42 }),
        fotogramma(t, dt, H, calmo) {
            fotogramma(t, dt, H, calmo);
            cifre.forEach((el, i) => {
                if (calmo) { el.style.transform = ''; return; }
                const r = quattro.getBoundingClientRect(), x = r.left + r.width * (i ? 0.86 : 0.14), y = r.top + r.height / 2;
                const [su, gira] = acqua.spinta(x, y), d = Math.hypot(px - x, py - y), via = Math.max(0, 1 - d / 320);
                const sposta = (el._via ?? 0) + (via * (px > x ? -1 : 1) * 46 - (el._via ?? 0)) * (1 - Math.exp(-dt * 6));
                el._via = sposta;
                el.style.transform = `translate(${sposta.toFixed(1)}px, ${(Math.sin(t * 0.9 + i * 2) * 9 - su * 0.4).toFixed(1)}px) rotate(${((i ? 5 : -5) + Math.sin(t * 0.7 + i) * 2 + gira * 0.3 + sposta * 0.2).toFixed(2)}deg)`;
            });
        }
    };
}
