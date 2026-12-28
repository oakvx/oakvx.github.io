/* Com'era: le versioni vecchie su una tavola da disegno, da trascinare e ingrandire, e la torcia che scopre l'azzurro. */
import { tra } from '../conti.js';
import { piccola } from './piccola.js';

/* la torcia: il raggio è il 30% del lato corto, e premendo si allarga */
export const BASE = 0.3, VICINO = 1.4;
export const raggio = (premuto, base) => base * (premuto ? VICINO : 1);

/** dove può stare un foglio largo f in una finestra larga v: al centro se ci sta, se no non scappa mai del tutto */
export const limita = (x, f, v, margine = 60) => f < v ? (v - f) / 2 : tra(x, v - f - margine, margine);
/** la scala che fa stare w×h nella finestra; una tavola lunga si adatta in larghezza */
export const adattata = (w, h, vw, vh, aria = 48) => h / w > 2 ? Math.min(1, (vw - aria) / w) : Math.min((vw - aria) / w, (vh - aria) / h);

const TASTI = { arrowleft: [60, 0], arrowright: [-60, 0], arrowup: [0, 60], arrowdown: [0, -60] };

function tavola(box) {
    const q = s => box.querySelector(s), qq = s => [...box.querySelectorAll(s)];
    const vista = q('[data-tavola-vista]'), foglio = q('[data-tavola-foglio]'), tavole = [...foglio.querySelectorAll('img')], scelte = qq('[data-tavola-n]');
    const scala = q('[data-tavola-scala]');
    let n = 0, s = 1, x = 0, y = 0, presa = null;
    const dim = () => ['width', 'height'].map(k => +tavole[n].getAttribute(k));
    const disegna = () => {
        const [w, h] = dim();
        x = limita(x, w * s, vista.clientWidth); y = limita(y, h * s, vista.clientHeight);
        foglio.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
        scala.value = `${Math.round(s * 100)}%`;
    };
    const zoom = (k, cx = vista.clientWidth / 2, cy = vista.clientHeight / 2) => {
        const nuova = tra(s * k, 0.08, 3);
        x = cx - (cx - x) * (nuova / s); y = cy - (cy - y) * (nuova / s); s = nuova;
        disegna();
    };
    const adatta = () => { const [w, h] = dim(); s = adattata(w, h, vista.clientWidth, vista.clientHeight); x = 24; y = 24; disegna(); };
    const unoAUno = () => { s = 1; x = (vista.clientWidth - dim()[0]) / 2; y = 24; disegna(); };
    const scegli = i => {
        n = tra(i, 0, tavole.length - 1);
        tavole.forEach((t, j) => { t.hidden = j !== n; });
        scelte.forEach((b, j) => b.setAttribute('aria-pressed', j === n));
        const [w, h] = dim();
        q('[data-tavola-titolo]').textContent = scelte[n].textContent.trim();
        q('[data-tavola-misure]').textContent = `${w} × ${h} px`;
        q('[data-tavola-codice]').textContent = tavole[n].dataset.codice;
        q('[data-tavola-caratteri]').textContent = tavole[n].dataset.caratteri;
        adatta();
    };
    scelte.forEach((b, i) => b.addEventListener('click', () => scegli(i)));
    qq('[data-zoom]').forEach(b => b.addEventListener('click', () => ({ in: () => zoom(1.25), out: () => zoom(0.8), fit: adatta, 1: unoAUno })[b.dataset.zoom]()));
    vista.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        presa = { px: e.clientX, py: e.clientY, x, y };
        vista.setPointerCapture(e.pointerId); vista.classList.add('presa');
    });
    vista.addEventListener('pointermove', e => { if (presa) { x = presa.x + e.clientX - presa.px; y = presa.y + e.clientY - presa.py; disegna(); } });
    for (const ev of ['pointerup', 'pointercancel']) vista.addEventListener(ev, () => { presa = null; vista.classList.remove('presa'); });
    vista.addEventListener('wheel', e => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const r = vista.getBoundingClientRect();
            return zoom(Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top);
        }
        // la rotella sposta il foglio finché c'è strada; poi lascia scorrere la pagina
        const prima = y;
        x -= e.deltaX; y -= e.deltaY;
        disegna();
        if (Math.abs(y - prima) > 0.5 || e.deltaX) e.preventDefault();
    }, { passive: false });
    vista.addEventListener('keydown', e => {
        const k = e.key.toLowerCase();
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (+k >= 1 && +k <= tavole.length) scegli(+k - 1);
        else if (k === 'f') adatta();
        else if (k === '0') unoAUno();
        else if (k === '+' || k === '=') zoom(1.25);
        else if (k === '-') zoom(0.8);
        else if (TASTI[k]) { x += TASTI[k][0]; y += TASTI[k][1]; disegna(); }
        else return;
        e.preventDefault();
    });
    const ro = new ResizeObserver(adatta); ro.observe(vista);
    scegli(0);
    return () => ro.disconnect();
}

function torcia(el) {
    let x = null, y = 0, r = 0, meta = null, premuto = false, inizio = null;
    const punta = e => { const b = el.getBoundingClientRect(); meta = [e.clientX - b.left, e.clientY - b.top]; if (x === null) [x, y] = meta; };
    el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { inizio = [e.clientX, e.clientY]; return; } premuto = true; punta(e); });
    el.addEventListener('pointermove', e => {
        // col dito si muove solo se il gesto è di lato: su e giù è la pagina che scorre
        if (e.pointerType === 'touch' && !premuto) {
            if (!inizio || Math.abs(e.clientX - inizio[0]) < 8 || Math.abs(e.clientX - inizio[0]) < Math.abs(e.clientY - inizio[1])) return;
            premuto = true;
        }
        punta(e);
    });
    el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') meta = null; });
    for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, () => { premuto = false; inizio = null; });
    return (t, dt, calmo) => {
        if (calmo) { if (x !== null) { x = null; for (const p of ['--x', '--y', '--r']) el.style.removeProperty(p); } return; }
        const w = el.clientWidth, h = el.clientHeight;
        // se nessuno la tiene, la torcia gira da sola
        const [mx, my] = meta || [w * (0.5 + Math.sin(t * 0.5) * 0.28), h * (0.5 + Math.sin(t * 0.8) * 0.12)], k = 1 - Math.exp(-dt * (meta ? 14 : 3));
        if (x === null) { x = mx; y = my; }
        x += (mx - x) * k; y += (my - y) * k; r += (raggio(premuto, BASE * Math.min(w, h)) - r) * (1 - Math.exp(-dt * 10));
        el.style.setProperty('--x', `${x.toFixed(1)}px`); el.style.setProperty('--y', `${y.toFixed(1)}px`); el.style.setProperty('--r', `${r.toFixed(1)}px`);
    };
}

export function monta(radice, sito) {
    const { c, scena, fotogramma } = piccola(radice, sito), maschera = c.q('[data-maschera]');
    const smonta = tavola(c.q('[data-tavola]')), illumina = torcia(maschera);
    return {
        scena,
        fotogramma(t, dt, H, calmo) { fotogramma(t, dt, H, calmo); if (calmo || c.vicino(maschera)) illumina(t, dt, calmo); },
        smonta
    };
}
