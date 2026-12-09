/* Il laghetto fa da sfondo a tutto il sito.
   Uno strato fisso dietro alla pagina (z-index -2, sotto la scia del cursore) con la tela del
   laghetto e un velo scuro sopra, così il testo si legge. L'acqua ascolta il cursore su tutta
   la pagina: muovendolo sopra i testi si increspa lo stesso; un clic fuori dai link fa un cerchio.
   In home il velo è trasparente sull'apertura e si scurisce scorrendo (home.js);
   nelle altre pagine resta scuro. Sotto il velo bastano 30 fotogrammi e niente riflessi a specchio.
   Movimento ridotto: una foto ferma. Senza WebGL o per i crawler: il nero di sempre. */
import { mount } from './lago.js';

const root = document.documentElement;
const calm = () => root.classList.contains('calm');
const bot = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);
let attivo = null;

function webgl() {
    try {
        const c = document.createElement('canvas');
        return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch { return false; }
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
    strato.append(tela, velo);
    document.body.prepend(strato);

    let ctl;
    try {
        ctl = mount(tela, {
            host: strato, eventi: window,
            width: innerWidth, height: innerHeight,
            lite: telefono,
            still: calm(),
            riflessi: home && !telefono,
            maxDpr: home ? (telefono ? 1.5 : 1.75) : 1.25,
            onReady,
        });
    } catch (e) {
        console.warn('lago: niente WebGL', e);
        strato.remove();
        return null;
    }
    root.classList.add('con-lago');

    const ferma = () => ctl.pause(document.hidden);
    document.addEventListener('visibilitychange', ferma);
    // sui telefoni la barra dell'indirizzo cambia l'altezza a ogni scorrimento: si ridisegna solo se cambia la larghezza
    let largo = innerWidth;
    addEventListener('resize', () => {
        if (telefono && innerWidth === largo) return;
        largo = innerWidth;
        ctl.resize(innerWidth, innerHeight);
    });
    addEventListener('nero:movimento', () => ctl.still(calm()));

    let velato = null;
    const imposta = v => {
        strato.style.setProperty('--velo', v.toFixed(3));
        const scuro = v > 0.45;
        if (scuro === velato) return;
        velato = scuro;
        ctl.fps(scuro ? 30 : 0);
        if (home && !telefono) ctl.riflessi(!scuro);
    };
    imposta(home ? 0 : 0.8);
    attivo = { ctl, strato, velo: imposta };
    return attivo;
}

// nelle pagine senza apertura il laghetto parte da solo, già velato
if (!document.querySelector('[data-muro]')) {
    const parti = () => sfondo()?.ctl.start();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti, { once: true });
    else parti();
}
