/* Parte su ogni pagina che vive sul laghetto: accende l'acqua, monta la pagina e a ogni fotogramma
   chiede a lei che scena vuole. Un ciclo solo per tutto. */
import { creaAcqua } from './acqua.js';
import { creaDice } from './parole.js';

const MODULI = {
    casa: () => import('./pagine/casa.js'), yag: () => import('./pagine/yag.js'), synk: () => import('./pagine/synk.js'),
    piko: () => import('./pagine/piko.js'), brat: () => import('./pagine/brat.js')
};

const root = document.documentElement, lingua = root.lang === 'en' ? 'en' : 'it', dice = creaDice(lingua);
const ridotto = matchMedia('(prefers-reduced-motion: reduce)'), piccolo = matchMedia('(max-width: 820px), (pointer: coarse)');
const calmo = () => root.classList.contains('calm'), telefono = () => piccolo.matches;
const strato = document.querySelector('[data-acqua-strato]');
const acqua = creaAcqua({ strato, tela: strato.querySelector('canvas'), velo: strato.querySelector('.acqua__velo'), orologio: document.querySelector('.orologio'), calmo, telefono });
const sito = { acqua, lingua, dice, calmo, telefono };

let montata = null, daFare = 2;
const sveglia = () => { daFare = 2; };

async function monta(radice) {
    const carica = MODULI[radice.dataset.modulo];
    montata = carica ? (await carica()).monta(radice, sito) : {};
    etichette();
    sveglia();
}

/* ---- «Ferma le animazioni»: ricordato, vale anche nel Magazzino */
function etichette() {
    for (const b of document.querySelectorAll('[data-ferma]')) {
        const ferme = root.classList.contains('paused');
        b.setAttribute('aria-pressed', ferme);
        b.textContent = dice(ferme ? 'riavvia' : 'ferma');
    }
}
function movimento(ferme) {
    root.classList.toggle('paused', ferme);
    root.classList.toggle('calm', ferme || ridotto.matches);
    acqua.accendi();
    etichette();
    sveglia();
    dispatchEvent(new CustomEvent('nero:movimento', { detail: { paused: calmo() } }));
}
ridotto.addEventListener('change', () => movimento(root.classList.contains('paused')));

document.addEventListener('click', e => {
    if (e.target.closest?.('[data-ferma]')) {
        const ferme = !root.classList.contains('paused');
        try { localStorage.setItem('motion', ferme ? 'paused' : 'on'); } catch {}
        return movimento(ferme);
    }
    const altra = e.target.closest?.('[data-lingua]');
    if (altra) try { localStorage.setItem('lang', altra.dataset.lingua); } catch {}
    // chi non ha un programma di posta si ritrova almeno l'indirizzo negli appunti
    const copia = e.target.closest?.('[data-copia]');
    if (copia) navigator.clipboard?.writeText(copia.dataset.copia).then(() => {
        const s = copia.querySelector('[data-copia-testo]') || copia, prima = s.textContent;
        if (prima === dice('copiata')) return;
        s.textContent = dice('copiata');
        setTimeout(() => { s.textContent = prima; }, 2600);
    }).catch(() => {});
});
for (const ev of ['scroll', 'resize', 'click', 'input', 'sito:sveglia']) addEventListener(ev, sveglia, { passive: true });

/* alla prima visita, se l'acqua tarda, si dice cosa sta succedendo */
function avvisa() {
    let gia = null;
    try { gia = localStorage.getItem('oakvx-lago-visto'); } catch {}
    if (gia) return;
    setTimeout(() => {
        if (acqua.viva || root.classList.contains('foto')) return;
        const p = document.createElement('p');
        p.className = 'avviso-lago'; p.setAttribute('role', 'status'); p.textContent = dice('arriva');
        document.body.append(p);
    }, 1200);
}

let prima = 0, y0 = scrollY;
function giro(ms) {
    requestAnimationFrame(giro);
    if (document.hidden || !montata) return;
    const t = ms / 1000, dt = Math.min(0.05, t - prima), H = innerHeight, y = scrollY, fermo = calmo();
    prima = t;
    // da fermi si ridisegna solo quando chi guarda fa qualcosa
    if (fermo && !montata.vivo && daFare-- <= 0) { daFare = 0; return; }
    if (y !== y0) { acqua.scorri(y - y0); y0 = y; }
    if (montata.scena && !root.classList.contains('foto')) acqua.segui(montata.scena(y, H), dt, false);
    montata.fotogramma?.(t, dt, H, fermo);
}

monta(document.getElementById('pagina')).then(() => requestAnimationFrame(giro));
acqua.accendi();
avvisa();
