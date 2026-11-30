/* Avatar del Magazzino: una figurina disegnata in SVG da poche scelte (pelle, capelli, colore dei capelli,
   maglia, cappello). Funzioni pure, test in test/sito/magazzino-avatar.test.mjs. */
(() => {
    'use strict';

    const SCELTE = {
        pelle: ['#f6d3b3', '#e8b48f', '#c98b62', '#a0673f', '#6e4428'],
        capelli: ['corti', 'ricci', 'lunghi', 'rasati', 'ciuffo'],
        coloreCapelli: ['#1d1611', '#4a2e1a', '#8a5a2b', '#d9b26a', '#c81035', '#e8e6e1'],
        maglia: ['#c81035', '#16120e', '#2f6b4f', '#2b4c8c', '#f2c230', '#e8e6e1'],
        cappello: ['nessuno', 'coppola', 'cappellino', 'corona']
    };
    const BASE = { pelle: 1, capelli: 0, coloreCapelli: 1, maglia: 0, cappello: 0 };

    /** Porta un avatar qualsiasi (anche da un database) a indici validi. */
    function normalizza(a) {
        const out = {};
        for (const k of Object.keys(SCELTE)) {
            const v = a && Number.isInteger(a[k]) ? a[k] : BASE[k];
            out[k] = v >= 0 && v < SCELTE[k].length ? v : BASE[k];
        }
        return out;
    }

    function capelli(tipo, c) {
        switch (tipo) {
            case 'ricci': return `<g fill="${c}">${[[34, 30], [44, 24], [56, 22], [66, 26], [74, 34], [30, 42], [78, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</g>`;
            case 'lunghi': return `<path d="M26 46 C24 18 84 14 82 46 L84 78 C78 70 76 56 76 48 C64 40 44 40 32 48 C32 58 30 70 24 78 Z" fill="${c}"/>`;
            case 'rasati': return `<path d="M30 40 C32 22 76 22 78 40 C70 34 38 34 30 40 Z" fill="${c}" opacity=".55"/>`;
            case 'ciuffo': return `<path d="M28 42 C26 20 70 12 82 34 C74 28 64 30 58 36 C54 26 44 26 40 38 C36 36 32 38 28 42 Z" fill="${c}"/>`;
            default: return `<path d="M28 42 C28 20 80 20 80 42 C72 34 36 34 28 42 Z" fill="${c}"/>`;
        }
    }

    function cappello(tipo) {
        switch (tipo) {
            case 'coppola': return '<path d="M26 34 C30 18 78 18 82 32 L92 36 C80 40 40 40 26 36 Z" fill="#4a3b2c"/><path d="M28 34 C44 30 70 30 84 34" stroke="#2b2118" stroke-width="2" fill="none"/>';
            case 'cappellino': return '<path d="M28 36 C28 16 80 16 80 36 Z" fill="#c81035"/><path d="M76 34 L98 38 L78 40 Z" fill="#9e0c2a"/><circle cx="54" cy="18" r="3" fill="#9e0c2a"/>';
            case 'corona': return '<path d="M32 30 L36 12 L46 24 L54 8 L62 24 L72 12 L76 30 Z" fill="#f2c230" stroke="#b8901a" stroke-width="2"/>';
            default: return '';
        }
    }

    /** SVG dell'avatar (viewBox 108×120). titolo: testo per gli screen reader. */
    function svg(a, titolo = 'Avatar') {
        const n = normalizza(a);
        const pelle = SCELTE.pelle[n.pelle], cc = SCELTE.coloreCapelli[n.coloreCapelli], maglia = SCELTE.maglia[n.maglia];
        const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 120" role="img"><title>${esc(titolo)}</title>` +
            `<path d="M14 120 C14 92 30 80 54 80 C78 80 94 92 94 120 Z" fill="${maglia}"/>` +
            `<path d="M44 80 L54 92 L64 80" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3"/>` +
            `<rect x="46" y="66" width="16" height="16" rx="6" fill="${pelle}"/>` +
            `<ellipse cx="54" cy="48" rx="26" ry="28" fill="${pelle}"/>` +
            `<circle cx="28" cy="50" r="5" fill="${pelle}"/><circle cx="80" cy="50" r="5" fill="${pelle}"/>` +
            capelli(SCELTE.capelli[n.capelli], cc) +
            `<circle cx="44" cy="50" r="3.2" fill="#16120e"/><circle cx="64" cy="50" r="3.2" fill="#16120e"/>` +
            `<path d="M46 62 C50 66 58 66 62 62" stroke="#16120e" stroke-width="2.5" fill="none" stroke-linecap="round"/>` +
            `<circle cx="38" cy="58" r="4" fill="#e8806b" opacity=".35"/><circle cx="70" cy="58" r="4" fill="#e8806b" opacity=".35"/>` +
            cappello(SCELTE.cappello[n.cappello]) + '</svg>';
    }

    /** Avatar a caso, per chi non ha voglia di scegliere. rnd: () => [0,1) */
    function aCaso(rnd = Math.random) {
        const out = {};
        for (const k of Object.keys(SCELTE)) out[k] = Math.floor(rnd() * SCELTE[k].length);
        return out;
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.avatar = { SCELTE, BASE, normalizza, svg, aCaso };
})();
