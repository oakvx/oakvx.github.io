/* Wrapped, interfaccia: l'apertura (onde three.js), le schede in fila, la storia a tutto schermo e i PNG.
   Le scene stanno in wrapped-scena.js, le schede in wrapped-schede.js, i conti in wrapped.js.
   Niente rete: lo zip resta nel browser. */
import { motore, sfondoPiano } from './wrapped-scena.js';
import { schede, componi, LATO } from './wrapped-schede.js';
import { arricchisci } from './wrapped-copertine.js';

const radice = document.querySelector('[data-wrapped]');

const VISTA = [540, 960];           // le schede in fila (stessa grafica, metà dei pixel)
const DURATA = 7;                   // secondi per scheda, nella storia

const TESTI = {
    it: {
        apro: 'Apro lo zip…', conto: 'Conto gli ascolti…', fatto: n => `Fatto: ${n} schede.`,
        vecchio: 'Questo browser non sa decomprimere gli zip da solo. Con un Chrome, Firefox o Safari recente funziona.',
        errori: {
            nonZip: 'Questo non sembra uno zip. Serve quello di Spotify, così come arriva.',
            zip64: 'Lo zip usa un formato che non so leggere. Prova a riscaricarlo da Spotify.',
            metodo: 'Lo zip usa un formato che non so leggere. Prova a riscaricarlo da Spotify.',
            rotto: 'Lo zip sembra rovinato. Prova a riscaricarlo.',
            cifrato: 'Lo zip è protetto da password, quello di Spotify non lo è. Forse è un altro file.',
            vuoto: 'Nello zip non trovo la cronologia degli ascolti (i file StreamingHistory o Streaming_History_Audio).',
            json: 'Un file della cronologia non si legge. Prova a riscaricare lo zip.',
            generico: 'Qualcosa è andato storto aprendo lo zip. Riprova, o prova un altro browser.',
        },
        scarica: 'Scarica', salvo: 'Preparo…', pausa: 'Pausa', riprendi: 'Riprendi',
        posizione: (i, n) => `Scheda ${i} di ${n}`,
        cerco: (a, b) => `Cerco copertine e generi… ${a} di ${b}`,
        trovate: (a, b) => `Fatto: ${a} copertine su ${b} brani.`,
        nessuna: 'Non ho trovato copertine. Può darsi che il catalogo non abbia questi brani, o che la rete non risponda.',
        limite: 'Apple mi ha chiesto di rallentare: alcune copertine mancano. Riprova tra un minuto.',
    },
    en: {
        apro: 'Opening the zip…', conto: 'Counting the plays…', fatto: n => `Done: ${n} cards.`,
        vecchio: 'This browser can’t unzip files on its own. A recent Chrome, Firefox or Safari will.',
        errori: {
            nonZip: 'This doesn’t look like a zip. It needs the one Spotify sends, as it arrives.',
            zip64: 'This zip uses a format I can’t read. Try downloading it again from Spotify.',
            metodo: 'This zip uses a format I can’t read. Try downloading it again from Spotify.',
            rotto: 'The zip looks damaged. Try downloading it again.',
            cifrato: 'This zip is password-protected, Spotify’s isn’t. Maybe it’s another file.',
            vuoto: 'I can’t find the listening history in this zip (the StreamingHistory or Streaming_History_Audio files).',
            json: 'One of the history files won’t read. Try downloading the zip again.',
            generico: 'Something went wrong opening the zip. Try again, or try another browser.',
        },
        scarica: 'Download', salvo: 'Preparing…', pausa: 'Pause', riprendi: 'Resume',
        posizione: (i, n) => `Card ${i} of ${n}`,
        cerco: (a, b) => `Looking for covers and genres… ${a} of ${b}`,
        trovate: (a, b) => `Done: ${a} covers for ${b} tracks.`,
        nessuna: 'I couldn’t find any covers. The catalogue may not have these tracks, or the network isn’t answering.',
        limite: 'Apple asked me to slow down, so some covers are missing. Try again in a minute.',
    },
};
const lingua = document.documentElement.lang === 'en' ? 'en' : 'it';
const T = TESTI[lingua];
const calmo = () => document.documentElement.classList.contains('calm');

function avvia() {
    const W = window.OAKVX && window.OAKVX.wrapped;
    const $ = s => radice.querySelector(s);
    const carica = $('[data-wr-carica]'), zona = $('[data-wr-zona]'), file = $('[data-wr-file]'), stato = $('[data-wr-stato]');
    const risultato = $('[data-wr-risultato]'), anniEl = $('[data-wr-anni]'), lista = $('[data-wr-schede]');
    const copBottone = $('[data-wr-copertine]');
    const tutte = $('[data-wr-tutte]'), altro = $('[data-wr-altro]'), guarda = $('[data-wr-guarda]'), scenaEl = $('[data-wr-scena]');
    const storia = $('[data-wr-storia]'), tacche = $('[data-wr-tacche]'), palco = $('[data-wr-palco]'), tela = $('[data-wr-tela]');
    const prima = $('[data-wr-prima]'), dopo = $('[data-wr-dopo]'), pausaB = $('[data-wr-pausa]'), questa = $('[data-wr-questa]'), chiudi = $('[data-wr-chiudi]');

    // la storia vive direttamente nel body: dentro <main> resterebbe sotto l'intestazione del sito
    storia.classList.add('pagina--wrapped');
    document.body.append(storia);

    // due motori: uno per l'apertura (nel DOM), uno fuori schermo per schede, storia e PNG
    let eroe = null, carte = null;
    try {
        eroe = motore(scenaEl, { ratio: Math.min(devicePixelRatio || 1, 2) });
        carte = motore(document.createElement('canvas'));
    } catch (e) { console.warn('Wrapped: la scena 3D non parte, uso il ripiego.', e); eroe = carte = null; }

    const puntatore = [0, 0], inclinaVera = [0, 0];
    addEventListener('pointermove', e => { puntatore[0] = e.clientX / innerWidth * 2 - 1; puntatore[1] = e.clientY / innerHeight * 2 - 1; }, { passive: true });

    let eroeVisibile = true;
    new IntersectionObserver(([e]) => { eroeVisibile = e.isIntersecting; }).observe(scenaEl);

    function disegnaEroe(t) {
        if (!eroe) return;
        const r = scenaEl.getBoundingClientRect();
        if (!r.width || !r.height) return;
        inclinaVera[0] += (puntatore[0] - inclinaVera[0]) * 0.05;
        inclinaVera[1] += (puntatore[1] - inclinaVera[1]) * 0.05;
        eroe.disegna(Math.round(r.width), Math.round(r.height), t, { freq: 30, seme: 0, buio: 0.34, amp: 0.16 }, inclinaVera);
    }

    /** Una scheda su un canvas 2D w×h: sfondo 3D al tempo t, entrata a `p` secondi. */
    function rendi(ctx, w, h, scheda, t, p, inclina) {
        const sfondo = carte ? carte.disegna(w, h, t, scheda.v, inclina) : null;
        componi(ctx, w, h, scheda, sfondo, p, sfondoPiano);
    }

    /* ---------------------------------------------------- le schede in fila */

    let correnti = [], visibili = new Set(), turno = 0;
    const t0 = performance.now();
    const adesso = () => (performance.now() - t0) / 1000;
    const osservaSchede = new IntersectionObserver(es => {
        for (const e of es) {
            const c = correnti[+e.target.dataset.i];
            if (!c) continue;
            if (e.isIntersecting) { visibili.add(c.i); if (c.nascita === null) c.nascita = adesso(); } else visibili.delete(c.i);
        }
    }, { root: lista, threshold: 0.35 });

    function disegnaScheda(c, t) {
        const p = calmo() || c.nascita === null ? Infinity : t - c.nascita;
        rendi(c.canvas.getContext('2d'), VISTA[0], VISTA[1], c.scheda, calmo() ? 2.5 + c.i : t, p, c.inclina);
    }

    /* ---------------------------------------------------- la storia */

    const S = { aperta: false, i: 0, inizio: 0, fermo: false, tenuto: false, trascorso: 0 };

    function preparaTacche() {
        tacche.replaceChildren(...correnti.map(() => { const s = document.createElement('span'); s.append(document.createElement('i')); return s; }));
    }
    function aggiornaTacche(q) {
        [...tacche.children].forEach((s, i) => s.style.setProperty('--q', i < S.i ? 1 : i > S.i ? 0 : q));
    }
    function vai(i, verso = 1) {
        if (!correnti.length) return;
        S.i = Math.max(0, Math.min(correnti.length - 1, i));
        S.inizio = adesso(); S.trascorso = 0;
        const c = correnti[S.i];
        tela.setAttribute('aria-label', `${T.posizione(S.i + 1, correnti.length)}. ${c.scheda.testo}`);
        prima.disabled = S.i === 0;
        if (!calmo()) {
            tela.classList.remove('is-avanti', 'is-indietro');
            void tela.offsetWidth;
            tela.classList.add(verso > 0 ? 'is-avanti' : 'is-indietro');
        }
        disegnaStoria(adesso());
    }
    function lato() {
        const r = palco.getBoundingClientRect();
        const w = Math.min(r.width, r.height * 9 / 16);
        const k = Math.min(devicePixelRatio || 1, 2);
        return [Math.min(LATO[0], Math.round(w * k)), Math.min(LATO[1], Math.round(w * k * 16 / 9))];
    }
    function disegnaStoria(t) {
        const c = correnti[S.i];
        if (!c) return;
        const [w, h] = lato();
        if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
        const p = calmo() ? Infinity : S.trascorso;
        rendi(tela.getContext('2d'), w, h, c.scheda, calmo() ? 2.5 + S.i : t, p, [puntatore[0] * 0.5, puntatore[1] * 0.5]);
    }
    function apriStoria(i = 0) {
        if (!correnti.length) return;
        S.aperta = true; S.fermo = calmo(); S.tenuto = false;
        pausaB.textContent = S.fermo ? T.riprendi : T.pausa;
        storia.hidden = false;
        document.documentElement.classList.add('wr-storia-aperta');
        preparaTacche();
        vai(i);
        chiudi.focus();
    }
    function chiudiStoria() {
        S.aperta = false;
        storia.hidden = true;
        document.documentElement.classList.remove('wr-storia-aperta');
        guarda.focus();
    }
    const avanti = () => { if (S.i < correnti.length - 1) vai(S.i + 1, 1); else { S.fermo = true; pausaB.textContent = T.riprendi; } };
    const indietro = () => vai(S.i - 1, -1);

    prima.addEventListener('click', indietro);
    dopo.addEventListener('click', avanti);
    chiudi.addEventListener('click', chiudiStoria);
    pausaB.addEventListener('click', () => {
        S.fermo = !S.fermo;
        if (!S.fermo && S.trascorso >= DURATA && S.i === correnti.length - 1) vai(0);
        pausaB.textContent = S.fermo ? T.riprendi : T.pausa;
    });
    questa.addEventListener('click', () => scarica(correnti[S.i], questa, T.scarica));
    // tenere premuto ferma il tempo, come nell'app
    palco.addEventListener('pointerdown', () => { S.tenuto = true; });
    addEventListener('pointerup', () => { S.tenuto = false; });
    addEventListener('pointercancel', () => { S.tenuto = false; });
    storia.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.preventDefault(); chiudiStoria(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); avanti(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); indietro(); }
        else if (e.key === 'Tab') {
            // il fuoco resta dentro la storia
            const giri = [...storia.querySelectorAll('button:not([disabled])')];
            const k = giri.indexOf(document.activeElement);
            if (e.shiftKey && k <= 0) { e.preventDefault(); giri[giri.length - 1].focus(); }
            else if (!e.shiftKey && k === giri.length - 1) { e.preventDefault(); giri[0].focus(); }
        }
    });

    /* ---------------------------------------------------- il ciclo */

    let ultimo = 0, prec = 0;
    function ciclo(ora) {
        requestAnimationFrame(ciclo);
        const t = (ora - t0) / 1000;
        const dt = Math.min(0.1, t - prec); prec = t;
        if (S.aperta) {
            if (!S.fermo && !S.tenuto) S.trascorso += dt;
            aggiornaTacche(Math.min(1, S.trascorso / DURATA));
            if (S.trascorso >= DURATA && !S.fermo) avanti();
            if (!calmo()) disegnaStoria(t);
            return;
        }
        if (calmo() || ora - ultimo < 1000 / 40) return;
        ultimo = ora;
        if (eroeVisibile) disegnaEroe(t);
        // prima le schede che stanno entrando, poi una per volta a giro
        const vis = [...visibili].map(i => correnti[i]).filter(Boolean);
        const entrano = vis.filter(c => t - c.nascita < 3);
        if (entrano.length) entrano.forEach(c => disegnaScheda(c, t));
        else if (vis.length) disegnaScheda(vis[turno++ % vis.length], t);
    }
    disegnaEroe(2.5);
    requestAnimationFrame(ciclo);
    addEventListener('resize', () => { if (calmo()) { disegnaEroe(2.5); if (S.aperta) disegnaStoria(0); } });

    /* ---------------------------------------------------- caricamento */

    const dici = (testo, errore = false) => { stato.textContent = testo; stato.classList.toggle('is-errore', errore); };
    let dati = null, statOra = null, annoOra = null;
    // copertine: si chiedono solo dopo il pulsante; poi, cambiando anno, si cercano da sole
    let consenso = false, cercando = null;
    const extraPerAnno = new Map();

    async function apri(f) {
        if (!f) return;
        if (typeof DecompressionStream === 'undefined') return dici(T.vecchio, true);
        zona.classList.add('is-occupata'); dici(T.apro);
        try {
            const byte = new Uint8Array(await f.arrayBuffer());
            dici(T.conto);
            dati = await W.leggiZip(byte);
            const anni = W.anni(dati.righe);
            if (!anni.length) throw new W.ErroreWrapped('vuoto');
            anniEl.replaceChildren(...anni.map(a => {
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'wr__bottone'; b.textContent = a; b.dataset.anno = a;
                b.addEventListener('click', () => mostra(a));
                return b;
            }));
            await document.fonts.load('800 100px "Nero Sans"').catch(() => {});
            consenso = false; extraPerAnno.clear(); copBottone.hidden = false; copBottone.disabled = false;
            mostra(anni[anni.length - 1]);
            carica.hidden = true; risultato.hidden = false;
            risultato.scrollIntoView({ behavior: calmo() ? 'auto' : 'smooth', block: 'start' });
        } catch (e) {
            console.warn('Wrapped:', e);
            const codice = e && e.codice in T.errori ? e.codice : 'generico';
            dici(T.errori[codice], true);
        } finally {
            zona.classList.remove('is-occupata'); file.value = '';
        }
    }

    function mostra(anno) {
        for (const b of anniEl.children) b.setAttribute('aria-pressed', String(+b.dataset.anno === anno));
        const s = W.calcola(dati.righe, anno, { fuso: -new Date().getTimezoneOffset(), tipo: dati.tipo });
        if (!s) return;
        statOra = s; annoOra = anno;
        costruisci(s, anno, extraPerAnno.get(anno) || null);
        dici(T.fatto(correnti.length));
        if (consenso && !extraPerAnno.has(anno)) cercaCopertine();
    }

    async function cercaCopertine() {
        if (!statOra || cercando) return;
        const s = statOra, anno = annoOra;
        consenso = true;
        cercando = new AbortController();
        copBottone.disabled = true;
        dici(T.cerco(0, s.campione.length));
        try {
            const extra = await arricchisci(W, s, { lingua, segnale: cercando.signal, avanza: (a, b) => { if (annoOra === anno) dici(T.cerco(a, b)); } });
            extraPerAnno.set(anno, extra);
            if (annoOra !== anno) return;
            costruisci(s, anno, extra);
            copBottone.hidden = true;
            dici(extra.fermato ? T.limite : extra.trovate ? T.trovate(extra.trovate, extra.cercate) : T.nessuna, !extra.trovate);
        } catch (e) {
            if (e.name !== 'AbortError') { console.warn('Wrapped, copertine:', e); dici(T.nessuna, true); }
        } finally {
            cercando = null; copBottone.disabled = false;
            if (consenso && annoOra !== anno && !extraPerAnno.has(annoOra)) cercaCopertine();
        }
    }

    function costruisci(s, anno, extra) {
        if (carte) carte.copertine(extra && extra.galleria ? extra.galleria : []);
        const eraAperta = S.aperta, dove = S.i;
        osservaSchede.disconnect(); visibili = new Set();
        correnti = schede(s, dati.nome, lingua, extra).map((scheda, i) => {
            const li = document.createElement('li');
            li.className = 'wr__scheda'; li.dataset.i = i;
            const canvas = document.createElement('canvas');
            canvas.width = VISTA[0]; canvas.height = VISTA[1];
            canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', scheda.testo);
            const bottone = document.createElement('button');
            bottone.type = 'button'; bottone.className = 'wr__bottone wr__bottone--piccolo'; bottone.textContent = T.scarica;
            li.append(canvas, bottone);
            const c = { i, li, canvas, scheda, inclina: [0, 0], nascita: null, file: `wrapped-${anno}-${String(i + 1).padStart(2, '0')}-${scheda.nome}.png` };
            bottone.addEventListener('click', () => scarica(c, bottone, T.scarica));
            canvas.addEventListener('click', () => apriStoria(i));
            li.addEventListener('pointermove', e => {
                if (calmo()) return;
                const r = canvas.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
                canvas.style.setProperty('--ry', `${x * 8}deg`); canvas.style.setProperty('--rx', `${-y * 8}deg`);
                c.inclina = [x, y];
            });
            li.addEventListener('pointerleave', () => { canvas.style.removeProperty('--rx'); canvas.style.removeProperty('--ry'); c.inclina = [0, 0]; });
            return c;
        });
        lista.replaceChildren(...correnti.map(c => c.li));
        lista.scrollLeft = 0;
        // prima di entrare in vista ogni scheda è già disegnata finita: chi non ha WebGL o ha il movimento ridotto la vede così
        correnti.forEach(c => { disegnaScheda(c, 2.5 + c.i); osservaSchede.observe(c.li); });
        if (eraAperta) { preparaTacche(); vai(Math.min(dove, correnti.length - 1)); }
    }

    /** La scheda a 1080×1920, finita, nello stesso istante dello sfondo. */
    function png(c) {
        const out = document.createElement('canvas');
        out.width = LATO[0]; out.height = LATO[1];
        rendi(out.getContext('2d'), LATO[0], LATO[1], c.scheda, calmo() ? 2.5 + c.i : adesso(), Infinity, [0, 0]);
        return new Promise(r => out.toBlob(r, 'image/png'));
    }
    async function scarica(c, bottone, etichetta) {
        if (!c) return;
        if (bottone) { bottone.disabled = true; bottone.textContent = T.salvo; }
        try {
            const blob = await png(c);
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob); a.download = c.file;
            document.body.append(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        } finally {
            if (bottone) { bottone.disabled = false; bottone.textContent = etichetta; }
        }
    }

    file.addEventListener('change', () => apri(file.files[0]));
    zona.addEventListener('dragover', e => { e.preventDefault(); zona.classList.add('is-sopra'); });
    zona.addEventListener('dragleave', () => zona.classList.remove('is-sopra'));
    zona.addEventListener('drop', e => { e.preventDefault(); zona.classList.remove('is-sopra'); apri(e.dataTransfer.files[0]); });
    guarda.addEventListener('click', () => apriStoria(0));
    copBottone.addEventListener('click', cercaCopertine);
    tutte.addEventListener('click', async () => {
        const etichetta = tutte.textContent;
        tutte.disabled = true;
        try { for (const c of correnti) { await scarica(c); await new Promise(r => setTimeout(r, 350)); } }
        finally { tutte.disabled = false; tutte.textContent = etichetta; }
    });
    altro.addEventListener('click', () => {
        if (cercando) cercando.abort();
        consenso = false; extraPerAnno.clear(); statOra = null; annoOra = null;
        risultato.hidden = true; carica.hidden = false; dati = null; correnti = []; lista.replaceChildren();
        osservaSchede.disconnect(); visibili = new Set(); dici('');
        file.focus();
    });
    // per le prove automatiche: stessa strada di un file scelto a mano
    radice.wrApri = apri;
    radice.wrStoria = apriStoria;
}

if (radice) avvia();
