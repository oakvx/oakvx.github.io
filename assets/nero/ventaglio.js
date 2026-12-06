/* Geometria del ventaglio di carte. Solo `avvia` tocca il DOM. */
(function () {
    'use strict';

    const PASSO = 14, PASSO_STRETTO = 9, SOGLIA_STRETTA = 820;

    /* n angoli in gradi, simmetrici attorno a 0, a passo costante */
    function angoli(n, passo) {
        const r = [];
        for (let i = 0; i < n; i++) r.push((i - (n - 1) / 2) * passo);
        return r;
    }

    /* inclinazione dal puntatore: bordo destro ry = max, bordo alto rx = max */
    function limita(v, max) { return v < -max ? -max : v > max ? max : v; }
    function inclinazione(x, y, rect, max) {
        if (!rect.width || !rect.height) return { rx: 0, ry: 0 };
        const nx = (x - rect.left) / rect.width - 0.5;
        const ny = (y - rect.top) / rect.height - 0.5;
        return { rx: limita(-ny * 2 * max, max) + 0, ry: limita(nx * 2 * max, max) + 0 };
    }

    /* posa di una carta: angolo, sollevamento e profondità */
    function posaCarta(i, n, scelta, apertura, opz) {
        const o = opz || {};
        const passo = o.passo == null ? PASSO : o.passo;
        const alzata = o.alzata == null ? 0.28 : o.alzata;
        const eScelta = i === scelta;
        return {
            angolo: angoli(n, passo)[i] * apertura + 0,
            su: eScelta ? alzata * apertura : 0,
            z: i * 0.02 + (eScelta ? 0.3 : 0)
        };
    }

    /* Nota di una carta: un <template data-gioco-nota> dentro il bottone (può avere
       markup, anche <details> per gli spoiler); in mancanza, l'attributo data-nota
       come testo semplice; altrimenti niente. */
    function scriviNota(nota, carta) {
        if (!nota) return;
        const modello = carta.querySelector('template[data-gioco-nota]');
        if (modello && modello.content) {
            nota.replaceChildren(modello.content.cloneNode(true));
            return;
        }
        const testo = carta.getAttribute('data-nota');
        nota.textContent = testo == null ? '' : String(testo);
    }

    function avvia(radice) {
        const carte = Array.from(radice.querySelectorAll('[data-gioco]'));
        const nota = radice.querySelector('[data-ventaglio-nota]');
        const stretto = typeof window.innerWidth === 'number' && window.innerWidth < SOGLIA_STRETTA;
        const passo = stretto ? PASSO_STRETTO : PASSO;
        const gradi = angoli(carte.length, passo);

        function scegli(indice) {
            carte.forEach((c, i) => c.setAttribute('aria-pressed', i === indice ? 'true' : 'false'));
            scriviNota(nota, carte[indice]);
        }

        carte.forEach((c, i) => {
            c.style.setProperty('--a', String(gradi[i]));
            c.addEventListener('click', () => {
                scegli(i);
                radice.dispatchEvent(new CustomEvent('oakvx:gioco', { detail: { indice: i } }));
            });
        });
        if (nota && !nota.getAttribute('aria-live')) nota.setAttribute('aria-live', 'polite');
        if (carte.length) scegli(Math.floor(carte.length / 2));
    }

    function avviaTutti() {
        document.querySelectorAll('[data-ventaglio]').forEach(avvia);
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.ventaglio = { angoli, inclinazione, posaCarta, avvia };

    if (typeof document !== 'undefined' && document.addEventListener) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avviaTutti);
        else avviaTutti();
    }
})();
