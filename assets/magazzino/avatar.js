/* Avatar del Magazzino: un personaggio 3D di Kenney («Mini Characters», CC0) in assets/magazzino/personaggi/.
   Nel profilo si salva { personaggio: indice }. Funzioni pure, test in test/sito/magazzino-avatar.test.mjs. */
(() => {
    'use strict';

    const PERSONAGGI = ['male-a', 'female-b', 'male-b', 'female-c', 'male-c', 'female-d', 'male-d', 'female-e', 'male-e', 'female-f',
        'male-f', 'male-g', 'worker', 'knight', 'robot', 'alien', 'zombie'];
    const BASE = { personaggio: 0 };

    let radice = '/';
    try {
        const qui = window.document && window.document.currentScript && window.document.currentScript.src;
        if (qui) radice = qui.replace(/assets\/magazzino\/avatar\.js.*$/, '');
    } catch {}

    /** Porta un avatar qualsiasi (anche dal database) a un indice valido. */
    function normalizza(a) {
        const p = a && Number.isInteger(a.personaggio) ? a.personaggio : BASE.personaggio;
        return { personaggio: p >= 0 && p < PERSONAGGI.length ? p : BASE.personaggio };
    }
    const nome = a => PERSONAGGI[normalizza(a).personaggio];
    const modello = a => `${radice}assets/magazzino/personaggi/${nome(a)}.glb`;
    const anteprima = a => `${radice}assets/magazzino/personaggi/ritratti/${nome(a)}.webp`;

    /** <img> dell'anteprima, come stringa. */
    function img(a, titolo = '') {
        const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
        return `<img src="${anteprima(a)}" width="256" height="256" alt="${esc(titolo)}" loading="lazy">`;
    }

    function aCaso(rnd = Math.random) { return { personaggio: Math.floor(rnd() * PERSONAGGI.length) }; }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.avatar = { PERSONAGGI, BASE, normalizza, nome, modello, anteprima, img, aCaso };
})();
