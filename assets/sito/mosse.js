/* I movimenti che hanno tutte le pagine: i nomi grandi che emergono lettera per lettera, i fogli che galleggiano. */
import { molle, tra } from './conti.js';

/** avvolge ogni lettera in un <i>; chi legge a voce sente la parola intera */
export function sciogli(titolo) {
    if (titolo._lettere) return titolo._lettere;
    titolo.setAttribute('aria-label', titolo.textContent.trim());
    const nodi = [], giro = document.createTreeWalker(titolo, NodeFilter.SHOW_TEXT);
    while (giro.nextNode()) nodi.push(giro.currentNode);
    titolo._lettere = [];
    for (const n of nodi) {
        n.replaceWith(...[...n.data].map(c => {
            const i = document.createElement('i');
            i.setAttribute('aria-hidden', 'true'); i.textContent = c;
            titolo._lettere.push(i);
            return i;
        }));
    }
    return titolo._lettere;
}

/** i [data-lettere]: escono dall'acqua mentre salgono nello schermo, e ognuna fa il suo cerchio */
export function nomi(radice, sito) {
    const titoli = [...radice.querySelectorAll('[data-lettere]')];
    return (H, calmo) => {
        for (const f of titoli) {
            const r = f.getBoundingClientRect();
            if (!calmo && f._tutto !== undefined && (r.top > H * 1.2 || r.bottom < -H * 0.2) && f._tutto === (r.top < 0)) continue;
            const lettere = sciogli(f);
            f._tutto = r.top < 0;
            lettere.forEach((l, i) => {
                const q = calmo ? 1 : tra(((H * 0.96 - r.top) / (H * 0.5) - i / lettere.length * 0.45) / 0.55, 0, 1);
                if (l._q === q) return;
                if (l._q < 0.45 && q >= 0.45) sito.acqua.sotto(l, 0.34, 0.06, 0.5, 0.7);
                l._q = q;
                if (q >= 1) { l.style.cssText = ''; return; }
                const e = molle(q);
                l.style.opacity = tra(q * 1.6, 0, 1).toFixed(2);
                l.style.filter = `blur(${((1 - e) * 16).toFixed(1)}px)`;
                l.style.transform = `translateY(${((1 - e) * 46).toFixed(1)}px) scale(${(0.72 + e * 0.28).toFixed(3)}) rotate(${((1 - e) * (i % 2 ? 9 : -9)).toFixed(1)}deg)`;
            });
        }
    };
}

/** i [data-zattera] galleggiano e le onde li spingono; data-zattera è di quanti gradi stanno storti */
export function zattere(radice, sito) {
    const tutte = [...radice.querySelectorAll('[data-zattera]')];
    return (t, H, calmo) => tutte.forEach((z, i) => {
        const gradi = +z.dataset.zattera;
        if (calmo) { if (z._mossa !== 0) { z._mossa = 0; z.style.transform = `rotate(${gradi}deg)`; } return; }
        const r = z.getBoundingClientRect();
        if (r.top > H * 1.05 && z._mossa || r.bottom < 0) return;
        z._mossa = 1;
        const p = tra((H - r.top) / (H * 0.6), 0, 1), e = molle(p);
        const [su, gira] = sito.acqua.spinta(r.left + r.width / 2, r.top + r.height / 2);
        z.style.transform = `translateY(${((1 - e) * 120 + Math.sin(t * 0.9 + i * 2) * 5 - su * 0.25).toFixed(1)}px) rotate(${(gradi + (1 - e) * (i % 2 ? 5 : -5) + Math.sin(t * 0.7 + i) * 0.45 + gira * 0.12).toFixed(2)}deg)`;
    });
}

/** un pezzo di pagina si vede abbastanza da valere la pena di muoverlo? */
export const inVista = (el, H, margine = 0.2) => { const r = el.getBoundingClientRect(); return r.top < H * (1 - margine) && r.bottom > H * margine; };
