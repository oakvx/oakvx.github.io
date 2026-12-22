/* Il laghetto fa da sfondo a tutto il sito.
   Uno strato fisso dietro alla pagina (z-index -2, sotto la scia del cursore) con la tela del
   laghetto e un velo scuro sopra, così il testo si legge. L'acqua ascolta il cursore su tutta
   la pagina: muovendolo sopra i testi si increspa lo stesso; un clic fuori dai link fa un cerchio.
   In home il velo è trasparente sull'apertura e si scurisce scorrendo (home.js);
   nelle altre pagine resta scuro. Sotto il velo bastano 30 fotogrammi, meno risoluzione e niente riflessi a specchio.

   La luce segue l'ora di Sassuolo (giorno.js); ?ora=19:30 nell'indirizzo la fissa, per provarla.
   Sopra ci va il tempo che fa lì (meteo.js): il codice lo chiede già nero.js per la testata, qui si
   ascolta soltanto; ?meteo=pioggia (sereno, nuvole, nebbia, pioviggine, pioggia, temporale, neve) lo fissa.
   Le lucciole stanno nel laghetto ma si ridisegnano anche sopra il velo (.lago__luci): così i
   bagliori filtrano attraverso le parti scure della pagina, sempre sotto ai testi.
   Cambiando pagina il laghetto non riparte da capo: prima dello sparo si salvano posizioni e una
   foto piccola, la pagina nuova mostra la foto e rimette pesci, papere e ninfee dov'erano.

   Movimento ridotto: una foto ferma. Senza WebGL o per i crawler: il nero di sempre. */
import { mount } from './lago.js';
import { leggiOra, minutiASassuolo } from './giorno.js';
import { leggiMeteo, tempoDaCodice } from './meteo.js';

const root = document.documentElement;
const calm = () => root.classList.contains('calm');
const bot = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);
const CHIAVE = 'oakvx-lago';
const VALIDITA_MS = 45000;
let attivo = null;

function webgl() {
    try {
        const c = document.createElement('canvas');
        return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch { return false; }
}

/* l'ora del laghetto: quella di Sassuolo, o quella scritta nell'indirizzo */
function oraFissata() {
    try { return leggiOra(new URLSearchParams(location.search).get('ora')); } catch { return null; }
}

/* il tempo scritto nell'indirizzo, se c'è */
function meteoFissato() {
    try { return leggiMeteo(new URLSearchParams(location.search).get('meteo')); } catch { return null; }
}
const meteoDaPagina = () => tempoDaCodice(root.dataset.meteo);

/* i testi visibili, in pixel dello schermo: le lucciole in volo cercano di non passarci sopra */
const TESTI = 'h1, h2, h3, h4, p, li, dt, dd, blockquote, figcaption, label, .t-meta, .prossimo';
function zoneTesto() {
    const out = [];
    const H = innerHeight, W = innerWidth;
    for (const el of document.querySelectorAll(TESTI)) {
        if (out.length > 90) break;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W || r.width < 4 || r.height < 4) continue;
        if (el.closest('.lago, [hidden], [aria-hidden="true"]')) continue;
        out.push(r);
    }
    return out;
}

function leggiStato() {
    try {
        const s = JSON.parse(sessionStorage.getItem(CHIAVE) || 'null');
        sessionStorage.removeItem(CHIAVE);
        if (!s || Date.now() - s.t > VALIDITA_MS) return null;
        return s;
    } catch { return null; }
}

export function sfondo({ home = false, onReady } = {}) {
    if (attivo) return attivo;
    if (bot || !webgl()) return null;
    const telefono = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
    const strato = document.createElement('div');
    strato.className = 'lago';
    strato.setAttribute('aria-hidden', 'true');
    const tela = document.createElement('canvas');
    tela.className = 'lago__tela';
    const velo = document.createElement('div');
    velo.className = 'lago__velo';
    const luci = document.createElement('canvas');
    luci.className = 'lago__luci';
    strato.append(tela, velo, luci);

    // arrivando da un'altra pagina: la foto del laghetto copre l'attesa
    const salvato = leggiStato();
    let foto = null;
    if (salvato?.foto && !calm()) {
        foto = document.createElement('div');
        foto.className = 'lago__foto';
        foto.style.backgroundImage = `url("${salvato.foto}")`;
        strato.insertBefore(foto, velo);
    }
    document.body.prepend(strato);

    const fissata = oraFissata(), tempoFisso = meteoFissato();
    let veloOra = home ? 0 : 0.8;
    let ctl;
    const luciCtx = luci.getContext('2d');
    /* Le lucciole sopra il velo: un canvas a schermo intero in «screen». Quando non c'è niente da
       disegnare (nella home il velo è aperto) si spegne del tutto, così il browser non lo ricompone
       a ogni fotogramma; e si ripulisce solo se prima c'era qualcosa. */
    let luciSporche = false;
    const ridisegnaLuci = () => {
        if (!luciCtx) return;
        const w = luci.width, h = luci.height;
        const forza = Math.min(1, veloOra * 1.15);
        const lista = forza < 0.03 || !ctl ? [] : ctl.luciSchermo();
        if (luciSporche) { luciCtx.clearRect(0, 0, w, h); luciSporche = false; }
        luci.hidden = !lista.length;
        if (!lista.length) return;
        luciSporche = true;
        luciCtx.globalCompositeOperation = 'lighter';
        const dpr = w / Math.max(1, innerWidth);
        for (const [sx, sy, l, taglia] of lista) {
            const x = sx * w, y = sy * h, r = Math.max(6, taglia * 0.5 * dpr);
            const g = luciCtx.createRadialGradient(x, y, 0, x, y, r);
            const a = Math.min(1, l) * forza;
            g.addColorStop(0, `rgba(255, 246, 196, ${(a * 0.95).toFixed(3)})`);
            g.addColorStop(0.12, `rgba(255, 227, 106, ${(a * 0.7).toFixed(3)})`);
            g.addColorStop(0.4, `rgba(255, 200, 70, ${(a * 0.18).toFixed(3)})`);
            g.addColorStop(1, 'rgba(255, 190, 60, 0)');
            luciCtx.fillStyle = g;
            luciCtx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        luciCtx.globalCompositeOperation = 'source-over';
    };
    const misuraLuci = () => {
        const d = Math.min(devicePixelRatio || 1, 1.5);
        luci.width = Math.round(innerWidth * d);
        luci.height = Math.round(innerHeight * d);
    };
    misuraLuci();

    try {
        ctl = mount(tela, {
            host: strato, eventi: window,
            width: innerWidth, height: innerHeight,
            lite: telefono,
            still: calm(),
            riflessi: home && !telefono,
            maxDpr: home ? (telefono ? 1.5 : 1.75) : 1.25,
            simRis: home ? 384 : 256,
            minuti: fissata ?? minutiASassuolo(),
            meteo: tempoFisso ?? meteoDaPagina(),
            zoneTesto,
            dopoDisegno: ridisegnaLuci,
            onReady: () => {
                onReady?.();
                if (foto) {
                    // l'acqua vera prende il posto della foto al fotogramma dopo
                    requestAnimationFrame(() => {
                        foto.classList.add('lago__foto--via');
                        setTimeout(() => foto.remove(), 700);
                    });
                }
            },
        });
    } catch (e) {
        console.warn('lago: niente WebGL', e);
        strato.remove();
        return null;
    }
    if (salvato?.stato) ctl.riprendi(salvato.stato);
    root.classList.add('con-lago');
    root.dataset.momento = ctl.momento;

    // la luce gira con l'orologio, a meno che l'ora non sia fissata nell'indirizzo
    if (fissata === null) {
        setInterval(() => {
            if (document.hidden) return;
            ctl.luce(minutiASassuolo());
            root.dataset.momento = ctl.momento;
        }, 30000);
    }

    // nero.js avvisa quando sa che tempo fa (o quando è cambiato)
    if (!tempoFisso) addEventListener('nero:meteo', () => ctl.meteo(meteoDaPagina()));

    // scorrere fa arrivare le lucciole
    let ultimoY = scrollY;
    addEventListener('scroll', () => { ctl.scorri(scrollY - ultimoY); ultimoY = scrollY; }, { passive: true });
    // le pagine a nastro scorrono di lato senza muovere la finestra: conta la rotella
    addEventListener('wheel', e => ctl.scorri((Math.abs(e.deltaY) + Math.abs(e.deltaX)) * 0.5), { passive: true });

    // prima dello sparo: dove sono tutti, e una foto piccola per la pagina dopo
    let salvatoIl = 0;
    const salva = conFoto => {
        // all'uscita della pagina basta lo stato salvato allo sparo, con la sua foto
        if (Date.now() - salvatoIl < (conFoto ? 1500 : 15000)) return;
        salvatoIl = Date.now();
        const dati = { t: Date.now(), stato: ctl.stato() };
        // la foto, se possibile, è già stata fatta passando sopra il link: il clic non aspetta
        if (conFoto && !calm()) dati.foto = Date.now() - pronta.il < 4000 && pronta.url ? pronta.url : ctl.istantanea(telefono ? 0.4 : 0.55);
        try { sessionStorage.setItem(CHIAVE, JSON.stringify(dati)); }
        catch { try { delete dati.foto; sessionStorage.setItem(CHIAVE, JSON.stringify(dati)); } catch {} }
    };
    // passando sopra un link si prepara la foto per la pagina dopo, quando il browser è libero
    const pronta = { url: null, il: 0 };
    const quandoLibero = window.requestIdleCallback || (f => setTimeout(f, 60));
    let inAttesa = false;
    addEventListener('pointerover', e => {
        if (calm() || inAttesa || Date.now() - pronta.il < 2500 || !e.target.closest?.('a[href]')) return;
        inAttesa = true;
        quandoLibero(() => { inAttesa = false; pronta.url = ctl.istantanea(telefono ? 0.4 : 0.55); pronta.il = Date.now(); }, { timeout: 300 });
    }, { passive: true });
    addEventListener('nero:sparo', () => salva(true));
    addEventListener('pagehide', () => salva(false));

    const ferma = () => ctl.pause(document.hidden);
    document.addEventListener('visibilitychange', ferma);
    // sui telefoni la barra dell'indirizzo cambia l'altezza a ogni scorrimento: si ridisegna solo se cambia la larghezza
    let largo = innerWidth;
    addEventListener('resize', () => {
        if (telefono && innerWidth === largo) return;
        largo = innerWidth;
        ctl.resize(innerWidth, innerHeight);
        misuraLuci();
    });
    addEventListener('nero:movimento', () => { ctl.still(calm()); ridisegnaLuci(); });

    let velato = null;
    const imposta = v => {
        veloOra = v;
        strato.style.setProperty('--velo', v.toFixed(3));
        const scuro = v > 0.45;
        if (scuro === velato) return;
        velato = scuro;
        ctl.fps(scuro ? 30 : 0);
        // sotto il velo scuro basta meno risoluzione; sull'apertura (home) l'acqua resta piena e fluida
        ctl.qualita(scuro ? 0.7 : 1);
        if (home && !telefono) ctl.riflessi(!scuro);
    };
    imposta(home ? 0 : Number(getComputedStyle(root).getPropertyValue('--velo-pagina')) || 0.8);
    attivo = { ctl, strato, velo: imposta };
    return attivo;
}

// nelle pagine senza apertura il laghetto parte da solo, già velato
if (!document.querySelector('[data-muro]')) {
    const parti = () => sfondo()?.ctl.start();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti, { once: true });
    else parti();
}
