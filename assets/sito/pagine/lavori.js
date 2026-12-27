/* L'archivio: passando su un progetto il laghetto prende la sua ora e la sua schermata segue il puntatore. */
import { tra } from '../conti.js';
import { APERTURE, apertura, piuVicina, SCENE } from '../scene.js';

const MARGINE = 16, SMORZA = 9, STORTO = 12, SCOSTA = 28, INDUGIO = 240;

/** dove sta l'anteprima col puntatore in x, y: accanto, dall'altra parte se non ci sta, mai fuori dallo schermo */
export function posto(x, y, w, h, vw, vh) {
    let sx = x + SCOSTA;
    if (sx + w > vw - MARGINE) sx = x - SCOSTA - w;
    return [tra(sx, MARGINE, Math.max(MARGINE, vw - MARGINE - w)), tra(y - h / 2, MARGINE, Math.max(MARGINE, vh - MARGINE - h))];
}
/** l'acqua di un progetto: la sua ora, vicina a quella che c'è, e il suo tempo */
export function acquaDi(id, m) {
    const s = APERTURE[id] || SCENE[id];
    return { m: piuVicina(s.m, m), v: [s.v[0] * 0.8, s.v[1] * 0.8, 0.62], velo: 0.42, tinta: s.tinta, meteo: s.meteo };
}

export function monta(radice, sito) {
    const { acqua } = sito, righe = [...radice.querySelectorAll('[data-casi] a[data-porta]')];
    const inizio = apertura('lavori', { adesso: acqua.adesso, telefono: sito.telefono() });
    const conMouse = matchMedia('(hover: hover) and (pointer: fine)');
    let attiva = null, base = inizio, scelta = null, attesa = 0;
    function scegli(id) {
        clearTimeout(attesa);
        attesa = setTimeout(() => {
            if (scelta === id) return;
            scelta = id;
            const m = acqua.qui?.m ?? inizio.m;
            base = id ? { ...acquaDi(id, m), velo: 0.42 + (sito.telefono() ? 0.08 : 0) } : { ...inizio, m: piuVicina(inizio.m, m) };
        }, INDUGIO);
    }

    /* l'anteprima: un foglio che insegue il puntatore e si piega con lui */
    const foglio = document.createElement('div'), foto = document.createElement('img');
    foglio.className = 'l-anteprima foglio'; foglio.setAttribute('aria-hidden', 'true');
    foto.alt = ''; foto.decoding = 'async'; foglio.append(foto); radice.append(foglio);
    let px = 0, py = 0, x = 0, y = 0, k = 0, gira = 0, scorsa = sito.y();
    radice.addEventListener('pointermove', e => {
        px = e.clientX; py = e.clientY;
        if (e.pointerType !== 'mouse') return;
        const a = e.target.closest('a[data-anteprima]');
        if (a !== attiva) {
            attiva = a;
            if (a) { if (foto.getAttribute('src') !== a.dataset.anteprima) foto.src = a.dataset.anteprima; if (!k) [x, y] = posto(px, py, foglio.offsetWidth, foglio.offsetHeight, innerWidth, innerHeight); }
        }
    });
    radice.addEventListener('pointerleave', () => { attiva = null; });
    const elenco = radice.querySelector('[data-casi]');
    elenco.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { const a = e.target.closest('a[data-porta]'); if (a) { scegli(a.dataset.porta); if (a !== toccata) { toccata = a; acqua.sotto(a.querySelector('b'), 0.5, 0.05, 0.2); } } } });
    elenco.addEventListener('pointerleave', () => { toccata = null; scegli(null); });
    elenco.addEventListener('focusin', e => { const a = e.target.closest('a[data-porta]'); if (a) scegli(a.dataset.porta); });
    let toccata = null, inMezzo = null;

    return {
        scena(yy) {
            const giu = tra(yy / Math.max(1, radice.scrollHeight - innerHeight), 0, 1);
            return { nome: 'lavori', passa: false, ...base, v: [base.v[0], tra(base.v[1] + giu * 0.3, -1, 1), base.v[2]] };
        },
        fotogramma(t, dt, H, calmo) {
            // col dito non si passa sopra a niente: comanda la riga a metà schermo
            if (!conMouse.matches) {
                const qui = righe.find(a => { const r = a.getBoundingClientRect(); return r.top < H * 0.5 && r.bottom > H * 0.5; }) || null;
                if (qui !== inMezzo) { inMezzo = qui; scegli(qui?.dataset.porta ?? null); }
            }
            const yy = sito.y();
            if (Math.abs(yy - scorsa) > 2) attiva = null;   // scorrendo il foglio se ne va, torna quando ci si muove
            scorsa = yy;
            const meta = attiva && conMouse.matches && foto.complete ? 1 : 0;
            if (!meta && !k) { if (foglio.style.visibility !== 'hidden') foglio.style.visibility = 'hidden'; return; }
            const s = calmo ? 1 : 1 - Math.exp(-dt * SMORZA);
            const [mx, my] = posto(px, py, foglio.offsetWidth, foglio.offsetHeight, innerWidth, innerHeight), dx = (mx - x) * s;
            x += dx; y += (my - y) * s; k += (meta - k) * s;
            gira += (tra(dx / Math.max(dt, 0.008) * 0.012, -STORTO, STORTO) - gira) * s;
            if (k < 0.01 && !meta) k = 0;
            foglio.style.visibility = k ? 'visible' : 'hidden';
            foglio.style.opacity = Math.min(1, k * 1.4).toFixed(2);
            foglio.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${calmo ? 0 : gira.toFixed(2)}deg) scale(${(0.7 + k * 0.3).toFixed(3)})`;
        },
        smonta() { clearTimeout(attesa); }
    };
}
