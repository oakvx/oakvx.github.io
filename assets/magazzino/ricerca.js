/* Magazzino: la ricerca sugli scaffali. Niente LLM, niente rete: parole del gioco e della categoria dall'inventario,
   qualche sinonimo, refusi con Damerau-Levenshtein e prefissi. In testa la parte pura (testata in Node), in coda il
   campo di ricerca che accende le casse. */
(() => {
    'use strict';

    const OAKVX = window.OAKVX || (window.OAKVX = {});

    const VUOTE = new Set(('voglio vorrei giocare gioca giocate gioco giochi giochino fare fammi partita partite qualcosa cerco cercare trova trovare ' +
        'dove sta stanno un una uno di del della dello dei degli delle il lo la i gli le l a al alla allo ai agli alle con e ed o per tra fra ' +
        'mi me ci si che da dal dalla su sul sulla in nel nella c e un po qualche ' +
        'want wanna to play playing game games some something of with and or let lets s me like would find where is the an my for at on ' +
        'please can could do any').split(' '));
    const SINONIMI = { carta: 'carte', mazzo: 'carte', card: 'cards', deck: 'cards', enigma: 'rompicapo', indovinello: 'rompicapo',
        scacchi: 'scacchiera', canzone: 'canzoni', song: 'songs', soldi: 'gettoni', money: 'chips', bomba: 'bombe', mina: 'mine', numero: 'numeri' };

    function normalizza(s) {
        return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
            .replace(/[’'`´]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
    }

    /* Damerau-Levenshtein (con trasposizioni adiacenti). */
    function distanza(a, b) {
        a = normalizza(a); b = normalizza(b);
        const m = a.length, n = b.length;
        const d = Array.from({ length: m + 1 }, (_, i) => { const r = new Array(n + 1).fill(0); r[0] = i; return r; });
        for (let j = 0; j <= n; j++) d[0][j] = j;
        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                const c = a[i - 1] === b[j - 1] ? 0 : 1;
                d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
                if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
            }
        }
        return d[m][n];
    }
    const soglia = n => (n <= 3 ? 0 : n <= 6 ? 1 : 2);

    /* Quanto una parola cercata somiglia a una parola del magazzino: 'esatta', 'approssimata' o null. */
    function somiglia(t, w) {
        if (!t || !w) return null;
        if (t === w) return 'esatta';
        if (t.length >= 3 && w.startsWith(t)) return 'approssimata';
        if (/^\d+$/.test(t) || /^\d+$/.test(w)) return null;
        return distanza(t, w) <= soglia(Math.min(t.length, w.length)) ? 'approssimata' : null;
    }

    const parole = s => normalizza(s).split(' ').filter(Boolean);

    function indice(inv) {
        const cat = Object.fromEntries((inv.categorie || []).map(c => [c.id, c]));
        return (inv.giochi || []).map(g => {
            const c = cat[g.categoria] || { nome: {}, parole: {} };
            const nomi = [g.nome.it, g.nome.en].filter(Boolean).map(normalizza);
            return {
                g, nomi,
                nomeParole: [...new Set(nomi.flatMap(n => n.split(' ')).filter(w => w.length >= 3))],
                proprie: [...new Set([...(g.parole.it || []), ...(g.parole.en || [])].flatMap(parole))],
                categoria: [...new Set([...(c.parole.it || []), ...(c.parole.en || []), c.nome.it, c.nome.en].filter(Boolean).flatMap(parole))]
            };
        });
    }

    function cerca(frase, inv, lingua = 'it') {
        const tutte = parole(frase).map(t => SINONIMI[t] || t);
        const cercate = tutte.filter(t => !VUOTE.has(t));
        if (!cercate.length) return [];
        const testo = ' ' + tutte.join(' ') + ' ';
        const punteggi = indice(inv).map(x => {
            // il nome intero dentro la frase («voglio giocare a campo minato»)
            if (x.nomi.some(n => testo.includes(' ' + n + ' '))) return { x, punteggio: 100, perche: 'nome', tutte: true };
            let somma = 0, perche = null, forte = 0, prese = 0;
            for (const t of cercate) {
                let meglio = 0, motivo = null;
                for (const w of x.nomeParole) { const s = somiglia(t, w); if (s && (s === 'esatta' ? 60 : 55) > meglio) { meglio = s === 'esatta' ? 60 : 55; motivo = s === 'esatta' ? 'nome' : 'approssimato'; } }
                for (const w of x.proprie) { const s = somiglia(t, w); const v = s === 'esatta' ? 40 : s ? 30 : 0; if (v > meglio) { meglio = v; motivo = s === 'esatta' ? 'parola' : 'approssimato'; } }
                for (const w of x.categoria) { const s = somiglia(t, w); const v = s === 'esatta' ? 25 : s ? 18 : 0; if (v > meglio) { meglio = v; motivo = s === 'esatta' ? 'categoria' : 'approssimato'; } }
                if (meglio) { somma += meglio; prese++; if (meglio > forte) { forte = meglio; perche = motivo; } }
            }
            return { x, punteggio: somma, perche, tutte: prese === cercate.length };
        }).filter(r => r.punteggio > 0);
        // se qualche gioco risponde a tutte le parole, contano solo quelli («carte siciliane» non è «carte»)
        const piene = punteggi.filter(r => r.tutte);
        const scelti = piene.length ? piene : punteggi;
        return scelti
            .map(r => ({ id: r.x.g.id, punteggio: r.punteggio - (r.x.g.stato === 'aperta' ? 0 : 5), perche: r.perche, codice: r.x.g.codice }))
            .sort((a, b) => b.punteggio - a.punteggio || (a.codice < b.codice ? -1 : 1))
            .map(({ id, punteggio, perche }) => ({ id, punteggio, perche }));
    }

    OAKVX.ricerca = { normalizza, distanza, cerca };

    /* ------------------------------------------------------------ il campo di ricerca */
    const doc = window.document;
    const form = doc && doc.querySelector && doc.querySelector('[data-ricerca]');
    if (!form) return;
    const campo = form.querySelector('input[type="search"]'), esito = form.querySelector('[data-ricerca-esito]');
    const apri = form.querySelector('[data-ricerca-apri]');
    const L = doc.documentElement.lang === 'en' ? 'en' : 'it';
    const T = L === 'en'
        ? { trovate: n => (n === 1 ? '1 crate found' : `${n} crates found`), niente: 'Nothing on these shelves. Try “cards” or “casino”.', apri: n => `Open ${n}` }
        : { trovate: n => (n === 1 ? '1 cassa trovata' : `${n} casse trovate`), niente: 'Niente su questi scaffali. Prova con “carte” o “casinò”.', apri: n => `Apri ${n}` };
    const inv = () => OAKVX.inventario || { giochi: [], categorie: [] };
    const S = () => OAKVX.scaffale;
    let risultati = [], timer = 0;

    function svuota() {
        risultati = []; esito.textContent = ''; apri.hidden = true;
        if (S()) S().pulisci();
    }
    function esegui({ scorri = false } = {}) {
        const q = campo.value;
        if (!normalizza(q)) { svuota(); return; }
        // il capannone non è sugli scaffali: si accende la luce e basta
        if (/^(il )?(capannone|luce|accendi la luce|light|warehouse lights?)$/.test(normalizza(q))) {
            svuota();
            if (OAKVX.capannone && OAKVX.capannone.apri) OAKVX.capannone.apri();
            return;
        }
        risultati = cerca(q, inv(), L);
        if (!risultati.length) { if (S()) S().pulisci(); esito.textContent = T.niente; apri.hidden = true; return; }
        const n = S() ? S().evidenzia(risultati.map(r => r.id), { scorri }) : risultati.length;
        esito.textContent = T.trovate(n);
        const primo = risultati[0], g = inv().giochi.find(x => x.id === primo.id);
        const forte = primo.punteggio >= 100 || (risultati.length === 1 && primo.punteggio >= 55);
        apri.hidden = !(forte && g);
        if (g) { apri.textContent = T.apri(g.nome[L]); apri.dataset.cassa = g.id; }
    }

    campo.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(esegui, 120); });
    campo.addEventListener('keydown', e => { if (e.key === 'Escape') { campo.value = ''; svuota(); } });
    form.addEventListener('submit', e => {
        e.preventDefault(); clearTimeout(timer);
        esegui({ scorri: true });
        if (risultati.length === 1 && S()) S().apri(risultati[0].id);
    });
    apri.addEventListener('click', () => { if (apri.dataset.cassa && S()) S().apri(apri.dataset.cassa); });
    form.querySelectorAll('[data-ricerca-esempio]').forEach(b => b.addEventListener('click', () => {
        campo.value = b.textContent.trim(); esegui({ scorri: true });
    }));

    const iniziale = new URLSearchParams(window.location.search).get('cerca');
    if (iniziale) { campo.value = iniziale; setTimeout(() => esegui({ scorri: true }), 0); }
})();
