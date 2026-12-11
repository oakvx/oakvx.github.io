/* Campo minato del Magazzino. Regole: una griglia di caselle coperte con delle mine nascoste; una casella scoperta
   dice quante mine ha intorno (le otto vicine). Il primo tocco non scoppia mai: le mine si posano dopo, lontano da lì.
   Una casella senza mine intorno si apre a cascata; su un numero già aperto, con le bandierine giuste intorno,
   un tocco apre tutte le altre vicine. Si vince quando restano coperte solo le mine.
   Le regole sono funzioni pure (test in test/sito/magazzino-campominato.test.mjs); la pagina sta in fondo, la scena in campominato3d.js.
   Una casella è un indice i = riga * colonne + colonna. */
(() => {
    'use strict';

    const LIVELLI = {
        facile: { righe: 9, colonne: 9, mine: 10 },
        medio: { righe: 12, colonne: 12, mine: 24 },
        difficile: { righe: 16, colonne: 16, mine: 40 }
    };
    const copia = s => JSON.parse(JSON.stringify(s));

    function nuova(seme, { livello = 'facile' } = {}) {
        const L = LIVELLI[livello] || LIVELLI.facile;
        const celle = Array.from({ length: L.righe * L.colonne }, () => ({ mina: false, aperta: false, bandiera: false, vicine: 0 }));
        return { livello: LIVELLI[livello] ? livello : 'facile', righe: L.righe, colonne: L.colonne, mine: L.mine, seme: seme >>> 0, celle, posate: false, fase: 'gioco', mosse: 0, scoppio: null, inizio: null, fine: null };
    }

    /** Le caselle intorno a i (al massimo otto). */
    function vicini(s, i) {
        const r = Math.floor(i / s.colonne), c = i % s.colonne, out = [];
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const rr = r + dr, cc = c + dc;
            if (rr >= 0 && rr < s.righe && cc >= 0 && cc < s.colonne) out.push(rr * s.colonne + cc);
        }
        return out;
    }

    /** Posa le mine lontano dalla prima casella toccata (e dalle sue vicine, se c'è posto). */
    function posa(s, primo) {
        const rnd = window.OAKVX.carte.generatore(s.seme);
        const vietate = new Set([primo, ...vicini(s, primo)]);
        let libere = s.celle.map((_, i) => i).filter(i => !vietate.has(i));
        if (libere.length < s.mine) libere = s.celle.map((_, i) => i).filter(i => i !== primo);
        for (let k = 0; k < s.mine; k++) {
            const j = k + Math.floor(rnd() * (libere.length - k));
            [libere[k], libere[j]] = [libere[j], libere[k]];
            s.celle[libere[k]].mina = true;
        }
        s.celle.forEach((x, i) => { x.vicine = vicini(s, i).filter(j => s.celle[j].mina).length; });
        s.posate = true;
    }

    const vinta = s => s.celle.every(x => x.mina || x.aperta);

    /** Apre la casella i (o, se è un numero già aperto con le bandierine giuste, le sue vicine). */
    function apri(stato, i, adesso = 0) {
        if (stato.fase !== 'gioco' || i < 0 || i >= stato.celle.length) return stato;
        const x0 = stato.celle[i];
        if (x0.bandiera) return stato;
        let daAprire;
        if (x0.aperta) {
            // accordo: sul numero, con tante bandierine quante mine intorno, si apre il resto
            const vv = vicini(stato, i);
            if (!x0.vicine || vv.filter(j => stato.celle[j].bandiera).length !== x0.vicine) return stato;
            daAprire = vv.filter(j => !stato.celle[j].aperta && !stato.celle[j].bandiera);
            if (!daAprire.length) return stato;
        } else daAprire = [i];
        const s = copia(stato);
        if (!s.posate) { posa(s, i); s.inizio = adesso; }
        s.mosse++;
        const pila = [...daAprire];
        while (pila.length) {
            const j = pila.pop(), x = s.celle[j];
            if (x.aperta || x.bandiera) continue;
            x.aperta = true;
            if (x.mina) { if (s.scoppio == null) s.scoppio = j; continue; }
            if (!x.vicine) for (const k of vicini(s, j)) if (!s.celle[k].aperta && !s.celle[k].bandiera) pila.push(k);
        }
        if (s.scoppio != null) { s.fase = 'persa'; s.fine = adesso; }
        else if (vinta(s)) { s.fase = 'vinta'; s.fine = adesso; s.celle.forEach(x => { if (x.mina) x.bandiera = true; }); }
        return s;
    }

    /** Mette o toglie la bandierina su una casella coperta. */
    function bandiera(stato, i) {
        if (stato.fase !== 'gioco' || !stato.celle[i] || stato.celle[i].aperta) return stato;
        const s = copia(stato);
        s.celle[i].bandiera = !s.celle[i].bandiera;
        return s;
    }

    /** Mine ancora da segnare (può andare sotto zero, se le bandierine sono troppe). */
    const restanti = s => s.mine - s.celle.filter(x => x.bandiera).length;
    /** Secondi di gioco (0 prima del primo tocco). */
    const secondi = (s, adesso) => (s.inizio == null ? 0 : Math.max(0, Math.floor(((s.fine ?? adesso) - s.inizio) / 1000)));

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.campominato = { LIVELLI, nuova, vicini, apri, bandiera, restanti, secondi };

    /* ---------------------------------------------------------------- pagina */
    const doc = window.document;
    const radice = doc && doc.querySelector && doc.querySelector('[data-gioco="campo-minato"]');
    if (!radice) return;

    const en = doc.documentElement.lang === 'en';
    const NOMI = en ? { facile: 'Easy', medio: 'Medium', difficile: 'Hard' } : { facile: 'Facile', medio: 'Medio', difficile: 'Difficile' };
    const T = en ? {
        nuova: 'New game', livello: l => `Level: ${NOMI[l]}`, bandiere: on => (on ? 'Flags: on' : 'Flags: off'),
        inizio: 'Tap a square. The first one never blows up.', inizioB: 'Flag mode: a tap plants or removes a flag.',
        lungo: 'Hold down (or right-click) to plant a flag.', vinta: t => `Cleared in ${t}. Not one blew up.`, record: ' New record.',
        persa: 'Boom. That one was a mine.', mine: n => `Mines: ${n}`, tempo: t => t,
        casella: (r, c) => `row ${r + 1}, column ${c + 1}`, coperta: 'covered', conBandiera: 'flagged', vuota: 'empty', numero: n => `${n} around`, mina: 'mine',
        tastiera: 'Arrows to move, Enter to open, F for a flag.'
    } : {
        nuova: 'Nuova partita', livello: l => `Livello: ${NOMI[l]}`, bandiere: on => (on ? 'Bandierine: sì' : 'Bandierine: no'),
        inizio: 'Tocca una casella. La prima non scoppia mai.', inizioB: 'Modo bandierine: un tocco mette o toglie la bandierina.',
        lungo: 'Tieni premuto (o tasto destro) per la bandierina.', vinta: t => `Sminato in ${t}. Nemmeno un botto.`, record: ' Nuovo record.',
        persa: 'Bum. Quella era una mina.', mine: n => `Mine: ${n}`, tempo: t => t,
        casella: (r, c) => `riga ${r + 1}, colonna ${c + 1}`, coperta: 'coperta', conBandiera: 'con bandierina', vuota: 'vuota', numero: n => `${n} intorno`, mina: 'mina',
        tastiera: 'Frecce per muoverti, Invio per aprire, F per la bandierina.'
    };
    const ordine = ['facile', 'medio', 'difficile'];
    const dep = window.OAKVX.deposito.crea();
    let s = dep.riprendi('campo-minato');
    if (!s || !Array.isArray(s.celle) || !LIVELLI[s.livello] || s.celle.length !== s.righe * s.colonne) s = nuova(Date.now() >>> 0);
    // una partita lasciata a metà riparte senza contare il tempo passato fuori
    if (s.fase === 'gioco' && s.inizio != null) s.inizio = Date.now() - (s.pausa || 0);
    let record = dep.riprendi('campo-minato-record') || {};
    let modoBandiera = false, nuovoRecord = false, cursore = Math.floor(s.celle.length / 2), vista = null, occupato = false;

    const orologio = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
    const salva = () => { if (s.fase === 'gioco' && s.inizio != null) s.pausa = Date.now() - s.inizio; dep.salva('campo-minato', s); };
    function messaggio() {
        if (s.fase === 'vinta') return T.vinta(orologio(secondi(s, Date.now()))) + (nuovoRecord ? T.record : '');
        if (s.fase === 'persa') return T.persa;
        if (modoBandiera) return T.inizioB;
        return s.posate ? T.lungo : T.inizio;
    }
    const info = () => `${T.mine(restanti(s))} · ${orologio(secondi(s, Date.now()))}` + (record[s.livello] != null ? ` · record ${orologio(record[s.livello])}` : '');
    function azioni() {
        return [
            { nome: 'bandiere', etichetta: T.bandiere(modoBandiera), attiva: s.fase === 'gioco', premuto: modoBandiera },
            { nome: 'nuova', etichetta: T.nuova, attiva: true },
            { nome: 'livello', etichetta: T.livello(s.livello), attiva: true }
        ];
    }
    function descrivi(i) {
        const x = s.celle[i], r = Math.floor(i / s.colonne), c = i % s.colonne;
        const cosa = !x.aperta ? (x.bandiera ? T.conBandiera : T.coperta) : x.mina ? T.mina : x.vicine ? T.numero(x.vicine) : T.vuota;
        return `${T.casella(r, c)}: ${cosa}`;
    }
    async function disegna(opz) {
        occupato = true;
        try { await vista.mostra(opz); } finally { occupato = false; }
        if (vista.dopo) vista.dopo();
    }
    function cambia(nuovo) {
        if (nuovo === s) return false;
        const prima = s.fase;
        s = nuovo;
        if (prima === 'gioco' && (s.fase === 'vinta' || s.fase === 'persa')) { try { window.OAKVX.statistiche && window.OAKVX.statistiche.partita('campo-minato', { vinta: s.fase === 'vinta', tempo: secondi(s, Date.now()), livello: s.livello }); } catch {} }
        if (prima === 'gioco' && s.fase === 'vinta') {
            const t = secondi(s, Date.now());
            nuovoRecord = record[s.livello] == null || t < record[s.livello];
            if (nuovoRecord) { record = { ...record, [s.livello]: t }; dep.salva('campo-minato-record', record); }
        }
        salva();
        return true;
    }
    /** Tocco su una casella: apre, oppure (modo bandierine o tocco lungo) mette la bandierina. */
    async function tocca(i, { lungo = false } = {}) {
        if (s.fase !== 'gioco') return;
        cursore = i;
        const x = s.celle[i];
        const segna = lungo || (modoBandiera && !x.aperta);
        if (!cambia(segna ? bandiera(s, i) : apri(s, i, Date.now()))) return;
        await disegna({ toccata: i });
    }
    async function azione(nome) {
        if (occupato) return;
        if (nome === 'bandiere') { modoBandiera = !modoBandiera; if (vista.dopo) vista.dopo(); return; }
        const livello = nome === 'livello' ? ordine[(ordine.indexOf(s.livello) + 1) % ordine.length] : s.livello;
        s = nuova(Date.now() >>> 0, { livello }); nuovoRecord = false; modoBandiera = false;
        cursore = Math.floor(s.celle.length / 2);
        salva();
        await disegna({ nuova: true });
    }
    /** Frecce, Invio e F sulla griglia (2D e 3D). */
    function tasto(e) {
        const r = Math.floor(cursore / s.colonne), c = cursore % s.colonne;
        const muovi = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
        if (muovi) {
            e.preventDefault();
            const rr = Math.min(s.righe - 1, Math.max(0, r + muovi[0])), cc = Math.min(s.colonne - 1, Math.max(0, c + muovi[1]));
            cursore = rr * s.colonne + cc;
            if (vista.cursore) vista.cursore(cursore);
            return;
        }
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocca(cursore); }
        else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); tocca(cursore, { lungo: true }); }
    }
    const qui = doc.currentScript && doc.currentScript.src;
    // il cronometro corre solo a partita iniziata
    setInterval(() => { if (s.fase === 'gioco' && s.inizio != null && vista && vista.tempo) vista.tempo(); }, 1000);
    window.addEventListener('pagehide', salva);

    const bottoneAzione = (a, cl) => {
        const b = doc.createElement('button'); b.type = 'button'; b.className = cl; b.textContent = a.etichetta;
        if (!a.attiva) b.disabled = true;
        if (a.premuto != null) b.setAttribute('aria-pressed', String(a.premuto));
        b.addEventListener('click', () => azione(a.nome));
        return b;
    };

    /* --- tavolo 2D: una griglia di bottoni --- */
    function avvia2D() {
        radice.classList.remove('bj3d'); radice.classList.add('mine2d'); radice.replaceChildren();
        const el = (tag, cl, testo) => { const e = doc.createElement(tag); if (cl) e.className = cl; if (testo != null) e.textContent = testo; return e; };
        const griglia = el('div', 'mine2d__griglia'), stato = el('p', 'mine2d__info t-meta'), msg = el('p', 'tavolo__messaggio'), barra = el('div', 'tavolo__azioni');
        griglia.setAttribute('role', 'grid');
        griglia.addEventListener('keydown', tasto);
        radice.append(stato, griglia, msg, barra);
        const celle = [];
        function costruisci() {
            griglia.style.setProperty('--n', s.colonne);
            celle.length = 0;
            const righe = [];
            for (let r = 0; r < s.righe; r++) {
                const riga = el('div', 'mine2d__riga'); riga.setAttribute('role', 'row');
                for (let c = 0; c < s.colonne; c++) {
                    const i = r * s.colonne + c, b = el('button', 'mine2d__cella');
                    b.type = 'button'; b.setAttribute('role', 'gridcell'); b.tabIndex = -1;
                    b.addEventListener('click', () => tocca(i));
                    b.addEventListener('contextmenu', e => { e.preventDefault(); tocca(i, { lungo: true }); });
                    let timer = 0;
                    b.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') timer = setTimeout(() => { timer = -1; tocca(i, { lungo: true }); }, 450); });
                    b.addEventListener('pointerup', () => { if (timer > 0) clearTimeout(timer); });
                    b.addEventListener('click', e => { if (timer === -1) { e.stopImmediatePropagation(); timer = 0; } }, true);
                    celle.push(b); riga.append(b);
                }
                righe.push(riga);
            }
            griglia.replaceChildren(...righe);
        }
        vista = {
            mostra(opz = {}) {
                if (opz.nuova || celle.length !== s.celle.length) costruisci();
                s.celle.forEach((x, i) => {
                    const b = celle[i];
                    b.className = 'mine2d__cella' + (x.aperta ? ' mine2d__cella--aperta' : '') + (x.aperta && x.mina ? ' mine2d__cella--mina' : '') + (x.bandiera ? ' mine2d__cella--bandiera' : '')
                        + (s.fase === 'persa' && x.mina && !x.aperta && !x.bandiera ? ' mine2d__cella--mina' : '') + (i === s.scoppio ? ' mine2d__cella--scoppio' : '');
                    b.textContent = x.aperta && !x.mina && x.vicine ? x.vicine : x.bandiera ? '⚑' : (x.mina && (x.aperta || s.fase === 'persa')) ? '✸' : '';
                    b.dataset.n = x.aperta && !x.mina ? x.vicine : '';
                    b.setAttribute('aria-label', descrivi(i));
                    b.tabIndex = i === cursore ? 0 : -1;
                });
                this.dopo();
            },
            dopo() {
                stato.textContent = info();
                msg.textContent = messaggio();
                barra.replaceChildren(...azioni().map(a => bottoneAzione(a, 'tavolo__azione')));
            },
            tempo() { stato.textContent = info(); },
            cursore(i) { celle.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; }); celle[i].focus(); }
        };
        disegna({ nuova: true });
    }

    /* --- scena 3D --- */
    async function avvia3D() {
        radice.classList.add('bj3d');
        radice.innerHTML = '<div class="bj3d__scena" tabindex="0"></div><div class="bj3d__barra"><p class="bj3d__msg" aria-live="polite"></p><p class="bj3d__saldo t-meta"></p><div class="bj3d__azioni"></div></div><p class="mine3d__annuncio" aria-live="polite"></p>';
        const contenitore = radice.querySelector('.bj3d__scena'), msg = radice.querySelector('.bj3d__msg'), infoEl = radice.querySelector('.bj3d__saldo'), azioniEl = radice.querySelector('.bj3d__azioni'), annuncio = radice.querySelector('.mine3d__annuncio');
        contenitore.setAttribute('role', 'application');
        contenitore.setAttribute('aria-label', T.tastiera);
        const modulo = await import(new URL('campominato3d.js', qui).href);
        const scena = await modulo.creaScena(contenitore, { onTocco: i => tocca(i), onLungo: i => tocca(i, { lungo: true }) });
        let conTastiera = false;
        contenitore.addEventListener('keydown', e => { conTastiera = true; tasto(e); });
        contenitore.addEventListener('pointerdown', () => { conTastiera = false; scena.cursore(null); });
        contenitore.addEventListener('blur', () => scena.cursore(null));
        function bottoni() {
            msg.textContent = messaggio();
            infoEl.textContent = info();
            const fuoco = doc.activeElement && azioniEl.contains(doc.activeElement) ? doc.activeElement.textContent : null;
            azioniEl.replaceChildren(...azioni().map(a => bottoneAzione(a, 'bj3d__azione')));
            if (fuoco) { const b = [...azioniEl.children].find(x => x.textContent === fuoco) || azioniEl.firstElementChild; if (b) b.focus(); }
        }
        vista = {
            async mostra(opz = {}) { bottoni(); await scena.aggiorna(s, opz); if (conTastiera) { scena.cursore(cursore); annuncio.textContent = descrivi(cursore); } },
            dopo: bottoni,
            tempo() { infoEl.textContent = info(); },
            cursore(i) { scena.cursore(i); annuncio.textContent = descrivi(i); }
        };
        occupato = true;
        await scena.aggiorna(s, { istantaneo: true });
        occupato = false;
        bottoni();
    }

    if (qui && window.OAKVX.tavolo.usa3D()) avvia3D().catch(e => { console.warn('campo minato 3d non disponibile:', e); avvia2D(); });
    else avvia2D();
})();
