/* Sicurezza: l'elenco vero di quello che c'è nel browser, e il lucchetto che si chiude una scelta alla volta. */
import { liscia, tra } from '../conti.js';
import { leggiMemoria, voci } from '../memoria.js';
import { piccola } from './piccola.js';

export const APERTO = 0.9;   // radianti: l'arco del lucchetto girato fuori
/** l'angolo dell'arco: tutto aperto a 0, chiuso a 1, piano all'inizio e alla fine */
export const arco = p => !(p > 0) ? APERTO : p >= 1 ? 0 : APERTO * (1 - liscia(p));
/** quante scelte sono passate, da 0 a 1: su sono le cime dei capitoli nello schermo, linea è dove si legge */
export function avanzamento(su, linea) {
    if (su.length < 2) return 0;
    return tra((linea - su[0]) / (su[su.length - 1] - su[0]), 0, 1);
}

export function monta(radice, sito) {
    const { c, scena, fotogramma } = piccola(radice, sito), en = sito.lingua === 'en';
    const lista = c.q('[data-memoria]');
    let viva = true, letta = false;
    const elenca = () => leggiMemoria(chiavi => {
        if (!viva) return;
        const righe = voci(chiavi, en);
        if (!righe.length) righe.push({ nome: sito.dice('memoria.niente'), peso: '0 B' });
        lista.replaceChildren(...righe.map(r => {
            const li = document.createElement('li'), a = document.createElement('b'), b = document.createElement('span');
            a.textContent = r.nome; b.textContent = r.peso; li.append(a, b);
            return li;
        }));
    });

    const zona = c.q('[data-chiusi]'), box = c.q('[data-lucchetto]'), capitoli = c.qq('[data-capitolo]');
    let lucchetto = null, chiesto = false, prima = -1;
    const passate = () => avanzamento(capitoli.map(l => l.getBoundingClientRect().top), c.H * 0.45);
    return {
        scena,
        fotogramma(t, dt, H, calmo) {
            fotogramma(t, dt, H, calmo);
            // si legge quando ci si arriva: prima il sito sta ancora salvando
            if (!letta && c.vicino(lista.parentElement)) { letta = true; elenca(); }
            if (!c.vicino(zona)) return;
            if (!chiesto) {
                chiesto = true;
                import('../lucchetto.js').then(m => { if (viva) lucchetto = m.avviaLucchetto(box, c.q('[data-lucchetto-tela]'), { passate }); }).catch(() => {});
            }
            const p = calmo ? 2 : passate();
            if (p !== prima) { prima = p; lucchetto?.sveglia(); }
        },
        smonta() { viva = false; lucchetto?.distruggi(); }
    };
}
