/* Prisma: la home come un prisma regolare, visto da dentro.
   Ogni sezione della home è una faccia alta quanto lo schermo. La pagina scorre in verticale
   come sempre (rotella, touch, barra: tutto nativo); una pista alta N schermi tiene fermo il
   palco e traduce lo scorrimento in una rotazione sull'asse orizzontale: la faccia vista esce
   in alto, la successiva entra dal basso. Il prisma non si disegna: niente spigoli né bordi,
   solo prospettiva e pannelli che girano sopra il laghetto.

   Geometria (ricalcolata a ogni misura, mai fissa):
     N facce, prese dal DOM in ordine (M = max(N, 3), per avere sempre un solido)
     θ = 360° / M, R = (H / 2) / tan(π / M), con H = altezza del palco
     faccia i: rotateX(i·θ) translateZ(-R); solido: translateZ(R) rotateX(-p·θ)
   con p = scorrimento / H. Le facce guardano verso il centro e l'occhio sta dentro il solido:
   a riposo la faccia corrente è sul piano dello schermo, a misura piena; girando, quella vista
   passa sopra la testa e la successiva arriva da sotto.

   Quando lo scorrimento si ferma il prisma si assesta su una faccia (snap in JavaScript):
   oltre un terzo, o con una spinta decisa, va avanti; altrimenti torna indietro.
   Senza 3D, con movimento ridotto o "Ferma animazioni", su schermi stretti o bassi e per i
   crawler la home resta una pagina verticale normale. Questo script parte prima di nero.js:
   sposta le sezioni nelle facce e toglie a <main> la classe che accende il nastro orizzontale. */
(() => {
    'use strict';
    const root = document.documentElement;
    const main = document.querySelector('main.pagina--home');
    const K = window.OAKVX && window.OAKVX.prismaCalcoli;
    if (!main || !K || main.closest('.prism-pista')) return;

    const bot = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent);
    const adatto = matchMedia('(min-width: 821px) and (min-height: 560px)');
    const supporta = !!(window.CSS && CSS.supports && CSS.supports('transform-style', 'preserve-3d')
        && (CSS.supports('backface-visibility', 'hidden') || CSS.supports('-webkit-backface-visibility', 'hidden')));
    const calm = () => root.classList.contains('calm');
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    /* ------------------------------------------------------------------
       Struttura: sempre la stessa, così cambiare modalità è solo una classe.
       Il nastro orizzontale di nero.js parte da main.pagina: sulla home non serve più.
       ------------------------------------------------------------------ */
    const muro = document.querySelector('[data-muro]');
    const piede = document.querySelector('body > footer.colophon');
    const pista = document.createElement('div');
    const palco = document.createElement('div');
    const solido = document.createElement('div');
    pista.className = 'prism-pista';
    palco.className = 'prism-palco';
    solido.className = 'prism-solido';
    pista.append(palco);
    palco.append(solido);
    (muro || main).before(pista);

    const facce = [];
    const faccia = el => {
        const f = document.createElement('div');
        f.className = 'prism-faccia';
        f.tabIndex = -1;
        f.dataset.prismFaccia = String(facce.length);
        el.before(f);
        f.append(el);
        facce.push(f);
        return f;
    };
    const corpo = [...main.children].filter(el => !el.matches('script, template, style'));
    main.classList.remove('pagina');
    main.classList.add('prism-main');
    if (muro) solido.append(faccia(muro));
    solido.append(main);
    corpo.forEach(el => main.append(faccia(el)));
    if (piede) solido.append(faccia(piede));

    const N = facce.length;
    if (!N) return;
    let G = K.geometria(N, innerHeight);

    // la riga di avanzamento, come nelle altre pagine (stessa grafica del nastro)
    const segno = document.createElement('div');
    segno.className = 'pannelli-indice prism-indice t-meta';
    segno.setAttribute('aria-hidden', 'true');
    segno.innerHTML = '<span>01</span><i><b></b></i><span>' + String(N).padStart(2, '0') + '</span>';
    document.body.append(segno);
    const barra = segno.querySelector('b');

    /* ------------------------------------------------------------------
       Stato e misure. Le letture del DOM stanno qui, mai nel giro di rotazione.
       ------------------------------------------------------------------ */
    let attivo = false;
    let H = innerHeight, inizio = 0;
    let attuale = -1;
    const vista = facce.map(() => -1);
    const conParole = facce.map(f => !!f.querySelector('[data-scorri-parole]'));

    const vorrebbe = () => supporta && !bot && adatto.matches && !calm();
    const progresso = () => clamp((scrollY - inizio) / H, 0, N - 1);
    const indiceDi = el => {
        const f = el && el.closest ? el.closest('.prism-faccia') : null;
        return f ? Number(f.dataset.prismFaccia) : -1;
    };

    function misura() {
        H = palco.clientHeight || innerHeight;
        G = K.geometria(N, H);
        palco.style.perspective = G.prospettiva.toFixed(1) + 'px';
        facce.forEach((f, i) => { f.style.transform = K.faccia(i, G); });
        pista.style.height = (N * H) + 'px';
        inizio = pista.getBoundingClientRect().top + scrollY;
        misuraPezzi();
    }

    /* ------------------------------------------------------------------
       Elastico. Lo scroll dà solo il bersaglio: il solido lo insegue con una molla
       (un po' di ritardo, un piccolo rimbalzo quando si ferma), e dentro ogni faccia i
       blocchi (titoli, righe, schede) inseguono il solido ciascuno con la propria molla.
       Chi sta dalla parte che arriva dopo è più morbido: la faccia si allunga mentre gira
       e si ricompatta quando si ferma. Si scrive solo `translate`, che si somma alle
       trasformazioni delle animazioni già presenti.
       ------------------------------------------------------------------ */
    const ROT_K = 190, ROT_C = K.smorza(190, 0.62);
    const BLOCCHI = [
        '.muro__titolo', '.muro__piede > *',
        ':scope > .sezione-testa > *', ':scope > .manifesto > *', ':scope.manifesto > *',
        '.progetto', '.archivio__piede', '.tappa',
        '.cantiere__numero', '.cantiere__dati > div', '.prism-log__titolo', '.prism-log__elenco > li',
        '.cantiere__grafico', '.cantiere__skyline', '.cantiere__asse',
        '.colophon__testa > *', '.colophon__corpo > *', '.colophon__griglia > div',
    ].join(', ');
    const pezzi = facce.map(f => {
        const sec = f.firstElementChild;
        if (!sec) return [];
        const visti = new Set();
        return [...sec.querySelectorAll(BLOCCHI)]
            .filter(el => !el.closest('.mascotte, .progetto__anteprima') && !visti.has(el) && visti.add(el))
            // un blocco dentro un altro blocco si muoverebbe due volte
            .filter((el, _, tutti) => !tutti.some(a => a !== el && a.contains(el)))
            .map(el => ({ el, pos: 0.5, x: 0, v: 0, scritto: '' }));
    });

    // posizione verticale di ogni blocco nella sua faccia (0 in alto, 1 in basso), dall'impaginazione
    function misuraPezzi() {
        pezzi.forEach((lista, j) => lista.forEach(b => {
            let y = 0, el = b.el;
            while (el && el !== facce[j]) { y += el.offsetTop; el = el.offsetParent; }
            b.pos = clamp((y + b.el.offsetHeight / 2) / H, 0, 1);
        }));
    }

    let pd = 0, vd = 0, pt = 0, giroId = 0, tPrec = 0;

    /* ------------------------------------------------------------------
       Versione leggera, per i computer che non ce la fanno: la faccia gira tutta d'un pezzo, già
       dipinta, e i blocchi e le parole non si muovono per conto loro. L'impaginazione è la stessa,
       quindi si può passare di qua a pagina aperta. Si parte così se il laghetto ricorda un computer
       lento; altrimenti lo decidono i fotogrammi veri, mentre si gira.
       ------------------------------------------------------------------ */
    let piano = false;
    const lento = K.creaLentezza();
    function alleggerisci() {
        if (piano) return;
        piano = true;
        root.classList.add('prism-piano');
        rimettiPezzi();
        vista.fill(-1);
        facce.forEach(f => f.style.removeProperty('--prism-vista'));
    }
    function rimettiPezzi() {
        pezzi.forEach(l => l.forEach(b => { b.x = pd; b.v = 0; if (b.scritto) { b.scritto = ''; b.el.style.translate = ''; } }));
    }

    function scriviSolido(p) {
        solido.style.transform = K.solido(p, G);
        for (let j = 0; j < N; j++) {
            const d = Math.abs(p - j);
            const v = d < 1.5 ? +(1 - d).toFixed(3) : -1;
            if (v === vista[j]) continue;
            vista[j] = v;
            const f = facce[j];
            // un po' di buio quando la faccia si inclina: la profondità si legge meglio
            f.style.opacity = v < -0.49 ? '0' : (1 - Math.min(1, d) * 0.35).toFixed(3);
            if (conParole[j] && !piano) f.style.setProperty('--prism-vista', Math.max(0, v).toFixed(3));
        }
    }

    function scriviStato(p) {
        barra.style.transform = `scaleX(${(N > 1 ? p / (N - 1) : 0).toFixed(4)})`;
        const i = clamp(Math.round(p), 0, N - 1);
        if (i !== attuale) {
            if (attuale >= 0) facce[attuale].classList.remove('prism-faccia--attiva');
            attuale = i;
            facce[i].classList.add('prism-faccia--attiva');
            segno.firstElementChild.textContent = String(i + 1).padStart(2, '0');
        }
    }

    // blocchi: inseguono il solido; quelli lontani dallo schermo tornano a posto
    function muoviPezzi(dt) {
        let vivi = false;
        const giu = vd >= 0;
        const max = H * 0.08;
        for (let j = 0; j < N; j++) {
            const vicina = Math.abs(pd - j) < 1.25;
            for (const b of pezzi[j]) {
                if (vicina) {
                    // la coda del movimento è più morbida della testa
                    const coda = giu ? b.pos : 1 - b.pos;
                    const k = 300 - coda * 190;
                    [b.x, b.v] = K.molla(b.x, b.v, pd, k, K.smorza(k, 0.55), dt);
                    if (Math.abs(b.x - pd) < 2e-4 && Math.abs(b.v) < 2e-3) { b.x = pd; b.v = 0; }
                    else vivi = true;
                } else { b.x = pd; b.v = 0; }
                const dy = clamp((pd - b.x) * H * 0.45, -max, max);
                const val = Math.abs(dy) < 0.15 ? '' : `0 ${dy.toFixed(1)}px`;
                if (val !== b.scritto) { b.scritto = val; b.el.style.translate = val; }
            }
        }
        return vivi;
    }

    function giro(ora) {
        giroId = 0;
        if (!attivo) return;
        if (tPrec && !piano && lento((ora - tPrec) / 1000)) alleggerisci();
        const dt = tPrec ? Math.min(0.1, (ora - tPrec) / 1000) : 1 / 60;
        tPrec = ora;
        [pd, vd] = K.molla(pd, vd, pt, ROT_K, ROT_C, dt);
        let fermo = Math.abs(pd - pt) < 1e-4 && Math.abs(vd) < 1e-3;
        if (fermo) { pd = pt; vd = 0; }
        scriviSolido(pd);
        const pezziVivi = !piano && muoviPezzi(dt);
        if (!fermo || pezziVivi) giroId = requestAnimationFrame(giro);
        else tPrec = 0;
    }

    // nuovo bersaglio dallo scroll; `subito` salta la molla (arrivo, ridimensionamento, salti)
    function bersaglio(p, subito = false) {
        pt = p;
        scriviStato(p);
        if (subito) {
            pd = p; vd = 0;
            rimettiPezzi();
            scriviSolido(p);
            return;
        }
        if (!giroId) giroId = requestAnimationFrame(giro);
    }

    let raf = 0;
    // la posizione letta quando arriva lo scorrimento: nel fotogramma costerebbe un ricalcolo della pagina
    let yVisto = 0;
    const inProgresso = y => clamp((y - inizio) / H, 0, N - 1);
    const disegna = () => { raf = 0; if (attivo) bersaglio(inProgresso(yVisto)); };
    const chiedi = () => { if (!raf) raf = requestAnimationFrame(disegna); };

    /* ------------------------------------------------------------------
       Movimento verso una faccia: animazione morbida e interrompibile.
       ------------------------------------------------------------------ */
    let anim = 0, attesoY = -1, destinazione = 0;
    const fineAnim = () => { if (anim) cancelAnimationFrame(anim); anim = 0; attesoY = -1; };
    const scorriA = y => { attesoY = Math.round(y); scrollTo({ top: y, behavior: 'instant' }); };
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    function vaiA(i, { liscio = true, spinta = false, poi } = {}) {
        if (!attivo) return;
        i = clamp(Math.round(i), 0, N - 1);
        fineAnim();
        destinazione = i;
        const da = scrollY, a = inizio + i * H, delta = a - da;
        if (!liscio || calm() || Math.abs(delta) < 1) {
            scorriA(a);
            bersaglio(progresso(), !liscio || calm());
            attesoY = -1;
            poi?.();
            return;
        }
        const durata = K.durata(delta / H);
        const curva = spinta ? easeOut : easeInOut;
        const t0 = performance.now();
        const passo = ora => {
            const k = Math.min(1, (ora - t0) / durata);
            const y = da + delta * curva(k);
            scorriA(y);
            bersaglio(inProgresso(y));
            if (k < 1) anim = requestAnimationFrame(passo);
            else { anim = 0; attesoY = -1; poi?.(); }
        };
        anim = requestAnimationFrame(passo);
    }

    /* ------------------------------------------------------------------
       Snap: quando lo scorrimento si ferma (~120 ms) si sceglie la faccia.
       ------------------------------------------------------------------ */
    const ATTESA = 120;
    const SOGLIA_VELOCITA = 1.2;   // facce al secondo (circa 1000 px/s): oltre, la scrollata è decisa
    let snap = true, ultimaScelta = null;
    let tocco = false, timer = 0, verso = 0, velocita = 0, picco = 0, ultimoT = 0, ultimoPs = 0;

    function assesta() {
        timer = 0;
        if (!attivo || tocco || anim || !snap || root.classList.contains('indice-aperto')) return;
        const p = progresso();
        const frac = p - Math.floor(p + 1e-4);
        if (frac < 0.002 || frac > 0.998) {
            const giusto = inizio + Math.round(p) * H;
            if (Math.abs(scrollY - giusto) > 0.5) vaiA(Math.round(p), { liscio: false });
            return;
        }
        const forza = picco;
        picco = 0;
        const meta = K.scegli(p, verso, forza, N, SOGLIA_VELOCITA);
        // la spinta continua nel verso in cui si andava; tornare indietro è un movimento nuovo
        const avanti = (meta > p) === (verso >= 0);
        ultimaScelta = { da: +p.toFixed(3), a: meta, verso, forza: +forza.toFixed(2) };
        vaiA(meta, { spinta: avanti });
    }

    function suScroll() {
        if (!attivo) return;
        const y = yVisto = scrollY;
        chiedi();
        if (anim) {
            // lo scorrimento che arriva dall'animazione stessa non conta
            if (attesoY >= 0 && Math.abs(y - attesoY) <= 2) return;
            fineAnim();
        }
        const ora = performance.now(), p = (y - inizio) / H;
        const dt = Math.max(1, ora - ultimoT);
        if (ultimoT && dt < 250) {
            const v = (p - ultimoPs) / (dt / 1000);
            velocita = velocita * 0.5 + v * 0.5;
        } else { velocita = 0; picco = 0; }
        // l'inerzia nativa rallenta fino a zero: conta la punta del gesto, nel verso in cui si va
        if (Math.sign(velocita) !== Math.sign(picco)) picco = velocita;
        else if (Math.abs(velocita) > Math.abs(picco)) picco = velocita;
        if (p !== ultimoPs) verso = Math.sign(p - ultimoPs) || verso;
        ultimoT = ora; ultimoPs = p;
        clearTimeout(timer);
        timer = setTimeout(assesta, ATTESA);
    }

    // la rotella resta quella nativa: si ferma solo lo scroll "con inerzia" di nero.js,
    // che sulla home riscriverebbe lo scorrimento fotogramma per fotogramma
    function suRotella(e) {
        if (!attivo || e.ctrlKey) return;
        fineAnim();
        e.stopImmediatePropagation();
    }

    function suTasto(e) {
        if (!attivo || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        if (root.classList.contains('indice-aperto')) return;
        const t = e.target;
        if (t && t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], dialog, [role="dialog"]')) return;
        // tasti premuti di fila durante il movimento si sommano alla faccia di arrivo
        const qui = anim ? destinazione : Math.round(progresso());
        let meta = null;
        switch (e.key) {
            case 'ArrowDown': case 'PageDown': meta = qui + 1; break;
            case 'ArrowUp': case 'PageUp': meta = qui - 1; break;
            case ' ': case 'Spacebar':
                if (t && t.closest && t.closest('button, summary, [role="button"]')) return;
                meta = e.shiftKey ? qui - 1 : qui + 1; break;
            case 'Home': meta = 0; break;
            case 'End': meta = N - 1; break;
            default: return;
        }
        e.preventDefault();
        meta = clamp(meta, 0, N - 1);
        vaiA(meta, { poi: () => mettiFuoco(meta) });
    }

    // il fuoco va sulla faccia arrivata, solo se era già dentro il prisma (o sul documento)
    function mettiFuoco(i) {
        const a = document.activeElement;
        if (a && a !== document.body && !solido.contains(a)) return;
        if (a && indiceDi(a) === i) return;
        try { facce[i].focus({ preventScroll: true }); } catch { facce[i].focus(); }
    }

    // con Tab il fuoco può finire su una faccia girata: il prisma la porta davanti
    function suFuoco(e) {
        if (!attivo) return;
        const i = indiceDi(e.target);
        if (i < 0 || i === Math.round(pt) && !anim) return;
        vaiA(i);
    }

    /* ------------------------------------------------------------------
       Ancore: #lavori, #commit-sito, #main… portano alla faccia giusta.
       ------------------------------------------------------------------ */
    function facciaDaHash(hash) {
        if (!hash || hash.length < 2) return -1;
        let el = null;
        try { el = document.getElementById(decodeURIComponent(hash.slice(1))); } catch { return -1; }
        if (!el) return -1;
        if (el === main) return indiceDi(main.querySelector('.prism-faccia'));
        return indiceDi(el);
    }

    function suClic(e) {
        if (!attivo || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target.closest && e.target.closest('a[href*="#"]');
        if (!a || a.target === '_blank') return;
        const url = new URL(a.href, location.href);
        if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
        const i = facciaDaHash(url.hash);
        if (i < 0) return;
        e.preventDefault();
        if (location.hash !== url.hash) history.pushState(null, '', url.hash);
        vaiA(i, { poi: () => mettiFuoco(i) });
    }

    function suHash() {
        if (!attivo) return;
        const i = facciaDaHash(location.hash);
        if (i >= 0) vaiA(i);
    }

    /* ------------------------------------------------------------------
       Mascotte del piede: nero.js le siede sulle lettere misurando la firma con
       getBoundingClientRect, che dentro una faccia inclinata dà misure proiettate.
       Qui si rimisura con le coordinate di impaginazione, che le rotazioni non toccano.
       ------------------------------------------------------------------ */
    function mascotte() {
        const banda = piede && piede.querySelector(':scope > .mascotte');
        const firma = piede && piede.querySelector('.colophon__firma');
        if (!banda || !firma) return;
        let scrivo = false;
        const posa = () => {
            if (!attivo || scrivo) return;
            const cs = getComputedStyle(firma);
            let tx = 0, ty = 0;
            if (cs.transform && cs.transform !== 'none') { const m = new DOMMatrixReadOnly(cs.transform); tx = m.m41; ty = m.m42; }
            const val = {
                '--firma-x': Math.round(firma.offsetLeft + tx + piede.clientLeft) + 'px',
                '--firma-y': Math.round(firma.offsetTop + ty + piede.clientTop) + 'px',
                '--firma-w': Math.round(firma.offsetWidth) + 'px',
                '--firma-fs': parseFloat(cs.fontSize).toFixed(1) + 'px',
            };
            scrivo = true;
            for (const [k, v] of Object.entries(val)) if (banda.style.getPropertyValue(k) !== v) banda.style.setProperty(k, v);
            scrivo = false;
        };
        new MutationObserver(() => { if (!scrivo) requestAnimationFrame(posa); }).observe(banda, { attributes: true, attributeFilter: ['style'] });
        posaMascotte = posa;
        posa();
    }
    let posaMascotte = () => {};

    /* ------------------------------------------------------------------
       Accensione e spegnimento: si passa da una modalità all'altra restando
       sulla stessa sezione.
       ------------------------------------------------------------------ */
    function sezioneLineare() {
        // la faccia che occupa la parte alta dello schermo nella pagina verticale
        let meglio = 0;
        facce.forEach((f, i) => {
            const el = f.firstElementChild;
            if (el && el.getBoundingClientRect().top <= innerHeight * 0.35) meglio = i;
        });
        return meglio;
    }

    function accendi() {
        if (attivo) return;
        try { if (/^[3-6],/.test(localStorage.getItem('oakvx-lago-livello') || '')) alleggerisci(); } catch { /* niente memoria */ }
        const da = sezioneLineare();
        attivo = true;
        root.classList.add('prism-on');
        misura();
        vista.fill(-1);
        attuale = -1;
        scorriA(inizio + da * H);
        attesoY = -1;
        bersaglio(progresso(), true);
        posaMascotte();
    }

    function spegni() {
        if (!attivo) return;
        const i = Math.round(pt);
        fineAnim();
        clearTimeout(timer);
        if (giroId) cancelAnimationFrame(giroId);
        giroId = 0; tPrec = 0;
        rimettiPezzi();
        attivo = false;
        root.classList.remove('prism-on');
        pista.style.height = '';
        palco.style.perspective = '';
        solido.style.transform = '';
        facce.forEach(f => { f.style.transform = ''; f.style.opacity = ''; f.style.removeProperty('--prism-vista'); f.classList.remove('prism-faccia--attiva'); });
        const el = facce[i] && facce[i].firstElementChild;
        if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    }

    function valuta() {
        try {
            if (vorrebbe()) {
                if (!attivo) accendi();
                else {
                    const i = Math.round(progresso());
                    misura();
                    scorriA(inizio + i * H);
                    attesoY = -1;
                    vista.fill(-1);
                    bersaglio(progresso(), true);
                    posaMascotte();
                }
            } else spegni();
        } catch (err) {
            // se qualcosa va storto la home resta lineare e usabile
            console.warn('Prisma non disponibile', err);
            attivo = true; spegni();
        }
    }

    // parole del manifesto: si accendono una dopo l'altra mentre la faccia arriva
    function paroleManifesto() {
        document.querySelectorAll('[data-scorri-parole]').forEach(b => {
            const parole = b.querySelectorAll('.p-scorri');
            const n = Math.max(1, parole.length - 1);
            parole.forEach((w, k) => w.style.setProperty('--prism-k', (k / n).toFixed(3)));
        });
    }

    addEventListener('scroll', suScroll, { passive: true });
    addEventListener('wheel', suRotella, { capture: true, passive: true });
    addEventListener('touchstart', () => { tocco = true; picco = 0; fineAnim(); clearTimeout(timer); }, { passive: true });
    const lascia = () => { tocco = false; clearTimeout(timer); timer = setTimeout(assesta, ATTESA); };
    addEventListener('touchend', lascia, { passive: true });
    addEventListener('touchcancel', lascia, { passive: true });
    addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') fineAnim(); }, { passive: true });
    addEventListener('keydown', suTasto);
    document.addEventListener('click', suClic);
    document.addEventListener('focusin', suFuoco);
    addEventListener('hashchange', suHash);
    addEventListener('popstate', suHash);

    let rt = 0;
    addEventListener('resize', () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(valuta); });
    adatto.addEventListener?.('change', valuta);
    addEventListener('nero:movimento', valuta);

    valuta();
    // dopo nero.js: le parole del manifesto e le mascotte esistono solo da lì in poi
    let fatto = false;
    const primaVolta = () => {
        if (fatto) return;
        fatto = true;
        paroleManifesto();
        mascotte();
        if (attivo && location.hash) { const i = facciaDaHash(location.hash); if (i >= 0) vaiA(i, { liscio: false }); }
    };
    if (document.readyState === 'complete') primaVolta();
    else document.addEventListener('DOMContentLoaded', primaVolta, { once: true });
    // il browser può riportare lo scorrimento di una visita precedente: si riparte da una faccia intera
    addEventListener('load', () => {
        primaVolta();
        if (!attivo) return;
        valuta();
        const i = facciaDaHash(location.hash);
        if (i >= 0) vaiA(i, { liscio: false });
        else if (Math.abs(progresso() - Math.round(progresso())) > 0.002) vaiA(Math.round(progresso()), { liscio: false });
    });

    // per i test e per il debug: sola lettura
    window.__prisma = {
        get attivo() { return attivo; },
        get facce() { return N; },
        get progresso() { return attivo ? progresso() : null; },
        get faccia() { return attuale; },
        // l'angolo davvero disegnato (insegue il progresso con la molla)
        get visto() { return attivo ? pd : null; },
        get geometria() { return { N, M: G.m, theta: G.theta, R: G.r, H }; },
        get ultimaScelta() { return ultimaScelta; },
        vai: i => vaiA(i),
        // solo per le prove automatiche: ferma l'assestamento per fotografare una rotazione a metà
        set snap(v) { snap = !!v; },
    };
})();
