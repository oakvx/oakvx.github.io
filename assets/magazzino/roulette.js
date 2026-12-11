/* Roulette (francese, uno zero solo) del Magazzino, con i gettoni finti del deposito.
   Regole: si punta sul tappeto, si gira, la pallina sceglie un numero da 0 a 36. Un numero pieno paga 35 a 1,
   dozzine e colonne 2 a 1, rosso/nero, pari/dispari e manque/passe 1 a 1. Con lo zero perdono tutte le puntate semplici.
   Le regole sono funzioni pure (test in test/sito/magazzino-roulette.test.mjs); la pagina sta in fondo, la scena in roulette3d.js.
   Il tappeto è una griglia di unità: 14 colonne (lo zero, dodici di numeri, le colonne 2 a 1) per 5 righe
   (tre di numeri, le dozzine, le puntate semplici). Ogni casella ha col, riga, larghezza e altezza in unità. */
(() => {
    'use strict';

    // l'ordine dei numeri sulla ruota europea, in senso orario
    const RUOTA = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
    const ROSSI = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
    const colore = n => (n === 0 ? 'verde' : ROSSI.has(n) ? 'rosso' : 'nero');
    const COLONNE = 14, RIGHE = 5;

    // le caselle del tappeto
    const TAPPETO = [{ id: 'n0', tipo: 'pieno', n: 0, col: 0, riga: 0, w: 1, h: 3, etichetta: '0' }];
    for (let n = 1; n <= 36; n++) TAPPETO.push({ id: 'n' + n, tipo: 'pieno', n, col: 1 + Math.floor((n - 1) / 3), riga: 2 - ((n - 1) % 3), w: 1, h: 1, etichetta: String(n) });
    for (let k = 1; k <= 3; k++) TAPPETO.push({ id: 'col' + k, tipo: 'colonna', k, col: 13, riga: 3 - k, w: 1, h: 1, etichetta: '2:1' });
    for (let k = 1; k <= 3; k++) TAPPETO.push({ id: 'doz' + k, tipo: 'dozzina', k, col: 1 + (k - 1) * 4, riga: 3, w: 4, h: 1, etichetta: ['1–12', '13–24', '25–36'][k - 1] });
    [['manque', '1–18'], ['pari', 'PARI'], ['rosso', '◆'], ['nero', '◆'], ['dispari', 'DISPARI'], ['passe', '19–36']]
        .forEach(([id, etichetta], i) => TAPPETO.push({ id, tipo: 'semplice', col: 1 + i * 2, riga: 4, w: 2, h: 1, etichetta }));
    const PER_ID = new Map(TAPPETO.map(c => [c.id, c]));

    /** La casella che copre l'unità (col, riga) del tappeto, o null (gli angoli vuoti). */
    function casellaIn(col, riga) {
        return TAPPETO.find(c => col >= c.col && col < c.col + c.w && riga >= c.riga && riga < c.riga + c.h) || null;
    }
    /** La puntata `id` vince con il numero n? */
    function copre(id, n) {
        const c = PER_ID.get(id);
        if (!c) return false;
        if (c.tipo === 'pieno') return c.n === n;
        if (n === 0) return false;
        if (c.tipo === 'colonna') return (n - 1) % 3 === c.k - 1;
        if (c.tipo === 'dozzina') return Math.ceil(n / 12) === c.k;
        return { manque: n <= 18, passe: n >= 19, pari: n % 2 === 0, dispari: n % 2 === 1, rosso: ROSSI.has(n), nero: !ROSSI.has(n) }[id];
    }
    /** Quanto paga per uno (oltre alla puntata). */
    const quota = id => { const c = PER_ID.get(id); return !c ? 0 : c.tipo === 'pieno' ? 35 : c.tipo === 'semplice' ? 1 : 2; };
    /** Quanto torna indietro (puntata più vincita) da tutte le puntate { id: importo } con il numero n. */
    function ritorno(puntate, n) {
        let tot = 0;
        for (const [id, v] of Object.entries(puntate)) if (copre(id, n)) tot += v * (quota(id) + 1);
        return tot;
    }
    const totale = puntate => Object.values(puntate).reduce((a, v) => a + v, 0);
    /** Un numero dalla ruota con un generatore che dà [0, 1). */
    const estrai = rnd => RUOTA[Math.min(36, Math.floor(rnd() * 37))];
    /** Il valore delle fiches per una pila (dalle grandi alle piccole). */
    function fiches(importo) {
        const out = [];
        for (const v of [500, 100, 25, 10, 5, 1]) while (importo >= v) { out.push(v); importo -= v; }
        return out;
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.roulette = { RUOTA, ROSSI, colore, COLONNE, RIGHE, TAPPETO, casellaIn, copre, quota, ritorno, totale, estrai, fiches };

    /* ---------------------------------------------------------------- pagina */
    const doc = window.document;
    const radice = doc && doc.querySelector && doc.querySelector('[data-gioco="roulette"]');
    if (!radice) return;

    const en = doc.documentElement.lang === 'en';
    const NOMI = en
        ? { manque: '1 to 18', passe: '19 to 36', pari: 'even', dispari: 'odd', rosso: 'red', nero: 'black', colonna: k => `column ${k}`, dozzina: k => `dozen ${k}`, n: n => `number ${n}` }
        : { manque: 'da 1 a 18', passe: 'da 19 a 36', pari: 'pari', dispari: 'dispari', rosso: 'rosso', nero: 'nero', colonna: k => `colonna ${k}`, dozzina: k => `dozzina ${k}`, n: n => `numero ${n}` };
    const T = en ? {
        gira: 'Spin', annulla: 'Undo', togli: 'Clear', rifai: 'Same again', gettone: v => `Chip ${v}`, ricarica: 'Refill chips',
        inizio: 'Pick a chip, tap the layout, then spin.', gira_: 'No more bets.', esce: (n, c) => `${n} ${c}.`, colori: { rosso: 'red', nero: 'black', verde: 'green' },
        vinci: v => `You get ${v} back.`, perdi: 'Nothing this time.', poco: 'Not enough chips for that.', zero: 'Out of chips: the warehouse refills you.',
        saldo: n => `Chips: ${n}`, puntato: n => `on the table ${n}`, ultimi: l => `last: ${l}`, su: (v, c) => `${v} on ${c}`, tastiera: 'Arrows to move over the layout, Enter to bet, Backspace to remove.'
    } : {
        gira: 'Gira', annulla: 'Annulla', togli: 'Togli tutto', rifai: 'Rifai uguale', gettone: v => `Gettone ${v}`, ricarica: 'Ricarica i gettoni',
        inizio: 'Scegli il gettone, tocca il tappeto, poi gira.', gira_: 'Rien ne va plus.', esce: (n, c) => `${n} ${c}.`, colori: { rosso: 'rosso', nero: 'nero', verde: 'verde' },
        vinci: v => `Ti tornano ${v}.`, perdi: 'Stavolta niente.', poco: 'Non hai abbastanza gettoni.', zero: 'Gettoni finiti: il magazzino ti ricarica.',
        saldo: n => `Gettoni: ${n}`, puntato: n => `sul tavolo ${n}`, ultimi: l => `ultimi: ${l}`, su: (v, c) => `${v} su ${c}`, tastiera: 'Frecce per muoverti sul tappeto, Invio per puntare, Backspace per togliere.'
    };
    const GETTONI = [5, 10, 25, 100];
    const etichetta = c => (en ? { pari: 'EVEN', dispari: 'ODD' } : {})[c.id] || c.etichetta;
    const dep = window.OAKVX.deposito.crea();
    const prima = dep.riprendi('roulette') || {};
    let puntate = {}, storiaPuntate = [], ultime = prima.ultime || {}, storia = Array.isArray(prima.storia) ? prima.storia.slice(0, 12) : [];
    let gettone = GETTONI.includes(prima.gettone) ? prima.gettone : 10, girando = false, finale = '', cursore = { col: 6, riga: 1 }, vista = null;
    const lingua = en ? 'en-GB' : 'it-IT';
    const numero = n => n.toLocaleString(lingua);
    const salva = () => dep.salva('roulette', { ultime, storia, gettone });
    const aggiornaSaldo = () => window.dispatchEvent(new CustomEvent('oakvx:gettoni'));
    const nomeCasella = c => (c.tipo === 'pieno' ? NOMI.n(c.n) : c.tipo === 'colonna' ? NOMI.colonna(c.k) : c.tipo === 'dozzina' ? NOMI.dozzina(c.k) : NOMI[c.id]);

    function messaggio() {
        if (girando) return T.gira_;
        if (finale) return finale;
        if (dep.saldo() < 5 && !totale(puntate)) return T.zero;
        return T.inizio;
    }
    const info = () => [T.saldo(numero(dep.saldo() - totale(puntate))), totale(puntate) ? T.puntato(numero(totale(puntate))) : '', storia.length ? T.ultimi(storia.slice(0, 6).join(' · ')) : ''].filter(Boolean).join(' · ');
    function azioni() {
        const tot = totale(puntate), libero = dep.saldo() - tot;
        if (dep.saldo() < 5 && !tot) return [{ nome: 'ricarica', etichetta: T.ricarica, attiva: !girando }];
        return [
            ...GETTONI.map(v => ({ nome: 'gettone-' + v, etichetta: T.gettone(v), attiva: !girando && v <= Math.max(5, libero), premuto: v === gettone, gettone: v })),
            { nome: 'gira', etichetta: T.gira, attiva: !girando && tot > 0 },
            { nome: 'annulla', etichetta: T.annulla, attiva: !girando && storiaPuntate.length > 0 },
            { nome: 'togli', etichetta: T.togli, attiva: !girando && tot > 0 },
            { nome: 'rifai', etichetta: T.rifai, attiva: !girando && !tot && totale(ultime) > 0 && totale(ultime) <= dep.saldo() }
        ];
    }
    function disegna(opz = {}) { vista.mostra(opz); }
    function punta(id, verso = 1) {
        if (girando) return;
        finale = '';
        const v = puntate[id] || 0;
        if (verso > 0) {
            if (dep.saldo() - totale(puntate) < gettone) { finale = T.poco; disegna(); return; }
            puntate = { ...puntate, [id]: v + gettone };
            storiaPuntate.push({ id, v: gettone });
        } else {
            if (!v) return;
            const tolto = Math.min(v, gettone);
            puntate = { ...puntate, [id]: v - tolto };
            if (!puntate[id]) delete puntate[id];
        }
        disegna({ cambiata: id });
        if (vista.annuncia) vista.annuncia(T.su(numero(puntate[id] || 0), nomeCasella(OAKVX.roulette.TAPPETO.find(c => c.id === id))));
    }
    async function azione(nome) {
        if (girando) return;
        if (nome.startsWith('gettone-')) { gettone = Number(nome.slice(8)); salva(); disegna(); return; }
        if (nome === 'ricarica') { dep.ricarica(); aggiornaSaldo(); disegna(); return; }
        if (nome === 'annulla') {
            const u = storiaPuntate.pop();
            if (u) { const v = (puntate[u.id] || 0) - u.v; puntate = { ...puntate }; if (v > 0) puntate[u.id] = v; else delete puntate[u.id]; finale = ''; disegna({ cambiata: u.id }); }
            return;
        }
        if (nome === 'togli') { puntate = {}; storiaPuntate = []; finale = ''; disegna({ via: true }); return; }
        if (nome === 'rifai') { puntate = { ...ultime }; storiaPuntate = Object.entries(puntate).map(([id, v]) => ({ id, v })); finale = ''; disegna({ tutte: true }); return; }
        if (nome === 'gira') {
            const tot = totale(puntate);
            if (!tot || !dep.scommetti(tot)) return;
            aggiornaSaldo();
            girando = true; finale = '';
            // il numero lo decide il caso del browser, non un seme
            const a = new Uint32Array(1); (window.crypto || { getRandomValues: x => { x[0] = Math.random() * 2 ** 32; return x; } }).getRandomValues(a);
            const n = estrai(() => a[0] / 2 ** 32);
            disegna();
            await vista.gira(n, puntate);
            const r = ritorno(puntate, n);
            dep.chiudiMano(r); aggiornaSaldo();
            try { window.OAKVX.statistiche && window.OAKVX.statistiche.partita('roulette', { vinta: r > totale(puntate), gettoni: Math.max(0, r - totale(puntate)) }); } catch {}
            storia = [n, ...storia].slice(0, 12); ultime = puntate; salva();
            finale = T.esce(n, T.colori[colore(n)]) + ' ' + (r ? T.vinci(numero(r)) : T.perdi);
            const giocate = puntate;
            puntate = {}; storiaPuntate = []; girando = false;
            disegna({ esito: { n, puntate: giocate } });
            if (vista.annuncia) vista.annuncia(finale);
        }
    }
    /** Frecce per muoversi sul tappeto, Invio per puntare, Backspace per togliere (2D e 3D). */
    function tasto(e) {
        const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
        if (m) {
            e.preventDefault();
            const c0 = casellaIn(cursore.col, cursore.riga);
            let { col, riga } = cursore;
            // si salta via dalla casella in cui si è, anche se è larga
            do { col += m[0]; riga += m[1]; } while (casellaIn(col, riga) === c0 && col >= 0 && col < COLONNE && riga >= 0 && riga < RIGHE);
            if (col < 0 || col >= COLONNE || riga < 0 || riga >= RIGHE || !casellaIn(col, riga)) return;
            cursore = { col, riga };
            const c = casellaIn(col, riga);
            if (vista.cursore) vista.cursore(c.id);
            if (vista.annuncia) vista.annuncia(nomeCasella(c) + (puntate[c.id] ? ', ' + numero(puntate[c.id]) : ''));
        } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const c = casellaIn(cursore.col, cursore.riga); if (c) punta(c.id); }
        else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); const c = casellaIn(cursore.col, cursore.riga); if (c) punta(c.id, -1); }
    }
    const qui = doc.currentScript && doc.currentScript.src;
    const el = (tag, cl, testo) => { const e = doc.createElement(tag); if (cl) e.className = cl; if (testo != null) e.textContent = testo; return e; };
    const bottoneAzione = (a, cl) => {
        const b = el('button', cl + (a.gettone ? ' roulette__gettone roulette__gettone--' + a.gettone : ''), a.gettone ? String(a.gettone) : a.etichetta); b.type = 'button';
        if (a.gettone) b.setAttribute('aria-label', a.etichetta);
        if (!a.attiva) b.disabled = true;
        if (a.premuto != null) b.setAttribute('aria-pressed', String(a.premuto));
        b.addEventListener('click', () => azione(a.nome));
        return b;
    };

    /* --- tavolo 2D: il tappeto come griglia di bottoni --- */
    function avvia2D() {
        radice.classList.remove('bj3d'); radice.classList.add('roulette2d'); radice.replaceChildren();
        const ruota = el('p', 'roulette2d__ruota'), tappeto = el('div', 'roulette2d__tappeto'), stato = el('p', 'roulette2d__info t-meta'), msg = el('p', 'tavolo__messaggio'), barra = el('div', 'tavolo__azioni');
        ruota.setAttribute('aria-hidden', 'true');
        radice.append(ruota, tappeto, stato, msg, barra);
        const bottoni = new Map();
        for (const c of TAPPETO) {
            const b = el('button', `roulette2d__casella roulette2d__casella--${c.tipo === 'pieno' ? colore(c.n) : c.id === 'rosso' || c.id === 'nero' ? c.id : 'altro'}`, etichetta(c));
            b.type = 'button';
            // disteso sullo schermo largo, in piedi su quello stretto (righe specchiate, come nella scena)
            b.style.setProperty('--o-col', `${c.col + 1} / span ${c.w}`); b.style.setProperty('--o-riga', `${c.riga + 1} / span ${c.h}`);
            b.style.setProperty('--v-col', `${RIGHE - c.riga - c.h + 1} / span ${c.h}`); b.style.setProperty('--v-riga', `${c.col + 1} / span ${c.w}`);
            b.addEventListener('click', () => punta(c.id));
            b.addEventListener('contextmenu', e => { e.preventDefault(); punta(c.id, -1); });
            bottoni.set(c.id, b); tappeto.append(b);
        }
        vista = {
            mostra() {
                for (const c of TAPPETO) {
                    const b = bottoni.get(c.id), v = puntate[c.id];
                    b.dataset.puntata = v ? numero(v) : '';
                    b.setAttribute('aria-label', nomeCasella(c) + (v ? ', ' + numero(v) : ''));
                }
                stato.textContent = info(); msg.textContent = messaggio();
                barra.replaceChildren(...azioni().map(a => bottoneAzione(a, 'tavolo__azione')));
            },
            async gira(n) {
                // la ruota 2D: i numeri scorrono e rallentano
                const giri = 18 + Math.floor(Math.random() * 6);
                for (let k = 0; k < giri; k++) { const x = RUOTA[(RUOTA.indexOf(n) - giri + k + 1 + 37 * 9) % 37]; ruota.textContent = x; ruota.dataset.colore = colore(x); await new Promise(r => setTimeout(r, doc.documentElement.classList.contains('calm') ? 0 : 40 + k * k * .6)); }
                ruota.textContent = n; ruota.dataset.colore = colore(n);
            }
        };
        disegna();
    }

    /* --- scena 3D --- */
    async function avvia3D() {
        radice.classList.add('bj3d');
        radice.innerHTML = '<div class="bj3d__scena" tabindex="0"></div><div class="bj3d__barra"><p class="bj3d__msg" aria-live="polite"></p><p class="bj3d__saldo t-meta"></p><div class="bj3d__azioni"></div></div><p class="mine3d__annuncio" aria-live="polite"></p>';
        const contenitore = radice.querySelector('.bj3d__scena'), msg = radice.querySelector('.bj3d__msg'), infoEl = radice.querySelector('.bj3d__saldo'), azioniEl = radice.querySelector('.bj3d__azioni'), annuncio = radice.querySelector('.mine3d__annuncio');
        contenitore.setAttribute('role', 'application');
        contenitore.setAttribute('aria-label', T.tastiera);
        const modulo = await import(new URL('roulette3d.js', qui).href);
        const scena = await modulo.creaScena(contenitore, { onTocco: (id, verso) => punta(id, verso), etichetta });
        contenitore.addEventListener('keydown', tasto);
        contenitore.addEventListener('pointerdown', () => scena.cursore(null));
        contenitore.addEventListener('blur', () => scena.cursore(null));
        function bottoni() {
            msg.textContent = messaggio(); infoEl.textContent = info();
            const fuoco = doc.activeElement && azioniEl.contains(doc.activeElement) ? doc.activeElement.getAttribute('aria-label') || doc.activeElement.textContent : null;
            azioniEl.replaceChildren(...azioni().map(a => bottoneAzione(a, 'bj3d__azione')));
            if (fuoco) { const b = [...azioniEl.children].find(x => (x.getAttribute('aria-label') || x.textContent) === fuoco && !x.disabled) || [...azioniEl.children].find(x => !x.disabled); if (b) b.focus(); }
        }
        vista = {
            mostra(opz) { bottoni(); scena.aggiorna(puntate, opz); },
            gira: n => scena.gira(n),
            cursore: id => scena.cursore(id),
            annuncia(t) { annuncio.textContent = t; }
        };
        scena.aggiorna(puntate, { istantaneo: true, storia });
        bottoni();
    }

    if (qui && window.OAKVX.tavolo.usa3D()) avvia3D().catch(e => { console.warn('roulette 3d non disponibile:', e); avvia2D(); });
    else avvia2D();
})();
