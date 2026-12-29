/* Home: cosa gira nelle cuffie, in alto a sinistra sull'acqua. I dati e la loro lettura sono quelli
   del disco del Magazzino (assets/magazzino/disco.js). Senza rete, senza ascolti o con l'ultimo
   troppo vecchio la riga non compare: niente posti vuoti. */
(() => {
    'use strict';
    const D = window.OAKVX && window.OAKVX.disco;
    const OGNI = 120000, VECCHIO = 7 * 86400;

    /** Cosa scrivere, o null se non c'è niente da dire. ora in secondi. */
    function riga(dati, ora, lingua) {
        const b = dati && dati.brani && dati.brani[0];
        if (!b) return null;
        if (!dati.inAscolto && !(b.ts && ora - b.ts < VECCHIO)) return null;
        return {
            inAscolto: dati.inAscolto,
            brano: b.artista ? `${b.titolo} — ${b.artista}` : b.titolo,
            quando: dati.inAscolto ? '' : D.quandoFa(b.ts, ora, lingua)
        };
    }

    function avvia(el) {
        const utente = (el.dataset.listenbrainzUser || '').trim();
        if (!D || !utente || /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse/i.test(navigator.userAgent)) return;
        const lingua = document.documentElement.lang === 'en' ? 'en' : 'it';
        const $ = s => el.querySelector(s);
        async function carica() {
            try {
                const [ascolti, inCorso] = await Promise.all([
                    D.prendi(D.urlAscolti(utente, 1), 6000),
                    D.prendi(D.urlInCorso(utente), 6000).catch(() => null)
                ]);
                const r = riga(D.leggiAscolti(ascolti, inCorso), Math.floor(Date.now() / 1000), lingua);
                if (!r) { el.hidden = true; return; }
                $('[data-adesso-ora]').hidden = !r.inAscolto;
                $('[data-adesso-ultimo]').hidden = r.inAscolto;
                $('[data-adesso-brano]').textContent = r.brano;
                $('[data-adesso-quando]').textContent = r.quando;
                el.hidden = false;
            } catch { /* resta quello che c'era */ }
        }
        carica();
        setInterval(() => { if (!document.hidden) carica(); }, OGNI);
    }

    if (window.OAKVX) window.OAKVX.adesso = { riga };
    const el = window.document && window.document.querySelector('[data-adesso]');
    if (el) avvia(el);
})();
