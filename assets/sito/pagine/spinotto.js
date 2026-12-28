/* Spinotto Felice: la luce che si spegne (e il laghetto con lei), i timbri sulle cose finte, il giro della pagina, il cartello. */
import { liscia, molle, tra } from '../conti.js';
import { comune } from './caso.js';

const MEZZA = 720;   // dodici ore: ogni scatto dell'interruttore porta il laghetto dall'altra parte della giornata

/** quale tappa del giro si sta guardando: l'ultima già passata, o -1 */
export const tappaA = (p, tappe) => tappe.reduce((k, t, i) => p >= t - 0.012 ? i : k, -1);

export function monta(radice, sito) {
    const { acqua, dice } = sito, c = comune(radice, sito), { q, qq } = c;

    /* l'interruttore: scuro il sito, notte sul laghetto, serranda su e fari accesi */
    const luce = q('[data-luce]'), leva = q('[data-interruttore]'), leggenda = q('[data-interruttore-testo]'), notte = q('.n-notte');
    const garage = q('[data-garage]'), tela = q('[data-garage-tela]');
    let scatti = 0, spenta = false, auto = null, chiesta = false, viva = true;
    async function apriGarage() {
        if (chiesta) return auto?.sveglia();
        chiesta = true;
        try {
            const { avviaGarage } = await import('../garage.js');
            if (viva) auto = avviaGarage(garage, tela, { acceso: () => spenta });
        } catch (e) { console.warn('garage: resta il disegno', e); }
    }
    leva.addEventListener('click', () => {
        spenta = !spenta; scatti++;
        notte.loading = 'eager';
        leva.setAttribute('aria-checked', !spenta);
        leggenda.textContent = dice(spenta ? 'spinotto.accendi' : 'spinotto.spegni');
        for (const el of [luce, garage]) el.classList.toggle('spenta', spenta);
        acqua.sotto(leva, 0.6, 0.08);
        apriGarage();
    });
    const torcia = e => {
        const r = luce.getBoundingClientRect();
        luce.style.setProperty('--tx', (e.clientX - r.left).toFixed(0) + 'px');
        luce.style.setProperty('--ty', (e.clientY - r.top).toFixed(0) + 'px');
    };
    luce.addEventListener('pointermove', torcia);
    luce.addEventListener('pointerleave', () => { luce.style.removeProperty('--tx'); luce.style.removeProperty('--ty'); });

    /* i timbri: cadono uno alla volta */
    const finti = [...q('[data-finti]').children].map(li => ({ li, timbro: li.querySelector('b') }));
    function timbrano() {
        for (const f of finti) {
            const r = f.li.getBoundingClientRect(), u = c.calmo ? 1 : tra((c.H * 0.8 - r.top) / (c.H * 0.13), 0, 1);
            if (f.u === u) continue;
            if (u === 1 && f.u !== undefined && !c.calmo) acqua.sotto(f.timbro, 0.7, 0.1);
            f.u = u;
            const e = molle(u);
            f.timbro.style.opacity = tra(u * 3, 0, 1).toFixed(2);
            f.timbro.style.scale = u >= 1 ? '' : (2.6 - e * 1.6).toFixed(3);
        }
    }

    /* il giro: la pagina intera scorre nella finestra mentre si scorre questa, o si va dritti a una tappa */
    const finestra = q('[data-finestra]'), lunga = finestra.querySelector('img'), tappe = [...q('[data-tappe]').querySelectorAll('button')], dove = tappe.map(b => +b.dataset.y);
    let p = 0, scelta = null, accesa = -2;
    tappe.forEach((b, i) => b.addEventListener('click', () => { lunga.loading = 'eager'; scelta = { y: dove[i], da: sito.y() }; }));
    function gira(dt) {
        if (!c.vicino(finestra) || !lunga.offsetHeight) return;
        const r = finestra.getBoundingClientRect(), corsa = lunga.offsetHeight - finestra.clientHeight;
        if (scelta && Math.abs(sito.y() - scelta.da) > 160) scelta = null;
        const meta = scelta ? scelta.y * lunga.offsetHeight / corsa : tra((c.H * 0.62 - r.top) / (c.H * 0.62 + r.height * 0.55), 0, 1);
        p = c.calmo ? (scelta ? meta : 0) : p + (tra(meta, 0, 1) - p) * (1 - Math.exp(-dt * 7));
        lunga.style.transform = `translateY(${(-p * corsa).toFixed(1)}px)`;
        const qui = tappaA(p * corsa / lunga.offsetHeight, dove);
        if (qui !== accesa) { accesa = qui; tappe.forEach((b, i) => i === qui ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }
    }

    /* il cartello appeso al chiodo: chi lo tocca lo fa dondolare, e girare */
    const cartello = q('[data-cartello]'), scritta = q('[data-cartello-testo]');
    let ang = 0, vel = 0, giro = 1;
    cartello.addEventListener('click', () => {
        const girato = cartello.getAttribute('aria-pressed') !== 'true';
        cartello.setAttribute('aria-pressed', girato);
        scritta.textContent = dice(girato ? 'spinotto.mai' : 'spinotto.torno');
        vel += girato ? 2.6 : -2.6; giro = c.calmo ? 1 : 0;
    });
    function dondola(t, dt) {
        if (!c.vicino(cartello)) return;
        if (c.calmo) { ang = vel = 0; cartello.style.transform = ''; return; }
        const r = cartello.getBoundingClientRect(), [, spinge] = acqua.spinta(r.left + r.width / 2, r.top + r.height / 2);
        vel += (-ang * 26 - vel * 1.1 + spinge * 0.4) * dt; ang += vel * dt;
        giro = Math.min(1, giro + dt * 2.2);
        cartello.style.transform = `perspective(900px) rotate(${(ang * 9 + Math.sin(t * 1.1) * 0.7).toFixed(2)}deg) rotateY(${((1 - liscia(giro)) * 90).toFixed(1)}deg)`;
    }

    return {
        scena(y, H) {
            const s = c.scena(y, H);
            return { ...s, m: s.m + scatti * MEZZA, velo: s.velo + (spenta ? 0.02 : 0), tinta: spenta ? [3, 12, 16] : s.tinta };
        },
        fotogramma(t, dt, H, calmo) { c.fotogramma(H, calmo); timbrano(); gira(dt); dondola(t, dt); },
        smonta() { viva = false; auto?.distruggi(); }
    };
}
