/* Quello che hanno in comune le pagine a sezioni (i casi studio, Chi sono, Fuori orario): la scena presa da
   data-acqua, i titoli che emergono, le schermate che si aprono come una lente. */
import { molle, tra } from '../conti.js';
import { apertura, leggiAcqua, metaCaso } from '../scene.js';

/** velo: quanto scurire in più ogni sezione */
export function comune(radice, sito, { velo = 0 } = {}) {
    const { acqua } = sito, id = radice.dataset.modulo;
    const sezioni = [...radice.querySelectorAll('[data-acqua]')].map(el => {
        const s = leggiAcqua(el.dataset.acqua);
        return { el, ...s, velo: s.velo + velo };
    });
    const titoli = [...radice.querySelectorAll('[data-titolo]')], lenti = [...radice.querySelectorAll('[data-lente]')];
    const inizio = apertura(id, { adesso: acqua.adesso, meteoVero: acqua.meteoVero, telefono: sito.telefono() });
    let rive = null, riveFino = 0;

    const c = {
        H: innerHeight, calmo: false,
        q: s => radice.querySelector(s),
        qq: s => [...radice.querySelectorAll(s)],
        /** quanto è entrato un elemento: 0 quando il suo bordo alto è ad a schermi dall'alto, 1 quando è a b */
        entrato: (el, a = 1, b = 0.4) => c.calmo ? 1 : tra((c.H * a - el.getBoundingClientRect().top) / (c.H * (a - b)), 0, 1),
        vicino(el) { const r = el.getBoundingClientRect(); return r.top < c.H * 1.2 && r.bottom > -c.H * 0.2; },
        scena(y, H) {
            if (!rive || performance.now() > riveFino) {
                riveFino = performance.now() + 1000;
                rive = sezioni.map(({ el, ...s }) => ({ ...s, su: el.offsetTop, giu: el.offsetTop + el.offsetHeight }));
            }
            return metaCaso(y, H, inizio, rive);
        },
        fotogramma(H, calmo) {
            c.H = H; c.calmo = calmo;
            for (const h of titoli) {
                if (h._u === 1 && !calmo && !c.vicino(h)) continue;
                const u = molle(c.entrato(h.parentElement, 1, 0.5));
                if (h._u === u) continue;
                h._u = u;
                h.style.transform = u >= 1 ? '' : `translateY(${((1 - u) * 90).toFixed(1)}px) rotate(${((1 - u) * -4).toFixed(2)}deg)`;
            }
            for (const l of lenti) {
                const u = c.entrato(l, 1, 0.3);
                if (l._u === u) continue;
                l._u = u;
                const k = Math.pow(u, 1.4);
                l.style.clipPath = u >= 1 ? '' : `ellipse(${(k * 96).toFixed(1)}% ${(k * 112).toFixed(1)}% at 50% 45%)`;
            }
        }
    };
    return c;
}
