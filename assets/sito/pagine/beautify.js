/* Beautify: due saloni che si scambiano, la giornata a corsie, le forbici che la tagliano ogni mezz'ora. */
import { liscia, mix, tra } from '../conti.js';
import { comune } from './caso.js';

/* gli orari del salone e il passo, come in booking_slots.php */
export const FINESTRE = [[540, 750], [840, 1140]], PASSO = 30, APRE = 540, CHIUDE = 1140;

/** quanti appuntamenti si accavallano con quello che comincia a «da» e dura «durata» */
export const accavallati = (presi, da, durata) => presi.filter(p => p.da < da + durata && da < p.da + p.durata).length;

/** ogni orario della giornata, e perché si può o non si può: 'libero' | 'pieno' | 'corto' (finirebbe oltre la chiusura) */
export function giornata(presi, persone, durata) {
    const via = [];
    for (const [da, a] of FINESTRE) for (let t = da; t < a; t += PASSO)
        via.push({ da: t, stato: t + durata > a ? 'corto' : accavallati(presi, t, durata) >= persone ? 'pieno' : 'libero' });
    return via;
}

/** la prima corsia dove in quel momento non c'è nessuno, o -1 */
export function corsiaLibera(presi, persone, da, durata) {
    for (let c = 0; c < persone; c++) if (!accavallati(presi.filter(p => p.corsia === c), da, durata)) return c;
    return -1;
}

/* gli altri clienti della giornata, di esempio: la terza persona quando non lavora si porta via i suoi */
export const ESEMPI = [
    { corsia: 0, da: 540, durata: 60, cosa: 'taglio' }, { corsia: 0, da: 630, durata: 90, cosa: 'colore' }, { corsia: 0, da: 900, durata: 60, cosa: 'piega' }, { corsia: 0, da: 1020, durata: 90, cosa: 'colore' },
    { corsia: 1, da: 600, durata: 60, cosa: 'piega' }, { corsia: 1, da: 840, durata: 90, cosa: 'colore' }, { corsia: 1, da: 960, durata: 30, cosa: 'taglio' },
    { corsia: 2, da: 540, durata: 90, cosa: 'colore' }, { corsia: 2, da: 840, durata: 60, cosa: 'taglio' }, { corsia: 2, da: 960, durata: 60, cosa: 'piega' }
];
const ora = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const TINTE = { taglio: '#F7A1C2', piega: '#F3F0E8', colore: '#C9B8FF', tuo: '#FFC531' };

/** a che punto sono le forbici: u da 0 a 1 lungo tutto il nastro → dove (in tagli), quanto sono aperte, quanti pezzi già staccati */
export function forbici(u, tagli) {
    const p = tra(u, 0, 1) * tagli, i = Math.min(tagli - 1, Math.floor(p)), f = p - i;
    const dove = Math.min(tagli, i + liscia(tra(f / 0.55, 0, 1)));
    const chiuse = f < 0.55 ? 0 : 1 - Math.abs((f - 0.55) / 0.45 * 2 - 1);
    return { dove, apre: 1 - liscia(chiuse), staccati: p >= tagli ? tagli : i + (f > 0.775 ? 1 : 0) };
}

export function monta(radice, sito) {
    const { acqua, dice } = sito, c = comune(radice, sito), { q, qq } = c;

    /* i saloni: quello davanti è attivo */
    const saloni = q('[data-saloni]'), fogli = qq('[data-salone]').map((el, i) => ({ el, k: i ? 0 : 1 }));
    let davanti = 0;
    q('[data-cambia]').addEventListener('click', () => {
        davanti = 1 - davanti;
        saloni.dataset.davanti = davanti;
        fogli[davanti].el.querySelector('img').loading = 'eager';
        acqua.sotto(fogli[davanti].el, 0.9, 0.09, 0.5, 0.8);
    });
    function scambia(t, dt) {
        if (!c.vicino(saloni)) return;
        fogli.forEach((f, i) => {
            const meta = i === davanti ? 1 : 0;
            f.k = c.calmo ? meta : f.k + (meta - f.k) * (1 - Math.exp(-dt * 5));
            if (Math.abs(meta - f.k) < 0.001) f.k = meta;
            const e = f.k, arco = Math.sin(e * Math.PI) * (meta ? 1 : -1), r = saloni.getBoundingClientRect();
            const [su, gira] = c.calmo ? [0, 0] : acqua.spinta(r.left + r.width * (0.7 - e * 0.35), r.top + r.height * 0.5);
            const o = c.calmo ? 0 : Math.sin(t * 0.8 + i * 2.4);
            f.el.style.zIndex = e > 0.5 ? 2 : 1;
            f.el.style.transform = `translate(${mix(33, 0, e) + arco * 13}%, ${mix(-13, 9, e)}%) translateY(${(o * 5 - su * 0.3).toFixed(1)}px) rotate(${(mix(3, -1.4, e) + arco * 3 + o * 0.35 + gira * 0.1).toFixed(2)}deg) scale(${mix(0.86, 1, e).toFixed(3)})`;
            f.el.style.filter = e > 0.995 ? '' : `brightness(${mix(0.62, 1, e).toFixed(2)})`;
        });
    }

    /* la giornata */
    const corsie = q('[data-corsie]'), orari = q('[data-orari]'), esito = q('[data-esito]');
    let persone = 2, durata = 60;
    const miei = [];
    const inVasca = () => [...ESEMPI, ...miei].filter(p => p.corsia < persone);
    const righe = Array.from({ length: 3 }, () => { const r = document.createElement('div'); r.className = 'u-corsia'; corsie.append(r); return r; });
    const tasti = giornata([], 1, PASSO).map(({ da }) => {
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.da = da; b.textContent = ora(da);
        b.style.setProperty('--x', (da - APRE) / (CHIUDE - APRE));
        orari.append(b);
        return b;
    });
    function disegna() {
        const presi = inVasca();
        righe.forEach((r, i) => {
            r.classList.toggle('u-corsia--vuota', i >= persone);
            r.replaceChildren(...presi.filter(p => p.corsia === i).map(p => {
                const el = document.createElement('i');
                el.style.cssText = `--da:${(p.da - APRE) / (CHIUDE - APRE)};--lungo:${p.durata / (CHIUDE - APRE)};background:${TINTE[p.cosa]}`;
                const s = document.createElement('span'); s.textContent = dice('beautify.' + p.cosa); el.append(s);
                if (p.nuovo) { el.className = 'u-nuovo'; p.nuovo = false; }
                return el;
            }));
        });
        const giorno = giornata(presi, persone, durata);
        giorno.forEach(({ da, stato }, i) => {
            const b = tasti[i], mio = miei.some(p => p.da === da && p.corsia < persone);
            b.dataset.stato = mio ? 'tuo' : stato;
            b.setAttribute('aria-pressed', mio);
            b.setAttribute('aria-label', `${ora(da)}, ${dice('beautify.' + (mio ? 'tuo' : stato))}`);
        });
        return giorno.filter(g => g.stato === 'libero').length;
    }
    const conta = () => { const n = disegna(); esito.textContent = dice(n === 0 ? 'beautify.nessuno' : n === 1 ? 'beautify.uno' : 'beautify.liberi', { n, durata }); };
    orari.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        const da = +b.dataset.da, stato = b.dataset.stato, presi = inVasca();
        if (stato === 'tuo') {
            miei.splice(miei.findIndex(p => p.da === da && p.corsia < persone), 1);
            return conta();
        }
        if (stato === 'corto') { esito.textContent = dice('beautify.nonsta', { ora: ora(da), durata }); return; }
        const corsia = corsiaLibera(presi, persone, da, durata);
        if (stato === 'pieno' || corsia < 0) { esito.textContent = dice(persone === 1 ? 'beautify.solo' : 'beautify.pieni', { ora: ora(da), persone }); return; }
        miei.push({ corsia, da, durata, cosa: 'tuo', nuovo: true });
        disegna();
        esito.textContent = dice('beautify.preso', { ora: ora(da), corsia: corsia + 1 });
        acqua.sotto(b, 0.5, 0.07);
        const nuovo = righe[corsia].querySelector('.u-nuovo');
        if (nuovo) acqua.sotto(nuovo, 0.6, 0.08);
    });
    const scelte = (nome, metti) => {
        const tutti = qq(`[data-${nome}]`);
        tutti.forEach(b => b.addEventListener('click', () => {
            metti(+b.dataset[nome]);
            tutti.forEach(x => x.setAttribute('aria-pressed', x === b));
            conta();
        }));
    };
    scelte('persone', n => { persone = n; });
    scelte('durata', n => { durata = n; });
    conta();

    /* le forbici: passano sul nastro della giornata e lo tagliano ogni mezz'ora */
    const taglio = q('[data-taglio]'), nastro = q('[data-nastro]'), pezzi = [...nastro.children], paio = q('[data-forbici]'), lame = [...paio.querySelectorAll('[data-lama]')];
    function tagliano(t) {
        if (!c.vicino(taglio)) return;
        const u = c.entrato(taglio, 0.86, 0.16), s = forbici(u, pezzi.length), W = nastro.offsetWidth;
        paio.style.transform = `translate(${(W * s.dove / pezzi.length).toFixed(1)}px, 0) rotate(-90deg)`;
        lame.forEach(l => l.setAttribute('transform', `rotate(${(+l.dataset.lama * (2 + s.apre * 17)).toFixed(1)})`));
        pezzi.forEach((p, i) => {
            const via = i < s.staccati, k = p._k = c.calmo ? 0 : tra((p._k || 0) + (via ? 0.045 : -0.09), 0, 1);
            if (!k && p._fermo) return;
            p._fermo = !k;
            if (via && !p._goccia && !c.calmo) { p._goccia = true; acqua.sotto(p, 0.3, 0.05, 1); }
            if (!via) p._goccia = false;
            const e = liscia(k), verso = i % 2 ? 1 : -1;
            p.style.transform = k ? `translate(${(e * (i % 3 - 1) * 4).toFixed(1)}px, ${(e * (18 + i * 7 % 23) + Math.sin(t * 1.1 + i) * 4 * e).toFixed(1)}px) rotate(${(e * verso * (3 + i * 5 % 7) + Math.sin(t * 0.8 + i * 2) * e).toFixed(2)}deg)` : '';
        });
    }

    return {
        scena: c.scena,
        fotogramma(t, dt, H, calmo) { c.fotogramma(H, calmo); scambia(t, dt); tagliano(t); }
    };
}
