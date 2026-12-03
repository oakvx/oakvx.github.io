/* Home: caricamento con le lettere che si compongono in "oakvx", poi il muro.
   La bomboletta scrive il nome lettera per lettera; scorrendo, il muro viene preso
   a martellate da dietro finché non resta il sito. Senza WebGL, con il movimento
   ridotto o per i crawler resta solo l'apertura, senza muro. */
import { mount } from './muro.js';

const root = document.documentElement;
const sec = document.querySelector('[data-muro]');
const carica = document.querySelector('[data-carica]');
const calm = () => root.classList.contains('calm');
const bot = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);
const rimescola = (el, ritardo) => window.OAKVX?.rimescola?.(el, ritardo);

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

/* testata scura finché sotto c'è la carta dell'apertura */
function chiaroSemplice() {
    if (!sec) return;
    const f = () => root.classList.toggle('su-chiaro', sec.getBoundingClientRect().bottom > 60);
    addEventListener('scroll', f, { passive: true });
    f();
}

function semplice() {
    sec?.classList.add('muro--semplice');
    chiaroSemplice();
    caricamento(() => true).then(() => {
        sec?.querySelectorAll('[data-scr]').forEach((el, i) => rimescola(el, i * 110));
    });
}

function avvia() {
    if (!sec || calm() || bot || !webgl()) return semplice();
    const tela = sec.querySelector('[data-muro-tela]');
    const guida = sec.querySelector('[data-muro-guida]');
    const barra = sec.querySelector('[data-muro-barra]');
    const telefono = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
    let ctl = null, pronto = false, aperto = false;

    const avanzamento = () => {
        const r = sec.getBoundingClientRect();
        const corsa = Math.max(1, sec.offsetHeight - innerHeight);
        return Math.min(1, Math.max(0, -r.top / corsa));
    };
    const aggiorna = () => {
        if (!ctl) return;
        const p = avanzamento();
        ctl.go(Math.min(1, p / .86));
    };

    const avviaScena = () => {
        try {
            ctl = mount(tela, {
                host: sec,
                width: innerWidth, height: innerHeight,
                externalScroll: true,
                lite: telefono,
                maxDpr: telefono ? 1.5 : 2,
                fontDisplay: '"Nero Sans"',
                fontTag: '"Muro Marker"',
                urls: {
                    diff: '/gioco/asset/texture/mattoni/diff.jpg',
                    nor: '/gioco/asset/texture/mattoni/nor.jpg',
                    arm: '/gioco/asset/texture/mattoni/arm.jpg',
                },
                onReady: () => { pronto = true; },
                onSprayed: () => guida?.classList.add('vista'),
                onProgress: p => {
                    if (barra) barra.style.transform = `scaleX(${p.toFixed(3)})`;
                    guida?.classList.toggle('via', p > .6);
                    const ora = p > .97;
                    root.classList.toggle('su-chiaro', p > .55 && avanzamento() < .999);
                    if (ora && !aperto) {
                        aperto = true;
                        sec.querySelectorAll('[data-scr]').forEach((el, i) => rimescola(el, 80 + i * 110));
                    }
                    if (!ora && p < .5) aperto = false;
                },
            });
        } catch (e) {
            console.warn('muro: niente WebGL', e);
            return semplice();
        }
        sec.classList.add('muro--vivo');
        aggiorna();
        caricamento(() => pronto).then(() => ctl.start());

        addEventListener('scroll', aggiorna, { passive: true });
        addEventListener('resize', () => { ctl.resize(innerWidth, innerHeight); aggiorna(); });
        new IntersectionObserver(([e]) => {
            ctl.pause(!e.isIntersecting);
            if (!e.isIntersecting) root.classList.remove('su-chiaro');
        }).observe(sec);
        addEventListener('nero:movimento', () => { if (calm()) location.reload(); });
    };

    // i caratteri devono essere pronti prima di disegnare nome e scritte sul muro
    const font = ['900 100px "Nero Sans"', '700 30px "Nero Sans"', '40px "Muro Marker"'];
    const attesa = document.fonts ? Promise.all(font.map(f => document.fonts.load(f).catch(() => {}))) : Promise.resolve();
    Promise.race([attesa, new Promise(r => setTimeout(r, 2500))]).then(avviaScena);
}

avvia();
