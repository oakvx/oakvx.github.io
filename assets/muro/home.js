/* Home: caricamento con le lettere che si compongono in "oakvx", poi il laghetto.
   Dietro al nome c'è un laghetto visto dall'alto (assets/lago/lago.js): l'acqua si increspa
   sotto il cursore, i koi nuotano, le papere galleggiano. Lo scorrimento resta libero.
   Con il movimento ridotto il laghetto è una foto ferma; senza WebGL o per i crawler resta
   solo l'apertura su carta. */
import { mount } from '../lago/lago.js';

const root = document.documentElement;
const sec = document.querySelector('[data-muro]');
const carica = document.querySelector('[data-carica]');
const calm = () => root.classList.contains('calm');
const bot = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);

function webgl() {
    try {
        const c = document.createElement('canvas');
        return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch { return false; }
}

/* lettere a caso che si fermano una alla volta sul nome */
function caricamento(pronto) {
    const nome = carica?.querySelector('[data-carica-nome]');
    const pct = carica?.querySelector('[data-carica-pct]');
    if (!carica || !nome || calm() || bot) { carica?.remove(); return Promise.resolve(); }
    const parola = 'oakvx', pool = 'ABCDEFGHKNOPRSTUVXYZ0123456789#%&';
    let visto = false;
    try { visto = sessionStorage.getItem('oakvx-carica') === '1'; sessionStorage.setItem('oakvx-carica', '1'); } catch {}
    const minimo = visto ? 700 : 1800, massimo = 7000;
    const t0 = performance.now();
    let finto = 0, fermo = -1;
    return new Promise(fine => {
        const giro = () => {
            const ora = performance.now() - t0, ok = pronto() || ora > massimo;
            finto = Math.min(ok ? 100 : 92, finto + (ok ? 7 : 1.2));
            if (pct) pct.textContent = String(Math.round(finto)).padStart(2, '0');
            if (ok && ora > minimo && fermo < 0) fermo = ora;
            const fisse = fermo < 0 ? 0 : Math.min(parola.length, Math.floor((ora - fermo) / 110) + 1);
            let s = '';
            for (let i = 0; i < parola.length; i++) s += i < fisse ? parola[i] : pool[(Math.random() * pool.length) | 0];
            nome.textContent = s;
            if (fisse >= parola.length && finto >= 100) {
                setTimeout(() => {
                    carica.classList.add('via');
                    setTimeout(() => carica.remove(), 800);
                    fine();
                }, 380);
                return;
            }
            setTimeout(giro, 55);
        };
        giro();
    });
}

/* testata chiara sulla carta dell'apertura, scura sul laghetto */
let muroSu = false;
function chiaro() {
    if (!sec) return;
    root.classList.toggle('su-chiaro', !muroSu && sec.getBoundingClientRect().bottom > 60);
}
addEventListener('scroll', chiaro, { passive: true });

/* l'apertura entra: il nome si assesta, il punto rosso cade al suo posto, le righe salgono dalla maschera */
function apri() {
    if (!sec) return;
    sec.classList.remove('muro--attesa');
    sec.classList.add('muro--aperto');
}

/* nomi dei progetti: al passaggio ogni lettera scorre su e torna, una dopo l'altra.
   Solo trasformazioni: la larghezza della parola non cambia mai. */
function rulli() {
    document.querySelectorAll('.progetto__nome').forEach(el => {
        if (el.dataset.rullo) return;
        el.dataset.rullo = '1';
        let i = 0;
        const avvolgi = n => [...n.childNodes].forEach(c => {
            if (c.nodeType === 1) { avvolgi(c); return; }
            if (c.nodeType !== 3) return;
            const frag = document.createDocumentFragment();
            for (const ch of c.data) {
                if (/\s/.test(ch)) { frag.append(ch); continue; }
                const s = document.createElement('span');
                s.className = 'rullo';
                s.style.setProperty('--i', i++);
                const dentro = document.createElement('span');
                dentro.className = 'rullo__in';
                dentro.dataset.c = ch;
                dentro.textContent = ch;
                s.append(dentro);
                frag.append(s);
            }
            c.replaceWith(frag);
        });
        avvolgi(el);
    });
}

/* l'anteprima del progetto segue il cursore, con un po' di ritardo */
function anteprime() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    document.querySelectorAll('.progetto__link').forEach(link => {
        let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
        const giro = () => {
            x += (tx - x) * .18; y += (ty - y) * .18;
            link.style.setProperty('--mx', x.toFixed(1) + 'px');
            link.style.setProperty('--my', y.toFixed(1) + 'px');
            raf = Math.abs(tx - x) + Math.abs(ty - y) > .5 ? requestAnimationFrame(giro) : 0;
        };
        link.addEventListener('pointerenter', e => {
            const r = link.getBoundingClientRect();
            x = tx = e.clientX - r.left; y = ty = e.clientY - r.top; giro();
        });
        link.addEventListener('pointermove', e => {
            const r = link.getBoundingClientRect();
            tx = e.clientX - r.left; ty = e.clientY - r.top;
            if (!raf) raf = requestAnimationFrame(giro);
        });
    });
}

function semplice() {
    sec?.classList.add('muro--semplice');
    chiaro();
    if (calm() || bot) { carica?.remove(); return; }
    sec?.classList.add('muro--attesa');
    caricamento(() => true).then(() => requestAnimationFrame(apri));
}

function avvia() {
    rulli();
    anteprime();
    if (!sec || bot || !webgl()) return semplice();
    const tela = sec.querySelector('[data-muro-tela]');
    const guida = sec.querySelector('[data-muro-guida]');
    const telefono = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
    let ctl = null, pronto = false;
    try {
        ctl = mount(tela, {
            host: sec,
            width: innerWidth, height: innerHeight,
            lite: telefono,
            still: calm(),
            maxDpr: telefono ? 1.5 : 1.75,
            onReady: () => { pronto = true; },
        });
    } catch (e) {
        console.warn('lago: niente WebGL', e);
        return semplice();
    }
    muroSu = true; chiaro();
    sec.classList.add('muro--vivo', 'muro--lago', 'muro--attesa');
    caricamento(() => pronto).then(() => {
        ctl.start();
        requestAnimationFrame(apri);
        if (calm() || !guida) return;
        // il suggerimento compare dopo l'apertura e se ne va al primo tocco
        setTimeout(() => guida.classList.add('vista'), 2200);
        const basta = () => guida.classList.add('via');
        sec.addEventListener('pointerdown', basta, { once: true });
        setTimeout(basta, 9000);
    });

    // fuori schermo o in un'altra scheda il laghetto si ferma
    let visibile = true;
    const ferma = () => ctl.pause(!visibile || document.hidden);
    new IntersectionObserver(([v]) => { visibile = v.isIntersecting; ferma(); }).observe(sec);
    document.addEventListener('visibilitychange', ferma);
    addEventListener('resize', () => ctl.resize(innerWidth, innerHeight));
    addEventListener('nero:movimento', () => ctl.still(calm()));
}

avvia();
