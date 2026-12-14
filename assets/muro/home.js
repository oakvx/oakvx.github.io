/* Home: contenuto subito visibile, laghetto caricato in un secondo momento.
   Dietro al nome c'è il laghetto visto dall'alto (assets/lago/lago.js), lo stesso che fa da
   sfondo a tutto il sito (assets/lago/sfondo.js): qui è pulito, scorrendo si vela di scuro.
   L'acqua si increspa sotto il cursore, i koi nuotano, le papere galleggiano.
   Con il movimento ridotto il laghetto è una foto ferma; senza WebGL o per i crawler resta
   solo l'apertura su carta. */
const root = document.documentElement;
const sec = document.querySelector('[data-muro]');
const calm = () => root.classList.contains('calm');
const bot = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);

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

async function avviaLago() {
    try {
        const { sfondo } = await import('../lago/sfondo.js');
        const guida = sec.querySelector('[data-muro-guida]');
        const lago = sfondo({
            home: true,
            onReady: () => {
                // Il testo resta leggibile su carta finché l'acqua non ha disegnato.
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    muroSu = true;
                    chiaro();
                    sec.classList.add('muro--vivo', 'muro--lago');
                    if (calm() || !guida) return;
                    guida.classList.add('vista');
                    const basta = () => guida.classList.add('via');
                    sec.addEventListener('pointerdown', basta, { once: true });
                    setTimeout(basta, 9000);
                }));
            },
        });
        if (!lago) return;
        lago.ctl.start();

        // Scorrendo oltre l'apertura il laghetto si vela.
        let giro = 0;
        const vela = () => {
            giro = 0;
            const k = Math.min(1, Math.max(0, scrollY / (sec.offsetHeight * 0.85)));
            lago.velo(k * k * (3 - 2 * k) * 0.8);
        };
        addEventListener('scroll', () => { if (!giro) giro = requestAnimationFrame(vela); }, { passive: true });
        vela();
    } catch (e) {
        // Se WebGL o un asset fallisce, la pagina su carta resta utilizzabile.
        console.warn('Home: laghetto non disponibile', e);
    }
}

function avvia() {
    chiaro();
    apri();
    rulli();
    anteprime();
    if (!sec || bot) return;

    // Lascia al browser il primo disegno prima di importare e preparare Three.js.
    requestAnimationFrame(() => requestAnimationFrame(() => {
        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(avviaLago, { timeout: 1500 });
        } else {
            setTimeout(avviaLago, 0);
        }
    }));
}

avvia();
