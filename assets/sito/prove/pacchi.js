/* YAG in Home: entrano tre protocolli (tre forme), esce sempre lo stesso (cerchi). Spento il modello B,
   le sue richieste tornano indietro e quelle di A continuano. */
const FORME = ['polygon(50% 0, 100% 100%, 0 100%, 50% 0)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', 'circle(50%)'];
const QUANTI = 8, ENTRA = [14, 50, 86];

/** q: 0 parte dal protocollo «da», .5 è dentro yag, 1 è arrivato al modello «a» (0 A, 1 B) */
export const nuovo = (i, n) => ({ q: i / n, da: i % 3, a: i % 2, cambia: i % 3 > 0, torna: false });

/** un passo avanti: il pacco di dopo, con «arrivato», «urto» (B spento) e «dentro» (passa da yag) se è successo */
export function avanza(p, dt, spento) {
    const d = { ...p, arrivato: false, urto: false, dentro: false };
    if (spento && p.a === 1 && p.q > 0.5 && !p.torna) { d.torna = d.urto = true; }
    d.q = p.q + dt * 0.24 * (d.torna ? -1.5 : 1);
    d.dentro = !d.torna && p.q < 0.48 && d.q >= 0.48;
    if (d.q >= 1 || d.q < 0) {
        d.arrivato = d.q >= 1;
        Object.assign(d, { q: 0, da: (p.da + 1) % 3, a: p.cambia ? 1 - p.a : p.a, torna: false });
    }
    return d;
}

const curva = (a, b, q) => {
    const u = 1 - q, k = [u * u * u, 3 * u * u * q, 3 * u * q * q, q * q * q];
    return [k[0] * a[0] + k[1] * a[2] + k[2] * b[2] + k[3] * b[0], (k[0] + k[1]) * a[1] + (k[2] + k[3]) * b[1]];
};
const posto = p => p.q < 0.5 ? curva([4, ENTRA[p.da], 28], [50, 50, 34], p.q * 2) : curva([50, 50, 66], [96, p.a ? 76 : 24, 72], (p.q - 0.5) * 2);

export function monta(el, { acqua, dice }) {
    const campo = el.querySelector('[data-pacchi]'), nodo = el.querySelector('[data-battito]'), tasto = el.querySelector('[data-spegni]'), stato = el.querySelector('[data-stato]');
    let pacchi = Array.from({ length: QUANTI }, (_, i) => nuovo(i, QUANTI)), spento = false, battito = 0;
    const punti = pacchi.map(() => { const i = document.createElement('i'); i.setAttribute('aria-hidden', 'true'); nodo.before(i); return i; });
    const premi = () => {
        spento = !spento;
        campo.toggleAttribute('data-spento', spento);
        tasto.setAttribute('aria-pressed', spento);
        tasto.textContent = dice(spento ? 'yag.riaccendi' : 'yag.spegni');
        stato.textContent = dice(spento ? 'yag.spento' : 'yag.va');
        disegna();
    };
    tasto.addEventListener('click', premi);
    function disegna() {
        const W = campo.clientWidth, A = campo.clientHeight;
        pacchi.forEach((p, i) => {
            const [x, y] = posto(p), s = punti[i].style;
            s.clipPath = FORME[p.q >= 0.5 ? 2 : p.da];
            s.background = p.torna ? 'var(--loto)' : 'var(--carta)';
            s.opacity = p.q > 0.01 && p.q < 0.985 && !(spento && p.a && p.q > 0.5 && !p.torna) ? 1 : 0;
            s.transform = `translate(${(x / 100 * W).toFixed(1)}px, ${(y / 100 * A).toFixed(1)}px)`;
        });
        nodo.style.transform = `translate(-50%, -50%) scale(${(1 + battito * 0.09).toFixed(3)})`;
    }
    return {
        fotogramma(t, dt, H, calmo) {
            const r = campo.getBoundingClientRect();
            if (r.top > H || r.bottom < 0) return;
            if (calmo) { battito = 0; return disegna(); }
            pacchi = pacchi.map(p => {
                const d = avanza(p, dt, spento);
                if (d.dentro || d.urto) { battito = 1; acqua.goccia(r.left + r.width / 2, r.top + r.height * (d.urto ? 0.5 : 0.62), d.urto ? 0.5 : 0.3, d.urto ? 0.07 : 0.035); }
                return d;
            });
            battito *= 0.88;
            disegna();
        },
        smonta() { tasto.removeEventListener('click', premi); punti.forEach(p => p.remove()); }
    };
}
