/* Privacy: «cosa vedo di te, adesso». Tutto letto nel browser, niente parte da nessuna parte. */
import { piccola } from './piccola.js';

const NIENTE = '?', due = n => String(n).padStart(2, '0');
const intero = n => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? String(Math.round(n)) : null);

/** quello che il browser dice a chiunque: { lingua, fuso, schermo, ora, schema, core }. Quello che manca è «?» */
export function leggi({ nav = {}, schermo = {}, fuso, ora, scuro } = {}) {
    const l = intero(schermo.width), a = intero(schermo.height);
    return {
        lingua: (typeof nav.language === 'string' && nav.language) || NIENTE,
        fuso: (typeof fuso === 'string' && fuso) || NIENTE,
        schermo: l && a ? `${l} × ${a}` : NIENTE,
        ora: ora instanceof Date && !Number.isNaN(ora.getTime()) ? `${due(ora.getHours())}:${due(ora.getMinutes())}` : NIENTE,
        schema: typeof scuro === 'boolean' ? (scuro ? 'scuro' : 'chiaro') : NIENTE,
        core: intero(nav.hardwareConcurrency) || NIENTE
    };
}

export function monta(radice, sito) {
    const { scena, fotogramma } = piccola(radice, sito);
    let fuso = null, minuto = -1;
    try { fuso = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
    const scrivi = () => {
        const v = leggi({ nav: navigator, schermo: screen, fuso, ora: new Date(), scuro: matchMedia('(prefers-color-scheme: dark)').matches });
        if (v.schema !== NIENTE) v.schema = sito.dice(`vedo.${v.schema}`);
        for (const dd of radice.querySelectorAll('[data-vedo-valore]')) dd.textContent = v[dd.dataset.vedoValore];
    };
    scrivi();
    return {
        scena,
        fotogramma(t, dt, H, calmo) {
            fotogramma(t, dt, H, calmo);
            const m = Math.floor(Date.now() / 60000);
            if (m !== minuto) { minuto = m; scrivi(); }
        }
    };
}
