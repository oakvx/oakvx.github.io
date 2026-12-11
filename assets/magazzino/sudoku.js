/* Sudoku del Magazzino. Regole: una griglia 9×9 divisa in nove riquadri 3×3; ogni riga, colonna e riquadro
   deve contenere i numeri da 1 a 9 una volta sola. Alcuni numeri sono già dati e non si toccano.
   Le griglie si generano qui, con un seme, e hanno sempre una soluzione sola.
   Le regole sono funzioni pure (test in test/sito/magazzino-sudoku.test.mjs); la pagina sta in fondo, la scena in sudoku3d.js.
   Una casella è un indice i = riga * 9 + colonna; un valore 0 è una casella vuota; le note sono una maschera di bit (bit v = nota v). */
(() => {
    'use strict';

    // quanti numeri restano dati per livello
    const LIVELLI = { facile: 40, medio: 32, difficile: 26 };
    const riga = i => Math.floor(i / 9), colonna = i => i % 9, riquadro = i => Math.floor(riga(i) / 3) * 3 + Math.floor(colonna(i) / 3);
    // le venti caselle che "vedono" ognuna (stessa riga, colonna o riquadro)
    const PARENTI = Array.from({ length: 81 }, (_, i) => {
        const out = [];
        for (let j = 0; j < 81; j++) if (j !== i && (riga(j) === riga(i) || colonna(j) === colonna(i) || riquadro(j) === riquadro(i))) out.push(j);
        return out;
    });
    const copia = s => JSON.parse(JSON.stringify(s));

    /** Possibili valori della casella i in una griglia (maschera di bit 1..9). */
    function possibili(g, i) {
        let m = 0b1111111110;
        for (const j of PARENTI[i]) if (g[j]) m &= ~(1 << g[j]);
        return m;
    }
    const bit = m => { const out = []; for (let v = 1; v <= 9; v++) if (m & (1 << v)) out.push(v); return out; };

    /** Conta le soluzioni fino a `fino` (backtracking sulla casella con meno scelte). */
    function soluzioni(griglia, fino = 2) {
        const g = griglia.slice();
        let n = 0;
        (function cerca() {
            if (n >= fino) return;
            let migliore = -1, mm = 0, quanti = 10;
            for (let i = 0; i < 81; i++) {
                if (g[i]) continue;
                const m = possibili(g, i), c = bit(m).length;
                if (c < quanti) { quanti = c; migliore = i; mm = m; if (!c) return; }
            }
            if (migliore < 0) { n++; return; }
            for (const v of bit(mm)) { g[migliore] = v; cerca(); if (n >= fino) break; }
            g[migliore] = 0;
        })();
        return n;
    }

    /** Una griglia piena e valida, mescolata con il generatore. */
    function piena(rnd) {
        const g = new Array(81).fill(0);
        const mischia = a => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
        (function riempi(i) {
            if (i === 81) return true;
            for (const v of mischia(bit(possibili(g, i)))) { g[i] = v; if (riempi(i + 1)) return true; }
            g[i] = 0;
            return false;
        })(0);
        return g;
    }

    function nuova(seme, { livello = 'facile' } = {}) {
        const lv = LIVELLI[livello] ? livello : 'facile';
        const rnd = window.OAKVX.carte.generatore(seme >>> 0);
        const soluzione = piena(rnd);
        const dati = soluzione.slice();
        // si tolgono numeri a coppie simmetriche finché la soluzione resta una sola
        const ordine = Array.from({ length: 41 }, (_, i) => i);
        for (let k = ordine.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [ordine[k], ordine[j]] = [ordine[j], ordine[k]]; }
        let rimasti = 81;
        for (const i of ordine) {
            if (rimasti <= LIVELLI[lv]) break;
            const j = 80 - i, a = dati[i], b = dati[j];
            dati[i] = 0; dati[j] = 0;
            if (soluzioni(dati) !== 1) { dati[i] = a; dati[j] = b; continue; }
            rimasti -= i === j ? 1 : 2;
        }
        return { livello: lv, seme: seme >>> 0, dati, soluzione, valori: dati.slice(), note: new Array(81).fill(0), aiuti: 0, fase: 'gioco', inizio: null, fine: null };
    }

    const fissa = (s, i) => s.dati[i] !== 0;

    /** Mette v nella casella i (0 = svuota). Toglie v dalle note delle caselle che la vedono. */
    function metti(stato, i, v, adesso = 0) {
        if (stato.fase !== 'gioco' || fissa(stato, i) || stato.valori[i] === v) return stato;
        const s = copia(stato);
        s.valori[i] = v; s.note[i] = 0;
        if (v) for (const j of PARENTI[i]) s.note[j] &= ~(1 << v);
        if (s.inizio == null) s.inizio = adesso;
        if (s.valori.every((x, k) => x === s.soluzione[k])) { s.fase = 'vinta'; s.fine = adesso; }
        return s;
    }
    /** Mette o toglie la nota v nella casella i (solo se è vuota). */
    function nota(stato, i, v) {
        if (stato.fase !== 'gioco' || fissa(stato, i) || stato.valori[i]) return stato;
        const s = copia(stato);
        s.note[i] ^= 1 << v;
        return s;
    }
    /** Scrive il numero giusto nella casella i. */
    function aiuto(stato, i, adesso = 0) {
        if (stato.fase !== 'gioco' || fissa(stato, i) || stato.valori[i] === stato.soluzione[i]) return stato;
        const s = metti(stato, i, stato.soluzione[i], adesso);
        return { ...s, aiuti: s.aiuti + 1 };
    }
    /** Le caselle con un numero che si ripete nella sua riga, colonna o riquadro. */
    function conflitti(s) {
        const out = new Set();
        for (let i = 0; i < 81; i++) if (s.valori[i] && PARENTI[i].some(j => s.valori[j] === s.valori[i])) out.add(i);
        return out;
    }
    /** Quante volte c'è già ogni numero (per spegnere i bottoni dei numeri finiti). */
    function conti(s) {
        const c = new Array(10).fill(0);
        for (const v of s.valori) if (v) c[v]++;
        return c;
    }
    const secondi = (s, adesso) => (s.inizio == null ? 0 : Math.max(0, Math.floor(((s.fine ?? adesso) - s.inizio) / 1000)));

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.sudoku = { LIVELLI, PARENTI, riga, colonna, riquadro, possibili, soluzioni, nuova, metti, nota, aiuto, conflitti, conti, secondi, bit };

    /* ---------------------------------------------------------------- pagina */
    const doc = window.document;
    const radice = doc && doc.querySelector && doc.querySelector('[data-gioco="sudoku"]');
    if (!radice) return;

    const en = doc.documentElement.lang === 'en';
    const NOMI = en ? { facile: 'Easy', medio: 'Medium', difficile: 'Hard' } : { facile: 'Facile', medio: 'Medio', difficile: 'Difficile' };
    const T = en ? {
        nuova: 'New game', livello: l => `Level: ${NOMI[l]}`, matita: on => (on ? 'Pencil: on' : 'Pencil: off'), cancella: 'Clear', aiuto: 'Hint',
        inizio: 'Pick a square, then a number.', scelta: 'Now a number. Or arrows, digits and N for the pencil.', matitaOn: 'Pencil: numbers go in as notes.',
        fissa: 'That one was given: it stays.', vinta: (t, a) => `Solved in ${t}` + (a ? `, with ${a} hint${a > 1 ? 's' : ''}.` : '. No hints.'), record: ' New record.',
        conflitto: 'That number is already in its row, column or box.',
        casella: (r, c) => `row ${r + 1}, column ${c + 1}`, vuota: 'empty', data: 'given', note: n => `notes ${n}`,
        tastiera: 'Arrows to move, 1–9 to write, N for the pencil, Backspace to clear.', numero: v => `Write ${v}`, notaN: v => `Note ${v}`
    } : {
        nuova: 'Nuova partita', livello: l => `Livello: ${NOMI[l]}`, matita: on => (on ? 'Matita: sì' : 'Matita: no'), cancella: 'Cancella', aiuto: 'Aiutino',
        inizio: 'Scegli una casella, poi un numero.', scelta: 'Adesso un numero. O frecce, cifre e N per la matita.', matitaOn: 'Matita: i numeri vanno come appunti.',
        fissa: 'Quella era data: resta lì.', vinta: (t, a) => `Risolto in ${t}` + (a ? `, con ${a} aiutin${a > 1 ? 'i' : 'o'}.` : '. Senza aiutini.'), record: ' Nuovo record.',
        conflitto: 'Quel numero c’è già nella riga, nella colonna o nel riquadro.',
        casella: (r, c) => `riga ${r + 1}, colonna ${c + 1}`, vuota: 'vuota', data: 'data', note: n => `appunti ${n}`,
        tastiera: 'Frecce per muoverti, 1–9 per scrivere, N per la matita, Backspace per cancellare.', numero: v => `Scrivi ${v}`, notaN: v => `Appunto ${v}`
    };
    const ordine = ['facile', 'medio', 'difficile'];
    const dep = window.OAKVX.deposito.crea();
    let s = dep.riprendi('sudoku');
    const valido = x => x && Array.isArray(x.valori) && x.valori.length === 81 && Array.isArray(x.soluzione) && LIVELLI[x.livello];
    if (!valido(s)) { s = nuova(Date.now() >>> 0); dep.salva('sudoku', s); }
    if (s.fase === 'gioco' && s.inizio != null) s.inizio = Date.now() - (s.pausa || 0);
    let record = dep.riprendi('sudoku-record') || {};
    let scelta = s.valori.findIndex(v => !v), matita = false, nota_ = '', nuovoRecord = false, vista = null;
    if (scelta < 0) scelta = 40;

    const orologio = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
    const salva = () => { if (s.fase === 'gioco' && s.inizio != null) s.pausa = Date.now() - s.inizio; dep.salva('sudoku', s); };
    function messaggio() {
        if (s.fase === 'vinta') return T.vinta(orologio(secondi(s, Date.now())), s.aiuti) + (nuovoRecord ? T.record : '');
        if (nota_) return nota_;
        if (matita) return T.matitaOn;
        return s.valori.some((v, i) => v && !fissa(s, i)) ? T.scelta : T.inizio;
    }
    const info = () => `${NOMI[s.livello]} · ${orologio(secondi(s, Date.now()))}` + (record[s.livello] != null ? ` · record ${orologio(record[s.livello])}` : '');
    function azioni() {
        const vuota = s.fase === 'gioco' && !fissa(s, scelta);
        return [
            { nome: 'matita', etichetta: T.matita(matita), attiva: s.fase === 'gioco', premuto: matita },
            { nome: 'cancella', etichetta: T.cancella, attiva: vuota && (!!s.valori[scelta] || !!s.note[scelta]) },
            { nome: 'aiuto', etichetta: T.aiuto, attiva: vuota && s.valori[scelta] !== s.soluzione[scelta] },
            { nome: 'nuova', etichetta: T.nuova, attiva: true },
            { nome: 'livello', etichetta: T.livello(s.livello), attiva: true }
        ];
    }
    function descrivi(i) {
        const r = riga(i), c = colonna(i), v = s.valori[i];
        const cosa = v ? `${v}${fissa(s, i) ? ' (' + T.data + ')' : ''}` : s.note[i] ? T.note(bit(s.note[i]).join(' ')) : T.vuota;
        return `${T.casella(r, c)}: ${cosa}`;
    }
    function cambia(nuovo) {
        if (nuovo === s) return false;
        const prima = s.fase;
        s = nuovo;
        if (prima === 'gioco' && s.fase === 'vinta') { try { window.OAKVX.statistiche && window.OAKVX.statistiche.partita('sudoku', { vinta: true, tempo: s.aiuti ? undefined : secondi(s, Date.now()), livello: s.livello }); } catch {} }
        if (prima === 'gioco' && s.fase === 'vinta') {
            const t = secondi(s, Date.now());
            nuovoRecord = !s.aiuti && (record[s.livello] == null || t < record[s.livello]);
            if (nuovoRecord) { record = { ...record, [s.livello]: t }; dep.salva('sudoku-record', record); }
        }
        salva();
        return true;
    }
    function disegna(opz = {}) { vista.mostra({ scelta, ...opz }); }

    function scegli(i) { scelta = i; nota_ = ''; disegna(); if (vista.annuncia) vista.annuncia(descrivi(i)); }
    function numero(v) {
        if (s.fase !== 'gioco') return;
        nota_ = '';
        if (fissa(s, scelta)) { nota_ = T.fissa; disegna(); return; }
        const prima = s;
        if (matita && !s.valori[scelta]) cambia(nota(s, scelta, v));
        else cambia(metti(s, scelta, s.valori[scelta] === v ? 0 : v, Date.now()));
        if (s !== prima && s.valori[scelta] && conflitti(s).has(scelta)) nota_ = T.conflitto;
        disegna({ messo: s.valori[scelta] !== prima.valori[scelta] ? scelta : null });
        if (vista.annuncia) vista.annuncia(descrivi(scelta));
    }
    function azione(nome) {
        nota_ = '';
        if (nome === 'matita') matita = !matita;
        else if (nome === 'cancella') { cambia(metti(s, scelta, 0, Date.now())); if (s.note[scelta]) { const t = copia(s); t.note[scelta] = 0; cambia(t); } }
        else if (nome === 'aiuto') { cambia(aiuto(s, scelta, Date.now())); disegna({ messo: scelta }); return; }
        else {
            const livello = nome === 'livello' ? ordine[(ordine.indexOf(s.livello) + 1) % ordine.length] : s.livello;
            s = nuova(Date.now() >>> 0, { livello }); nuovoRecord = false; matita = false;
            scelta = s.valori.findIndex(v => !v);
            salva(); disegna({ nuova: true }); return;
        }
        disegna();
    }
    /** Frecce, cifre, N e Backspace (2D e 3D). */
    function tasto(e) {
        const m = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (m) {
            e.preventDefault();
            const r = riga(scelta), c = colonna(scelta);
            const rr = Math.min(8, Math.max(0, r + (Math.abs(m) === 9 ? Math.sign(m) : 0))), cc = Math.min(8, Math.max(0, c + (Math.abs(m) === 1 ? m : 0)));
            scegli(rr * 9 + cc);
        } else if (/^[1-9]$/.test(e.key)) { e.preventDefault(); numero(+e.key); }
        else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { e.preventDefault(); azione('cancella'); }
        else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); azione('matita'); }
    }
    const qui = doc.currentScript && doc.currentScript.src;
    setInterval(() => { if (s.fase === 'gioco' && s.inizio != null && vista && vista.tempo) vista.tempo(); }, 1000);
    window.addEventListener('pagehide', salva);

    const el = (tag, cl, testo) => { const e = doc.createElement(tag); if (cl) e.className = cl; if (testo != null) e.textContent = testo; return e; };
    const bottoneAzione = (a, cl) => {
        const b = el('button', cl, a.etichetta); b.type = 'button';
        if (!a.attiva) b.disabled = true;
        if (a.premuto != null) b.setAttribute('aria-pressed', String(a.premuto));
        b.addEventListener('click', () => azione(a.nome));
        return b;
    };
    /** Il tastierino 1–9: un numero già messo nove volte si spegne. */
    function tastierino(dove) {
        const c = conti(s);
        dove.replaceChildren(...Array.from({ length: 9 }, (_, k) => {
            const v = k + 1, b = el('button', 'sudoku__numero', String(v)); b.type = 'button';
            b.setAttribute('aria-label', matita ? T.notaN(v) : T.numero(v));
            if (c[v] >= 9 || s.fase !== 'gioco') b.disabled = true;
            if (matita && s.note[scelta] & (1 << v)) b.classList.add('sudoku__numero--nota');
            b.addEventListener('click', () => numero(v));
            return b;
        }));
    }

    /* --- tavolo 2D: una griglia di bottoni --- */
    function avvia2D() {
        radice.classList.remove('bj3d'); radice.classList.add('sudoku2d'); radice.replaceChildren();
        const stato = el('p', 'sudoku2d__info t-meta'), griglia = el('div', 'sudoku2d__griglia'), msg = el('p', 'tavolo__messaggio'), pad = el('div', 'sudoku__tastierino'), barra = el('div', 'tavolo__azioni');
        griglia.setAttribute('role', 'grid');
        griglia.addEventListener('keydown', tasto);
        radice.append(stato, griglia, msg, pad, barra);
        const celle = [];
        for (let r = 0; r < 9; r++) {
            const rg = el('div', 'sudoku2d__riga'); rg.setAttribute('role', 'row');
            for (let c = 0; c < 9; c++) {
                const i = r * 9 + c, b = el('button', 'sudoku2d__cella'); b.type = 'button'; b.setAttribute('role', 'gridcell');
                b.addEventListener('click', () => scegli(i));
                celle.push(b); rg.append(b);
            }
            griglia.append(rg);
        }
        vista = {
            mostra() {
                const conf = conflitti(s), v0 = s.valori[scelta];
                celle.forEach((b, i) => {
                    const v = s.valori[i], vicino = i !== scelta && OAKVX.sudoku.PARENTI[scelta].includes(i);
                    b.className = 'sudoku2d__cella' + (fissa(s, i) ? ' sudoku2d__cella--data' : '') + (i === scelta ? ' sudoku2d__cella--scelta' : '') + (vicino ? ' sudoku2d__cella--vicina' : '')
                        + (v && v === v0 && i !== scelta ? ' sudoku2d__cella--uguale' : '') + (conf.has(i) ? ' sudoku2d__cella--errore' : '');
                    if (v) b.textContent = v;
                    else { b.replaceChildren(); if (s.note[i]) { const n = el('span', 'sudoku2d__note'); for (let k = 1; k <= 9; k++) n.append(el('i', '', s.note[i] & (1 << k) ? String(k) : '')); b.append(n); } }
                    b.setAttribute('aria-label', descrivi(i));
                    b.tabIndex = i === scelta ? 0 : -1;
                });
                if (griglia.contains(doc.activeElement)) celle[scelta].focus();
                this.dopo();
            },
            dopo() {
                stato.textContent = info(); msg.textContent = messaggio(); tastierino(pad);
                barra.replaceChildren(...azioni().map(a => bottoneAzione(a, 'tavolo__azione')));
            },
            tempo() { stato.textContent = info(); }
        };
        disegna();
    }

    /* --- scena 3D --- */
    async function avvia3D() {
        radice.classList.add('bj3d', 'sudoku3d');
        radice.innerHTML = '<div class="bj3d__scena" tabindex="0"></div><div class="bj3d__barra"><p class="bj3d__msg" aria-live="polite"></p><p class="bj3d__saldo t-meta"></p><div class="sudoku__tastierino"></div><div class="bj3d__azioni"></div></div><p class="mine3d__annuncio" aria-live="polite"></p>';
        const contenitore = radice.querySelector('.bj3d__scena'), msg = radice.querySelector('.bj3d__msg'), infoEl = radice.querySelector('.bj3d__saldo'), pad = radice.querySelector('.sudoku__tastierino'), azioniEl = radice.querySelector('.bj3d__azioni'), annuncio = radice.querySelector('.mine3d__annuncio');
        contenitore.setAttribute('role', 'application');
        contenitore.setAttribute('aria-label', T.tastiera);
        const modulo = await import(new URL('sudoku3d.js', qui).href);
        const scena = await modulo.creaScena(contenitore, { onTocco: i => scegli(i) });
        contenitore.addEventListener('keydown', tasto);
        function bottoni() {
            msg.textContent = messaggio(); infoEl.textContent = info(); tastierino(pad);
            const fuoco = doc.activeElement && azioniEl.contains(doc.activeElement) ? doc.activeElement.textContent : null;
            azioniEl.replaceChildren(...azioni().map(a => bottoneAzione(a, 'bj3d__azione')));
            if (fuoco) { const b = [...azioniEl.children].find(x => x.textContent === fuoco) || azioniEl.firstElementChild; if (b) b.focus(); }
        }
        vista = {
            mostra(opz) { bottoni(); scena.aggiorna(s, opz); },
            dopo: bottoni,
            tempo() { infoEl.textContent = info(); },
            annuncia(t) { annuncio.textContent = t; }
        };
        scena.aggiorna(s, { scelta, istantaneo: true });
        bottoni();
    }

    if (qui && window.OAKVX.tavolo.usa3D()) avvia3D().catch(e => { console.warn('sudoku 3d non disponibile:', e); avvia2D(); });
    else avvia2D();
})();
