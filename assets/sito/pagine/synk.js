/* Synk: i messaggi, la corda fra due agende, la transazione che si guarda scorrendo, l'urto, le diciannove boe. */
import { chiave, mix, molle, tra } from '../conti.js';
import { comune } from './caso.js';

/** a che passo della scelta si è, da 0 a 3 */
export const passoDi = p => Math.min(3, Math.floor(p * 4));
/** la transazione si chiude a metà del secondo passo: prima ci entrano l'appuntamento e il promemoria */
const CHIUDE = 0.4, RIAPRE = 0.5;
export const momento = p => p < CHIUDE ? 'BEGIN' : 'COMMIT';

/* [quando, x%, y%, gradi, quanto si vede] */
const STRADE = {
    busta: [[0, 30, 62, 0, 0], [0.2, 30, 62, 0, 0], [0.27, 30, 62, 0, 1]],
    google: [[0, 82, 14, 4, 0.45], [0.5, 82, 14, 4, 0.45], [0.62, 80, 16, 3, 1]],
    app: [[0, 26, 18, -7, 1], [0.25, 26, 18, -7, 1], [0.36, 27, 52, -2, 1]],
    lavoro: [[0, 72, 34, 6, 1], [0.25, 72, 34, 6, 1], [0.38, 36, 74, 2, 1], [0.54, 36, 74, 2, 1], [0.66, 74, 44, -4, 1]],
    tardi: [[0, 128, 96, 12, 0], [0.77, 128, 96, 12, 0], [0.85, 78, 70, 5, 1], [0.88, 78, 70, 5, 1], [0.95, 86, 92, 24, 1], [1, 86, 94, 26, 1]]
};
export const PEZZI = Object.keys(STRADE);
/** dove sta ogni pezzo della scena a p: { nome: [x%, y%, gradi, opacità] } */
export const carte = p => Object.fromEntries(PEZZI.map(n => [n, chiave(p, STRADE[n])]));

/* l'appuntamento rosa che prova a sedersi dove c'è già qualcuno: [quando, x%, y%, gradi, opacità] */
const URTO = [[0, 60, -190, -7, 0], [0.08, 60, -190, -7, 1], [0.24, 60, -170, -5, 1], [0.34, 0, 0, 0, 1], [0.4, 8, -34, 3, 1], [0.58, 34, -108, 7, 1], [0.94, 34, -104, 6, 1], [1, 34, -96, 6, 0]];

export function monta(radice, sito) {
    const { acqua, dice } = sito, c = comune(radice, sito), { q, qq } = c;

    const chat = q('[data-chat]'), messaggi = [...chat.children];
    function chiacchiera(t) {
        if (!c.vicino(chat)) return;
        messaggi.forEach((l, i) => {
            const u = molle(c.entrato(l, 0.96, 0.6)), o = c.calmo ? 0 : Math.sin(t * 0.8 + i * 2);
            l.style.transform = `translateY(${((1 - u) * 110 + o * 4).toFixed(1)}px) rotate(${(+l.dataset.gira + (1 - u) * (i % 2 ? 9 : -9) + o * 0.3).toFixed(2)}deg) scale(${(0.8 + u * 0.2).toFixed(3)})`;
            l.style.opacity = tra(u * 1.8, 0, 1).toFixed(2);
        });
    }

    /* la corda fra PostgreSQL e Google: se si stacca Google, lo slot non è più libero */
    const boe = q('[data-boe]'), [casa, google] = qq('[data-boa]'), corda = q('[data-corda]'), corda2 = q('[data-corda2]');
    const tasto = q('[data-stacca]'), verdetto = q('[data-verdetto]'), diceGoogle = q('[data-google]');
    let staccato = false, giu = 0;
    tasto.addEventListener('click', () => {
        staccato = !staccato;
        tasto.setAttribute('aria-pressed', staccato);
        tasto.textContent = dice(staccato ? 'synk.riattacca' : 'synk.stacca');
        diceGoogle.textContent = dice(staccato ? 'synk.muto' : 'synk.libero');
        verdetto.textContent = dice(staccato ? 'synk.solo' : 'synk.daccordo');
        acqua.sotto(google, staccato ? 0.8 : 0.4, staccato ? 0.1 : 0.05);
    });
    function lega(t, dt) {
        if (!c.vicino(boe)) return;
        const W = boe.clientWidth, H = boe.clientHeight, o = c.calmo ? 0 : t;
        const g = giu = mix(giu, staccato ? 1 : 0, c.calmo ? 1 : 1 - Math.exp(-dt * (staccato ? 2.4 : 5)));
        const ya = Math.sin(o * 1.1) * 7, yb = Math.sin(o * 1.1 + 1.4) * 7 + g * 70;
        casa.style.transform = `translateY(${ya.toFixed(1)}px) rotate(${(-2 + Math.sin(o * 0.8) * 1.2).toFixed(2)}deg)`;
        google.style.transform = `translateY(${yb.toFixed(1)}px) rotate(${(2 + Math.sin(o * 0.8 + 2) * 1.2 + g * 13).toFixed(2)}deg)`;
        google.style.opacity = mix(1, 0.5, g).toFixed(2);
        const x1 = casa.offsetWidth - 4, y1 = H / 2 + ya, x2 = W - google.offsetWidth + 4, y2 = H / 2 + yb;
        const s = Math.sin(o * 1.6) * 10, L = Math.max(20, (x2 - x1) * 0.36), n = v => v.toFixed(1);
        if (g < 0.06) {
            corda.setAttribute('d', `M${n(x1)} ${n(y1)}Q${n((x1 + x2) / 2)} ${n(H / 2 + 74 + s)} ${n(x2)} ${n(y2)}`);
            corda2.setAttribute('d', '');
            return;
        }
        const k = Math.min(1, g * 1.4);
        corda.setAttribute('d', `M${n(x1)} ${n(y1)}Q${n(x1 + L * (1 - k * 0.5))} ${n(y1 + 20)} ${n(x1 + L * (1 - k * 0.35) + s)} ${n(y1 + 30 + k * 84)}`);
        corda2.setAttribute('d', `M${n(x2)} ${n(y2)}Q${n(x2 - L * (1 - k * 0.5))} ${n(y2 + 14)} ${n(x2 - L * (1 - k * 0.35) - s)} ${n(y2 + 22 + k * 60)}`);
    }

    /* la transazione: la sezione resta ferma e la scena va avanti con lo scorrimento */
    const pin = q('[data-pin]'), dentro = pin.firstElementChild, scena = q('[data-scena]'), passi = qq('[data-passo]');
    const pezzi = qq('[data-carta]'), busta = q('[data-carta="busta"]'), chiusa = q('[data-chiusa]'), scritta = q('[data-busta-dice]');
    function transazione(t) {
        if (!c.vicino(pin)) return;
        const r = pin.getBoundingClientRect(), p = c.calmo ? 0.69 : tra(-r.top / Math.max(1, r.height - dentro.offsetHeight), 0, 1);
        passi.forEach((l, i) => {
            if (c.calmo) { l.style.cssText = ''; return; }
            const qui = p * 4 - i, fuori = i === 0 && qui < 0.5 || i === 3 && qui > 0.5 ? 0 : Math.max(0, Math.abs(qui - 0.5) - 0.36) / 0.14;
            const si = tra(1 - fuori, 0, 1);
            l.style.opacity = si.toFixed(2);
            l.style.transform = `translateY(${((qui < 0.5 ? 1 : -1) * (1 - si) * 46).toFixed(1)}px)`;
            l.style.visibility = si ? 'visible' : 'hidden';
        });
        const W = scena.clientWidth, H = scena.clientHeight, o = c.calmo ? 0 : t, dove = carte(p);
        pezzi.forEach((e, i) => {
            const [x, y, g, si] = dove[e.dataset.carta], ferma = e === busta ? 0 : 1;
            e.style.transform = `translate(${(x / 100 * W - e.offsetWidth / 2).toFixed(1)}px,${(y / 100 * H - e.offsetHeight / 2 + ferma * Math.sin(o * 1.1 + i * 2) * 5).toFixed(1)}px) rotate(${(g + ferma * Math.sin(o * 0.8 + i) * 0.8).toFixed(2)}deg)`;
            e.style.opacity = si.toFixed(2);
        });
        const chiude = tra((p - CHIUDE) / 0.06, 0, 1), riapre = tra((p - RIAPRE) / 0.05, 0, 1), d = momento(p);
        chiusa.style.transform = `scaleY(${chiude.toFixed(3)})`;
        chiusa.style.opacity = (chiude * 0.9 * (1 - riapre)).toFixed(2);
        busta.classList.toggle('s-busta--chiusa', d === 'COMMIT');
        busta.classList.toggle('s-busta--piena', chiude > 0.3 && riapre < 0.5);
        if (scritta.textContent !== d) { scritta.textContent = d; if (d === 'COMMIT') acqua.sotto(busta, 0.7, 0.08); }
    }

    /* due clienti sulla stessa sedia: ci prova, sbatte, resta fuori */
    const ore = q('[data-ore]'), rosa = q('[data-urto]');
    let daQuando = 0, sbattuto = false;
    function urta(dt) {
        if (c.calmo) { if (rosa._mosso) { rosa._mosso = false; rosa.style.transform = 'translate(34%, -106%) rotate(6.5deg)'; rosa.style.opacity = 1; } return; }
        if (!c.vicino(ore)) return;
        if (ore.getBoundingClientRect().top < c.H * 0.75) daQuando += dt;
        const k = daQuando % 4.6 / 4.6, [x, y, g, si] = chiave(k, URTO);
        rosa._mosso = true;
        rosa.style.transform = `translate(${x.toFixed(1)}%,${y.toFixed(1)}%) rotate(${g.toFixed(2)}deg)`;
        rosa.style.opacity = si.toFixed(2);
        const colpo = k > 0.335 && k < 0.5;
        if (colpo && !sbattuto) {
            acqua.sotto(rosa, 0.55, 0.08, 0.3, 1);
            ore.animate([{ transform: 'none' }, { transform: 'translate(-7px,4px)' }, { transform: 'translate(5px,-2px)' }, { transform: 'none' }], { duration: 260 });
        }
        sbattuto = colpo;
    }

    const mare = q('[data-boe19]'), rilievi = [...mare.querySelectorAll('i')];
    function galleggiano(t) {
        if (!c.vicino(mare)) return;
        const e = c.entrato(mare, 0.9, 0.3), o = c.calmo ? 0 : t;
        rilievi.forEach((b, i) => {
            const u = molle(tra(e * 1.8 - i * 0.042, 0, 1));
            b.style.transform = `translate(${(Math.sin(o * 0.5 + i * 1.7) * 7).toFixed(1)}px,${((1 - u) * -260 + Math.sin(o * 0.95 + i * 2.3) * 9).toFixed(1)}px) rotate(${(Math.sin(o * 0.8 + i) * 16 + (i % 5 - 2) * 7).toFixed(1)}deg)`;
            b.style.opacity = tra(u * 2, 0, 1).toFixed(2);
            if (u > 0.8 && b._u <= 0.8) acqua.sotto(b, 0.3, 0.05);
            b._u = u;
        });
    }

    return {
        scena: c.scena,
        fotogramma(t, dt, H, calmo) {
            c.fotogramma(H, calmo);
            chiacchiera(t); lega(t, dt); transazione(t); urta(dt); galleggiano(t);
        },
        smonta() {}
    };
}
