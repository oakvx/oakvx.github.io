/* Home: caricamento con le lettere che si compongono in "oakvx", poi il laghetto.
   Dietro al nome c'è il laghetto visto dall'alto (assets/lago/lago.js), lo stesso che fa da
   sfondo a tutto il sito (assets/lago/sfondo.js): qui è pulito, scorrendo si vela di scuro.
   L'acqua si increspa sotto il cursore, i koi nuotano, le papere galleggiano.
   Con il movimento ridotto il laghetto è una foto ferma; senza WebGL o per i crawler resta
   solo l'apertura su carta. */
import { sfondo } from '../lago/sfondo.js';

const root = document.documentElement;
const sec = document.querySelector('[data-muro]');
const carica = document.querySelector('[data-carica]');
const calm = () => root.classList.contains('calm');
const bot = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);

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
    if (!sec || bot) return semplice();
    const guida = sec.querySelector('[data-muro-guida]');
    let pronto = false;
    const lago = sfondo({ home: true, onReady: () => { pronto = true; } });
    if (!lago) return semplice();
    const { ctl } = lago;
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

    // scorrendo oltre l'apertura il laghetto si vela, come nelle altre pagine
    let giro = 0;
    const vela = () => {
        giro = 0;
        const k = Math.min(1, Math.max(0, scrollY / (sec.offsetHeight * 0.85)));
        lago.velo(k * k * (3 - 2 * k) * 0.8);
    };
    addEventListener('scroll', () => { if (!giro) giro = requestAnimationFrame(vela); }, { passive: true });
    vela();
}

avvia();
