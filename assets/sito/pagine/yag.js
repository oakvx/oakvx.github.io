/* YAG: tre protocolli che dicono ciao, una porta larga quanto è larga, le prove, una lettera che manca. */
import { mix, molle, tra } from '../conti.js';
import { comune } from './caso.js';

const MIB = 1048576, PARTENZA = MIB, MASSIMO = 8 * MIB;

/** i limiti veri del corpo di una richiesta: 1 MiB di partenza, 8 se li concede chi lo installa */
export const esito = byte => byte <= PARTENZA ? 'passa' : byte <= MASSIMO ? 'allarga' : 'troppo';
/** il cursore va da 1 KiB a 16 MiB, in potenze; lato è quanto è largo il pacco rispetto alla porta aperta tutta */
export function peso(v) {
    const byte = Math.round(1024 * Math.pow(2, 14 * v));
    return { byte, esito: esito(byte), lato: Math.sqrt(byte / MASSIMO) * 100 };
}
export function scriviPeso(byte, lingua) {
    if (byte < MIB) return Math.round(byte / 1024) + ' KiB';
    const n = (byte / MIB).toFixed(1);
    return (lingua === 'en' ? n : n.replace('.', ',')) + ' MiB';
}

export function monta(radice, sito) {
    const { acqua, dice, lingua } = sito, c = comune(radice, sito), { q, qq } = c;

    /* i nastri: scorrono finché i tre «ciao» non stanno in colonna */
    const nastri = q('[data-nastri]'), strisce = qq('[data-nastro]').map(n => ({ n, scritta: n.firstElementChild, ciao: n.querySelector('b') }));
    function scorri() {
        if (!c.vicino(nastri)) return;
        const W = nastri.clientWidth, e = molle(c.entrato(nastri, 0.95, 0.22)), dove = W * (W < 761 ? 0.56 : 0.68);
        strisce.forEach(({ n, scritta, ciao }, i) => {
            const qui = dove - ciao.offsetLeft - ciao.offsetWidth / 2;
            scritta.style.transform = `translateX(${(qui + (1 - e) * (i % 2 ? -0.8 : 0.8) * W).toFixed(1)}px)`;
            n.style.transform = `rotate(${(n.dataset.nastro * (1 - e)).toFixed(2)}deg)`;
        });
    }

    /* la porta: il cursore lo muove lo scorrimento finché qualcuno non lo prende in mano */
    const soglia = q('[data-soglia]'), pacco = q('[data-pacco-peso]'), quanto = q('[data-peso-quanto]'), cursore = q('[data-peso-cursore]'), risposta = q('[data-peso-esito]');
    let preso = false, pesato = null;
    function pesa(v) {
        if (v === pesato) return;
        pesato = v;
        const p = peso(v), n = scriviPeso(p.byte, lingua), frase = dice('yag.' + p.esito);
        pacco.style.width = pacco.style.height = p.lato.toFixed(2) + '%';
        quanto.textContent = n;
        cursore.setAttribute('aria-valuetext', n);
        if (!preso) cursore.value = v;
        if (risposta.textContent !== frase) risposta.textContent = frase;
    }
    cursore.addEventListener('input', () => { preso = true; risposta.setAttribute('role', 'status'); pesa(+cursore.value); });

    /* le prove si accendono in fila, come se girassero adesso */
    const elenco = q('[data-prove]'), prove = [...elenco.children];
    function accendi() {
        if (!c.vicino(elenco)) return;
        for (const e of prove) {
            const u = c.calmo ? 1 : tra((c.H * 0.92 - e.getBoundingClientRect().top - e.offsetLeft * 0.16) / (c.H * 0.1), 0, 1);
            if (e._u === u) continue;
            e._u = u;
            e.style.opacity = (0.28 + u * 0.72).toFixed(2);
            e.style.transform = u >= 1 ? '' : `translateY(${((1 - u) * 14).toFixed(1)}px)`;
        }
    }

    /* «Cosa manca»: la lettera cade in fondo alla sezione. Si può ripescare, ma dura poco */
    const lettera = q('[data-a]'), buco = lettera.parentElement, fondo = q('[data-manca]'), tasto = q('[data-ripesca]');
    let caduta = 0, ripescata = false, tonfo = false, poi = 0;
    function cadi(t, dt) {
        if (!c.vicino(fondo)) return;
        const g = buco.getBoundingClientRect(), s = fondo.getBoundingClientRect(), stretto = s.width < 761;
        const meta = ripescata ? 0 : c.calmo ? 1 : Math.pow(tra((c.H * 0.5 - s.top) / (c.H * 0.5), 0, 1), 2);
        caduta = c.calmo ? meta : mix(caduta, meta, 1 - Math.exp(-dt * (ripescata ? 5.4 : 8.6)));
        const k = caduta, mosso = c.calmo ? 0 : k;
        const dx = (s.left + s.width * (stretto ? 0.74 : 0.8) - g.left - g.width / 2) * k;
        const dy = (s.bottom - (stretto ? 130 : 210) - g.top - g.height / 2) * k * k + mosso * Math.sin(t * 0.9) * 9;
        lettera.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${(k * 26 + mosso * Math.sin(t * 0.7) * 4).toFixed(2)}deg) scale(${mix(1, stretto ? 1.7 : 2.3, k).toFixed(3)})`;
        lettera.style.opacity = mix(1, 0.5, k).toFixed(2);
        lettera.classList.toggle('y-a--giu', k > 0.1);
        if (k > 0.9 && !tonfo) { tonfo = true; acqua.sotto(lettera, 0.8, 0.09); }
        if (k < 0.3) tonfo = false;
    }
    tasto.addEventListener('click', () => {
        clearTimeout(poi);
        ripescata = true;
        acqua.sotto(lettera, 0.6, 0.08);
        tasto.textContent = dice('yag.attimo');
        poi = setTimeout(() => { ripescata = false; tasto.textContent = dice('yag.niente'); dispatchEvent(new Event('sito:sveglia')); }, 1700);
    });

    return {
        scena: c.scena,
        fotogramma(t, dt, H, calmo) {
            c.fotogramma(H, calmo);
            scorri();
            if (!preso) pesa(calmo ? 0.775 : 0.3 + c.entrato(soglia, 1, 0.1) * 0.475);
            accendi();
            cadi(t, dt);
        },
        smonta() { clearTimeout(poi); }
    };
}
