/* Piko: la leva che dà fiducia in blocco, la strada che si ferma ad aspettarti, prima e dopo il sì, il piano. */
import { mix, molle, tra } from '../conti.js';
import { comune } from './caso.js';

/** fin dove arriva la strada. lunghezze: dove sta ogni tappa sul tracciato. Senza un sì non si passa la terza */
export function fin(lunghezze, { si, entrato }) {
    return si ? lunghezze[4] : Math.min(lunghezze[2], entrato * lunghezze[2] * 1.05);
}

const QUANTI = 16;
const FRECCIA = '<svg viewBox="0 0 24 34"><path d="M1 1v26l6-6 5 12 5-2-5-12h9z" fill="#fff" stroke="#0B2226" stroke-width="2" stroke-linejoin="round"/></svg>';

export function monta(radice, sito) {
    const { acqua, dice } = sito, c = comune(radice, sito), { q, qq } = c;

    /* «Consenti tutto»: sedici cursori che cliccano dove vogliono */
    const campo = q('[data-topi]'), leva = q('[data-leva]'), vittima = q('[data-vittima]'), esitoLeva = q('[data-esito-leva]');
    let topi = [];
    leva.addEventListener('click', () => {
        const si = leva.getAttribute('aria-checked') !== 'true';
        leva.setAttribute('aria-checked', si);
        leva.querySelector('span').textContent = dice(si ? 'piko.fermatutto' : 'piko.consenti');
        esitoLeva.textContent = si ? dice('piko.sedici') : '';
        acqua.sotto(leva, 0.8, 0.1);
        campo.replaceChildren();
        topi = [];
        vittima.style.transform = '';
        if (!si) return;
        const W = campo.clientWidth, H = campo.clientHeight;
        for (let i = 0; i < QUANTI; i++) {
            campo.insertAdjacentHTML('beforeend', FRECCIA);
            topi.push({ e: campo.lastElementChild, x: W * 0.5, y: H * 0.42, a: W * (i * 0.618 % 1), b: H * (0.06 + 0.86 * ((i * 0.7549 + 0.2) % 1)), fra: i * 0.05 });
        }
    });
    function scorrazzano(t, dt) {
        if (!topi.length || !c.vicino(campo)) return;
        const metti = m => { m.e.style.transform = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)`; };
        if (c.calmo) { for (const m of topi) { m.x = m.a; m.y = m.b; metti(m); } return; }
        const r = campo.getBoundingClientRect(), k = 1 - Math.exp(-dt * 7);
        for (const m of topi) {
            m.x = mix(m.x, m.a, k); m.y = mix(m.y, m.b, k); m.fra -= dt;
            if (m.fra < 0) {
                m.fra = 0.35 + Math.random() * 0.8;
                acqua.goccia(r.left + m.x, r.top + m.y, 0.26, 0.045);
                m.e.firstElementChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(.7)' }, { transform: 'scale(1)' }], { duration: 170 });
                m.a = Math.random() * (r.width - 40); m.b = Math.random() * (r.height - 60);
            }
            metti(m);
        }
        vittima.style.transform = `translate(${(Math.sin(t * 13) * 9).toFixed(1)}px,${(Math.sin(t * 17) * 6).toFixed(1)}px) rotate(${(Math.sin(t * 7) * 2.4).toFixed(2)}deg)`;
    }

    /* la strada: cinque tappe, alla terza ci si ferma */
    const via = q('[data-via]'), tappe = qq('[data-passo-via]'), tutta = q('[data-via-tutta]'), fatta = q('[data-via-fatta]'), tasto = q('[data-dico-si]'), risposta = q('[data-dice-si]');
    let si = false, lunghezze = null, misura = '', fatto = 0, vista = -1;
    tasto.addEventListener('click', () => {
        si = !si;
        tasto.textContent = dice(si ? 'piko.ripensaci' : 'piko.dico');
        risposta.textContent = dice(si ? 'piko.grazie' : 'piko.aspetto');
        acqua.sotto(tasto, 0.5, 0.07);
    });
    function misuraVia() {
        const R = via.getBoundingClientRect(), stretta = R.width < 700, n = v => v.toFixed(1);
        const P = tappe.map(l => { const r = l.querySelector('i').getBoundingClientRect(); return [r.left - R.left + r.width / 2, r.top - R.top + r.height / 2]; });
        let d = `M${n(P[0][0])} ${n(P[0][1])}`;
        lunghezze = [0];
        for (let i = 1; i < P.length; i++) {
            const [a, b] = P[i - 1], [x, y] = P[i];
            d += stretta ? `C${n(a - 26)} ${n(mix(b, y, 0.35))} ${n(x + 26)} ${n(mix(b, y, 0.65))} ${n(x)} ${n(y)}` : `C${n(mix(a, x, 0.5))} ${n(b)} ${n(mix(a, x, 0.5))} ${n(y)} ${n(x)} ${n(y)}`;
            tutta.setAttribute('d', d);
            lunghezze.push(tutta.getTotalLength());
        }
        fatta.setAttribute('d', d);
        vista = -1;
    }
    function cammina(dt) {
        if (!c.vicino(via)) return;
        const m = `${via.clientWidth} ${via.clientHeight}`;
        if (m !== misura) { misura = m; misuraVia(); }
        const meta = fin(lunghezze, { si, entrato: c.entrato(via, 0.8, 0.15) });
        fatto = c.calmo ? meta : fatto + tra(meta - fatto, -dt * 900, dt * (si ? 620 : 900));
        if (fatto === vista) return;
        vista = fatto;
        fatta.setAttribute('stroke-dasharray', `${fatto.toFixed(1)} ${(lunghezze[4] + 60).toFixed(1)}`);
        fatta.style.visibility = fatto < 2 ? 'hidden' : 'visible';
        tappe.forEach((l, i) => {
            const qui = fatto >= lunghezze[i] - 3;
            if (l._qui === qui) return;
            if (qui && l._qui === false) acqua.sotto(l.querySelector('i'), 0.45, 0.07);
            l._qui = qui;
            l.classList.toggle('fatto', qui);
            l.classList.toggle('dopo', !qui);
        });
    }

    /* prima e dopo il sì */
    const confronto = q('[data-confronto]'), sopra = q('[data-dopo]'), riga = q('[data-taglio]'), cursore = confronto.querySelector('input');
    let preso = false, tagliato = null;
    function taglia(v) {
        if (v === tagliato) return;
        tagliato = v;
        sopra.style.clipPath = `inset(0 0 0 ${v.toFixed(2)}%)`;
        riga.style.left = v.toFixed(2) + '%';
        if (!preso) cursore.value = v;
    }
    cursore.addEventListener('input', () => { preso = true; taglia(+cursore.value); });

    /* il piano di quello che manca: approvarlo non basta */
    const approva = q('[data-approva]'), esitoPiano = q('[data-esito-piano]');
    let volte = 0;
    approva.addEventListener('click', () => {
        volte = Math.min(3, volte + 1);
        esitoPiano.textContent = dice('piko.piano' + volte);
        acqua.sotto(approva, 0.5, 0.07);
    });

    return {
        scena: c.scena,
        fotogramma(t, dt, H, calmo) {
            c.fotogramma(H, calmo);
            scorrazzano(t, dt); cammina(dt);
            if (!preso && c.vicino(confronto)) taglia(calmo ? 52 : mix(92, 52, molle(c.entrato(confronto, 0.8, 0.15))));
        },
        smonta() {}
    };
}
