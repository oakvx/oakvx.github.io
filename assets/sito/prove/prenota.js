/* Synk in Home: un pomeriggio, un'operatrice, un taglio da un'ora. Le sovrapposizioni le rifiuta il database. */
export const ORE = ['14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'];

/** si può prenotare alla mezz'ora i? presi: [{ i, nome }], ognuno lungo due mezz'ore */
export function esito(i, presi) {
    if (i > ORE.length - 2) return { ok: false, perche: 'chiuso' };
    const urta = presi.find(b => Math.abs(b.i - i) < 2);
    return urta ? { ok: false, perche: 'preso', chi: urta.nome } : { ok: true };
}

const CADE = [{ opacity: 0, transform: 'translateY(-210px) rotate(-5deg)' }];
const RIFIUTO = [...CADE, { opacity: 1, transform: 'translateY(-170px) rotate(-4deg)', offset: 0.15 }, { opacity: 1, transform: 'translateY(-60px) rotate(0deg)', offset: 0.38, easing: 'cubic-bezier(.1,.7,.3,1)' },
    { opacity: 1, transform: 'translate(30px,-150px) rotate(12deg)', offset: 0.66, easing: 'cubic-bezier(.6,0,.9,.4)' }, { opacity: 0, transform: 'translate(90px,120px) rotate(48deg)' }];
const POSA = [...CADE, { opacity: 1, transform: 'translateY(-170px) rotate(-4deg)', offset: 0.25 }, { opacity: 1, transform: 'translateY(0) rotate(0)', offset: 0.72, easing: 'ease-out' },
    { opacity: 1, transform: 'translateY(0) scale(1.05,.9)', offset: 0.84 }, { opacity: 1, transform: 'none' }];

export function monta(el, { acqua, dice, calmo }) {
    const nuovo = el.querySelector('[data-nuovo]'), blocchi = el.querySelector('[data-blocchi]'), scritta = el.querySelector('[data-esito]'), griglia = el.querySelector('.agenda__griglia');
    let presi = [{ i: 1, nome: dice('synk.taglio') }, { i: 5, nome: dice('synk.colore') }], daSolo = true, prossima = 0, giro = 0;
    const attese = new Set();
    const poi = (ms, f) => { const id = setTimeout(() => { attese.delete(id); f(); }, ms); attese.add(id); };
    scritta.setAttribute('aria-live', 'off');   // finché va da sola non interrompe chi ascolta la pagina

    const posa = b => { const d = document.createElement('div'); d.className = 'blocco'; d.style.left = b.i * 12.5 + '%'; const s = document.createElement('span'); s.textContent = b.nome; d.append(s); return b.el = d; };
    const togli = b => { b.el?.remove(); presi = presi.filter(x => x !== b); };
    const botto = (ms, i, f) => poi(ms, () => { acqua.sotto(el, 0.5, f, (i + 1) / 8, -0.06); acqua.sotto(el, 0.4, f * 0.7, (i + 1) / 8, 1.08); });

    function prova(i) {
        const e = esito(i, presi), fermo = calmo();
        nuovo.style.left = `${i * 12.5}%`;
        nuovo.getAnimations().forEach(a => a.cancel());
        if (!e.ok) {
            scritta.textContent = dice('synk.' + e.perche, { ora: ORE[i], chi: e.chi });
            if (!fermo) { botto(430, i, 0.08); nuovo.animate(RIFIUTO, { duration: 1200, easing: 'cubic-bezier(.6,0,.9,.5)' }); }
            return;
        }
        // il posto è preso subito, come farebbe il database: un secondo clic mentre il blocco cade trova occupato
        const b = { i, nome: dice('synk.tuo') };
        presi.push(b);
        const fine = () => { blocchi.append(posa(b)); scritta.textContent = dice('synk.ok', { ora: ORE[i] }); poi(6000, () => togli(b)); };
        if (fermo) return fine();
        botto(520, i, 0.05);
        nuovo.animate(POSA, { duration: 720, easing: 'cubic-bezier(.6,0,.9,.5)' });
        poi(720, fine);
    }
    const clic = e => {
        const c = e.target.closest('[data-ora]');
        if (!c) return;
        daSolo = false;
        scritta.removeAttribute('aria-live');
        prova(+c.dataset.ora);
    };
    griglia.addEventListener('click', clic);
    return {
        fotogramma(t, dt, H, fermo) {
            if (!daSolo || fermo || t < prossima) return;
            const r = el.getBoundingClientRect();
            if (r.top > H * 0.7 || r.bottom < H * 0.3) return;
            prossima = t + 3;
            prova([4, 0][giro++ % 2]);
        },
        smonta() { griglia.removeEventListener('click', clic); attese.forEach(clearTimeout); }
    };
}
