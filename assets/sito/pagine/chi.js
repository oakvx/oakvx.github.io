/* Chi sono: i blocchi che si incastrano, la papera che passa dai sei capitoli, le regole che vengono a galla al posto
   delle scuse, il sasso che rimbalza, i loghi che galleggiano. */
import { mix, molle, tra } from '../conti.js';
import { VELO_TELEFONO } from '../scene.js';
import { comune } from './caso.js';

/** quanta linea resta da disegnare: tutta quando p è 0, niente quando è 1 */
export const tratto = (p, lunga) => lunga * (1 - tra(p, 0, 1));

/** posto e raggio di ogni logo in un riquadro largo W e alto H: cerchi che si spingono finché non si coprono più.
    boe: [{ r, cx?, cy? }]. scelti: gli indici che si radunano al centro e crescono, mentre gli altri si fanno da parte */
export function disponi(boe, W, H, scelti = null) {
    const n = boe.length, stretto = W < 700, cresce = stretto ? 1.12 : 1.3, k = scelti?.length;
    const m = boe.map((b, i) => {
        const su = !scelti || scelti.includes(i), giro = Math.sqrt((i + 0.5) / n);
        return {
            su, r: b.r * (scelti ? su ? cresce : 0.74 : 1),
            x: b.cx ?? (0.5 + Math.cos(i * 2.4) * 0.5 * giro) * W, y: b.cy ?? (0.5 + Math.sin(i * 2.4) * 0.46 * giro) * H
        };
    });
    scelti?.forEach((quale, i) => {
        m[quale].x = W / 2 + (i - (k - 1) / 2) * (stretto ? W / 3.4 : Math.min(190, W * 0.72 / k));
        m[quale].y = H / 2 + (i % 2 ? 1 : -1) * (k > 3 || stretto ? H * 0.13 : 0);
    });
    for (let g = 0; g < 420; g++) {
        for (const b of m) {
            if (!scelti) { b.x += (W / 2 - b.x) * 0.0006; b.y += (H / 2 - b.y) * 0.0022; }
            else if (b.su) { b.x += (W / 2 - b.x) * 0.012; b.y += (H / 2 - b.y) * 0.02; }
            else {
                const x = (b.x - W / 2) / (W * 0.42), y = (b.y - H / 2) / (H * 0.46), d = Math.hypot(x, y) || 0.1;
                if (d < 1) { b.x += x / d * 3; b.y += y / d * 3; }
            }
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
            const a = m[i], b = m[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
            const troppo = (a.r + b.r) * (scelti ? 1.02 : 1.1) + (scelti && a.su && b.su ? 38 : 0) - d;
            if (troppo <= 0) continue;
            // chi è scelto quasi non si sposta: sono gli altri a fare posto
            const q = troppo * 0.5 / d, ka = scelti && a.su && !b.su ? 0.1 : 1, kb = scelti && b.su && !a.su ? 0.1 : 1;
            a.x -= dx * q * ka; a.y -= dy * q * ka; b.x += dx * q * kb; b.y += dy * q * kb;
        }
        for (const b of m) {
            b.x = tra(b.x, b.r, W - b.r);
            b.y = tra(b.y, b.r, H - b.r - (scelti && b.su ? 26 : 0));   // sotto ai scelti c'è scritto il nome
        }
    }
    return m.map(({ x, y, r }) => ({ x, y, r }));
}

/* per ogni blocco: da dove arriva (in larghezze e altezze dello schermo) e di quanto è storto */
const SPARSI = { evento: [0.02, -0.34, -9], impara: [0.5, -0.5, 7], sempre: [0.26, -0.1, -5], capisci: [0.44, -0.02, 11], sistema: [-0.02, 0.3, -13], guarda: [0.5, 0.22, 6] };
const STORTI = [-9, 6, -5, 8, 0, -7, 10, 5, -6, 7, -8];
const px = n => n.toFixed(1);

/** una curva che passa per i punti: riempie il <path> e dice a che lunghezza sta ogni punto */
function curva(path, punti, passo) {
    let d = `M${punti[0].join(' ')}`;
    const lunghi = [0];
    path.setAttribute('d', d);
    for (let i = 1; i < punti.length; i++) {
        d += passo(punti[i - 1], punti[i], i);
        path.setAttribute('d', d);
        lunghi.push(path.getTotalLength());
    }
    return lunghi;
}
/** dove stanno i segnaposto <i> dentro il loro riquadro */
const segnaposto = radice => {
    const R = radice.getBoundingClientRect();
    return [...radice.querySelectorAll('li > i')].map(e => { const r = e.getBoundingClientRect(); return [r.left - R.left, r.top - R.top]; });
};

export function monta(radice, sito) {
    const { acqua, dice } = sito, c = comune(radice, sito, { velo: sito.telefono() ? VELO_TELEFONO : 0 }), { q, qq } = c;
    let punta = null;
    const muove = e => { punta = e.pointerType === 'touch' ? null : [e.clientX, e.clientY]; };
    addEventListener('pointermove', muove, { passive: true });

    /* ---------------------------------------------------------------- i blocchi */
    const programma = q('[data-programma]'), blocchi = qq('[data-blocco]'), giri = q('[data-giro]'), bandiera = q('[data-bandiera]'), battuta = q('[data-dice-bandiera]');
    let gira = false, partito = 0, arrivati = 0;
    bandiera.addEventListener('click', () => {
        gira = !gira; partito = 0;
        bandiera.setAttribute('aria-pressed', gira);
        battuta.textContent = dice(gira ? 'chi.gira' : 'chi.pausa');
        if (!c.calmo) acqua.sotto(bandiera, 0.7, 0.09);
    });
    function incastra(t) {
        if (!c.vicino(programma) && arrivati === 1) return;
        // prima di incastrarsi stanno sparsi, ma dentro la loro sezione: più su coprirebbero i testi dell'apertura
        const cima = programma.closest('section').getBoundingClientRect().top - programma.getBoundingClientRect().top;
        const em = parseFloat(getComputedStyle(programma).fontSize), W = innerWidth, stretto = W < 761;
        const u = arrivati = c.calmo ? 1 : tra((c.H * 1.12 - programma.getBoundingClientRect().top) / (c.H * 0.82), 0, 1);
        if (gira && !partito) partito = t;
        programma.style.transform = c.calmo ? '' : `translateY(${px(Math.sin(t * 0.8) * 5 * molle(u))}px)`;   // una volta incastrati galleggiano insieme
        const passo = gira && !c.calmo ? Math.floor((t - partito) / 0.62) : -1;
        blocchi.forEach((b, i) => {
            const [x, y, storto] = SPARSI[b.dataset.blocco], e = molle(tra(u * 1.7 - i * 0.13, 0, 1)), manca = 1 - e;
            if (c.calmo) { b.style.transform = ''; return; }
            const r = b.getBoundingClientRect(), [su, giro] = acqua.spinta(r.left + r.width / 2, r.top + r.height / 2);
            const tocca = passo >= 0 && i > 2 && passo % 3 === i - 3;
            if (tocca && b._passo !== passo) { b._passo = passo; acqua.sotto(b, 0.3, 0.04, 0.8, 0.6); }
            const dx = x * manca * W * (stretto ? 0.34 : 0.8) + (tocca ? em * 0.5 : 0);
            const dy = Math.max(y * c.H * (stretto ? 0.6 : 1), cima - b.offsetTop) * manca + Math.sin(t * 0.9 + i * 1.7) * 13 * manca - su * (0.12 + manca * 0.3);
            b.style.transform = `translate(${px(dx)}px,${px(dy)}px) rotate(${(storto * manca + Math.sin(t * 0.7 + i) * manca * 2.5 + giro * manca * 0.5).toFixed(2)}deg)`;
            if (e > 0.97 && b._su === false) acqua.sotto(b, 0.4, 0.05);
            b._su = e > 0.97;
        });
        const scritta = passo < 0 ? dice('chi.ricomincia') : dice('chi.giro', { n: Math.floor(passo / 3) + 1 });
        if (giri.textContent !== scritta) giri.textContent = scritta;
    }

    /* ---------------------------------------------------------------- la rotta dalla Sicilia alla Motor Valley */
    const rotta = q('[data-rotta]'), linea = q('[data-rotta-linea]');
    let lunga = 0;
    function disegna() {
        if (!lunga && !(lunga = linea.getTotalLength())) return;
        linea.style.strokeDasharray = lunga;
        linea.style.strokeDashoffset = px(tratto(c.entrato(rotta, 0.86, 0.2), lunga));
    }

    /* ---------------------------------------------------------------- la papera */
    const fiume = q('[data-fiume]'), capitoli = qq('[data-capitolo]'), via = q('[data-via]'), scia = q('[data-scia]'), papera = q('[data-papera]');
    // ogni capitolo ha il suo segnaposto; quello della grafica ne ha due, per girarle attorno senza coprirne il titolo
    const tappa = [...fiume.querySelectorAll('li > i')].map((e, i, tutti) => e.parentElement !== tutti[i + 1]?.parentElement).flatMap((ultimo, i) => ultimo ? [i] : []);
    let misura = '', tappe = null, qui = 0, disegnata = -1, ultimaScia = 0;
    function naviga(t, dt) {
        const mis = `${fiume.clientWidth} ${fiume.clientHeight} ${c.calmo}`;
        if (mis === misura && !c.vicino(fiume) && !c.calmo) return;
        const stretto = fiume.clientWidth < 700;
        if (mis !== misura) {
            if (!fiume.clientWidth) return;
            misura = mis;
            const P = segnaposto(fiume), Q = i => P[tra(i, 0, P.length - 1)], m = stretto ? 0.1 : 0.19;
            P.unshift(stretto ? [P[0][0], P[0][1] - 90] : [P[0][0] - 60, P[0][1] - 210]);
            tappe = curva(via, P, (da, a, i) => `C${px(da[0] + (a[0] - Q(i - 2)[0]) * m)} ${px(da[1] + (a[1] - Q(i - 2)[1]) * m)} ${px(a[0] - (Q(i + 1)[0] - da[0]) * m)} ${px(a[1] - (Q(i + 1)[1] - da[1]) * m)} ${px(a[0])} ${px(a[1])}`).slice(1).filter((_, i) => tappa.includes(i));
            qui = Math.min(qui, tappe[5]); disegnata = -1;
        }
        const r = fiume.getBoundingClientRect(), fine = tappe[5];
        const meta = c.calmo ? fine : tra((c.H * 0.6 - r.top) / (r.height * 0.86), 0, 1) * fine;
        qui = c.calmo ? meta : mix(qui, meta, 1 - Math.exp(-dt * 4));
        const a = l => via.getPointAtLength(tra(l, 0, fine)), p = a(qui), poi = a(qui + 8), prima = a(qui - 8), o = c.calmo ? 0 : t;
        const verso = Math.atan2(poi.y - prima.y, poi.x - prima.x) * 57.3;
        papera.style.transform = `translate(${px(p.x + Math.sin(o * 1.3) * 3)}px,${px(p.y + Math.sin(o * 1.7) * 3)}px) rotate(${px(verso + 90 + Math.sin(o * 1.1) * 6)}deg)`;
        if (Math.abs(qui - disegnata) > 0.5) { disegnata = qui; scia.innerHTML = solco(a, stretto); }
        if (!c.calmo && Math.abs(qui - ultimaScia) > 90) { ultimaScia = qui; acqua.sotto(papera, 0.3, 0.05); }
        capitoli.forEach((l, i) => {
            const su = qui >= tappe[i] - 60;
            if (l._su === su) return;
            if (su && l._su === false && !c.calmo) acqua.sotto(papera, 0.7, 0.1);
            l._su = su;
            l.classList.toggle('su', su);
        });
    }
    // la scia: due baffi che si allargano e sbiadiscono dietro alla papera
    function solco(a, stretto) {
        const coda = Math.min(qui, stretto ? 150 : 270), g = stretto ? 0.5 : 1, passi = 24, sinistra = [], destra = [];
        for (let i = 0; i <= passi; i++) {
            const s = coda * i / passi, p = a(qui - s), z = a(qui - s - 4), y = a(qui - s + 4), l = Math.hypot(y.x - z.x, y.y - z.y) || 1, w = (26 + s * 0.17) * g;
            const nx = (y.y - z.y) / l * w, ny = (y.x - z.x) / l * w;
            sinistra.push(`${px(p.x - nx)} ${px(p.y + ny)}`); destra.push(`${px(p.x + nx)} ${px(p.y - ny)}`);
        }
        let d = `<path d="M${sinistra.join('L')}L${[...destra].reverse().join('L')}Z" fill="#F3F0E8" fill-opacity=".09" stroke="none"/>`;
        if (coda > 20) for (let i = 0; i < 6; i++) for (const lato of [sinistra, destra]) d += `<path d="M${lato.slice(i * 4, i * 4 + 5).join('L')}" stroke-width="${px((5 - i * 0.55) * g)}" stroke-opacity="${(0.72 - i * 0.115).toFixed(2)}"/>`;
        return d;
    }

    /* ---------------------------------------------------------------- le regole */
    const regole = qq('[data-regola]').map(l => ({ l, scusa: l.querySelector('.c-scusa'), riga: l.querySelector('s'), titolo: l.querySelector('h3'), prova: l.querySelector('.c-prova') }));
    function emergono() {
        for (const o of regole) {
            const { l, scusa, riga, titolo, prova } = o;
            if (!c.calmo && !c.vicino(l) && o.u !== undefined) continue;
            const u = c.entrato(l, 0.82, 0.34), prima = o.u;
            if (u === prima) continue;
            o.u = u;
            if (u >= 1) {
                for (const e of [scusa, titolo, prova]) e.style.transform = e.style.opacity = e.style.filter = '';
                riga.style.setProperty('--s', 1);
            } else {
                // la scusa sta grande al posto della regola, poi si fa piccola e la barra la cancella
                const a = molle(tra(u / 0.62, 0, 1)), b = molle(tra((u - 0.3) / 0.7, 0, 1));
                const k = mix(Math.min(innerWidth < 761 ? 1.18 : 2.5, (l.clientWidth - scusa.offsetLeft) / Math.max(1, scusa.offsetWidth)), 1, a);
                scusa.style.transform = `translateY(${px((1 - a) * titolo.offsetHeight * 0.55)}px) scale(${k.toFixed(3)}) rotate(${((1 - a) * -2).toFixed(2)}deg)`;
                riga.style.setProperty('--s', tra((u - 0.12) / 0.4, 0, 1).toFixed(3));
                titolo.style.transform = `translateY(${px((1 - b) * 70)}px) scale(${mix(0.93, 1, b).toFixed(3)})`;
                titolo.style.opacity = tra((u - 0.34) / 0.34, 0, 1).toFixed(2);
                titolo.style.filter = `blur(${px((1 - b) * 12)}px)`;
                prova.style.opacity = tra((u - 0.62) / 0.3, 0, 1).toFixed(2);
            }
            if (!c.calmo && prima < 0.55 && u >= 0.55) acqua.sotto(titolo, 0.8, 0.08, 0.2, 0.6);
        }
    }

    /* ---------------------------------------------------------------- il sasso */
    const stagno = q('[data-sasso]'), arco = q('[data-arco]'), anelli = q('[data-anelli]'), sasso = q('[data-ciottolo]'), passi = qq('[data-passo]');
    let salti = null, lontano = [], volo = null, colpi = 0, misuraS = '', visto = null;
    const lancia = () => { volo = c.calmo ? 4 : 0; colpi = 0; };
    q('[data-lancia]').addEventListener('click', lancia);
    function rimbalza(dt) {
        const mis = `${stagno.clientWidth} ${stagno.clientHeight}`, stretto = stagno.clientWidth < 700;
        if (!stagno.clientWidth) return;
        if (mis !== misuraS) {
            misuraS = mis; visto = null;
            const P = segnaposto(stagno);
            P.unshift(stretto ? [P[0][0] + 150, P[0][1] - 120] : [P[0][0] - 170, P[0][1] - 190]);
            lontano = stretto ? [1.1, 1, 0.85, 0.72, 0.6] : [1.5, 1.25, 0.95, 0.72, 0.54];
            salti = curva(arco, P, ([a, b], [x, y], i) => i === 1 ? `Q${px(mix(a, x, 0.75))} ${px(mix(b, y, stretto ? 0.1 : 0.15))} ${px(x)} ${px(y)}`
                : stretto ? `Q${px(x + 86 - i * 10)} ${px(mix(b, y, 0.5))} ${px(x)} ${px(y)}` : `Q${px(mix(a, x, 0.52))} ${px(Math.min(b, y) - 330 + i * 58)} ${px(x)} ${px(y)}`);
            anelli.innerHTML = P.slice(1).map(([x, y], i) => [1.5, 0.95, 0.45].map((k, j) => {
                const l = lontano[i + 1], giro = `cx="${px(x)}" rx="${px(78 * k * l)}" ry="${px(27 * k * l)}"`;
                return `<g stroke-opacity="${[0.32, 0.6, 0.9][j]}"><ellipse ${giro} cy="${px(y + 3 * l)}" stroke="#06201C" stroke-opacity=".45" stroke-width="${px(5 * l)}"/><ellipse ${giro} cy="${px(y)}" stroke-width="${px(3.4 * l)}"/></g>`;
            }).join('')).join('');
        }
        if (c.calmo) volo = 4;
        else if (volo === null) { if (stagno.getBoundingClientRect().top < c.H * 0.55) lancia(); }
        else if (volo < 4) volo = Math.min(4, volo + dt * [1.7, 1.25, 1.4, 1.6][Math.min(3, Math.floor(volo))]);
        const v = volo ?? 0;
        if (visto === v && (v >= 4 || volo === null)) return;
        visto = v;
        const n = Math.min(3, Math.floor(v)), f = v >= 4 ? 1 : v - n, p = arco.getPointAtLength(mix(salti[n], salti[n + 1], f));
        sasso.style.transform = `translate(${px(p.x)}px,${px(p.y)}px) rotate(${v >= 4 ? -4 : px((f - 0.5) * 40)}deg) scale(${mix(lontano[n], lontano[n + 1], f).toFixed(3)})`;
        sasso.style.opacity = volo === null ? 0 : 1;
        passi.forEach((l, i) => {
            const su = v >= i + 1;
            for (let k = 0; k < 3; k++) anelli.children[i * 3 + k].style.opacity = su ? 1 : 0;
            if (su && colpi <= i) { colpi = i + 1; if (!c.calmo) acqua.sotto(l.querySelector('i'), 0.9 - i * 0.14, 0.12 - i * 0.02); }
        });
    }

    /* ---------------------------------------------------------------- i loghi */
    const zattera = q('[data-loghi]'), loghi = [...zattera.children], voce = q('[data-voce]'), progetti = qq('[data-progetto]');
    const nomi = loghi.map(l => l.dataset.attrezzo), pesi = loghi.map(l => 1 + l.dataset.quanti * 0.2);
    let boe = null, misuraZ = '', scelti = null, muovi = false;
    zattera.classList.add('pronta');
    function raduna() {
        disponi(boe, zattera.clientWidth, zattera.clientHeight, scelti).forEach((m, i) => Object.assign(boe[i], { mx: m.x, my: m.y, ms: m.r / boe[i].r }));
        loghi.forEach((l, i) => { l.classList.toggle('dentro', !!scelti?.includes(i)); l.classList.toggle('lontano', !!scelti && !scelti.includes(i)); });
        muovi = true;
    }
    for (const b of progetti) b.addEventListener('click', () => {
        for (const x of progetti) x.setAttribute('aria-pressed', x === b);
        const usa = b.dataset.progetto.split(' ').filter(Boolean);
        scelti = usa.length ? usa.map(n => nomi.indexOf(n)) : null;
        voce.textContent = scelti ? `${b.textContent}: ${scelti.map(i => loghi[i].querySelector('b').textContent).join(', ')}.` : dice('chi.voce');
        if (boe) raduna();
        if (!c.calmo) acqua.sotto(zattera, 1, 0.12);
    });
    loghi.forEach((l, i) => l.firstElementChild.addEventListener('click', () => {
        voce.textContent = `${l.querySelector('b').textContent}: ${l.querySelector('span').textContent}.`;
        if (boe && !c.calmo) { boe[i].vy += 90; acqua.sotto(l, 0.5, 0.08); }
    }));
    function galleggia(t, dt) {
        const W = zattera.clientWidth, H = zattera.clientHeight, mis = `${W} ${H}`;
        if (!W || !muovi && mis === misuraZ && !c.vicino(zattera)) return;
        if (mis !== misuraZ) {
            misuraZ = mis;
            const k = Math.sqrt(W * H * 0.66 / pesi.reduce((s, p) => s + Math.PI * p * p, 0));
            boe = pesi.map((p, i) => ({ r: p * k, vx: 0, vy: 0, va: 0, a: 0, s: 1, storto: STORTI[i % STORTI.length] }));
            disponi(boe, W, H).forEach((m, i) => Object.assign(boe[i], { cx: m.x, cy: m.y, x: m.x, y: m.y }));
            loghi.forEach((l, i) => { l.style.width = l.style.height = px(boe[i].r * 2) + 'px'; });
            raduna();
        }
        muovi = false;
        const R = zattera.getBoundingClientRect(), P = punta && !c.calmo && !scelti ? [punta[0] - R.left, punta[1] - R.top] : null, o = c.calmo ? 0 : t;
        boe.forEach((b, i) => {
            if (c.calmo) Object.assign(b, { x: b.mx, y: b.my, s: b.ms, a: 0, vx: 0, vy: 0, va: 0 });
            else {
                const [su, giro] = acqua.spinta(b.x + R.left, b.y + R.top);
                b.vx += (b.mx - b.x) * 9 * dt; b.vy += ((b.my - b.y) * 9 - su * 5) * dt; b.va += (giro * 3 - b.a * 6) * dt;
                if (P) {   // il cursore li scosta, ma quello sotto il cursore resta fermo: si deve poter cliccare
                    const dx = b.x - P[0], dy = b.y - P[1], d = Math.hypot(dx, dy);
                    if (d > b.r * 0.95 && d < b.r * 1.9) { const f = (1.95 - d / b.r) / 0.95 * 420 * dt; b.vx += dx / d * f; b.vy += dy / d * f; b.va += dx / d * f * 0.05; }
                }
                const freno = Math.exp(-dt * 2.6);
                b.vx *= freno; b.vy *= freno; b.va *= freno;
                b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.s = mix(b.s, b.ms, 1 - Math.exp(-dt * 5));
                if (Math.hypot(b.vx, b.vy) > 150 && t - (b.t || 0) > 0.28) { b.t = t; acqua.goccia(b.x + R.left, b.y + R.top, b.r / 210, 0.035); }
            }
            loghi[i].style.transform = `translate(${px(b.x - b.r + Math.sin(o * 0.7 + i * 1.9) * 3)}px,${px(b.y - b.r + Math.sin(o * 0.9 + i * 1.3) * 4)}px) rotate(${(b.storto * (scelti ? 0.4 : 1) + b.a + Math.sin(o * 0.6 + i) * 2.2).toFixed(2)}deg) scale(${b.s.toFixed(3)})`;
        });
    }

    return {
        scena: c.scena,
        fotogramma(t, dt, H, calmo) {
            c.fotogramma(H, calmo);
            incastra(t); disegna(); naviga(t, dt); emergono(); rimbalza(dt); galleggia(t, dt);
        },
        smonta() { removeEventListener('pointermove', muove); }
    };
}
