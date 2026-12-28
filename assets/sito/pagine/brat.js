/* Brat Animator: il testo che si accende a tempo, le parole buttate in acqua, i film, gli errori da chiudere. */
import { mix, tra } from '../conti.js';
import { comune } from './caso.js';

/** quali parole stanno in acqua. cime: dove comincia ogni riga sullo schermo; buttate e tenute le decide chi guarda */
export function caduti(cime, H, { buttate = new Set(), tenute = new Set() } = {}) {
    return cime.map((y, i) => !tenute.has(i) && (buttate.has(i) || y < H * (0.44 - i * 0.04)));
}
/* dove finisce ogni parola rispetto alla sua riga: di lato, e quanto sopra il fondo */
const LARGO = { x: [-360, 130, -330], y: [-26, 30, 62], alto: 170 }, STRETTO = { x: [-60, 90, -90], y: [-13, 15, 31], alto: 74 };

export function monta(radice, sito) {
    const { acqua, dice } = sito, c = comune(radice, sito), { q, qq } = c;

    const canzone = q('[data-testo]'), righe = [...canzone.children].map(l => ({ l, testo: l.querySelector('strong') }));
    function canta() {
        if (!c.vicino(canzone)) return;
        for (const r of righe) {
            const u = c.calmo ? 1 : tra((c.H * 0.86 - r.l.getBoundingClientRect().top) / (c.H * 0.34), 0, 1);
            if (r.u === u) continue;
            r.u = u;
            r.testo.style.setProperty('--q', (u * 108 - 4).toFixed(1) + '%');
        }
    }

    /* «Niente framework»: e infatti cade */
    const togli = q('[data-togli]'), buttate = new Set(), tenute = new Set(), attese = [];
    const parole = () => togli.querySelectorAll('[data-cade]');
    togli.addEventListener('click', e => {
        const b = e.target.closest('[data-cade]');
        if (!b) return;
        const i = [...parole()].indexOf(b);
        if (!buttate.delete(i)) return void buttate.add(i);
        // ripescata: resta su un momento, poi ricade
        tenute.add(i);
        attese.push(setTimeout(() => { tenute.delete(i); buttate.add(i); dispatchEvent(new Event('sito:sveglia')); }, 1500));
    });
    function cadono(t, dt) {
        if (!c.vicino(togli)) return;
        const T = togli.getBoundingClientRect(), d = T.width < 700 ? STRETTO : LARGO, tutte = [...parole()];
        const cime = tutte.map(b => b.parentElement.getBoundingClientRect().top);
        caduti(cime, c.calmo ? Infinity : c.H, { buttate, tenute }).forEach((giu, i) => {
            const b = tutte[i];
            if (giu) buttate.add(i);
            const k = b._k = c.calmo ? +giu : giu ? Math.min(1, (b._k || 0) + dt * 1.15) : Math.max(0, (b._k || 0) - dt * 2.4), e = k * k;
            if (!k && b._fermo) return;
            b._fermo = !k;
            const o = c.calmo ? 0 : Math.sin(t * 0.9 + i * 2) * 6 * e, y = T.bottom - cime[i] - d.alto + d.y[i];
            b.style.transform = k ? `translate(${(d.x[i] * k).toFixed(1)}px,${(y * e + o).toFixed(1)}px) rotate(${(b.dataset.cade * k + o * 0.15).toFixed(2)}deg) scale(${mix(1, 0.72, k).toFixed(3)})` : '';
            b.style.opacity = mix(1, 0.42, e).toFixed(2);
            b.classList.toggle('giu', e > 0.6);
            if (k > 0.82 && !b._tonfo) { b._tonfo = true; acqua.sotto(b, 0.8, 0.1); }
            if (k < 0.3) b._tonfo = false;
        });
    }

    /* i film: quello nuovo si apre dal suo tasto */
    const schermo = q('[data-film]'), fotogrammi = [...schermo.querySelectorAll('img')], tasti = [...q('[data-tipi]').querySelectorAll('button')];
    let film = 0;
    const metti = prima => fotogrammi.forEach((f, i) => { f.style.zIndex = i === film ? 3 : i === prima ? 2 : 1; f.setAttribute('aria-hidden', i !== film); });
    metti(0);
    tasti.forEach((b, i) => b.addEventListener('click', () => {
        if (i === film) return;
        const prima = film, f = fotogrammi[i];
        film = i;
        f.loading = 'eager';
        metti(prima);
        tasti.forEach((x, k) => x.setAttribute('aria-pressed', k === i));
        if (c.calmo) return;
        const r = schermo.getBoundingClientRect(), da = b.getBoundingClientRect();
        const apri = () => f.animate([{ clipPath: `ellipse(0px 0px at ${da.left + da.width / 2 - r.left}px 100%)` }, { clipPath: `ellipse(${r.width * 1.25}px ${r.height * 1.5}px at 50% 60%)` }], { duration: 850, easing: 'cubic-bezier(.3,.1,.2,1)' });
        apri();
        acqua.goccia(da.left + da.width / 2, da.top, 0.6, 0.08);
    }));

    /* gli errori si chiudono uno alla volta, e il fuoco passa al prossimo */
    const errori = q('[data-errori]'), finestre = [...errori.querySelectorAll('.b-finestra')], riapri = q('[data-riapri]'), diceErrori = q('[data-dice-errori]');
    const aperte = () => finestre.filter(f => !f.classList.contains('b-finestra--via'));
    function conta() {
        riapri.hidden = aperte().length === finestre.length;
        diceErrori.textContent = dice(aperte().length ? 'brat.errori' : 'brat.nessuno');
    }
    errori.addEventListener('click', e => {
        const f = e.target.closest('.b-finestra');
        if (e.target === riapri) {
            finestre.forEach(x => x.classList.remove('b-finestra--via'));
            finestre[0].querySelector('button').focus({ preventScroll: true });
            conta();
        } else if (f && e.target.closest('button')) {
            acqua.sotto(e.target, 0.5, 0.07);
            f.classList.add('b-finestra--via');
            conta();
            (aperte()[0]?.querySelector('button') || riapri).focus({ preventScroll: true });
        }
    });

    return {
        scena: c.scena,
        fotogramma(t, dt, H, calmo) {
            c.fotogramma(H, calmo);
            canta(); cadono(t, dt);
        },
        smonta() { attese.forEach(clearTimeout); }
    };
}
