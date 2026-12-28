/* Brat Animator in Home: sei secondi di testo a tempo, con il suo cursore. */
import { molle, tra } from '../conti.js';

/* quando entra ogni parola, riga per riga: una riga ogni due secondi */
export const TEMPI = { 0: [0.1, 0.8], 2: [2.1, 2.6, 2.9], 4: [4.1, 4.8] };
export const DURATA = 6;
/** a T secondi: che riga si vede e quante parole sono già entrate */
export function parole(T) {
    const riga = Math.floor(tra(T, 0, DURATA - 0.001) / 2) * 2;
    return { riga, viste: TEMPI[riga].filter(t => t <= T).length };
}

export function monta(el, { acqua, dice, calmo }) {
    const righe = Object.fromEntries([...el.querySelectorAll('[data-riga]')].map(r => [r.dataset.riga, r]));
    const tasto = el.querySelector('[data-suona]'), corsa = el.querySelector('[data-tempo]');
    let T = 2.95, visto = null, suona = !calmo();
    const etichetta = () => { tasto.textContent = dice(suona && !calmo() ? 'brat.pausa' : 'brat.riproduci'); };
    function disegna(prima) {
        if (T === visto) return;
        visto = T;
        const { riga } = parole(T);
        for (const [n, r] of Object.entries(righe)) {
            r.style.opacity = +n === riga ? 1 : 0;
            if (+n !== riga) continue;
            [...r.children].forEach((p, i) => {
                const t = TEMPI[n][i], e = T - t, q = tra(e / 0.22, 0, 1);
                p.style.opacity = e >= 0 ? 1 : 0;
                p.style.transform = `scale(${(1.35 - 0.35 * molle(q)).toFixed(3)}) skewX(${((1 - q) * -10).toFixed(1)}deg)`;
                if (prima < t && e >= 0 && e < 0.2) acqua.sotto(el, 0.42, 0.055, Math.random(), Math.random() < 0.5 ? -0.05 : 1.05);
            });
        }
        corsa.value = T;
    }
    // da fermi il tasto fa comunque andare il video: l'ha chiesto chi guarda
    let chiesto = false;
    const premi = () => { if (calmo()) { chiesto = !chiesto; suona = chiesto; } else suona = !suona; tasto.textContent = dice(suona ? 'brat.pausa' : 'brat.riproduci'); };
    const scorri = () => { T = Math.min(DURATA - 0.01, +corsa.value); suona = chiesto = false; tasto.textContent = dice('brat.riproduci'); visto = null; disegna(T); };
    tasto.addEventListener('click', premi); corsa.addEventListener('input', scorri);
    etichetta();
    return {
        /** da fermi serve un altro fotogramma solo se il video è stato fatto partire a mano */
        get vivo() { return chiesto; },
        fotogramma(t, dt, H, fermo) {
            const prima = T, r = el.getBoundingClientRect();
            if (fermo && !chiesto && suona) { suona = false; etichetta(); }
            if (suona && r.top < H * 0.8 && r.bottom > H * 0.2) T = (T + dt) % DURATA;
            disegna(prima);
        },
        smonta() { tasto.removeEventListener('click', premi); corsa.removeEventListener('input', scorri); }
    };
}
