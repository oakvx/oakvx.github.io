/* middleManPS4: tre caselle che non restano spuntate, le buste che passano chiuse, il nome che cambia. */
import { liscia, molle, tra } from '../conti.js';
import { zattere } from '../mosse.js';
import { comune } from './caso.js';

/* quanto ci mette una busta a passare dai tre punti, ogni quanto ne parte una, e dove stanno i punti */
export const CORSA = 5.2, INTERVALLO = 1.9, NODI = [0.12, 0.5, 0.88];

/** le buste pari vanno dalla console alla rete, le dispari tornano */
export const percorso = i => i % 2 ? [2, 1, 0] : [0, 1, 2];

/** dov'è la busta i dopo «eta» secondi, in frazione della larghezza; a metà strada si ferma un attimo a farsi guardare */
export function posizione(i, eta) {
    const u = tra(eta / CORSA, 0, 1), [a, b, d] = percorso(i).map(n => NODI[n]);
    const x = u < 0.42 ? a + (b - a) * liscia(u / 0.42) : u < 0.58 ? b : b + (d - b) * liscia((u - 0.58) / 0.42);
    return { x, alfa: tra(Math.min(u / 0.08, (1 - u) / 0.08), 0, 1), guardata: u >= 0.5 };
}

/* righe d'esempio, con gli indirizzi riservati agli esempi (RFC 2606): solo quello che c'è scritto sulla busta */
const RIGHE = [['example.net:443', 'ok', 5120], ['example.org:443', 'ok', 1893], ['localhost:443', 'no', 0], ['example.com:443', 'ok', 40960], ['example.net:443', 'ok', 732]];
/** la riga di registro della busta i */
export const riga = (i, rifiutato) => { const [host, esito, n] = RIGHE[i % RIGHE.length]; return `${host}  ${esito === 'ok' ? 'ok' : rifiutato}  ${n} B`; };

export function monta(radice, sito) {
    const { acqua, dice } = sito, c = comune(radice, sito), { q } = c, galleggia = zattere(radice, sito);

    /* le caselle: la spunta entra, ci pensa, se ne va */
    const verdetto = q('[data-verdetto]'), attese = new Map();
    [...q('[data-caselle]').querySelectorAll('button')].forEach((b, i) => b.addEventListener('click', () => {
        clearTimeout(attese.get(b));
        b.setAttribute('aria-pressed', 'true');
        verdetto.textContent = dice('middle.v' + (i + 1));
        attese.set(b, setTimeout(() => {
            b.setAttribute('aria-pressed', 'false');
            acqua.sotto(b, 0.6, 0.09, 0.05);
        }, 850));
    }));

    /* le buste */
    const mezzo = q('[data-mezzo]'), registro = q('[data-registro]'), posto = mezzo.querySelector('.m-posto');
    const BUSTA = '<svg viewBox="0 0 120 80" width="120" height="80"><path d="M2 4h116v72H2z" fill="#EDE4CF"/><path d="M2 76 48 38M118 76 72 38" fill="none" stroke="#C9BC9C" stroke-width="2"/><path d="M2 4l58 44 58-44z" fill="#F7F0DF" stroke="#C9BC9C" stroke-width="2"/><circle cx="60" cy="45" r="10" fill="#A3203A"/><path d="M55 45h10M60 40v10" stroke="#6E1024" stroke-width="2"/></svg>';
    const buste = Array.from({ length: Math.ceil(CORSA / INTERVALLO) }, () => { const el = document.createElement('div'); el.className = 'm-busta'; el.innerHTML = BUSTA; mezzo.append(el); return { el, i: -1 }; });
    let tempo = 0;
    function passano(t, dt) {
        if (!c.vicino(mezzo)) return;
        if (c.calmo) return void buste.forEach((b, k) => { b.i = -1; b.el.style.opacity = k ? 0 : 1; b.el.style.transform = `translate(${mezzo.clientWidth * NODI[1]}px, 0) translate(-50%, -50%)`; });
        tempo += dt;
        buste.forEach((b, k) => {
            const n = Math.floor((tempo - k * INTERVALLO) / (buste.length * INTERVALLO)), i = n * buste.length + k;
            if (n < 0) { b.el.style.opacity = 0; return; }
            const p = posizione(i, tempo - i * INTERVALLO);
            if (b.i !== i) { b.i = i; b.guardata = false; }
            if (p.guardata && !b.guardata) {
                b.guardata = true;
                const li = document.createElement('li');
                li.textContent = riga(i, dice('middle.rifiutato')); li.className = 'm-nuova';
                registro.append(li);
                while (registro.children.length > 3) registro.firstElementChild.remove();
                acqua.sotto(posto, 0.4, 0.05);
            }
            b.el.style.opacity = p.alfa.toFixed(2);
            b.el.style.transform = `translate(${(mezzo.clientWidth * p.x).toFixed(1)}px, ${(Math.sin(t * 2 + i) * 6).toFixed(1)}px) translate(-50%, -50%) rotate(${(Math.sin(t * 1.3 + i * 2) * 4).toFixed(1)}deg)`;
        });
    }

    /* il nome di prima va a fondo, quello di adesso viene su */
    const nomi = q('[data-nomi]'), vecchio = q('[data-vecchio]'), nuovo = q('[data-nuovo]');
    let uNomi = -1;
    function cambiaNome() {
        const u = c.entrato(nomi, 0.8, 0.28);
        if (u === uNomi) return;
        if (uNomi >= 0 && uNomi < 0.45 && u >= 0.45) acqua.sotto(nomi, 1, 0.12, 0.3);
        uNomi = u;
        const giu = c.calmo ? 0 : liscia(tra(u / 0.6, 0, 1)), su = c.calmo ? 1 : molle(tra((u - 0.4) / 0.6, 0, 1));
        nomi.classList.toggle('m-nomi--fermi', c.calmo);
        vecchio.style.cssText = c.calmo ? '' : `transform:translateY(${(giu * 70).toFixed(1)}%) rotate(${(giu * -3).toFixed(2)}deg) scale(${(1 - giu * 0.2).toFixed(3)});opacity:${(1 - giu * 0.72).toFixed(2)};filter:blur(${(giu * 7).toFixed(1)}px)`;
        nuovo.style.cssText = c.calmo ? '' : `transform:translateY(${((1 - su) * 60).toFixed(1)}%) scale(${(0.8 + su * 0.2).toFixed(3)});opacity:${su.toFixed(2)};filter:blur(${((1 - su) * 12).toFixed(1)}px)`;
    }

    return {
        scena: c.scena,
        fotogramma(t, dt, H, calmo) { c.fotogramma(H, calmo); galleggia(t, H, calmo); passano(t, dt); cambiaNome(); },
        smonta() { attese.forEach(clearTimeout); }
    };
}
