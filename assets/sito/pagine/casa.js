/* La Home: la parola galleggia, scorrendo ci si passa dentro, poi quattro rive con quattro demo. */
import { tra } from '../conti.js';
import { FORO } from '../lettera-o.js';
import { metaCasa, riva } from '../scene.js';
import { nomi, zattere } from '../mosse.js';
import { monta as pacchi } from '../prove/pacchi.js';
import { monta as prenota } from '../prove/prenota.js';
import { monta as piano } from '../prove/piano.js';
import { monta as testo } from '../prove/testo.js';

const PROVE = { pacchi, prenota, piano, testo };
/* la parola è disegnata in un riquadro largo 4095 unità che comincia a (30, -735); il centro della «o» è a (405, -264) */
const RIQUADRO = 4095, OX = 405, OY = -264;

/** quanto è grande la parola e di quanto è spostata quando si è a p (0 in cima, 1 dentro la «o»).
    larga: pixel del disegno; ox, oy: dove sta il centro della «o» sullo schermo. copre: quanto si vede la sezione dopo */
export function zoomParola(p, { W, H, larga, ox, oy }) {
    const u = larga / RIQUADRO;
    const S = Math.max(W / 2 / FORO[0], H / 2 / FORO[1]) * 1.32 / u;
    const s = Math.exp(Math.log(S) * Math.pow(p, 1.35)), k = (1 - 1 / s) / (1 - 1 / S);
    // quando la lettera, inchiostro compreso, copre tutto lo schermo
    const tutto = Math.max(W / 2 / 391, H / 2 / 276) * 1.12 / u;
    const soglia = Math.pow(Math.log(Math.max(1.01, tutto)) / Math.log(S), 1 / 1.35);
    return { s, dx: (W / 2 - ox) * k / u, dy: (H / 2 - oy) * k / u, copre: tra((p - soglia) / 0.1, 0, 1) };
}

export function monta(radice, sito) {
    const { acqua } = sito;
    const svg = radice.querySelector('[data-parolona]'), palco = radice.querySelector('[data-palco]'), zoom = svg.querySelector('[data-zoom]');
    const lavori = radice.querySelector('#lavori'), escono = [...radice.querySelectorAll('[data-esce]')], tappe = [...radice.querySelectorAll('[data-tappa]')];
    const muoviNomi = nomi(radice, sito), muoviZattere = zattere(radice, sito);
    const prove = [...radice.querySelectorAll('[data-prova]')].map(e => PROVE[e.dataset.prova](e, sito));
    const lettere = [...svg.querySelectorAll('[data-galleggia]')].map(g => { const b = g.getBBox(); return { g, x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    let rive = null, riveFino = 0, fatto = null;

    /* l'aeroplanino parte quando si invia, senza fermare il modulo; poi ne arriva un altro */
    const aereo = radice.querySelector('[data-aereo]');
    aereo.closest('form').addEventListener('submit', () => { if (!sito.calmo()) aereo.classList.add('aereo--parte'); });
    aereo.addEventListener('animationend', () => aereo.classList.remove('aereo--parte'));

    function parola(t, y, H, calmo) {
        const alto = palco.offsetHeight, p = calmo ? 0 : tra(y / (alto * 1.14), 0, 1);
        if (p === 1 && fatto === 1) return;
        const o = tra(1 - p * 3.6, 0, 1);
        for (const e of escono) { if (e._o !== o) { e._o = o; e.style.opacity = o; e.style.pointerEvents = o < 0.4 ? 'none' : ''; } }
        palco.style.visibility = p >= 1 ? 'hidden' : '';
        const r = svg.getBoundingClientRect(), u = r.width / RIQUADRO, calma = calmo ? 0 : tra(1 - p * 2.5, 0, 1);
        if (!u) return;
        lettere.forEach((l, i) => {
            if (!calma) { if (!l.ferma) { l.ferma = true; l.g.removeAttribute('transform'); } return; }
            l.ferma = false;
            const [su, gira] = acqua.spinta(r.left + (l.x - 30) * u, r.top + (l.y + 735) * u);
            l.g.setAttribute('transform', `translate(0 ${((Math.sin(t * 1.1 + i * 0.9) * 7 - su) * calma / u).toFixed(1)}) rotate(${((Math.sin(t * 0.8 + i * 1.4) * 1.3 + gira) * calma).toFixed(2)} ${l.x.toFixed(0)} ${l.y.toFixed(0)})`);
        });
        if (p === fatto && !calmo) return;
        fatto = p;
        if (!p) { zoom.removeAttribute('transform'); lavori.style.opacity = calmo ? '' : 0; return; }
        const z = zoomParola(p, { W: innerWidth, H, larga: r.width, ox: r.left + (OX - 30) * u, oy: r.top + (735 + OY) * u });
        lavori.style.opacity = z.copre.toFixed(3);
        zoom.setAttribute('transform', `translate(${(OX + z.dx).toFixed(1)} ${(OY + z.dy).toFixed(1)}) scale(${z.s.toFixed(4)}) translate(${-OX} ${-OY})`);
    }
    function percorso(H, calmo) {
        for (const l of tappe) {
            const r = l.getBoundingClientRect(), su = calmo || r.top < H * 0.72;
            if (l._su === su) continue;
            const prima = l._su;
            l._su = su;
            l.classList.toggle('tappa--giu', !su);
            // ogni tappa che si accende butta due briciole: i koi arrivano
            if (su && prima === false && !calmo) acqua.briciola(innerWidth > 900 ? r.left - innerWidth * 0.07 : r.left + 20, r.top + 10, 9);
        }
    }
    return {
        scena(y, H) {
            if (!rive || performance.now() > riveFino) {
                riveFino = performance.now() + 1000;
                rive = [...radice.querySelectorAll('[data-riva]')].map(e => riva({ nome: e.dataset.riva, su: e.offsetTop, alto: e.offsetHeight }, H));
            }
            return metaCasa(y, H, rive, { adesso: acqua.adesso, meteoVero: acqua.meteoVero, telefono: sito.telefono() });
        },
        get vivo() { return prove.some(p => p.vivo); },
        fotogramma(t, dt, H, calmo) {
            parola(t, sito.y(), H, calmo);
            muoviNomi(H, calmo);
            muoviZattere(t, H, calmo);
            percorso(H, calmo);
            for (const p of prove) p.fotogramma?.(t, dt, H, calmo);
        },
        smonta() { prove.forEach(p => p.smonta()); }
    };
}
