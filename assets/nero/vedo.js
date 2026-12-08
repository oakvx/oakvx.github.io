/* Privacy: il riquadro "cosa vedo di te adesso". Tutto letto nel browser, niente parte da nessuna parte. */
(function () {
    'use strict';

    const NIENTE = '—';
    const due = n => (n < 10 ? '0' : '') + n;
    const intero = n => (typeof n === 'number' && isFinite(n) && n > 0 ? String(Math.round(n)) : null);

    /* Elenco puro: lingua, fuso, schermo, ora, schema, core. Valori mancanti → '—'. */
    function leggi(nav, scr, intl, ora, schema) {
        nav = nav || {}; scr = scr || {};
        let fuso = null;
        try { fuso = typeof intl === 'function' ? intl() : null; } catch (e) { fuso = null; }
        const l = intero(scr.width), a = intero(scr.height);
        const valida = !!ora && typeof ora.getTime === 'function' && !isNaN(ora.getTime());
        return [
            { chiave: 'lingua', valore: (typeof nav.language === 'string' && nav.language) || NIENTE },
            { chiave: 'fuso', valore: (typeof fuso === 'string' && fuso) || NIENTE },
            { chiave: 'schermo', valore: l && a ? l + ' × ' + a : NIENTE },
            { chiave: 'ora', valore: valida ? due(ora.getHours()) + ':' + due(ora.getMinutes()) : NIENTE },
            { chiave: 'schema', valore: typeof schema === 'boolean' ? (schema ? 'scuro' : 'chiaro') : NIENTE },
            { chiave: 'core', valore: intero(nav.hardwareConcurrency) || NIENTE },
        ];
    }

    function avvia() {
        const doc = document;
        const box = doc.querySelector('[data-vedo]');
        if (!box) return;
        const lista = box.querySelector('[data-vedo-lista]');
        const senzaJs = box.querySelector('[data-vedo-senzajs]');
        if (!lista) return;
        const en = doc.documentElement.lang === 'en';
        const tradotti = { scuro: 'dark', chiaro: 'light' };
        let schema;
        try { schema = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { schema = undefined; }
        const voci = leggi(navigator, window.screen, () => Intl.DateTimeFormat().resolvedOptions().timeZone, new Date(), schema);
        voci.forEach(v => {
            const dd = lista.querySelector('[data-vedo-valore="' + v.chiave + '"]');
            if (dd) dd.textContent = String(en && tradotti[v.valore] ? tradotti[v.valore] : v.valore);
        });
        lista.hidden = false;
        if (senzaJs) senzaJs.hidden = true;
    }

    const api = { leggi, avvia };
    if (typeof window !== 'undefined') { window.OAKVX = window.OAKVX || {}; window.OAKVX.vedo = api; }
    if (typeof document !== 'undefined' && document.addEventListener) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => avvia());
        else avvia();
    }
})();
