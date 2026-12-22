/* Calcoli puri condivisi dalle scene: nessun accesso al DOM. */
(function () {
    'use strict';

    /* avvicina `attuale` a `meta` in modo esponenziale, indipendente dal frame rate */
    function smorza(attuale, meta, dt, k) {
        return attuale + (meta - attuale) * (1 - Math.exp(-dt * k));
    }

    /* 0 quando l'elemento è appena sotto lo schermo, 1 quando è uscito sopra */
    function progresso(top, altezza, vh) {
        const p = (vh - top) / (vh + altezza);
        return p < 0 ? 0 : p > 1 ? 1 : p;
    }

    /* valore casuale ripetibile in [-1, 1] su un intero */
    function intero(seme, n) {
        let h = (Math.imul(n | 0, 0x27d4eb2d) ^ Math.imul(seme | 0, 0x165667b1)) >>> 0;
        h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
        h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
        h = (h ^ (h >>> 16)) >>> 0;
        return (h / 0xFFFFFFFF) * 2 - 1;
    }

    /* rumore morbido deterministico in [-1, 1]: interpolazione a coseno tra valori sugli interi */
    function rumore(seme, t) {
        const i = Math.floor(t), f = t - i;
        const u = (1 - Math.cos(f * Math.PI)) / 2;
        const a = intero(seme, i), b = intero(seme, i + 1);
        return a + (b - a) * u;
    }

    /* intero senza segno a 32 bit dal testo (FNV-1a) */
    function seme(testo) {
        let h = 0x811c9dc5;
        const s = String(testo);
        for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
        return h >>> 0;
    }

    function limita(v, max) { return v < -max ? -max : v > max ? max : v; }

    /* inclinazione dal puntatore: bordo destro ry = max, bordo alto rx = max */
    function inclinazione(x, y, rect, max) {
        if (!rect.width || !rect.height) return { rx: 0, ry: 0 };
        const nx = (x - rect.left) / rect.width - 0.5;
        const ny = (y - rect.top) / rect.height - 0.5;
        return { rx: limita(-ny * 2 * max, max) + 0, ry: limita(nx * 2 * max, max) + 0 };
    }

    /* un riquadro che scorre dentro la pagina può ancora muoversi nel verso della rotella? */
    function puoScorrere({ alto, visibile, totale }, delta) {
        if (!delta || totale - visibile <= 1) return false;
        return delta > 0 ? alto + visibile < totale - 1 : alto > 0;
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.calcoli = { smorza, progresso, rumore, seme, inclinazione, puoScorrere };
})();
