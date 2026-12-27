/* Si cambia pagina senza spegnere l'acqua: si scarica quella nuova, si monta, si passa dentro la «o».
   Gli indirizzi sono veri e ogni pagina è intera: se qualcosa non torna, si segue il link come al solito.

   Ogni voce della cronologia ha uno stato { i, k, y, da, prima }: i è l'ordine (dice se si va avanti o indietro),
   k il suo nome, y dov'era lo scorrimento, da quale link si è usciti, prima l'indirizzo della pagina di prima. */
import { daRiquadro } from './lettera-o.js';
import { apri, chiudi, tuttoAperto } from './passaggio.js';

const ALTROVE = /^\/(en\/)?(magazzino|gioco)(\/|$)/;
const PAZIENZA = 6000;       // ms: oltre, si lascia fare al browser
const pulito = u => u.pathname.replace(/index\.html$/, '').replace(/([^/])$/, '$1/') + u.search;
const solo = u => pulito(u).split('?')[0];
export const stessaPagina = (a, b) => a.origin === b.origin && pulito(a) === pulito(b);

/** l'indirizzo da aprire passando dentro la «o», o null se il link lo deve seguire il browser */
export function daSeguire(e, link, qui) {
    if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
    if (link.target && link.target !== '_self' || link.hasAttribute('download') || link.dataset.lingua) return null;
    const u = new URL(link.href, qui);
    if (u.origin !== qui.origin || ALTROVE.test(u.pathname) || !/(\/|\.html)$/.test(u.pathname) || stessaPagina(u, qui)) return null;
    return u;
}

/* quello che nella testa del documento cambia da una pagina all'altra */
const TESTA = 'meta[name="description"], meta[name="robots"], meta[property], meta[name^="twitter:"], link[rel="canonical"], link[rel="alternate"], script[type="application/ld+json"], #seo-translations';
/* da dove parte la «o» quando si clicca una scritta: una lettera piccola nel mezzo */
const PICCOLA = 26;

/** pagine: { carica(modulo), monta(radice), smonta(), finta(y|null), scena(y), salto() }, le dà avvio.js */
export function avviaRotte(sito, pagine) {
    const { acqua } = sito, root = document.documentElement;
    const strato = document.querySelector('[data-acqua-strato]'), ferma = document.querySelector('.acqua-ferma');
    const scaricate = new Map(), ricordi = new Map();
    let radice = document.getElementById('pagina'), qui = new URL(location.href), giro = 0, corrente = null;

    /* voce è sempre quella della pagina che si vede: fra un «indietro» e l'arrivo la cronologia è già più avanti di lei */
    const instanza = dati => ({ k: Math.random().toString(36).slice(2, 9), ...dati });
    let voce = history.state?.k ? history.state : instanza({ i: 0 });
    history.replaceState(voce, '');
    function ricorda(dati) {
        voce = { ...voce, y: Math.round(scrollY), ...dati };
        ricordi.set(voce.k, voce);
        if (history.state?.k === voce.k) history.replaceState(voce, '');
    }
    /* la posizione la rimettiamo sempre noi: anche ricaricando, o tornando qui da un altro sito */
    history.scrollRestoration = 'manual';
    if (voce.y) { scrollTo({ top: voce.y, behavior: 'instant' }); pagine.salto(); }
    /* aprendo una pagina a un'àncora ci si arriva subito: si scivola solo dopo, cliccando */
    const scivola = () => setTimeout(() => root.classList.add('scivola'), 60);
    if (document.readyState === 'complete') scivola(); else addEventListener('load', scivola, { once: true });
    addEventListener('pagehide', () => { if (!corrente) ricorda(); });
    let presto = 0;
    addEventListener('scroll', () => {
        clearTimeout(presto);
        presto = setTimeout(() => { if (!corrente) ricorda(); }, 250);
    }, { passive: true });

    /* ---- scaricare: una volta sola per indirizzo, e appena si capisce che serve */
    function scarica(url) {
        const chi = pulito(url);
        if (!scaricate.has(chi)) {
            const p = fetch(url.pathname + url.search, { signal: AbortSignal.timeout?.(PAZIENZA) }).then(async r => {
                if (!r.ok || !/text\/html/.test(r.headers.get('content-type') || '')) return null;
                const testo = await r.text(), modulo = testo.match(/ id="pagina"[^>]* data-modulo="(\w+)"/)?.[1];
                // le pagine ancora di prima non hanno data-modulo: ci si va nel modo normale
                if (!modulo || !/<html[^>]* data-sito/.test(testo)) return null;
                await pagine.carica(modulo);
                return testo;
            }).catch(() => null);
            scaricate.set(chi, p);
            p.then(t => { if (t === null) scaricate.delete(chi); });
        }
        return scaricate.get(chi);
    }
    const prefigura = e => {
        const u = daSeguire({ button: 0 }, e.target.closest?.('a[href]'), qui);
        if (u) scarica(u);
    };
    const parsimonioso = navigator.connection?.saveData;
    let sfiorato = 0;
    if (!parsimonioso) {
        document.addEventListener('pointerover', e => { clearTimeout(sfiorato); if (e.pointerType === 'mouse') sfiorato = setTimeout(prefigura, 70, e); }, { passive: true });
        document.addEventListener('focusin', prefigura);
    }
    document.addEventListener('pointerdown', prefigura, { passive: true });

    /* ---- le «o»: da quale elemento si parte, o su quale ci si richiude */
    const lettera = el => el?.querySelector?.('.porta-o') || el;
    const eO = el => !!el?.classList?.contains('porta-o');
    function riquadro(el) {
        const o = lettera(el), r = o?.isConnected && o.getBoundingClientRect();
        if (!r || !r.width || r.bottom < 0 || r.top > innerHeight) return daRiquadro({ left: innerWidth / 2 - PICCOLA / 2, top: innerHeight / 2, width: PICCOLA, height: 0 });
        if (eO(o)) return daRiquadro({ left: r.left, top: r.top, width: o.offsetWidth, height: r.height, ...centrato(r, o) });
        return daRiquadro({ left: r.left + r.width / 2 - PICCOLA / 2, top: r.top + r.height / 2, width: PICCOLA, height: 0 });
    }
    // sotto il dito la porta è un po' più grande e storta: il riquadro si prende intorno al suo centro
    const centrato = (r, o) => ({ left: r.left + r.width / 2 - o.offsetWidth / 2, top: r.top + r.height / 2 - o.offsetHeight / 2, height: o.offsetHeight });
    const tutti = r => [...r.querySelectorAll('a[href]')];

    /* ---- lo scambio */
    function testaDi(doc) {
        document.title = doc.title;
        for (const e of document.head.querySelectorAll(TESTA)) e.remove();
        document.head.append(...[...doc.head.querySelectorAll(TESTA)].map(e => document.adoptNode(e)));
        root.dataset.langEnUrl = doc.documentElement.dataset.langEnUrl || '';
        document.body.dataset.pagina = doc.body.dataset.pagina || '';
        const attesa = doc.querySelector('[data-acqua-strato]').style.getPropertyValue('--attesa');
        if (attesa) strato.style.setProperty('--attesa', attesa); else strato.style.removeProperty('--attesa');
    }
    function fuoco(el) {
        if (!el) return;
        if (!el.matches('a, button, input')) el.tabIndex = -1;
        el.focus({ preventScroll: true });
    }

    const concludi = async () => { while (corrente) { corrente.finisci(); await corrente.fatto; } };

    /** come: 'apri' | 'chiudi' | 'subito'. da: riquadro di partenza. arrivo: la voce della cronologia dove si va, se c'è già;
        se no se ne aggiunge una, e uscita dice da quale link si è partiti.
        dove(radice): a che altezza si arriva. su(radice): l'elemento su cui la «o» si richiude */
    async function vai(url, { come, da, arrivo, uscita, dove, su, segue }) {
        const mio = ++giro;
        await concludi();
        const testo = await scarica(url);
        if (mio !== giro) return;
        // non è una delle nostre, o non arriva: ci pensa il browser
        if (testo === null) { if (arrivo) location.reload(); else location.assign(url.href); return; }
        const doc = new DOMParser().parseFromString(testo, 'text/html');
        const vecchia = radice, nuova = document.adoptNode(doc.getElementById('pagina')), yPrima = scrollY;
        const calmo = sito.calmo();
        let liberato;
        corrente = { finisci() {}, fatto: new Promise(ok => { liberato = ok; }) };

        const vecchioQui = qui;
        ricorda(arrivo ? {} : { da: uscita });
        if (arrivo) voce = arrivo;
        else {
            voce = instanza({ i: (history.state?.i ?? voce.i) + 1, prima: solo(vecchioQui) });
            history.pushState(voce, '', url.href);
        }
        qui = new URL(url.href);
        pagine.smonta();
        try {
            await scambia();
        } catch (e) {
            // la pagina nuova non si è montata: l'indirizzo è già il suo, si carica nel modo normale
            console.error(e);
            liberato(); corrente = null;
            return location.reload();
        }
        ricorda();
        const bersaglio = !arrivo && url.hash.length > 1 && radice.querySelector('#' + CSS.escape(decodeURIComponent(url.hash.slice(1))));
        fuoco(su?.(radice) || bersaglio || radice.querySelector('h1'));
        corrente = null;
        liberato();
        dispatchEvent(new CustomEvent('sito:pagina'));

        async function scambia() {
            const acquaFerma = come !== 'subito' && !calmo && !root.classList.contains('foto');
            if (acquaFerma) {
                acqua.copia(ferma);
                ferma.style.setProperty('--attesa', getComputedStyle(strato).getPropertyValue('--attesa') || 'var(--adesso)');
            }
            testaDi(doc);
            vecchia.removeAttribute('id');
            nuova.classList.add('pagina--arriva');
            nuova.style.visibility = 'hidden';
            vecchia.after(nuova);
            radice = nuova;
            pagine.monta(nuova);
            const y = Math.max(0, Math.round(dove(nuova)));
            const inPosto = () => {
                nuova.classList.remove('pagina--arriva');
                nuova.style.visibility = nuova.style.clipPath = '';
                pagine.finta(null);
                scrollTo({ top: y, behavior: 'instant' });
                pagine.salto();
            };
            if (come === 'subito' || calmo) {
                vecchia.remove(); inPosto();
                if (!root.classList.contains('foto')) acqua.segui(pagine.scena(scrollY), 0, true);
            } else if (come === 'apri') {
                // la pagina di prima resta dov'è con l'acqua di prima; acqua viva e pagina nuova si vedono solo dentro la «o»
                nuova.scrollTop = y;
                pagine.finta(y);
                const { v: [x, z, k], ...resto } = pagine.scena(y);
                if (acquaFerma) { ferma.hidden = false; strato.style.zIndex = 3; acqua.segui({ ...resto, v: [x, z, k] }, 0, true); }
                nuova.style.visibility = '';
                const porta = lettera(segue);
                if (eO(porta)) porta.style.visibility = 'hidden';
                const o = apri(da, acquaFerma ? [strato, nuova] : [nuova], { ogni: e => acquaFerma && acqua.inquadra([x * e, z * e, 1 + (k - 1) * e]) });
                corrente.finisci = o.finisci;
                await o.fine;
                vecchia.remove(); inPosto();
                strato.style.zIndex = strato.style.clipPath = '';
                ferma.hidden = true;
            } else {
                // la pagina nuova va al suo posto; quella di prima, con la sua acqua, si chiude nella «o»
                const taglio = tuttoAperto();
                vecchia.classList.add('pagina--parte');
                vecchia.style.clipPath = taglio;
                vecchia.scrollTop = yPrima;
                if (acquaFerma) { ferma.hidden = false; ferma.style.zIndex = 3; ferma.style.clipPath = taglio; }
                inPosto();
                if (acquaFerma) acqua.segui(pagine.scena(scrollY), 0, true);
                const porta = lettera(su?.(nuova));
                if (eO(porta)) porta.style.visibility = 'hidden';
                const o = chiudi(() => riquadro(porta), acquaFerma ? [ferma, vecchia] : [vecchia]);
                corrente.finisci = o.finisci;
                await o.fine;
                vecchia.remove();
                if (eO(porta)) porta.style.visibility = '';
                ferma.hidden = true;
                ferma.style.zIndex = ferma.style.clipPath = '';
            }
        }
    }

    const alBersaglio = url => r => {
        const b = url.hash.length > 1 && r.querySelector('#' + CSS.escape(decodeURIComponent(url.hash.slice(1))));
        return b ? b.getBoundingClientRect().top - r.getBoundingClientRect().top + r.scrollTop : 0;
    };

    document.addEventListener('click', e => {
        const link = e.target.closest?.('a[href]'), url = daSeguire(e, link, qui);
        if (!url) return;
        e.preventDefault();
        if ('torna' in link.dataset) {
            // se la pagina di prima è quella si torna davvero indietro, al punto esatto
            if (voce.prima === solo(url) && !corrente) return history.back();
            const caso = radice.dataset.modulo, porta = r => r.querySelector(`[data-porta="${caso}"]`);
            return void vai(url, {
                come: 'chiudi', su: porta,
                dove: r => { const p = porta(r); return p ? p.getBoundingClientRect().top - r.getBoundingClientRect().top + r.scrollTop - innerHeight * 0.6 : 0; }
            });
        }
        vai(url, { come: 'apri', da: riquadro(link), segue: link, uscita: tutti(radice).indexOf(link), dove: alBersaglio(url) });
    });

    addEventListener('popstate', async e => {
        await concludi();
        const url = new URL(location.href), stato = history.state;
        if (stessaPagina(url, qui)) {
            giro++;   // se si stava andando altrove, non più
            if (stato?.k === voce.k) return;
            ricorda();
            if (!stato?.k) {   // un'àncora appena cliccata: a scorrere ci pensa il browser
                voce = instanza({ i: voce.i + 1 });
                return history.replaceState(voce, '');
            }
            voce = ricordi.get(stato.k) || stato;
            if (voce.y !== undefined) { scrollTo({ top: voce.y, behavior: 'instant' }); pagine.salto(); }
            return;
        }
        const arrivo = stato?.k ? ricordi.get(stato.k) || stato : instanza({ i: voce.i - 1 });
        if (!stato?.k) history.replaceState(arrivo, '');
        const indietro = arrivo.i < voce.i, uscita = indietro ? null : tutti(radice)[voce.da];
        vai(url, {
            arrivo, come: e.hasUAVisualTransition ? 'subito' : indietro ? 'chiudi' : 'apri', da: riquadro(uscita), segue: uscita,
            dove: r => arrivo.y ?? alBersaglio(url)(r),
            su: indietro ? r => tutti(r)[arrivo.da] : undefined
        });
    });
}
