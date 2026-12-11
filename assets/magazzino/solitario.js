/* Solitario (Klondike) del Magazzino. Regole: un mazzo francese, sette colonne (1–7 carte, l'ultima scoperta),
   quattro basi da riempire dall'asso al re per seme; nelle colonne si scende alternando rosso e nero, in una colonna
   vuota va solo un re. Dal mazzo si gira una carta (o tre, a scelta); finito il mazzo, lo scarto torna mazzo.
   Le regole sono funzioni pure (test in test/sito/magazzino-solitario.test.mjs); la pagina sta in fondo, la scena in solitario3d.js.
   Posizione di una carta: { zona: 'mazzo' | 'scarti' | 'base' | 'colonna', i (base o colonna), k (indice nella colonna) }. */
(() => {
    'use strict';

    const SEMI = ['cuori', 'quadri', 'fiori', 'picche'];
    const rossa = c => c.seme === 'cuori' || c.seme === 'quadri';
    const copia = s => JSON.parse(JSON.stringify(s));
    const cima = a => a[a.length - 1];

    function nuova(seme, { pesca = 1 } = {}) {
        const C = window.OAKVX.carte;
        const mazzo = C.mischia(C.mazzoFrancese(), C.generatore(seme)).map(c => ({ ...c, id: `${c.seme}-${c.valore}` }));
        const colonne = Array.from({ length: 7 }, (_, i) => mazzo.splice(0, i + 1).map((c, k) => ({ ...c, scoperta: k === i })));
        return { mazzo, scarti: [], basi: [[], [], [], []], colonne, pesca: pesca === 3 ? 3 : 1, mosse: 0, giri: 0, fase: 'gioco' };
    }

    /** Gira dal mazzo (una o tre carte); a mazzo finito lo scarto torna mazzo, nello stesso ordine di prima. */
    function gira(stato) {
        if (stato.fase !== 'gioco' || (!stato.mazzo.length && !stato.scarti.length)) return stato;
        const s = copia(stato);
        // si pesca dalla testa del mazzo: lo scarto, girato, ricomincia dalla prima carta uscita
        if (!s.mazzo.length) { s.mazzo = s.scarti.map(c => ({ ...c, scoperta: false })); s.scarti = []; s.giri++; }
        else s.scarti.push(...s.mazzo.splice(0, s.pesca).map(c => ({ ...c, scoperta: true })));
        s.mosse++;
        return s;
    }

    /** Le carte che partono da `da` (una sola, o la pila scoperta da k in giù per le colonne); null se non si possono prendere. */
    function prese(s, da) {
        if (da.zona === 'scarti') return s.scarti.length ? [cima(s.scarti)] : null;
        if (da.zona === 'base') return s.basi[da.i] && s.basi[da.i].length ? [cima(s.basi[da.i])] : null;
        if (da.zona === 'colonna') {
            const col = s.colonne[da.i];
            if (!col || da.k == null || da.k < 0 || da.k >= col.length || !col[da.k].scoperta) return null;
            return col.slice(da.k);
        }
        return null;
    }

    /** Le carte `pila` possono andare su `a`? */
    function entra(s, pila, a) {
        const c = pila[0];
        if (a.zona === 'base') {
            if (pila.length !== 1 || !s.basi[a.i]) return false;
            const b = s.basi[a.i], t = cima(b);
            return t ? t.seme === c.seme && c.valore === t.valore + 1 : c.valore === 1 && !s.basi.some((x, j) => j !== a.i && x.length && x[0].seme === c.seme);
        }
        if (a.zona === 'colonna') {
            const col = s.colonne[a.i];
            if (!col) return false;
            const t = cima(col);
            return t ? t.scoperta && rossa(t) !== rossa(c) && c.valore === t.valore - 1 : c.valore === 13;
        }
        return false;
    }

    const stessa = (da, a) => da.zona === a.zona && da.i === a.i;
    function puo(s, da, a) {
        if (s.fase !== 'gioco' || stessa(da, a)) return false;
        const pila = prese(s, da);
        return !!pila && entra(s, pila, a);
    }

    function sposta(stato, da, a) {
        if (!puo(stato, da, a)) return stato;
        const s = copia(stato);
        let pila;
        if (da.zona === 'scarti') pila = [s.scarti.pop()];
        else if (da.zona === 'base') pila = [s.basi[da.i].pop()];
        else {
            pila = s.colonne[da.i].splice(da.k);
            const t = cima(s.colonne[da.i]);
            if (t) t.scoperta = true;
        }
        (a.zona === 'base' ? s.basi[a.i] : s.colonne[a.i]).push(...pila);
        s.mosse++;
        if (s.basi.every(b => b.length === 13)) s.fase = 'vinta';
        return s;
    }

    /** Dove va da sola una carta toccata: prima su una base (la sua, o una vuota per l'asso), poi su una colonna
        (prima una con carte, poi una vuota per il re). null se non va da nessuna parte. */
    function meta(s, da) {
        const pila = prese(s, da);
        if (!pila) return null;
        if (pila.length === 1 && da.zona !== 'base') {
            const b = [0, 1, 2, 3].find(i => s.basi[i].length && entra(s, pila, { zona: 'base', i }))
                ?? [0, 1, 2, 3].find(i => entra(s, pila, { zona: 'base', i }));
            if (b != null) return { zona: 'base', i: b };
        }
        // un re che è già in cima a una colonna non salta in un'altra colonna vuota
        const inutile = i => !s.colonne[i].length && da.zona === 'colonna' && da.k === 0;
        const col = [0, 1, 2, 3, 4, 5, 6].filter(i => !(da.zona === 'colonna' && da.i === i) && !inutile(i) && entra(s, pila, { zona: 'colonna', i }));
        return col.length ? { zona: 'colonna', i: col.find(i => s.colonne[i].length) ?? col[0] } : null;
    }

    /** Tutte le mosse utili (per la tastiera e per chi non vede la scena): da, a. */
    function mosse(s) {
        if (s.fase !== 'gioco') return [];
        const out = [];
        const prova = da => {
            for (let i = 0; i < 4; i++) if (puo(s, da, { zona: 'base', i })) out.push({ da, a: { zona: 'base', i } });
            for (let i = 0; i < 7; i++) if (puo(s, da, { zona: 'colonna', i }) && !(da.zona === 'colonna' && da.k === 0 && !s.colonne[i].length)) out.push({ da, a: { zona: 'colonna', i } });
        };
        if (s.scarti.length) prova({ zona: 'scarti' });
        s.colonne.forEach((col, i) => col.forEach((c, k) => { if (c.scoperta) prova({ zona: 'colonna', i, k }); }));
        return out;
    }

    /** Resta solo da mettere a posto: mazzo e scarto finiti, tutte le carte scoperte. */
    const risolvibile = s => s.fase === 'gioco' && !s.mazzo.length && !s.scarti.length && s.colonne.every(col => col.every(c => c.scoperta));

    /** Una mossa verso le basi, la più bassa possibile (per "metti a posto"); null se non ce ne sono. */
    function versoBase(s) {
        let migliore = null;
        const prova = da => {
            const pila = prese(s, da);
            if (!pila || pila.length !== 1) return;
            for (let i = 0; i < 4; i++) if (entra(s, pila, { zona: 'base', i }) && (!migliore || pila[0].valore < migliore.v)) migliore = { da, a: { zona: 'base', i }, v: pila[0].valore };
        };
        if (s.scarti.length) prova({ zona: 'scarti' });
        s.colonne.forEach((col, i) => { if (col.length) prova({ zona: 'colonna', i, k: col.length - 1 }); });
        return migliore && { da: migliore.da, a: migliore.a };
    }

    /** Dove sta ogni carta (id → posizione): per la scena. */
    function posizioni(s) {
        const out = new Map();
        s.mazzo.forEach((c, k) => out.set(c.id, { zona: 'mazzo', k, scoperta: false }));
        s.scarti.forEach((c, k) => out.set(c.id, { zona: 'scarti', k, scoperta: true }));
        s.basi.forEach((b, i) => b.forEach((c, k) => out.set(c.id, { zona: 'base', i, k, scoperta: true })));
        s.colonne.forEach((col, i) => col.forEach((c, k) => out.set(c.id, { zona: 'colonna', i, k, scoperta: !!c.scoperta })));
        return out;
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.solitario = { nuova, gira, prese, puo, sposta, meta, mosse, risolvibile, versoBase, posizioni, SEMI };

    /* ---------------------------------------------------------------- pagina */
    const doc = window.document;
    const radice = doc && doc.querySelector && doc.querySelector('[data-gioco="solitario"]');
    if (!radice) return;

    const en = doc.documentElement.lang === 'en';
    const D = window.OAKVX.disegno, lingua = en ? 'en' : 'it';
    const T = en ? {
        nuova: 'New game', pesca: n => `Draw ${n}`, annulla: 'Undo', aPosto: 'Finish it', mosse: n => n === 1 ? '1 move' : `${n} moves`,
        inizio: 'Tap a card: it goes where it can. Tap the deck to draw.', scelta: c => `${c} picked: tap where it goes.`, no: 'It doesn’t go there.',
        nessuna: 'That one doesn’t move anywhere.', finito: 'Deck over: tap it to turn the waste over.', vinta: n => `Solved in ${n} moves.`,
        base: i => `foundation ${i + 1}`, colonna: i => `column ${i + 1}`, scarto: 'waste', su: (c, d) => `${c} on ${d}`, vuota: 'empty', mazzo: n => `Deck: ${n}`, gira: 'Draw from the deck'
    } : {
        nuova: 'Nuova partita', pesca: n => `Gira ${n === 1 ? 'una' : 'tre'}`, annulla: 'Annulla', aPosto: 'Metti a posto', mosse: n => n === 1 ? '1 mossa' : `${n} mosse`,
        inizio: 'Tocca una carta: va dove può. Tocca il mazzo per girare.', scelta: c => `${c} in mano: tocca dove metterlo.`, no: 'Lì non ci va.',
        nessuna: 'Quella non va da nessuna parte.', finito: 'Mazzo finito: toccalo per rigirare lo scarto.', vinta: n => `Risolto in ${n} mosse.`,
        base: i => `base ${i + 1}`, colonna: i => `colonna ${i + 1}`, scarto: 'scarto', su: (c, d) => `${c} su ${d}`, vuota: 'vuota', mazzo: n => `Mazzo: ${n}`, gira: 'Gira dal mazzo'
    };
    const dep = window.OAKVX.deposito.crea();
    let s = dep.riprendi('solitario');
    if (!s || !Array.isArray(s.colonne) || s.colonne.length !== 7) s = nuova(Date.now() >>> 0);
    let storia = [], scelta = null, nota = '', vista = null, occupato = false;

    const nomeDi = c => D.nome(c, lingua);
    const nomePosto = a => a.zona === 'base' ? T.base(a.i) : a.zona === 'colonna' ? T.colonna(a.i) : T.scarto;
    function messaggio() {
        if (s.fase === 'vinta') return T.vinta(s.mosse);
        if (nota) return nota;
        if (scelta) { const p = prese(s, scelta); return p ? T.scelta(nomeDi(p[0])) : T.inizio; }
        if (!s.mazzo.length && s.scarti.length && !mosse(s).length) return T.finito;
        return T.inizio;
    }
    function azioni() {
        return [
            { nome: 'gira', etichetta: T.gira, attiva: s.fase === 'gioco' && (s.mazzo.length + s.scarti.length > 0) },
            { nome: 'annulla', etichetta: T.annulla, attiva: storia.length > 0 && s.fase === 'gioco' },
            ...(risolvibile(s) ? [{ nome: 'aPosto', etichetta: T.aPosto, attiva: true }] : []),
            { nome: 'nuova', etichetta: T.nuova, attiva: true },
            { nome: 'pesca', etichetta: T.pesca(s.pesca === 1 ? 3 : 1), attiva: true }
        ];
    }
    function cambia(nuovo) {
        if (nuovo === s) return false;
        storia.push(s); if (storia.length > 80) storia.shift();
        s = nuovo;
        if (s.fase === 'vinta' && !s.contata) { s.contata = true; try { window.OAKVX.statistiche && window.OAKVX.statistiche.partita('solitario', { vinta: true }); } catch {} }
        dep.salva('solitario', s);
        return true;
    }
    async function disegna(opz) {
        occupato = true;
        try { await vista.mostra(opz); } finally { occupato = false; }
        if (vista.dopo) vista.dopo();
    }
    /** Un tocco su una posizione della scena o del tavolo 2D. */
    async function tocca(pos) {
        if (occupato || s.fase !== 'gioco') return;
        nota = '';
        if (pos.zona === 'mazzo') { scelta = null; cambia(gira(s)); await disegna(); return; }
        // con una carta in mano: il tocco dice dove metterla
        if (scelta) {
            const da = scelta; scelta = null;
            const a = pos.zona === 'colonna' || pos.zona === 'base' ? { zona: pos.zona, i: pos.i } : null;
            if (a && puo(s, da, a)) { cambia(sposta(s, da, a)); await disegna(); return; }
            if (stessaCarta(da, pos)) { await disegna(); return; }               // toccata di nuovo: la posa
        }
        const da = pos.zona === 'colonna' ? { zona: 'colonna', i: pos.i, k: pos.k } : pos.zona === 'scarti' || pos.zona === 'base' ? { zona: pos.zona, i: pos.i } : null;
        if (!da || !prese(s, da)) { await disegna(); return; }
        const m = meta(s, da);
        if (m) { cambia(sposta(s, da, m)); await disegna(); return; }
        scelta = da; nota = T.nessuna;
        await disegna();
        nota = '';
    }
    const stessaCarta = (a, b) => a.zona === b.zona && a.i === b.i && (a.k ?? null) === (b.k ?? null);

    async function azione(nome) {
        if (occupato) return;
        nota = ''; scelta = null;
        if (nome === 'gira') cambia(gira(s));
        else if (nome === 'annulla' && storia.length) { s = storia.pop(); dep.salva('solitario', s); }
        else if (nome === 'nuova') { storia = []; s = nuova(Date.now() >>> 0, { pesca: s.pesca }); dep.salva('solitario', s); await disegna({ nuova: true }); return; }
        else if (nome === 'pesca') { storia = []; s = nuova(Date.now() >>> 0, { pesca: s.pesca === 1 ? 3 : 1 }); dep.salva('solitario', s); await disegna({ nuova: true }); return; }
        else if (nome === 'aPosto') {
            let m;
            while ((m = versoBase(s))) { cambia(sposta(s, m.da, m.a)); await disegna({ veloce: true }); }
            return;
        }
        await disegna();
    }
    /** Le mosse come frasi, per i bottoni da tastiera. */
    function mosseLeggibili() {
        return mosse(s).map(m => {
            const p = prese(s, m.da);
            const dove = m.a.zona === 'colonna' && !s.colonne[m.a.i].length ? `${T.colonna(m.a.i)} (${T.vuota})` : nomePosto(m.a);
            return { m, testo: T.su(nomeDi(p[0]) + (p.length > 1 ? ' +' + (p.length - 1) : ''), dove) };
        });
    }
    const qui = doc.currentScript && doc.currentScript.src;

    /* --- tavolo 2D: carte disegnate, ogni carta è un bottone --- */
    function avvia2D() {
        radice.classList.remove('bj3d'); radice.classList.add('soli2d'); radice.replaceChildren();
        const el = (tag, cl, testo) => { const e = doc.createElement(tag); if (cl) e.className = cl; if (testo != null) e.textContent = testo; return e; };
        const alto = el('div', 'soli2d__alto'), basso = el('div', 'soli2d__colonne');
        const msg = el('p', 'tavolo__messaggio'), barra = el('div', 'tavolo__azioni'), annuncio = el('p', 'tavolo__annuncio');
        annuncio.setAttribute('aria-live', 'polite');
        radice.append(alto, basso, msg, barra, annuncio);
        const posto = (pos, contenuto, etichetta, cl = '') => {
            const b = el('button', 'soli2d__posto ' + cl); b.type = 'button'; b.setAttribute('aria-label', etichetta);
            if (contenuto) b.innerHTML = contenuto;
            b.addEventListener('click', () => tocca(pos));
            return b;
        };
        const scelto = pos => scelta && stessaCarta(scelta, pos);
        vista = {
            mostra() {
                alto.replaceChildren(
                    posto({ zona: 'mazzo' }, s.mazzo.length ? D.dorso('francesi') : '', s.mazzo.length ? T.mazzo(s.mazzo.length) : T.finito, s.mazzo.length ? '' : 'soli2d__posto--vuoto'),
                    (() => { const c = s.scarti[s.scarti.length - 1]; const b = posto({ zona: 'scarti' }, c ? D.carta(c) : '', c ? nomeDi(c) : T.scarto + ' ' + T.vuota, c ? '' : 'soli2d__posto--vuoto'); if (scelto({ zona: 'scarti' })) b.classList.add('soli2d__posto--scelta'); return b; })(),
                    el('span', 'soli2d__vuoto'),
                    ...s.basi.map((b, i) => { const c = b[b.length - 1]; return posto({ zona: 'base', i }, c ? D.carta(c) : '', `${T.base(i)}: ${c ? nomeDi(c) : T.vuota}`, c ? '' : 'soli2d__posto--vuoto'); })
                );
                basso.replaceChildren(...s.colonne.map((col, i) => {
                    const g = el('div', 'soli2d__colonna'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', T.colonna(i));
                    if (!col.length) g.append(posto({ zona: 'colonna', i, k: -1 }, '', `${T.colonna(i)} ${T.vuota}`, 'soli2d__posto--vuoto'));
                    col.forEach((c, k) => {
                        const pos = { zona: 'colonna', i, k };
                        const b = posto(pos, c.scoperta ? D.carta(c) : D.dorso('francesi'), c.scoperta ? nomeDi(c) : (en ? 'Face-down card' : 'Carta coperta'), c.scoperta ? '' : 'soli2d__posto--coperta');
                        b.style.setProperty('--k', k);
                        if (!c.scoperta) b.disabled = true;
                        if (scelto(pos)) b.classList.add('soli2d__posto--scelta');
                        g.append(b);
                    });
                    return g;
                }));
                msg.textContent = `${T.mosse(s.mosse)} · ${messaggio()}`;
                annuncio.textContent = messaggio();
                barra.replaceChildren(...azioni().map(a => { const b = el('button', 'tavolo__azione', a.etichetta); b.type = 'button'; if (!a.attiva) b.disabled = true; b.addEventListener('click', () => azione(a.nome)); return b; }));
            }
        };
        disegna();
    }

    /* --- scena 3D --- */
    async function avvia3D() {
        radice.classList.add('bj3d');
        radice.innerHTML = '<div class="bj3d__scena"></div><div class="bj3d__barra"><p class="bj3d__msg" aria-live="polite"></p><p class="bj3d__saldo t-meta"></p><div class="bj3d__azioni"></div></div>';
        const contenitore = radice.querySelector('.bj3d__scena'), msg = radice.querySelector('.bj3d__msg'), info = radice.querySelector('.bj3d__saldo'), azioniEl = radice.querySelector('.bj3d__azioni');
        const modulo = await import(new URL('solitario3d.js', qui).href);
        const scena = await modulo.creaScena(contenitore, { onTocco: tocca });
        const bottone = (testo, fa, { spenta = false, carta = false } = {}) => {
            const b = doc.createElement('button'); b.type = 'button'; b.className = 'bj3d__azione' + (carta ? ' bj3d__azione--carta' : ''); b.textContent = testo;
            if (spenta || occupato) b.disabled = true;
            b.addEventListener('click', fa);
            return b;
        };
        function bottoni() {
            msg.textContent = messaggio();
            info.textContent = T.mosse(s.mosse) + ' · ' + T.mazzo(s.mazzo.length);
            const fuoco = doc.activeElement && azioniEl.contains(doc.activeElement) ? doc.activeElement.textContent : null;
            // le mosse come bottoni nascosti: si vedono solo con la tastiera
            const lista = mosseLeggibili().map(x => bottone(x.testo, async () => { if (occupato) return; scelta = null; cambia(sposta(s, x.m.da, x.m.a)); await disegna(); }, { carta: true }));
            for (const a of azioni()) lista.push(bottone(a.etichetta, () => azione(a.nome), { spenta: !a.attiva }));
            azioniEl.replaceChildren(...lista);
            if (fuoco) { const b = [...azioniEl.children].find(x => x.textContent === fuoco && !x.disabled) || [...azioniEl.children].find(x => !x.disabled); if (b) b.focus(); }
        }
        vista = {
            async mostra(opz = {}) { bottoni(); await scena.aggiorna(s, { scelta, ...opz }); },
            dopo: bottoni
        };
        occupato = true;
        await scena.aggiorna(s, { istantaneo: true });
        occupato = false;
        bottoni();
    }

    if (qui && window.OAKVX.tavolo.usa3D()) avvia3D().catch(e => { console.warn('solitario 3d non disponibile:', e); avvia2D(); });
    else avvia2D();
})();
