/* Home: caricamento con le lettere che si compongono in "oakvx", poi il muro.
   La bomboletta scrive il nome seguendo i tratti delle lettere. Al primo gesto verso
   il basso (rotella, dito, tastiera, freccia) il muro viene preso a martellate da dietro
   e crolla da solo in meno di quattro secondi: niente da trascinare. Sotto resta il sito,
   che entra con una rivelazione a maschera. Il muro non torna: risalendo c'è il sito, e nemmeno ricaricando o tornando
   dalle altre pagine nella stessa visita (sessionStorage).
   Senza WebGL, con il movimento ridotto o per i crawler resta solo l'apertura. */
import { mount } from './muro.js';

const root = document.documentElement;
const sec = document.querySelector('[data-muro]');
const carica = document.querySelector('[data-carica]');
const calm = () => root.classList.contains('calm');
const bot = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);
const DURATA = 2800;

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

/* testata scura finché sotto c'è la carta dell'apertura e il muro non la copre */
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
    // arrivati da un link a una sezione, o già più in basso: niente muro
    // e se il muro è già stato abbattuto in questa visita (ricarica, torna indietro da un'altra pagina): niente muro
    let rotto = false;
    try { rotto = sessionStorage.getItem('oakvx-muro-rotto') === '1'; } catch {}
    const giaGiu = location.hash.length > 1 || scrollY > 40 || rotto;
    if (!sec || calm() || bot || giaGiu || !webgl()) return semplice();
    const tela = sec.querySelector('[data-muro-tela]');
    const guida = sec.querySelector('[data-muro-guida]');
    const barra = sec.querySelector('[data-muro-barra]');
    const giu = sec.querySelector('.muro__giu');
    const telefono = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
    let ctl = null, pronto = false, stato = 'muro', dopo = null, y0 = null;

    const blocca = e => { e.preventDefault(); e.stopPropagation(); };
    const rompi = () => {
        if (stato !== 'muro' || !ctl) return;
        stato = 'rompe';
        try { sessionStorage.setItem('oakvx-muro-rotto', '1'); } catch {}
        guida?.classList.add('via');
        ctl.play(DURATA);
        // il sito si vede già dai buchi; quando crolla il resto, entra
        setTimeout(apri, DURATA * .86);
        setTimeout(() => sec.classList.add('muro--crollato'), DURATA + 900);
        setTimeout(() => {
            stato = 'fatto';
            muroSu = false; chiaro();
            togli();
            ctl.dispose(); ctl = null;
            tela.remove();
            sec.classList.remove('muro--vivo');
            if (dopo) { const f = dopo; dopo = null; f(); }
        }, DURATA + 1600);
    };
    const intento = e => {
        if (stato === 'fatto') return;
        if (stato === 'rompe' || (carica?.isConnected && !carica.classList.contains('via'))) return blocca(e);
        blocca(e); rompi();
    };
    const ruota = e => { if (e.deltaY > 2 || stato === 'rompe') intento(e); else if (e.deltaY < 0) blocca(e); };
    const tocco0 = e => { y0 = e.touches[0]?.clientY ?? null; };
    const tocco = e => {
        if (y0 == null) return;
        const dy = y0 - (e.touches[0]?.clientY ?? y0);
        if (stato === 'rompe' || dy > 10) intento(e); else blocca(e);
    };
    const tasto = e => {
        if (!['ArrowDown', 'PageDown', ' ', 'End', 'ArrowUp', 'PageUp', 'Home'].includes(e.key)) return;
        if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
        if (['ArrowUp', 'PageUp', 'Home'].includes(e.key) && stato === 'muro') return blocca(e);
        intento(e);
    };
    // se lo scorrimento arriva da altre strade (barra laterale, ancore), si torna su e si rompe
    const scorre = () => { if (stato !== 'fatto' && scrollY > 0) { scrollTo(0, 0); rompi(); } };
    const clicGiu = e => {
        if (stato === 'fatto') return;
        e.preventDefault();
        dopo = () => document.querySelector('#lavori')?.scrollIntoView({ behavior: 'smooth' });
        rompi();
    };
    const togli = () => {
        removeEventListener('wheel', ruota, true);
        removeEventListener('touchstart', tocco0, true);
        removeEventListener('touchmove', tocco, true);
        removeEventListener('keydown', tasto, true);
        removeEventListener('scroll', scorre);
        giu?.removeEventListener('click', clicGiu);
    };

    const avviaScena = () => {
        try {
            ctl = mount(tela, {
                host: sec,
                width: innerWidth, height: innerHeight,
                externalScroll: true,
                lite: telefono,
                maxDpr: telefono ? 1.5 : 1.75,
                fontDisplay: '"Nero Sans"',
                fontTag: '"Muro Marker"',
                urls: {
                    diff: '/gioco/asset/texture/mattoni/diff.jpg',
                    nor: '/gioco/asset/texture/mattoni/nor.jpg',
                    arm: '/gioco/asset/texture/mattoni/arm.jpg',
                },
                onReady: () => { pronto = true; },
                onSprayed: () => { if (stato === 'muro') guida?.classList.add('vista'); },
                onProgress: p => { if (barra) barra.style.transform = `scaleX(${p.toFixed(3)})`; },
            });
        } catch (e) {
            console.warn('muro: niente WebGL', e);
            return semplice();
        }
        muroSu = true; chiaro();
        sec.classList.add('muro--vivo', 'muro--attesa');
        scrollTo(0, 0);
        addEventListener('wheel', ruota, { capture: true, passive: false });
        addEventListener('touchstart', tocco0, { capture: true, passive: true });
        addEventListener('touchmove', tocco, { capture: true, passive: false });
        addEventListener('keydown', tasto, true);
        addEventListener('scroll', scorre, { passive: true });
        giu?.addEventListener('click', clicGiu);
        caricamento(() => pronto).then(() => { if (ctl && stato === 'muro') ctl.start(); });

        addEventListener('resize', () => ctl?.resize(innerWidth, innerHeight));
        document.addEventListener('visibilitychange', () => ctl?.pause(document.hidden));
        addEventListener('nero:movimento', () => { if (calm() && stato !== 'fatto') location.reload(); });
    };

    // i caratteri devono essere pronti prima di disegnare nome e scritte sul muro
    const font = ['900 100px "Nero Sans"', '700 30px "Nero Sans"', '40px "Muro Marker"'];
    const attesa = document.fonts ? Promise.all(font.map(f => document.fonts.load(f).catch(() => {}))) : Promise.resolve();
    Promise.race([attesa, new Promise(r => setTimeout(r, 2500))]).then(avviaScena);
}

avvia();
