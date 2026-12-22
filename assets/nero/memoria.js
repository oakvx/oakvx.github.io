/* Sicurezza: l'elenco vero di quello che il sito ha salvato in questo browser.
   voci() è pura (test/sito/memoria.test.mjs); si leggono solo nomi e pesi, mai i contenuti, e niente esce da qui.
   Oltre alle chiavi ci sono la copia del laghetto (sw.js) e la foto del personaggio (foto.js). */
(() => {
    'use strict';
    const OAKVX = window.OAKVX || (window.OAKVX = {});
    const NOMI = [
        [/^lang$/, 'La lingua scelta', 'The language you chose'],
        [/^motion$/, 'Se hai fermato le animazioni', 'Whether you paused the animations'],
        [/^cursori$/, 'Se hai nascosto i cursori degli altri', 'Whether you hid other people’s cursors'],
        [/^(oakvx-api-|oakvx-meteo|oakvx-commit|github)/, 'Copie di dati pubblici: GitHub e meteo', 'Copies of public data: GitHub and weather'],
        [/^sb-/, 'L’accesso al tuo conto del Magazzino', 'Your Warehouse account sign-in'],
        [/^oakvx-statistiche/, 'Partite giocate e vinte', 'Games played and won'],
        [/^gioco-/, 'Impostazioni del gioco 3D', '3D game settings'],
        [/^nero-sparo$/, 'Il passaggio fra le pagine', 'The transition between pages'],
        [/^oakvx-lago$/, 'Dove stavano i pesci del laghetto', 'Where the pond’s fish were'],
        [/^oakvx-lago-visto$/, 'Che il laghetto l’hai già visto', 'That you’ve already seen the pond'],
        [/^oakvx-lago-livello$/, 'A che qualità regge il laghetto il tuo computer', 'The pond quality your computer can handle'],
        [/^deposito-lago$/, 'Il laghetto, per non riscaricarlo', 'The pond, so it isn’t downloaded again'],
        [/^oakvx-personaggio$/, 'La foto del tuo personaggio', 'Your own character’s photo']
    ];

    /** [[chiave, caratteri]] → [{ nome, peso }], sommando le chiavi che vogliono dire la stessa cosa. */
    function voci(chiavi, en) {
        const somma = new Map();
        for (const [k, n] of chiavi) {
            const v = NOMI.find(([re]) => re.test(k));
            const nome = v ? v[en ? 2 : 1] : en ? 'Magazzino games and preferences' : 'Partite e preferenze del Magazzino';
            somma.set(nome, (somma.get(nome) || 0) + n);
        }
        return [...somma].map(([nome, n]) => ({ nome, peso: n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB` }));
    }
    OAKVX.memoria = { voci };

    const doc = window.document;
    const lista = doc && doc.querySelector && doc.querySelector('[data-memoria]');
    if (!lista) return;
    const leggi = nome => {
        try { const s = window[nome]; return Object.keys(s).map(k => [k, k.length + String(s.getItem(k)).length]); } catch { return []; }
    };
    const en = doc.documentElement.lang === 'en';
    async function lago() {
        try {
            const nome = (await window.caches.keys()).find(k => k.startsWith('oakvx-lago-'));
            if (!nome) return [];
            const c = await window.caches.open(nome), r = await c.matchAll();
            const pesi = await Promise.all(r.map(async x => (await x.blob()).size));
            return pesi.length ? [['deposito-lago', pesi.reduce((a, b) => a + b, 0)]] : [];
        } catch { return []; }
    }
    async function foto() {
        try {
            // aprirlo lo creerebbe: prima si guarda se c'è
            if (!(await window.indexedDB.databases()).some(d => d.name === 'oakvx-personaggio')) return [];
            const b = await new Promise((ok, no) => {
                const q = window.indexedDB.open('oakvx-personaggio');
                q.onerror = no;
                q.onsuccess = () => {
                    const l = q.result.transaction('foto').objectStore('foto').get('mia');
                    l.onsuccess = () => { q.result.close(); ok(l.result); }; l.onerror = no;
                };
            });
            return b ? [['oakvx-personaggio', b.size]] : [];
        } catch { return []; }
    }
    function mostra(chiavi) {
        const righe = voci(chiavi, en);
        if (!righe.length) righe.push({ nome: en ? 'Nothing, for now' : 'Niente, per ora', peso: '0 B' });
        lista.replaceChildren(...righe.map(r => {
            const li = doc.createElement('li'), a = doc.createElement('b'), b = doc.createElement('span');
            a.textContent = r.nome; b.textContent = r.peso; li.append(a, b); return li;
        }));
    }
    const subito = [...leggi('localStorage'), ...leggi('sessionStorage')];
    mostra(subito);
    Promise.all([lago(), foto()]).then(([l, f]) => { if (l.length || f.length) mostra([...subito, ...l, ...f]); });
})();
