/* Fuori orario: le lucciole che accendono il titolo, le note a matita sotto la luce del cursore, il quadrante dei
   commit, le console che si spingono, il ventaglio dei giochi, il disco, i saluti, il contatore dei follower. */
import { mix, molle, tra } from '../conti.js';
import { avviaCommit } from '../commit.js';
import { sciogli } from '../mosse.js';
import { avviaProfili, fa } from '../profili.js';
import { VELO_TELEFONO } from '../scene.js';
import { avvia as avviaVentaglio } from '../ventaglio.js';
import { comune } from './caso.js';

/** il punto (x, y) dello schermo dentro rect, tenuto nei suoi bordi */
export const cerchio = (x, y, rect) => [tra(x - rect.left, 0, rect.width), tra(y - rect.top, 0, rect.height)];

const due = n => String(n).padStart(2, '0'), px = n => n.toFixed(1);
const OGNI = 120;   // secondi fra una domanda e l'altra a ListenBrainz

export function monta(radice, sito) {
    const { acqua, dice, lingua } = sito, c = comune(radice, sito, { velo: sito.telefono() ? VELO_TELEFONO : 0 }), { q, qq } = c;
    const mouse = matchMedia('(hover: hover)'), daSpegnere = [];
    let punta = null, smontata = false;
    const muove = e => { punta = e.pointerType === 'touch' ? null : [e.clientX, e.clientY]; };
    addEventListener('pointermove', muove, { passive: true });

    /* ---------------------------------------------------------------- l'ora di chi guarda */
    const orologio = q('[data-ora-qui]');
    let minuto = 0;
    function segnaOra(t) {
        if (t < minuto) return;
        minuto = t + 5;
        const d = new Date(), o = `${due(d.getHours())}:${due(d.getMinutes())}`;
        if (orologio.textContent !== o) orologio.textContent = o;
    }

    /* ---------------------------------------------------------------- le lucciole girano attorno al titolo e lo accendono */
    const cielo = q('[data-lucciole]'), titolo = q('[data-h1]'), lettere = sciogli(titolo).filter(l => l.textContent.trim());
    let sciame = [], posti = [], misura = '', ferme = false;
    function lucciole(t, dt) {
        const W = cielo.clientWidth, H = cielo.clientHeight, R = cielo.getBoundingClientRect(), mis = `${W} ${H}`;
        if (!W || R.bottom < 0) return;
        const x = cielo.getContext('2d');
        if (mis !== misura) {
            misura = mis; ferme = false; cielo.width = W; cielo.height = H;
            posti = lettere.map(e => { const r = e.getBoundingClientRect(); return [r.left - R.left + r.width / 2, r.top - R.top + r.height * 0.55]; });
            sciame = Array.from({ length: W < 761 ? 9 : 17 }, (_, i) => {
                const p = posti[i % posti.length], a = i * 2.4;
                return { x: p[0] + Math.cos(a) * W * 0.06 * (1 + i % 3), y: p[1] + Math.sin(a) * 70 * (1 + i % 4), vx: 0, vy: 0, f: i * 1.7, r: 22 + i * 7 % 5 * 7, meta: p, cambia: 0 };
            });
        }
        if (c.calmo && ferme) return;
        ferme = c.calmo;
        const qui = punta && punta[1] < R.bottom ? [punta[0] - R.left, punta[1] - R.top] : null;
        x.clearRect(0, 0, W, H);
        x.globalCompositeOperation = 'lighter';
        sciame.forEach((b, i) => {
            if (!c.calmo) {
                if (t > b.cambia) {
                    b.cambia = t + 2 + Math.random() * 4;
                    const p = posti[Math.floor(Math.random() * posti.length)];
                    b.meta = [p[0] + (Math.random() - 0.5) * W * 0.3, p[1] + (Math.random() - 0.35) * 420];
                }
                // una su tre viene a vedere chi sta passando
                const vai = qui && i % 3 === 0 ? [qui[0] + Math.cos(t * 1.4 + i) * 46, qui[1] + Math.sin(t * 1.7 + i) * 40] : b.meta, freno = Math.exp(-dt * 1.7);
                b.vx = (b.vx + ((vai[0] - b.x) * 0.9 + Math.cos(t * 0.9 + b.f) * 60) * dt) * freno;
                b.vy = (b.vy + ((vai[1] - b.y) * 0.9 + Math.sin(t * 1.1 + b.f) * 60) * dt) * freno;
                b.x += b.vx * dt; b.y += b.vy * dt;
            }
            b.l = c.calmo ? 0.8 : 0.28 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.5 + b.f * 2.1), 2);
            const g = x.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
            g.addColorStop(0, `rgba(255,248,196,${b.l})`); g.addColorStop(0.12, `rgba(255,214,90,${b.l * 0.8})`); g.addColorStop(0.4, `rgba(236,178,40,${b.l * 0.22})`); g.addColorStop(1, 'rgba(236,178,40,0)');
            x.fillStyle = g;
            x.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
        });
        const lato = Math.max(52, W * 0.048);
        posti.forEach((p, i) => {
            let k = 0;
            for (const b of sciame) { const d = Math.hypot(b.x - p[0], b.y - p[1]) / lato; if (d < 2) k += b.l * Math.exp(-d * d * 1.6); }
            const n = Math.round(tra(k, 0, 1) * 24), e = lettere[i];
            if (e._luce === n) return;
            e._luce = n; k = n / 24;
            e.style.color = `rgb(255 ${Math.round(mix(240, 214, k))} ${Math.round(mix(232, 92, k))})`;
            e.style.textShadow = k < 0.05 ? '' : `0 0 ${(8 + k * 40).toFixed(0)}px rgb(255 197 49 / ${(k * 0.75).toFixed(2)}), 0 0 3px rgb(4 14 18 / .5)`;
        });
    }

    /* ---------------------------------------------------------------- le note a matita: si leggono dove passa il cursore */
    const note = q('[data-lume]');
    function illumina() {
        const cerca = mouse.matches && !c.calmo;
        if (note._cerca !== cerca) { note._cerca = cerca; note.classList.toggle('f-note--buio', cerca); }
        if (!cerca || !note.offsetParent) return;
        const r = note.getBoundingClientRect(), dove = punta && r.bottom > 0 && punta[1] < r.bottom ? cerchio(...punta, r).map(px).join(' ') : '';
        if (dove === note._dove) return;
        note._dove = dove;
        const [x, y] = dove.split(' ');
        note.style.setProperty('--tx', dove ? x + 'px' : '-9999px');
        note.style.setProperty('--ty', dove ? y + 'px' : '-9999px');
    }

    /* ---------------------------------------------------------------- i commit: il quadrante delle ore, e il totale in diretta */
    const quadrante = q('[data-quadrante]'), raggi = qq('[data-raggio]'), grande = q('[data-ora-grande]'), sotto = q('[data-ora-sotto]'), fermo = [grande.textContent, sotto.textContent];
    let aperto;
    function apri() {
        if (!c.vicino(quadrante) && aperto !== undefined) return;
        const u = c.entrato(quadrante, 0.9, 0.2);
        if (u === aperto) return;
        aperto = u;
        raggi.forEach((r, h) => {
            const k = molle(tra(u * 2 - h / 24, 0, 1));
            r.style.transform = k >= 1 ? '' : `translateY(${px((1 - k) * -206)}px) scaleY(${k.toFixed(3)})`;
            r.style.opacity = k > 0 ? 1 : 0;
        });
    }
    const di = ([n, frase]) => { grande.textContent = n; sotto.textContent = frase; };
    quadrante.addEventListener('pointerover', e => {
        const g = e.target.closest('[data-ora]'), h = g && +g.dataset.ora;
        di(g ? [g.dataset.n, dice('fuori.fra', { da: due(h), a: due((h + 1) % 24) })] : fermo);
        quadrante.classList.toggle('guarda', !!g);
        for (const x of quadrante.querySelectorAll('[data-ora]')) x.classList.toggle('su', x === g);
    });
    quadrante.addEventListener('pointerleave', () => { di(fermo); quadrante.classList.remove('guarda'); });
    daSpegnere.push(avviaCommit(q('[data-matrice]'), q('[data-matrice-stato]'), { dice, lingua, calmo: sito.calmo }));

    /* ---------------------------------------------------------------- le console: una molla per una, il cursore le spinge e le accende */
    const relitti = qq('[data-relitto]').map(f => ({ f, gradi: +f.dataset.relitto, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0 }));
    function spingi(t, dt) {
        relitti.forEach((m, i) => {
            const { f, gradi } = m;
            if (!c.vicino(f)) return;
            const r = f.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            // senza mouse la luce si accende da sola su quella che si sta guardando
            f.classList.toggle('accesa', !mouse.matches && cy > c.H * 0.25 && cy < c.H * 0.75);
            if (c.calmo) { f.style.transform = `rotate(${gradi}deg)`; return; }
            if (punta) {
                const dx = cx - punta[0], dy = cy - punta[1], d = Math.hypot(dx, dy), raggio = r.width * 0.55;
                if (d < raggio && d > 1) {
                    const s = (1 - d / raggio) * 1500 * dt;
                    m.vx += dx / d * s; m.vy += dy / d * s; m.va += Math.sign(dx * (punta[1] - cy)) * s * 0.035;
                    if (!m.tocca) { m.tocca = true; acqua.goccia(...punta, 0.6, 0.08); }
                } else m.tocca = false;
            }
            const [su, giro] = acqua.spinta(cx, cy), freno = Math.exp(-dt * 1.5);
            m.vx = (m.vx - m.x * 5 * dt) * freno; m.vy = (m.vy - (m.y * 5 + su * 6) * dt) * freno; m.va = (m.va - (m.a * 5 - giro * 2) * dt) * freno;
            m.x += m.vx * dt; m.y += m.vy * dt; m.a += m.va * dt;
            const e = 1 - molle(c.entrato(f, 1.05, 0.6));
            f.style.transform = `translate(${px(m.x)}px,${px(m.y + e * 130 + Math.sin(t * 0.8 + i * 2) * 9)}px) rotate(${(gradi + m.a + e * gradi * 3 + Math.sin(t * 0.55 + i * 1.6) * 1.8).toFixed(2)}deg)`;
        });
    }

    /* ---------------------------------------------------------------- i giochi: le carte ci sono subito, il 3D arriva quando ci si avvicina */
    const ventaglio = q('[data-ventaglio]');
    let in3d = null;
    avviaVentaglio(ventaglio);
    function apriVentaglio() {
        if (in3d || c.calmo || !c.vicino(ventaglio)) return;
        in3d = import('../ventaglio3d.js').then(m => smontata ? null : m.avviaVentaglio(ventaglio)).catch(() => null);
    }
    daSpegnere.push(() => in3d?.then(v => v?.distruggi()));

    /* ---------------------------------------------------------------- il disco: gira più svelto se sto ascoltando qualcosa */
    const ascolto = q('[data-ascolto]'), piatto = q('[data-piatto]'), gira = qq('[data-gira]'), brano = q('[data-brano]'), detto = q('[data-dice-brano]');
    let suona = false, angolo = 0, batte = 0, chiedi = 0;
    async function ascolta() {
        await import('../../magazzino/disco.js');
        const D = window.OAKVX.disco, utente = ascolto.dataset.listenbrainzUser;
        const [ultimi, adesso] = await Promise.all([D.prendi(D.urlAscolti(utente, 1), 6000), D.prendi(D.urlInCorso(utente), 6000).catch(() => null)].map(p => p.catch(() => null)));
        const dati = ultimi || adesso ? D.leggiAscolti(ultimi, adesso) : D.daRipiego(await D.prendi('/assets/magazzino/ascolti.json', 6000).catch(() => null));
        const [b] = dati.brani;
        if (smontata || !b) return;
        suona = dati.inAscolto;
        brano.textContent = b.titolo;
        brano.classList.toggle('f-brano--lungo', b.titolo.length > 16);
        const [quando, n] = b.ts ? fa(b.ts * 1000) : [];
        detto.textContent = dice(suona ? 'fuori.suona' : quando ? 'fuori.ultimo' : 'fuori.ultimoe', { artista: b.artista, quando: quando && dice('fa.' + quando, { n }) });
    }
    function disco(t, dt) {
        if (!c.vicino(ascolto)) return;
        if (t > chiedi) { chiedi = t + OGNI; ascolta().catch(() => {}); }
        if (c.calmo) return;
        angolo = (angolo + dt * (suona ? 200 : 40)) % 360;
        for (const g of gira) g.style.transform = `rotate(${px(angolo)}deg)`;
        if (t > batte) { batte = t + (suona ? 0.9 : 2.6); acqua.sotto(piatto, 1.3, suona ? 0.07 : 0.035); }
    }

    /* ---------------------------------------------------------------- i saluti arrivano uno da una parte e uno dall'altra */
    const saluti = qq('[data-saluto]');
    function saluta(t) {
        saluti.forEach((s, i) => {
            if (!c.vicino(s.parentElement)) return;
            if (c.calmo) { s.style.transform = ''; return; }
            const e = 1 - molle(c.entrato(s.parentElement, 1.05, 0.62)), r = s.getBoundingClientRect(), [su, giro] = acqua.spinta(r.left + r.width / 2, r.top + r.height / 2), lato = i % 2 ? 1 : -1;
            s.style.transform = `translate(${px(e * lato * Math.min(260, innerWidth * 0.2))}px,${px(Math.sin(t * 0.9 + i * 1.4) * 6 - su * 0.25)}px) rotate(${(e * lato * 7 + giro * 0.15).toFixed(2)}deg)`;
        });
    }

    avviaProfili(q('[data-social]'), { dice, lingua, calmo: sito.calmo, sulMare: el => acqua.sotto(el, 0.5, 0.07, 0.5, 0.7) });

    return {
        scena: c.scena,
        fotogramma(t, dt, H, calmo) {
            c.fotogramma(H, calmo);
            segnaOra(t); lucciole(t, dt); illumina(); apri(); spingi(t, dt); apriVentaglio(); disco(t, dt); saluta(t);
        },
        smonta() { smontata = true; removeEventListener('pointermove', muove); for (const spegni of daSpegnere) spegni(); }
    };
}
