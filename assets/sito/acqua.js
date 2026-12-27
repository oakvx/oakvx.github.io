/* Il laghetto dietro alla pagina: un'acqua sola per tutto il sito, che resta accesa quando si cambia pagina.
   La pagina dice a ogni fotogramma che scena vuole (scene.js) e lui ci arriva piano: inquadratura, luce, tempo, velo.
   Le onde che partono da qui muovono anche quello che galleggia sulla pagina (spinta).

   Il laghetto vero sta in assets/lago/ e si scarica solo se serve. Dove non può girare (niente WebGL, animazioni
   ferme, crawler, computer in affanno) la classe «foto» su <html> accende le foto ferme delle sezioni (base.css). */
import { mix, seminato } from './conti.js';
import { ora as scriviOra } from './scene.js';
import { leggiOra, minutiASassuolo } from '../lago/giorno.js';
import { leggiMeteo, SERENO, tempoDaCodice } from '../lago/meteo.js';
import { FERMO, partenza } from '../lago/ritmo.js';

const LIVELLO = 'oakvx-lago-livello', VISTO = 'oakvx-lago-visto';
const ricorda = { leggi(k) { try { return localStorage.getItem(k); } catch { return null; } }, scrivi(k, v) { try { localStorage.setItem(k, v); } catch {} } };

export const modoFoto = ({ webgl, calmo, robot, livello }) => !webgl || calmo || robot || livello >= FERMO;
/** l'ora scritta nell'indirizzo (?ora=19:30), in minuti, o null */
export const testoOra = cerca => leggiOra(new URLSearchParams(cerca).get('ora')) ?? null;

/** le onde che si allargano sulla pagina: 230 pixel al secondo, dopo tre secondi sono finite */
export function creaOnde() {
    const onde = [];
    return {
        get quante() { return onde.length; },
        onda(x, y, forza, t) { onde.unshift([x, y, t, forza]); onde.length = Math.min(onde.length, 14); },
        spinta(x, y, t) {
            let su = 0, gira = 0;
            for (const [ox, oy, da, forza] of onde) {
                const e = t - da;
                if (e < 0 || e > 3) continue;
                const k = (Math.hypot(x - ox, y - oy) - e * 230) / 130, h = Math.exp(-k * k) * Math.exp(-e * 0.9) * forza;
                su += h * 46; gira += h * 7 * Math.sign(x - ox || 1);
            }
            return [su, gira];
        }
    };
}

function haWebgl() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
const tempoDi = m => (typeof m === 'string' ? leggiMeteo(m) : m) || SERENO;

export function creaAcqua({ strato, tela, velo, orologio, calmo, telefono }) {
    const root = document.documentElement, onde = creaOnde(), adessoT = () => performance.now() / 1000;
    const fissata = testoOra(location.search), tempoFisso = leggiMeteo(new URLSearchParams(location.search).get('meteo'));
    const robot = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);
    let ctl = null, chiamato = false, guasto = false, inFoto = false, viva = false;
    let qui = null, ultimaVista = '', ultimaLuce = -99, ultimoTempo = null, ultimoVelo = '', mostrata = '', visibile = false, piano = false;
    let minuti = fissata ?? minutiASassuolo(), meteoVero = tempoFisso || SERENO;
    if (fissata === null) setInterval(() => { minuti = minutiASassuolo(); }, 30000);

    /* il tempo che fa davvero: la stessa risposta, tenuta un'ora, che usa il Magazzino (nero.js) */
    async function chiediTempo() {
        const k = 'oakvx-api-meteo';
        let dati = null;
        try { const c = JSON.parse(ricorda.leggi(k)); if (c && Date.now() - c.quando < 36e5) dati = c.dati; } catch {}
        if (!dati) {
            const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=44.54&longitude=10.78&current=temperature_2m,weather_code&timezone=Europe%2FRome');
            if (!r.ok) return;
            dati = await r.json();
            ricorda.scrivi(k, JSON.stringify({ quando: Date.now(), dati }));
        }
        if (dati.current) meteoVero = tempoDaCodice(dati.current.weather_code);
    }

    /* i testi in vista: le lucciole cercano di non passarci sopra. Misurarli costa, la risposta vale per un po' */
    let zone = null, zoneFino = 0;
    for (const ev of ['scroll', 'sito:pagina']) addEventListener(ev, () => { zone = null; }, { passive: true });
    const zoneTesto = () => {
        if (zone && performance.now() < zoneFino) return zone;
        zoneFino = performance.now() + 5000;
        return zone = [...document.querySelectorAll('#pagina :is(h1, h2, h3, p, li, .foglio)')].map(e => e.getBoundingClientRect())
            .filter(r => r.bottom > 0 && r.top < innerHeight && r.width > 4).slice(0, 90);
    };

    function foto(si) {
        inFoto = si;
        root.classList.toggle('foto', si);
        if (si) { viva = false; root.classList.remove('viva'); ctl?.pause(true); }
        else if (ctl?.pronto) { ctl.pause(document.hidden); viva = true; root.classList.add('viva'); }
    }
    /* dalla seconda visita il laghetto esce dal deposito del browser (sw.js), non dalla rete */
    function conserva() {
        ricorda.scrivi(VISTO, '1');
        const sw = navigator.serviceWorker;
        if (!sw || !isSecureContext) return;
        sw.register('/sw.js').then(() => sw.ready).then(r => r.active?.postMessage(performance.getEntriesByType('resource').map(e => e.name))).catch(() => {});
    }
    async function accendi() {
        // chi l'altra volta non ce la faceva riprova dopo un'ora: lo decide ritmo.js
        const livello = partenza(ricorda.leggi(LIVELLO));
        if (guasto || modoFoto({ webgl: haWebgl(), calmo: calmo(), robot, livello })) return foto(true);
        foto(false);
        if (chiamato) return;
        chiamato = true;
        if (!tempoFisso) chiediTempo().catch(() => {});
        try {
            const { mount } = await import('../lago/lago.js');
            // lo stesso seme delle foto (scripts/foto_scene.cjs): le ninfee nascono negli stessi posti
            const caso = Math.random;
            Math.random = seminato(42);
            try {
                ctl = mount(tela, {
                    host: strato, eventi: window, width: innerWidth, height: innerHeight, lite: telefono(), riflessi: !telefono(),
                    maxDpr: 1.5, simRis: 384, minuti, meteo: meteoVero, zoneTesto, ricordo: ricorda.leggi(LIVELLO),
                    suLivello(l) { ricorda.scrivi(LIVELLO, `${l},${Date.now()}`); if (l >= FERMO) foto(true); },
                    onReady() {
                        ultimaVista = ''; ultimaLuce = -99; ultimoTempo = null;
                        requestAnimationFrame(() => { if (!inFoto) { viva = true; root.classList.add('viva'); } });
                        conserva();
                    }
                });
            } finally { Math.random = caso; }
            ctl.start();
            if (inFoto || document.hidden) ctl.pause(true);
        } catch (e) { console.warn('laghetto: niente acqua viva', e); guasto = true; ctl = null; foto(true); }
    }

    function segui(meta, dt, subito) {
        const k = subito || !qui ? 1 : 1 - Math.exp(-dt * 4);
        const da = qui || meta;
        qui = { m: mix(da.m, meta.m, k), v: da.v.map((q, i) => mix(q, meta.v[i], k)), velo: mix(da.velo, meta.velo, k), tinta: da.tinta.map((q, i) => mix(q, meta.tinta[i], k)) };
        const colore = `rgb(${qui.tinta.map(Math.round).join(' ')} / ${qui.velo.toFixed(3)})`;
        if (colore !== ultimoVelo) velo.style.background = ultimoVelo = colore;
        const t = scriviOra(qui.m), vedi = !!meta.passa && !calmo();
        if (t !== mostrata) orologio.textContent = mostrata = t;
        if (vedi !== visibile) { visibile = vedi; orologio.classList.toggle('orologio--su', vedi); }
        if (!ctl || inFoto) return;
        const v = qui.v.map(q => +q.toFixed(4)), vv = v.join();
        if (vv !== ultimaVista) { ultimaVista = vv; ctl.vista(...v); }
        if (Math.abs(qui.m - ultimaLuce) > 0.8 || subito) { ultimaLuce = qui.m; ctl.luce(((qui.m % 1440) + 1440) % 1440); }
        const tempo = tempoDi(meta.meteo);
        if (tempo !== ultimoTempo) { ultimoTempo = tempo; ctl.meteo(tempo); }
        // sul telefono, sotto il velo, bastano 30 fotogrammi: la batteria ringrazia
        const lento = telefono() && qui.velo > 0.3;
        if (lento !== piano) { piano = lento; ctl.fps(lento ? 30 : 0); }
    }

    const acqua = {
        accendi, segui, foto,
        get viva() { return viva; }, get adesso() { return minuti; }, get meteoVero() { return meteoVero; }, get qui() { return qui; },
        onda: (x, y, forza) => onde.onda(x, y, forza, adessoT()),
        spinta: (x, y) => onde.spinta(x, y, adessoT()),
        goccia(x, y, raggio = 0.3, forza = 0.05) {
            acqua.onda(x, y, forza * 14);
            if (viva && y > -50 && y < innerHeight + 50) ctl.goccia(x, y, raggio, forza);
        },
        sotto(el, raggio, forza, px = 0.5, py = 0.5) { const b = el.getBoundingClientRect(); acqua.goccia(b.left + b.width * px, b.top + b.height * py, raggio, forza); },
        briciola(x, y, n) { if (viva) ctl.briciola(x, y, n); },
        inquadra(v) { if (viva) { ultimaVista = ''; ctl.vista(...v); } },
        scorri(px) { if (viva) ctl.scorri(px); },
        /** il fotogramma di adesso, velo compreso, su un'altra tela; se l'acqua non è ancora viva, solo il velo */
        copia(c) {
            if (viva) ctl.copia(c, 0.8); else { c.width = innerWidth; c.height = innerHeight; }
            const x = c.getContext('2d');
            x.fillStyle = ultimoVelo; x.fillRect(0, 0, c.width, c.height);
        }
    };

    document.addEventListener('visibilitychange', () => ctl?.pause(document.hidden || inFoto));
    // sui telefoni la barra dell'indirizzo cambia l'altezza a ogni scorrimento: conta solo la larghezza
    let largo = innerWidth;
    addEventListener('resize', () => { if (telefono() && innerWidth === largo) return; largo = innerWidth; ctl?.resize(innerWidth, innerHeight); });
    let presso = null;
    addEventListener('pointermove', e => { if (!presso || Math.hypot(e.clientX - presso[0], e.clientY - presso[1]) > 60) { presso = [e.clientX, e.clientY]; acqua.onda(e.clientX, e.clientY, 0.3); } }, { passive: true });
    addEventListener('pointerdown', e => acqua.onda(e.clientX, e.clientY, 1.1), { passive: true });
    return acqua;
}
