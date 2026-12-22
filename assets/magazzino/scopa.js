/* Scopa del Magazzino, carte siciliane, uno contro uno. Tre carte a testa, quattro in tavola.
   Se c'è una carta di pari valore la presa singola è obbligatoria; l'ultimo che prende si porta il resto (non è scopa).
   Punti: carte (più di 20), denari (più di 5), settebello, primiera, una per scopa. Si gioca a 11.
   Regole e avversario sono funzioni pure (test in test/sito/magazzino-scopa.test.mjs); in fondo c'è la pagina. */
(() => {
    'use strict';

    const PRIMIERA = { 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 8: 10, 9: 10, 10: 10 };
    const SEMI = ['denari', 'coppe', 'spade', 'bastoni'];
    const copia = s => JSON.parse(JSON.stringify(s));

    function prese(tavolo, carta) {
        const pari = tavolo.filter(c => c.valore === carta.valore);
        if (pari.length) return pari.map(c => [c]);
        const out = [], n = tavolo.length;
        for (let m = 1; m < (1 << n); m++) {
            if ((m & (m - 1)) === 0) continue;                    // le prese di una carta sole sono già escluse sopra
            let somma = 0; const g = [];
            for (let i = 0; i < n; i++) if (m & (1 << i)) { somma += tavolo[i].valore; g.push(tavolo[i]); }
            if (somma === carta.valore) out.push(g);
        }
        return out;
    }

    function primiera(carte) {
        let tot = 0;
        for (const seme of SEMI) {
            const migliore = Math.max(0, ...carte.filter(c => c.seme === seme).map(c => PRIMIERA[c.valore]));
            if (!migliore) return 0;                              // senza un seme la primiera non si fa
            tot += migliore;
        }
        return tot;
    }

    function conteggio(s) {
        const [a, b] = s.prese;
        const pa = primiera(a), pb = primiera(b);
        const den = carte => carte.filter(c => c.seme === 'denari').length;
        return [0, 1].map(i => {
            const mie = s.prese[i], sue = s.prese[1 - i];
            const r = {
                carte: mie.length > sue.length ? 1 : 0,
                denari: den(mie) > den(sue) ? 1 : 0,
                settebello: mie.some(c => c.seme === 'denari' && c.valore === 7) ? 1 : 0,
                primiera: (i === 0 ? pa > pb : pb > pa) ? 1 : 0,
                scope: s.scope[i]
            };
            r.totale = r.carte + r.denari + r.settebello + r.primiera + r.scope;
            return r;
        });
    }

    function distribuisci(s) { for (let i = 0; i < 3; i++) { s.mani[0].push(s.mazzo.shift()); s.mani[1].push(s.mazzo.shift()); } }

    function nuova(seme, punteggi = [0, 0], chiInizia = 0) {
        const C = window.OAKVX.carte, rnd = C.generatore(seme);
        let mazzo;
        do { mazzo = C.mischia(C.mazzoSiciliano(), rnd); } while (mazzo.slice(0, 4).filter(c => c.valore === 10).length >= 3);   // tre re in tavola: si rimescola
        const s = { mazzo, tavolo: mazzo.splice(0, 4), mani: [[], []], prese: [[], []], scope: [0, 0], turno: chiInizia, chiInizia, ultimoAPrendere: null, fase: 'gioco', punteggi: punteggi.slice(), ultimaMossa: null };
        distribuisci(s);
        return s;
    }

    function gioca(stato, indice, presaScelta) {
        if (stato.fase !== 'gioco') return stato;
        const carta = stato.mani[stato.turno][indice];
        if (!carta) return stato;
        const opzioni = prese(stato.tavolo, carta);
        let presa = null;
        if (opzioni.length === 1 && !presaScelta) presa = opzioni[0];
        else if (opzioni.length) {
            if (!presaScelta) return stato;
            const voluta = [...presaScelta].sort().join('|');
            presa = opzioni.find(o => o.map(c => c.id).sort().join('|') === voluta);
            if (!presa) return stato;
        }
        const s = copia(stato), chi = s.turno;
        s.mani[chi].splice(indice, 1);
        const ultimaGiocata = !s.mazzo.length && !s.mani[0].length && !s.mani[1].length;
        if (presa) {
            const via = new Set(presa.map(c => c.id));
            s.tavolo = s.tavolo.filter(c => !via.has(c.id));
            s.prese[chi].push(carta, ...presa);
            s.ultimoAPrendere = chi;
            const scopa = !s.tavolo.length && !ultimaGiocata;
            if (scopa) s.scope[chi]++;
            s.ultimaMossa = { chi, carta, presa, scopa };
        } else {
            s.tavolo.push(carta);
            s.ultimaMossa = { chi, carta, presa: null, scopa: false };
        }
        s.turno = 1 - chi;
        if (!s.mani[0].length && !s.mani[1].length) {
            if (s.mazzo.length) distribuisci(s);
            else {
                if (s.ultimoAPrendere != null) s.prese[s.ultimoAPrendere].push(...s.tavolo);
                s.tavolo = [];
                const c = conteggio(s);
                s.punteggi = [s.punteggi[0] + c[0].totale, s.punteggi[1] + c[1].totale];
                s.fase = Math.max(...s.punteggi) >= 11 && s.punteggi[0] !== s.punteggi[1] ? 'finita' : 'contata';
            }
        }
        return s;
    }

    /** { indice, presa } per chi è di turno: punta a scope, settebello, sette e denari; scartando evita di lasciare una scopa. */
    function mossaComputer(stato, livello = 'normale', rnd = Math.random) {
        const mano = stato.mani[stato.turno], tavolo = stato.tavolo;
        const ultima = !stato.mazzo.length && mano.length === 1 && !stato.mani[1 - stato.turno].length;
        const scelte = [];
        mano.forEach((c, indice) => {
            const op = prese(tavolo, c);
            if (op.length) for (const p of op) {
                const tutte = [c, ...p];
                let v = 10 + tutte.length;
                v += tutte.filter(x => x.seme === 'denari').length * 2;
                v += tutte.filter(x => x.valore === 7).length * 3;
                if (tutte.some(x => x.seme === 'denari' && x.valore === 7)) v += 20;
                if (p.length === tavolo.length && !ultima) v += 30;
                scelte.push({ indice, presa: p.map(x => x.id), v });
            } else {
                const somma = tavolo.reduce((a, x) => a + x.valore, 0) + c.valore;
                let v = -c.valore / 10;
                if (c.valore === 7) v -= 8;
                if (c.seme === 'denari') v -= 3;
                if (somma <= 10) v -= 15;                           // l'altro potrebbe fare scopa
                scelte.push({ indice, presa: null, v });
            }
        });
        if (livello !== 'difficile' && rnd() < .3) { const x = scelte[Math.floor(rnd() * scelte.length)]; return { indice: x.indice, presa: x.presa }; }
        const m = scelte.reduce((a, x) => (x.v > a.v ? x : a));
        return { indice: m.indice, presa: m.presa };
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.scopa = { prese, primiera, conteggio, nuova, gioca, mossaComputer };

    /* ---------------------------------------------------------------- pagina */
    const doc = window.document;
    const radice = doc && doc.querySelector && doc.querySelector('[data-gioco="scopa"]');
    if (!radice) return;

    const en = doc.documentElement.lang === 'en';
    const D = window.OAKVX.disegno, lingua = en ? 'en' : 'it';
    const T = en ? {
        tu: 'You', pc: 'Computer', nuova: 'New game', prossima: 'Next hand', facile: 'Normal', difficile: 'Hard',
        tocca: 'Tap a card.', scegli: 'More than one take: tap the cards on the table, then the card again.', aspetta: '',
        turnoTu: 'Your turn', turnoPc: 'Computer’s turn', turnoDi: n => `${n}’s turn`,
        gioca: c => `The computer plays the ${c}`, prende: ' and takes', scopa: ' Scopa!', posa: '.',
        smazzata: (a, b) => `Hand over: you ${a}, computer ${b}.`, fine: (a, b) => a > b ? `You win, ${a} to ${b}.` : `The computer wins, ${b} to ${a}.`,
        mazzo: n => `${n} in the deck`,
        sfida: 'Challenge a friend', copia: 'Copy the link', copiato: 'Link copied: send it to your friend.', esci: 'Leave the room', entra: 'Sign in to play',
        attesa: c => `Room code: ${c}. Give it to your friend: they type it in “Have a code?”.`, copiaCodice: 'Copy the code', codiceCopiato: 'Code copied.', serveLogin: 'To play with a friend you need a Warehouse account.',
        giocaAltro: (n, c) => `${n} plays the ${c}`, altro: 'Opponent',
        dice: { vai: 'Your lead. Go on.', inizio: 'I lead this one.', scopa: 'Scopa! Write it down.', brava: 'Nice sweep. Lucky.', conto: 'Let’s count.', vinco: 'Another glass on you.', perdo: 'The cards were marked.' }
    } : {
        tu: 'Tu', pc: 'Computer', nuova: 'Nuova partita', prossima: 'Prossima smazzata', facile: 'Normale', difficile: 'Difficile',
        tocca: 'Tocca una carta.', scegli: 'Più prese possibili: tocca le carte in tavola, poi di nuovo la tua carta.', aspetta: '',
        turnoTu: 'Tocca a te', turnoPc: 'Tocca al computer', turnoDi: n => `Tocca a ${n}`,
        gioca: c => `Il computer gioca il ${c.toLowerCase()}`, prende: ' e prende', scopa: ' Scopa!', posa: '.',
        smazzata: (a, b) => `Smazzata finita: tu ${a}, computer ${b}.`, fine: (a, b) => a > b ? `Hai vinto, ${a} a ${b}.` : `Vince il computer, ${b} a ${a}.`,
        mazzo: n => `${n} nel mazzo`,
        sfida: 'Sfida un amico', copia: 'Copia il link', copiato: 'Link copiato: mandalo al tuo amico.', esci: 'Esci dalla stanza', entra: 'Entra per giocare',
        attesa: c => `Codice della stanza: ${c}. Dallo al tuo amico: lo scrive in «Hai un codice?».`, copiaCodice: 'Copia il codice', codiceCopiato: 'Codice copiato.', serveLogin: 'Per giocare con un amico serve un conto del Magazzino.',
        giocaAltro: (n, c) => `${n} gioca il ${c.toLowerCase()}`, altro: 'Avversario',
        dice: { vai: 'Comincia tu. Vai.', inizio: 'Questa la apro io.', scopa: 'Scopa! Segna.', brava: 'Bella scopa. Fortuna.', conto: 'Contiamo.', vinco: 'Un altro bicchiere, offri tu.', perdo: 'Le carte erano segnate.' }
    };
    const dep = window.OAKVX.deposito.crea();
    const calmo = () => doc.documentElement.classList.contains('calm');
    // in due: ?stanza=CODICE. Le carte vere le tiene il server (Edge Function "scopa"), qui arriva solo la nostra vista
    const parametri = new URLSearchParams(location.search);
    const STANZA = (parametri.get('stanza') || parametri.get('codice') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const online = /^[A-Z0-9]{5}$/.test(STANZA) ? { codice: STANZA, versione: -1, avversario: null, errore: '', loggato: false } : null;
    const vuota = () => ({ mazzo: [], tavolo: [], mani: [[], []], prese: [[], []], scope: [0, 0], turno: 1, chiInizia: 0, fase: 'attesa', punteggi: [0, 0], ultimaMossa: null });
    const nomeAltro = () => (online ? (online.avversario && online.avversario.nome) || T.altro : T.pc);
    const linkStanza = () => location.origin + location.pathname + '?stanza=' + (online ? online.codice : '');
    let livello = 'difficile', s = online ? vuota() : dep.riprendi('scopa') || nuova(Date.now() >>> 0), nota = '', scelta = null, segnate = [], attesa = 0;
    let vista = null, occupato = false;            // vista: il tavolo 2D o la scena 3D, scelta in fondo

    function salva() {
        if (!online && s.fase === 'finita' && !s.contata) { s.contata = true; try { window.OAKVX.statistiche && window.OAKVX.statistiche.partita('scopa', { vinta: s.punteggi[0] > s.punteggi[1] }); } catch {} }
        if (!online) dep.salva('scopa', s);
    }
    const attiva = () => s.fase === 'gioco' && s.turno === 0;
    function messaggio() {
        const [a, b] = s.punteggi;
        if (online && online.errore) return online.errore;
        if (online && !online.loggato) return T.serveLogin;
        if (s.fase === 'attesa') return T.attesa(online.codice);
        if (s.fase === 'finita') return online ? (a > b ? T.fine(a, b) : `${nomeAltro()}: ${b} – ${a}.`) : T.fine(a, b);
        if (s.fase === 'contata') return online ? T.smazzata(a, b).replace(T.pc.toLowerCase(), nomeAltro()).replace(T.pc, nomeAltro()) : T.smazzata(a, b);
        return ((nota ? nota + ' ' : '') + (s.turno === 0 && scelta == null ? T.tocca : '')).trim();
    }
    // di chi è il turno, per il cartellino grande (turno.js)
    const turno = () => s.fase !== 'gioco' || (online && !online.loggato) ? { chi: null }
        : s.turno === 0 ? { chi: 'tu', testo: T.turnoTu } : { chi: 'altro', testo: online ? T.turnoDi(nomeAltro()) : T.turnoPc };
    function azioni() {
        if (online) {
            const o = [];
            if (!online.loggato) o.push({ nome: 'entra', etichetta: T.entra, attiva: true });
            else if (s.fase === 'attesa') o.push({ nome: 'copiaCodice', etichetta: T.copiaCodice, attiva: true }, { nome: 'copia', etichetta: T.copia, attiva: true });
            else if (s.fase === 'contata') o.push({ nome: 'prossima', etichetta: T.prossima, attiva: true });
            else if (s.fase === 'finita') o.push({ nome: 'prossima', etichetta: T.nuova, attiva: true });
            o.push({ nome: 'esci', etichetta: T.esci, attiva: true });
            return o;
        }
        const out = [{ nome: 'sfida', etichetta: T.sfida, attiva: true }, { nome: 'nuova', etichetta: T.nuova, attiva: true }, { nome: 'livello', etichetta: livello === 'difficile' ? T.difficile : T.facile, attiva: true }];
        if (s.fase === 'contata') out.unshift({ nome: 'prossima', etichetta: T.prossima, attiva: true });
        return out;
    }
    async function disegna(opz = {}) {
        occupato = true;
        try { await vista.mostra(opz); } finally { occupato = false; }
        if (vista.dopo) vista.dopo();
        forseFesta();
    }
    function turnoComputer() {
        if (online || s.fase !== 'gioco' || s.turno !== 1) return;
        clearTimeout(attesa);
        attesa = setTimeout(async () => {
            if (s.fase !== 'gioco' || s.turno !== 1) return;
            const m = mossaComputer(s, livello), c = s.mani[1][m.indice];
            s = gioca(s, m.indice, m.presa);
            const u = s.ultimaMossa;
            nota = T.gioca(D.nome(c, lingua)) + (u && u.presa ? T.prende + ' ' + u.presa.map(x => D.nome(x, lingua).toLowerCase()).join(', ') + '.' + (u.scopa ? T.scopa : '') : T.posa);
            vista.annuncia(nota);
            salva();
            await disegna();
            if (vista.parla) {
                if (u && u.scopa) vista.parla(T.dice.scopa);
                else if (s.fase !== 'gioco') vista.parla(s.punteggi[1] > s.punteggi[0] ? T.dice.vinco : T.dice.conto);
            }
            turnoComputer();
        }, calmo() ? 150 : vista.pausa || 1000);
    }
    function onGioca(i) {
        if (occupato || !attiva()) return;
        const carta = s.mani[0][i], op = prese(s.tavolo, carta);
        if (op.length > 1 && !(scelta === i && segnate.length)) { scelta = i; segnate = []; nota = T.scegli; disegna(); return; }
        const nuovo = gioca(s, i, op.length > 1 ? segnate : undefined);
        if (nuovo === s) { nota = T.scegli; disegna(); return; }
        if (online) { const presa = op.length > 1 ? segnate.slice() : undefined; scelta = null; segnate = []; nota = ''; manda({ azione: 'gioca', indice: i, presa }); return; }
        s = nuovo; scelta = null; segnate = []; nota = s.ultimaMossa && s.ultimaMossa.scopa ? T.scopa.trim() : '';
        salva();
        disegna().then(() => {
            if (vista.parla && s.ultimaMossa && s.ultimaMossa.scopa) vista.parla(T.dice.brava);
            else if (vista.parla && s.fase !== 'gioco') vista.parla(s.punteggi[0] > s.punteggi[1] ? T.dice.perdo : T.dice.conto);
            turnoComputer();
        });
    }
    function onTavolo(j) {
        if (occupato || scelta == null) return;
        const id = s.tavolo[j].id;
        segnate = segnate.includes(id) ? segnate.filter(x => x !== id) : [...segnate, id];
        disegna();
    }
    function onAzione(nome) {
        if (occupato) return;
        if (nome === 'sfida') { sfida(); return; }
        if (online) {
            if (nome === 'esci') (window.OAKVX.vai || (u => { location.href = u; }))(location.pathname);
            else if (nome === 'entra') (window.OAKVX.vai || (u => { location.href = u; }))(new URL('../?dopo=' + encodeURIComponent(location.pathname + location.search) + '#conto', location.href).href);
            else if (nome === 'copiaCodice') (navigator.clipboard ? navigator.clipboard.writeText(online.codice) : Promise.reject()).then(() => vista.annuncia(T.codiceCopiato)).catch(() => {});
            else if (nome === 'copia') (navigator.clipboard ? navigator.clipboard.writeText(linkStanza()) : Promise.reject()).then(() => { nota = ''; online.errore = ''; vista.annuncia(T.copiato); if (vista.dopo) vista.dopo(); }).catch(() => {});
            else if (nome === 'prossima') manda({ azione: 'prossima' });
            return;
        }
        clearTimeout(attesa);
        const rimescola = nome === 'nuova' || nome === 'prossima';
        if (nome === 'nuova') s = nuova(Date.now() >>> 0);
        if (nome === 'prossima') s = nuova(Date.now() >>> 0, s.punteggi, 1 - s.chiInizia);
        if (nome === 'livello') livello = livello === 'difficile' ? 'normale' : 'difficile';
        nota = ''; scelta = null; segnate = [];
        salva();
        disegna({ nuova: rimescola }).then(() => {
            if (rimescola && vista.parla) vista.parla(s.turno === 0 ? T.dice.vai : T.dice.inizio);
            turnoComputer();
        });
    }

    // stanza in attesa: il codice grande al centro del tavolo, da leggere ad alta voce o copiare
    function cartelloCodice(dove) {
        let cartello = dove.querySelector('.stanza-codice');
        if (online && online.loggato && s.fase === 'attesa') {
            if (!cartello) { cartello = doc.createElement('div'); cartello.className = 'stanza-codice'; dove.append(cartello); }
            cartello.innerHTML = '';
            const et = doc.createElement('p'); et.className = 'stanza-codice__et'; et.textContent = en ? 'Room code' : 'Codice della stanza';
            const c = doc.createElement('p'); c.className = 'stanza-codice__codice'; c.textContent = online.codice;
            cartello.append(et, c);
        } else if (cartello) cartello.remove();
    }

    /* --- Scopa! a tutto schermo: un nastro che attraversa lo schermo, il titolo, coriandoli di carta e una fanfara breve.
       Parte una volta per scopa, dopo che le carte sono arrivate nel mazzetto; mai al caricamento della pagina. */
    const chiaveMossa = st => { const u = st && st.ultimaMossa; return u && u.scopa ? [u.chi, u.carta && u.carta.id, st.mazzo.length, st.tavolo.length, st.mani[0].length, st.mani[1].length].join('|') : ''; };
    let ultimaScopa = chiaveMossa(s);
    function fanfara() {
        try {
            const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
            const ac = fanfara.ac || (fanfara.ac = new AC()); if (ac.state === 'suspended') ac.resume();
            const t0 = ac.currentTime + .02, vol = ac.createGain(); vol.gain.value = .16; vol.connect(ac.destination);
            [[523.25, 0], [659.25, .1], [783.99, .2], [1046.5, .32]].forEach(([f, dt], k) => {
                const o = ac.createOscillator(), g = ac.createGain();
                o.type = k === 3 ? 'triangle' : 'square'; o.frequency.value = f;
                g.gain.setValueAtTime(0, t0 + dt); g.gain.linearRampToValueAtTime(k === 3 ? .9 : .5, t0 + dt + .015);
                g.gain.exponentialRampToValueAtTime(.001, t0 + dt + (k === 3 ? .9 : .22));
                o.connect(g).connect(vol); o.start(t0 + dt); o.stop(t0 + dt + 1);
            });
        } catch {}
    }
    // la festa vera è in 3D (nastro3d.js); senza WebGL, con la modalità calma o se il modulo non parte, il nastro CSS
    function festaScopa(mia) {
        const sotto = mia ? (en ? 'You swept the table' : 'Hai pulito il tavolo') : (en ? `${nomeAltro()} swept the table` : `${nomeAltro()} ha pulito il tavolo`);
        if (calmo() || !qui || !window.OAKVX.tavolo.usa3D()) { festaCss(mia); return; }
        doc.querySelector('.festa-scopa')?.remove();
        fanfara();
        if (navigator.vibrate && mia) try { navigator.vibrate([30, 40, 60]); } catch {}
        import(new URL('nastro3d.js', qui).href).then(m => m.festa3d({ mia, sotto })).catch(e => { console.warn('nastro 3d:', e); festaCss(mia, true); });
    }
    function festaCss(mia, giaSuonata = false) {
        doc.querySelector('.festa-scopa')?.remove();
        const f = doc.createElement('div');
        f.className = 'festa-scopa' + (mia ? '' : ' festa-scopa--loro');
        f.setAttribute('role', 'status');
        const sotto = mia ? (en ? 'You swept the table' : 'Hai pulito il tavolo') : (en ? `${nomeAltro()} swept the table` : `${nomeAltro()} ha pulito il tavolo`);
        f.innerHTML = '<div class="festa-scopa__lampo"></div><div class="festa-scopa__nastro"><span class="festa-scopa__coda festa-scopa__coda--s"></span><span class="festa-scopa__coda festa-scopa__coda--d"></span><p class="festa-scopa__titolo"></p><p class="festa-scopa__sotto"></p></div><div class="festa-scopa__coriandoli"></div>';
        f.querySelector('.festa-scopa__titolo').textContent = 'Scopa!';
        f.querySelector('.festa-scopa__sotto').textContent = sotto;
        if (!calmo()) {
            const cor = f.querySelector('.festa-scopa__coriandoli'), colori = ['#c8102e', '#d8b45a', '#f4f1ea', '#1f6f3f', '#16120e'];
            for (let i = 0; i < 46; i++) {
                const c = doc.createElement('i');
                c.style.setProperty('--x', (Math.random() * 100).toFixed(1) + 'vw');
                c.style.setProperty('--dx', ((Math.random() - .5) * 30).toFixed(1) + 'vw');
                c.style.setProperty('--r', Math.round((Math.random() - .5) * 1440) + 'deg');
                c.style.setProperty('--t', (1.6 + Math.random() * 1.4).toFixed(2) + 's');
                c.style.setProperty('--d', (Math.random() * .5).toFixed(2) + 's');
                c.style.background = colori[i % colori.length];
                cor.append(c);
            }
            if (!giaSuonata) fanfara();
        }
        doc.body.append(f);
        if (!giaSuonata && navigator.vibrate && mia) try { navigator.vibrate([30, 40, 60]); } catch {}
        setTimeout(() => f.classList.add('via'), calmo() ? 1400 : 2300);
        setTimeout(() => f.remove(), calmo() ? 1800 : 3000);
    }
    function forseFesta() {
        const k = chiaveMossa(s);
        if (!k || k === ultimaScopa) return;
        ultimaScopa = k;
        festaScopa(s.ultimaMossa.chi === 0);
        if (vista && vista.reagisci) vista.reagisci(s.ultimaMossa.chi);
    }

    /* --- tavolo 2D: senza WebGL, con ?tavolo=2d o se la scena 3D non parte --- */
    function avvia2D() {
        radice.classList.remove('bj3d'); radice.replaceChildren();
        const tavolo = window.OAKVX.tavolo.monta(radice, { onGioca, onAzione, onTavolo });
        vista = {
            annuncia: t => tavolo.annuncia(t),
            mostra() {
                const [a, b] = s.punteggi;
                tavolo.mostra({
                    dorso: 'siciliane',
                    avversari: [{ nome: `${nomeAltro()} · ${b}`, carte: s.mani[1].length }],
                    tavolo: s.tavolo,
                    tavoloSelezionate: s.tavolo.map((c, j) => (segnate.includes(c.id) ? j : -1)).filter(j => j >= 0),
                    pila: s.mazzo.length,
                    mano: s.mani[0],
                    selezionate: scelta == null ? [] : [scelta],
                    manoAttiva: attiva(),
                    messaggio: s.fase === 'gioco' ? [`${T.tu} ${a}`, messaggio()].filter(Boolean).join(' · ') : messaggio(),
                    turno: turno(),
                    azioni: azioni()
                });
                cartelloCodice(radice);
            }
        };
        disegna();
        turnoComputer();
    }

    /* --- scena 3D: tavolo d'osteria, l'avversario di cartoncino con la coppola --- */
    async function avvia3D() {
        radice.classList.add('bj3d');
        radice.innerHTML = '<div class="bj3d__scena"></div><div class="bj3d__barra"><p class="bj3d__msg" aria-live="polite"></p><p class="bj3d__saldo t-meta"></p><div class="bj3d__azioni"></div></div>';
        const contenitore = radice.querySelector('.bj3d__scena'), msg = radice.querySelector('.bj3d__msg'), punti = radice.querySelector('.bj3d__saldo'), azioniEl = radice.querySelector('.bj3d__azioni');
        const cartellino = window.OAKVX.turno.monta(radice.querySelector('.bj3d__barra'), { prima: msg, cornice: radice });
        const modulo = await import(new URL('scopa3d.js', qui).href);
        const scena = await modulo.creaScena(contenitore, { onCarta: onGioca, onTavolo });
        let mostrato = null;
        const bottone = (testo, fa, { spenta = false, premuto = null, carta = false } = {}) => {
            const b = doc.createElement('button'); b.type = 'button'; b.className = 'bj3d__azione' + (carta ? ' bj3d__azione--carta' : ''); b.textContent = testo;
            if (spenta || occupato) b.disabled = true;
            if (premuto != null) b.setAttribute('aria-pressed', String(premuto));
            b.addEventListener('click', fa);
            return b;
        };
        function bottoni() {
            msg.textContent = messaggio();
            // il turno passa all'altro subito; a te solo quando le carte hanno smesso di volare
            const t = turno(); if (!(occupato && t.chi === 'tu')) cartellino.mostra(t.chi, t.testo);
            const [a, b] = s.punteggi;
            punti.textContent = `${T.tu} ${a} · ${nomeAltro()} ${b}` + (s.fase === 'gioco' ? ' · ' + T.mazzo(s.mazzo.length) : '');
            const fuoco = doc.activeElement && azioniEl.contains(doc.activeElement) ? doc.activeElement.textContent : null;
            const lista = [];
            // la mano anche come bottoni: per la tastiera e per chi non vede la scena
            if (attiva()) s.mani[0].forEach((c, i) => lista.push(bottone(D.nome(c, lingua), () => onGioca(i), { carta: true, premuto: scelta === i })));
            if (attiva() && scelta != null) s.tavolo.forEach((c, j) => lista.push(bottone('◇ ' + D.nome(c, lingua), () => onTavolo(j), { carta: true, premuto: segnate.includes(c.id) })));
            for (const x of azioni()) lista.push(bottone(x.etichetta, () => onAzione(x.nome), { spenta: !x.attiva }));
            azioniEl.replaceChildren(...lista);
            cartelloCodice(radice);
            if (fuoco) { const b = [...azioniEl.children].find(x => x.textContent === fuoco && !x.disabled) || [...azioniEl.children].find(x => !x.disabled); if (b) b.focus(); }
        }
        vista = {
            pausa: 700,
            annuncia() {},
            parla: t => { if (!online) scena.parla(t); },
            reagisci: chi => scena.reagisci && scena.reagisci(chi),
            async mostra(opz = {}) {
                // in due al tavolo siede l'avatar dell'amico
                if (online && online.avversario && scena.personaggio && window.OAKVX.avatar) scena.personaggio(window.OAKVX.avatar.modello(window.OAKVX.avatar.normalizza(online.avversario.avatar)));
                const segni = { scelta, segnate, attiva: attiva() };
                bottoni();
                if (s === mostrato && !opz.nuova) { scena.segna(segni); return; }    // cambia solo la scelta
                mostrato = s;
                await scena.aggiorna(s, { ...segni, ...opz });
            },
            dopo: bottoni
        };
        mostrato = s;
        occupato = true;
        // contro il computer, se hai caricato una foto si siede lei
        if (!online && window.OAKVX.foto) window.OAKVX.foto.indirizzo().then(u => { if (u) scena.personaggio(u, true); });
        await scena.aggiorna(s, { scelta, segnate, attiva: attiva(), istantaneo: true });
        occupato = false;
        bottoni();
        if (!online) scena.parla(s.fase !== 'gioco' ? T.dice.conto : s.turno === 0 ? T.dice.vai : T.dice.inizio);
        turnoComputer();
    }

    const qui = doc.currentScript && doc.currentScript.src;
    /* --- in due: server e tempo reale --- */
    const conto = () => window.OAKVX.conto && window.OAKVX.conto.sb;
    async function chiama(corpo) {
        const sb = conto();
        if (!sb) throw new Error(T.serveLogin);
        const { data, error } = await sb.functions.invoke('scopa', { body: { ...corpo, codice: online ? online.codice : undefined } });
        if (error) {
            let msg = error.message;
            try { const j = await error.context.json(); if (j && j.errore) msg = j.errore; } catch {}
            throw new Error(msg);
        }
        return data;
    }
    function applica(r) {
        if (!r || r.versione === online.versione && r.partita) return;
        const prima = s;
        online.versione = r.versione; online.avversario = r.avversario; online.errore = '';
        s = r.partita || vuota();
        const u = s.ultimaMossa;
        if (u && u.chi === 1 && prima.ultimaMossa !== u && s.fase !== 'attesa') {
            nota = T.giocaAltro(nomeAltro(), D.nome(u.carta, lingua)) + (u.presa ? T.prende + ' ' + u.presa.map(x => D.nome(x, lingua).toLowerCase()).join(', ') + '.' + (u.scopa ? T.scopa : '') : T.posa);
            vista.annuncia(nota);
        }
        disegna();
    }
    async function manda(corpo) {
        try { applica(await chiama(corpo)); } catch (e) { online.errore = e.message; disegna(); setTimeout(aggiorna, 800); }
    }
    async function aggiorna() { try { applica(await chiama({ azione: 'vista' })); } catch (e) { online.errore = e.message; disegna(); } }
    async function sfida() {
        const sb = conto();
        const { data } = sb ? await sb.auth.getSession() : { data: {} };
        if (!data || !data.session) { (window.OAKVX.vai || (u => { location.href = u; }))(new URL('../?dopo=' + encodeURIComponent(location.pathname) + '#conto', location.href).href); return; }
        try { const r = await chiama({ azione: 'crea' }); (window.OAKVX.vai || (u => { location.href = u; }))(location.pathname + '?stanza=' + r.codice); }
        catch (e) { nota = e.message; disegna(); }
    }
    const usa3D = () => qui && window.OAKVX.regia && window.OAKVX.tavolo.usa3D();
    async function avviaOnline() {
        if (usa3D()) await avvia3D().catch(e => { console.warn('scopa 3d non disponibile:', e); avvia2D(); });
        else avvia2D();
        const sb = conto();
        const { data } = sb ? await sb.auth.getSession() : { data: {} };
        online.loggato = !!(data && data.session);
        if (!online.loggato) { disegna(); return; }
        await manda({ azione: 'entra' });
        // ogni mossa cambia la versione della stanza: il tempo reale ci avvisa, e per sicurezza si ricontrolla ogni tanto
        sb.channel('stanza-' + online.codice)
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'stanze', filter: `codice=eq.${online.codice}` }, p => { if (p.new && p.new.versione !== online.versione) aggiorna(); })
            .subscribe();
        setInterval(() => { if (!doc.hidden) aggiorna(); }, 6000);
    }

    doc.querySelectorAll('[data-codice-form]').forEach(f => f.addEventListener('submit', e => {
        e.preventDefault();
        const c = (f.codice.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (c.length === 5) (window.OAKVX.vai || (u => { location.href = u; }))(location.pathname + '?stanza=' + c);
        else f.codice.focus();
    }));

    if (online) { doc.querySelectorAll('[data-codice-form]').forEach(f => { f.hidden = true; }); avviaOnline(); }
    else if (usa3D()) avvia3D().catch(e => { console.warn('scopa 3d non disponibile:', e); avvia2D(); });
    else avvia2D();
})();
