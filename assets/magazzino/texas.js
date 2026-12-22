/* Texas hold'em del Magazzino: tu e tre del magazzino, bui 5/10, gettoni finti del deposito.
   Ti siedi con 200 gettoni presi dal deposito; quando ti alzi quello che hai davanti torna nel deposito.
   Le regole sono funzioni pure (test in test/sito/magazzino-texas.test.mjs): valutazione delle mani (le cinque migliori
   su sette, asso anche basso nella scala), giri di puntate, piatti laterali, testa a testa con il mazziere sul buio piccolo.
   I tre avversari stimano quanto vale la mano giocando qualche centinaio di mani a caso e decidono col carattere che hanno.
   La pagina sta in fondo, la scena in texas3d.js. Posto 0 sei tu, poi in senso orario 1, 2, 3. */
(() => {
    'use strict';

    const BUIO = { piccolo: 5, grande: 10 };
    const ENTRATA = 200, ENTRATA_MINIMA = 50, BANCO_AVVERSARI = 1000;
    const NOMI_MANI = {
        it: ['Carta alta', 'Coppia', 'Doppia coppia', 'Tris', 'Scala', 'Colore', 'Full', 'Poker', 'Scala colore'],
        en: ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush']
    };
    const rango = c => (c.valore === 1 ? 14 : c.valore);

    /** La carta più alta di una scala nei ranghi dati (set di 2–14), o 0. L'asso vale anche 1 (A-2-3-4-5). */
    function scala(ranghi) {
        for (let alto = 14; alto >= 5; alto--) {
            let ok = true;
            for (let k = 0; k < 5 && ok; k++) { const r = alto - k; ok = ranghi.has(r === 1 ? 14 : r); }
            if (ok) return alto;
        }
        return 0;
    }
    /** Le cinque migliori su 5–7 carte: { rango 0–8, valori (per gli spareggi), punti (un numero solo, più alto vince) }. */
    function valuta(carte) {
        const conta = new Map(), semi = new Map();
        for (const c of carte) {
            const r = rango(c);
            conta.set(r, (conta.get(r) || 0) + 1);
            if (!semi.has(c.seme)) semi.set(c.seme, []);
            semi.get(c.seme).push(r);
        }
        const giu = (a, b) => b - a;
        let colore = null;
        for (const l of semi.values()) if (l.length >= 5) colore = l.sort(giu);
        let r = 0, valori;
        const sc = colore ? scala(new Set(colore)) : 0;
        // gruppi ordinati per quante carte e poi per rango
        const gruppi = [...conta.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
        const resto = (...tolti) => [...conta.keys()].filter(x => !tolti.includes(x)).sort(giu);
        const scl = scala(new Set(conta.keys()));
        if (sc) { r = 8; valori = [sc]; }
        else if (gruppi[0][1] === 4) { r = 7; valori = [gruppi[0][0], resto(gruppi[0][0])[0]]; }
        else if (gruppi[0][1] === 3 && gruppi[1] && gruppi[1][1] >= 2) { r = 6; valori = [gruppi[0][0], gruppi[1][0]]; }
        else if (colore) { r = 5; valori = colore.slice(0, 5); }
        else if (scl) { r = 4; valori = [scl]; }
        else if (gruppi[0][1] === 3) { r = 3; valori = [gruppi[0][0], ...resto(gruppi[0][0]).slice(0, 2)]; }
        else if (gruppi[0][1] === 2 && gruppi[1] && gruppi[1][1] === 2) { r = 2; valori = [gruppi[0][0], gruppi[1][0], resto(gruppi[0][0], gruppi[1][0])[0]]; }
        else if (gruppi[0][1] === 2) { r = 1; valori = [gruppi[0][0], ...resto(gruppi[0][0]).slice(0, 3)]; }
        else { r = 0; valori = resto().slice(0, 5); }
        let punti = r;
        for (let i = 0; i < 5; i++) punti = punti * 15 + (valori[i] || 0);
        return { rango: r, valori, punti };
    }
    const nomeMano = (v, lingua = 'it') => NOMI_MANI[lingua === 'en' ? 'en' : 'it'][v.rango];

    /* ---------------------------------------------------------------- la mano */
    const copia = s => ({ ...s, giocatori: s.giocatori.map(g => ({ ...g, mano: g.mano.slice() })), tavolo: s.tavolo.slice(), mazzo: s.mazzo.slice(), daAgire: s.daAgire.slice() });
    const inGioco = s => s.giocatori.map((g, i) => i).filter(i => s.giocatori[i].mano.length && !s.giocatori[i].fuori);
    const possonoAgire = s => inGioco(s).filter(i => s.giocatori[i].gettoni > 0);
    const dopo = (s, i, filtro) => { const n = s.giocatori.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (filtro(j)) return j; } return -1; };
    const piatto = s => s.giocatori.reduce((a, g) => a + g.messo, 0);

    /** Il tavolo vuoto: giocatori [{ nome, gettoni }]. */
    function tavolo(giocatori, { dealer = -1 } = {}) {
        return {
            giocatori: giocatori.map(g => ({ nome: g.nome, gettoni: g.gettoni, mano: [], puntata: 0, messo: 0, fuori: false, ultima: null })),
            mazzo: [], tavolo: [], dealer, turno: -1, fase: 'attesa', daPuntare: 0, rilancioMin: BUIO.grande, daAgire: [], esito: null, numero: 0
        };
    }
    function metti(s, i, n) {
        const g = s.giocatori[i], v = Math.min(n, g.gettoni);
        g.gettoni -= v; g.puntata += v; g.messo += v;
        return v;
    }
    /** Mano nuova: il bottone passa al prossimo con dei gettoni, bui, due carte a testa. `mazzo` già mischiato. */
    function nuovaMano(s0, mazzo) {
        const s = copia(s0);
        s.giocatori.forEach(g => { g.mano = []; g.puntata = 0; g.messo = 0; g.fuori = g.gettoni <= 0; g.ultima = null; });
        const seduti = s.giocatori.map((g, i) => i).filter(i => s.giocatori[i].gettoni > 0);
        if (seduti.length < 2) return { ...s, fase: 'attesa' };
        const conGettoni = j => s.giocatori[j].gettoni > 0;
        s.dealer = dopo(s, s.dealer < 0 ? s.giocatori.length - 1 : s.dealer, conGettoni);
        // in due il mazziere mette il buio piccolo e parla per primo prima del flop
        const piccolo = seduti.length === 2 ? s.dealer : dopo(s, s.dealer, conGettoni);
        const grande = dopo(s, piccolo, conGettoni);
        s.mazzo = mazzo.slice(); s.tavolo = []; s.esito = null; s.numero = (s0.numero || 0) + 1;
        for (let giro = 0; giro < 2; giro++) for (let k = 1; k <= s.giocatori.length; k++) {
            const j = (s.dealer + k) % s.giocatori.length;
            if (conGettoni(j)) s.giocatori[j].mano.push(s.mazzo.shift());
        }
        metti(s, piccolo, BUIO.piccolo); s.giocatori[piccolo].ultima = 'piccolo';
        metti(s, grande, BUIO.grande); s.giocatori[grande].ultima = 'grande';
        s.piccolo = piccolo; s.grande = grande;
        s.daPuntare = BUIO.grande; s.rilancioMin = BUIO.grande; s.fase = 'preflop';
        s.daAgire = []; for (let k = 1; k <= s.giocatori.length; k++) { const j = (grande + k) % s.giocatori.length; if (possonoAgire(s).includes(j)) s.daAgire.push(j); }
        s.turno = s.daAgire[0] ?? -1;
        return avanza(s);
    }
    /** Cosa può fare chi è di turno: { chiama (quanto manca), passa (si può passare), min e max (a quanto si rilancia, in totale nel giro) }. */
    function lecite(s) {
        const g = s.giocatori[s.turno];
        if (!g || !['preflop', 'flop', 'turn', 'river'].includes(s.fase)) return null;
        const chiama = Math.min(g.gettoni, s.daPuntare - g.puntata), max = g.puntata + g.gettoni;
        const min = Math.min(max, s.daPuntare + s.rilancioMin);
        // si può rilanciare se si ha più di quanto serve per chiamare e qualcun altro può ancora rispondere
        const altri = possonoAgire(s).filter(i => i !== s.turno).length;
        return { chiama, passa: chiama === 0, min, max, rilancia: max > s.daPuntare && (altri > 0 || false) };
    }
    /** Una mossa di chi è di turno: { tipo: 'lascia' | 'passa' | 'chiama' | 'rilancia', a } (a: il totale nel giro). */
    function agisci(s0, mossa) {
        const l = lecite(s0);
        if (!l) return s0;
        const s = copia(s0), i = s.turno, g = s.giocatori[i];
        let tipo = mossa.tipo;
        if (tipo === 'passa' && !l.passa) tipo = 'chiama';
        if (tipo === 'rilancia' && !l.rilancia) tipo = l.passa ? 'passa' : 'chiama';
        s.daAgire = s.daAgire.filter(j => j !== i);
        if (tipo === 'lascia') { g.fuori = true; g.ultima = 'lascia'; }
        else if (tipo === 'passa') g.ultima = 'passa';
        else if (tipo === 'chiama') { metti(s, i, l.chiama); g.ultima = g.gettoni ? 'chiama' : 'tutto'; }
        else {
            const a = Math.max(l.min, Math.min(l.max, Math.floor(mossa.a || 0)));
            const prima = s.daPuntare;
            metti(s, i, a - g.puntata);
            if (g.puntata > prima) {
                // un tutto dentro più corto del rilancio minimo non cambia il rilancio minimo
                if (g.puntata - prima >= s.rilancioMin) s.rilancioMin = g.puntata - prima;
                s.daPuntare = g.puntata;
                // tutti gli altri che possono ancora parlare devono rispondere, in ordine dopo chi ha rilanciato
                s.daAgire = [];
                for (let k = 1; k < s.giocatori.length; k++) { const j = (i + k) % s.giocatori.length; if (possonoAgire(s).includes(j)) s.daAgire.push(j); }
            }
            g.ultima = g.gettoni ? (prima ? 'rilancia' : 'punta') : 'tutto';
        }
        return avanza(s);
    }
    /** Dopo una mossa: un solo rimasto vince; giro chiuso: carte nuove; tutti dentro: si scoprono tutte. */
    function avanza(s) {
        const vivi = inGioco(s);
        if (vivi.length === 1) return chiudi(s, vivi[0]);
        // chi deve ancora parlare ma non ha più gettoni (o è uscito) non parla
        s.daAgire = s.daAgire.filter(j => possonoAgire(s).includes(j));
        if (s.daAgire.length) { s.turno = s.daAgire[0]; return s; }
        // giro chiuso
        while (true) {
            s.giocatori.forEach(g => { g.puntata = 0; if (g.ultima !== 'lascia' && g.ultima !== 'tutto') g.ultima = null; });
            s.daPuntare = 0; s.rilancioMin = BUIO.grande;
            if (s.fase === 'river') return chiudi(s, -1);
            s.mazzo.shift();                                            // la carta bruciata
            const nuove = s.fase === 'preflop' ? 3 : 1;
            for (let k = 0; k < nuove; k++) s.tavolo.push(s.mazzo.shift());
            s.fase = { preflop: 'flop', flop: 'turn', turn: 'river' }[s.fase];
            const parla = possonoAgire(s);
            if (parla.length >= 2) {
                s.daAgire = [];
                for (let k = 1; k <= s.giocatori.length; k++) { const j = (s.dealer + k) % s.giocatori.length; if (parla.includes(j)) s.daAgire.push(j); }
                s.turno = s.daAgire[0];
                return s;
            }
            // al massimo uno può ancora puntare: si gira tutto senza parlare
        }
    }
    /** I piatti, il principale e i laterali: [{ importo, chi: [posti che possono vincerlo] }]. */
    function piatti(s) {
        const livelli = [...new Set(s.giocatori.filter(g => g.messo > 0 && !g.fuori).map(g => g.messo))].sort((a, b) => a - b);
        const out = [];
        let sotto = 0;
        for (const lv of livelli) {
            const importo = s.giocatori.reduce((a, g) => a + Math.max(0, Math.min(g.messo, lv) - sotto), 0);
            const chi = s.giocatori.map((g, i) => i).filter(i => !s.giocatori[i].fuori && s.giocatori[i].mano.length && s.giocatori[i].messo >= lv);
            if (importo) { if (out.length && out[out.length - 1].chi.length === chi.length) out[out.length - 1].importo += importo; else out.push({ importo, chi }); }
            sotto = lv;
        }
        // quello che hanno messo i giocatori usciti oltre l'ultimo livello va all'ultimo piatto
        const resto = piatto(s) - out.reduce((a, p) => a + p.importo, 0);
        if (resto && out.length) out[out.length - 1].importo += resto;
        return out;
    }
    /** Fine mano: `solo` vince tutto senza mostrare; con -1 si confrontano le mani piatto per piatto. */
    function chiudi(s, solo) {
        s.turno = -1; s.daAgire = []; s.fase = 'fine';
        const vinte = s.giocatori.map(() => 0);
        let mani = null;
        if (solo >= 0) vinte[solo] = piatto(s);
        else {
            mani = s.giocatori.map(g => (g.mano.length && !g.fuori ? valuta([...g.mano, ...s.tavolo]) : null));
            for (const p of piatti(s)) {
                const meglio = Math.max(...p.chi.map(i => mani[i].punti));
                const chi = p.chi.filter(i => mani[i].punti === meglio);
                const parte = Math.floor(p.importo / chi.length);
                chi.forEach(i => { vinte[i] += parte; });
                // il gettone che avanza va al primo a sinistra del mazziere
                let avanzo = p.importo - parte * chi.length;
                for (let k = 1; avanzo > 0 && k <= s.giocatori.length; k++) { const j = (s.dealer + k) % s.giocatori.length; if (chi.includes(j)) { vinte[j] += avanzo; avanzo = 0; } }
            }
        }
        s.giocatori.forEach((g, i) => { g.gettoni += vinte[i]; g.puntata = 0; });
        s.esito = { vinte, mani, mostra: solo < 0 };
        return s;
    }

    /* ---------------------------------------------------------------- avversari */
    /** Quante volte su cento la mano vince (pareggi a metà) contro `avversari` mani a caso, provando `prove` volte. */
    function forza(mano, tavoloVisto, avversari, rnd, prove = 240) {
        const viste = new Set([...mano, ...tavoloVisto].map(c => c.seme + c.valore));
        const resto = [];
        for (const seme of ['cuori', 'quadri', 'fiori', 'picche']) for (let v = 1; v <= 13; v++) if (!viste.has(seme + v)) resto.push({ seme, valore: v });
        let vinte = 0;
        const servono = 5 - tavoloVisto.length + avversari * 2;
        for (let p = 0; p < prove; p++) {
            // un pezzo di Fisher–Yates: bastano le prime carte
            for (let k = 0; k < servono; k++) { const j = k + Math.floor(rnd() * (resto.length - k)); [resto[k], resto[j]] = [resto[j], resto[k]]; }
            const board = tavoloVisto.concat(resto.slice(0, 5 - tavoloVisto.length));
            const mio = valuta(mano.concat(board)).punti;
            let meglio = 0, pari = 0;
            for (let a = 0; a < avversari; a++) {
                const o = 5 - tavoloVisto.length + a * 2;
                const suo = valuta([resto[o], resto[o + 1], ...board]).punti;
                if (suo > meglio) { meglio = suo; }
            }
            if (mio > meglio) vinte += 1;
            else if (mio === meglio) { for (let a = 0; a < avversari; a++) { const o = 5 - tavoloVisto.length + a * 2; if (valuta([resto[o], resto[o + 1], ...board]).punti === mio) pari++; } vinte += 1 / (pari + 1); }
        }
        return vinte / prove;
    }
    /* Il carattere: coraggio sposta la soglia per restare, aggressione quanto spesso rilancia, bluff quanto spesso finge. */
    const CARATTERI = {
        prudente: { coraggio: -.06, aggressione: .35, bluff: .03 },
        aggressivo: { coraggio: .05, aggressione: .8, bluff: .14 },
        calcolatore: { coraggio: 0, aggressione: .55, bluff: .07 }
    };
    /** La mossa di chi è di turno, con il carattere dato. */
    function decidi(s, carattere, rnd) {
        const l = lecite(s);
        if (!l) return null;
        const c = CARATTERI[carattere] || CARATTERI.calcolatore, i = s.turno, g = s.giocatori[i];
        const avversari = inGioco(s).length - 1;
        const f = forza(g.mano, s.tavolo, avversari, rnd);
        const pot = piatto(s);
        const quota = l.chiama / (pot + l.chiama || 1);                  // quanto deve vincere per stare in pari
        // quanto ci si aspetta di vincere rispetto a una mano qualsiasi: con più avversari la stessa forza vale di più
        const vantaggio = f - 1 / (avversari + 1);
        const rilancio = quanto => ({ tipo: 'rilancia', a: Math.max(l.min, Math.min(l.max, Math.round((s.daPuntare + quanto) / 5) * 5)) });
        const forte = vantaggio > .22 - c.coraggio, buona = vantaggio > .08 - c.coraggio;
        if (l.rilancia && forte && rnd() < c.aggressione) return rilancio(pot * (.5 + rnd() * .6));
        if (l.rilancia && buona && l.passa && rnd() < c.aggressione * .6) return rilancio(pot * (.4 + rnd() * .3));
        if (l.rilancia && rnd() < c.bluff && s.fase !== 'river' && l.chiama <= pot * .5) return rilancio(pot * .6);
        if (l.passa) return { tipo: 'passa' };
        if (f + c.coraggio >= quota || (buona && l.chiama <= BUIO.grande)) return { tipo: 'chiama' };
        return { tipo: 'lascia' };
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.texas = { BUIO, ENTRATA, ENTRATA_MINIMA, BANCO_AVVERSARI, CARATTERI, rango, scala, valuta, nomeMano, tavolo, nuovaMano, lecite, agisci, piatti, piatto, inGioco, forza, decidi };

    /* ---------------------------------------------------------------- pagina */
    const doc = window.document;
    const radice = doc && doc.querySelector && doc.querySelector('[data-gioco="texas"]');
    if (!radice) return;

    const en = doc.documentElement.lang === 'en';
    const lingua = en ? 'en-GB' : 'it-IT';
    const numero = n => n.toLocaleString(lingua);
    const AVVERSARI = [
        { nome: 'Nando', carattere: 'prudente', modello: 'male-d.glb' },
        { nome: 'Wanda', carattere: 'aggressivo', modello: 'female-b.glb' },
        { nome: 'Otto', carattere: 'calcolatore', modello: 'robot.glb' }
    ];
    const T = en ? {
        tu: 'You', siediti: n => `Sit down (${n})`, alzati: 'Stand up', ricarica: 'Refill chips', prossima: 'Next hand', dai: 'Deal',
        lascia: 'Fold', passa: 'Check', chiama: n => `Call ${n}`, punta: n => `Bet ${n}`, rilancia: n => `Raise to ${n}`, rilanciaVuoto: 'Raise', tutto: n => `All-in ${n}`, meno: 'Less', piu: 'More',
        turnoTu: 'Your turn', turnoDi: n => `${n}’s turn`,
        inizio: 'Sit down: 200 chips from your stash. Blinds 5/10.', poco: 'Not enough chips to sit down: the warehouse refills you.',
        tocca: (c, p) => c ? `${c} to call, ${p} in the pot.` : `Nobody has bet. ${p} in the pot.`, pensa: n => `${n} is thinking.`, fuori: 'You folded. They finish without you.',
        vince: (n, v) => `${n} takes ${v}.`, vinci: v => `You take ${v}.`, con: m => ` with ${m.toLowerCase()}`, pari: 'Split pot.', rotto: 'Out of chips at the table. Sit down again if you like.',
        ricompra: n => `${n} buys back in. Of course.`, alzato: v => `${v} chips back in your stash.`,
        mosse: { lascia: 'folds', passa: 'checks', chiama: 'calls', rilancia: 'raises', punta: 'bets', tutto: 'all-in', piccolo: 'small blind', grande: 'big blind' },
        info: (t, p) => `At the table ${t}` + (p ? ` · pot ${p}` : ''), mano: 'Your cards', tavolo: 'Board', vuoto: 'nothing yet', dealer: 'dealer'
    } : {
        tu: 'Tu', siediti: n => `Siediti (${n})`, alzati: 'Alzati', ricarica: 'Ricarica i gettoni', prossima: 'Mano dopo', dai: 'Dai le carte',
        lascia: 'Lascia', passa: 'Passa', chiama: n => `Chiama ${n}`, punta: n => `Punta ${n}`, rilancia: n => `Rilancia a ${n}`, rilanciaVuoto: 'Rilancia', tutto: n => `Tutto ${n}`, meno: 'Meno', piu: 'Più',
        turnoTu: 'Tocca a te', turnoDi: n => `Tocca a ${n}`,
        inizio: 'Siediti: 200 gettoni dal deposito. Bui 5/10.', poco: 'Non hai abbastanza gettoni per sederti: il magazzino ti ricarica.',
        tocca: (c, p) => c ? `Per restare servono ${c}, nel piatto ${p}.` : `Nessuno ha puntato. Nel piatto ${p}.`, pensa: n => `${n} ci pensa.`, fuori: 'Hai lasciato. Finiscono senza di te.',
        vince: (n, v) => `${n} si prende ${v}.`, vinci: v => `Ti prendi ${v}.`, con: m => ` con ${m.toLowerCase()}`, pari: 'Piatto diviso.', rotto: 'Gettoni finiti al tavolo. Se vuoi, risiediti.',
        ricompra: n => `${n} ricompra. Ovvio.`, alzato: v => `${v} gettoni tornano nel deposito.`,
        mosse: { lascia: 'lascia', passa: 'passa', chiama: 'chiama', rilancia: 'rilancia', punta: 'punta', tutto: 'tutto dentro', piccolo: 'buio piccolo', grande: 'buio grande' },
        info: (t, p) => `Al tavolo ${t}` + (p ? ` · piatto ${p}` : ''), mano: 'Le tue carte', tavolo: 'Sul tavolo', vuoto: 'ancora niente', dealer: 'mazziere'
    };
    const dep = window.OAKVX.deposito.crea();
    const C = window.OAKVX.carte;
    const casuale = () => { const a = new Uint32Array(1); (window.crypto || { getRandomValues: x => { x[0] = Math.random() * 2 ** 32; return x; } }).getRandomValues(a); return a[0]; };
    const rnd = C.generatore(casuale());
    const nomeDi = i => (i === 0 ? T.tu : AVVERSARI[i - 1].nome);

    // si riparte dai gettoni che avevi all'inizio dell'ultima mano: una mano lasciata a metà non costa niente
    const salvato = dep.riprendi('texas') || {};
    const banche = Array.isArray(salvato.avversari) && salvato.avversari.length === 3 ? salvato.avversari.map(n => (Number.isInteger(n) && n > 0 ? n : BANCO_AVVERSARI)) : [BANCO_AVVERSARI, BANCO_AVVERSARI, BANCO_AVVERSARI];
    const mio = Number.isInteger(salvato.seduto) && salvato.seduto > 0 ? salvato.seduto : 0;
    let s = tavolo([{ nome: T.tu, gettoni: mio }, ...AVVERSARI.map((a, i) => ({ nome: a.nome, gettoni: banche[i] }))], { dealer: Number.isInteger(salvato.dealer) ? salvato.dealer : -1 });
    let seduto = mio > 0, nota = '', occupato = false, rilancio = 0, vista = null, timer = 0;
    const salva = () => dep.salva('texas', { seduto: seduto ? s.giocatori[0].gettoni + (s.fase !== 'fine' && s.fase !== 'attesa' ? s.giocatori[0].messo : 0) : 0, avversari: s.giocatori.slice(1).map(g => g.gettoni + (s.fase !== 'fine' && s.fase !== 'attesa' ? g.messo : 0)), dealer: s.dealer });
    const aggiornaSaldo = () => window.dispatchEvent(new CustomEvent('oakvx:gettoni'));
    const inMano = () => ['preflop', 'flop', 'turn', 'river'].includes(s.fase);
    const tuoTurno = () => inMano() && s.turno === 0 && !occupato;

    function turno() {
        if (!inMano() || s.turno < 0) return { chi: null };
        return s.turno === 0 ? { chi: 'tu', testo: T.turnoTu } : { chi: 'altro', testo: T.turnoDi(nomeDi(s.turno)) };
    }
    function messaggio() {
        if (inMano() && seduto && !s.giocatori[0].fuori && s.turno === 0) { const l = lecite(s); return T.tocca(l.chiama ? numero(l.chiama) : 0, numero(piatto(s))); }
        if (nota) return nota;
        if (!seduto) return dep.saldo() < ENTRATA_MINIMA ? T.poco : T.inizio;
        if (inMano()) return s.giocatori[0].fuori ? T.fuori : T.pensa(nomeDi(s.turno));
        return '';
    }
    const info = () => seduto ? T.info(numero(s.giocatori[0].gettoni), inMano() ? numero(piatto(s)) : 0) : '';
    function azioni() {
        if (!seduto) {
            if (dep.saldo() < ENTRATA_MINIMA) return [{ nome: 'ricarica', etichetta: T.ricarica, attiva: true }];
            return [{ nome: 'siediti', etichetta: T.siediti(numero(Math.min(ENTRATA, dep.saldo()))), attiva: true }];
        }
        if (!inMano() || s.giocatori[0].fuori) return [
            { nome: 'prossima', etichetta: s.fase === 'attesa' ? T.dai : T.prossima, attiva: !occupato && !inMano() },
            { nome: 'alzati', etichetta: T.alzati, attiva: !occupato && !inMano() }
        ];
        const l = lecite(s), mia = tuoTurno();
        if (!l || s.turno !== 0) return [
            { nome: 'lascia', etichetta: T.lascia, attiva: false }, { nome: 'chiama', etichetta: T.passa, attiva: false }, { nome: 'rilancia', etichetta: T.rilanciaVuoto, attiva: false }
        ];
        const lista = [
            { nome: 'lascia', etichetta: T.lascia, attiva: mia },
            { nome: 'chiama', etichetta: l.passa ? T.passa : l.chiama >= s.giocatori[0].gettoni ? T.tutto(numero(l.chiama)) : T.chiama(numero(l.chiama)), attiva: mia }
        ];
        if (l.rilancia) {
            const a = Math.max(l.min, Math.min(l.max, rilancio || l.min));
            const tutto = a >= l.max;
            lista.push(
                { nome: 'meno', etichetta: '−', aria: T.meno, attiva: mia && a > l.min },
                { nome: 'rilancia', etichetta: tutto ? T.tutto(numero(l.max)) : (s.daPuntare ? T.rilancia(numero(a)) : T.punta(numero(a))), attiva: mia },
                { nome: 'piu', etichetta: '+', aria: T.piu, attiva: mia && a < l.max },
                { nome: 'tutto', etichetta: T.tutto(numero(l.max)), attiva: mia && !tutto }
            );
        }
        return lista;
    }
    /** Il passo per Più e Meno: un buio grande, o metà piatto quando il piatto è grande. */
    const passo = () => Math.max(BUIO.grande, Math.round(piatto(s) / 4 / 5) * 5);

    async function mostra(opz = {}) { if (vista) await vista.mostra(opz); }
    function esito() {
        const e = s.esito; if (!e) return '';
        const chi = e.vinte.map((v, i) => i).filter(i => e.vinte[i] > 0);
        const con = i => (e.mostra && e.mani[i] ? T.con(nomeMano(e.mani[i], en ? 'en' : 'it')) : '');
        // si nomina chi ha vinto di più (il piatto principale)
        const primo = chi.sort((a, b) => e.vinte[b] - e.vinte[a])[0];
        let t = primo === 0 ? T.vinci(numero(e.vinte[0])) : T.vince(nomeDi(primo), numero(e.vinte[primo]));
        t = t.replace(/\.$/, con(primo) + '.');
        if (chi.length > 1) t += ' ' + T.pari;
        return t;
    }
    async function dopoMossa(prima) {
        const cambio = prima.fase !== s.fase || prima.tavolo.length !== s.tavolo.length;
        rilancio = 0;
        occupato = true;
        if (s.fase === 'fine' && prima.fase !== 'fine' && seduto) { try { const v = (s.esito && s.esito.vinte[0]) || 0; window.OAKVX.statistiche && window.OAKVX.statistiche.partita('texas', { vinta: v > 0, gettoni: v }); } catch {} }
        if (s.fase === 'fine') {
            nota = esito();
            if (seduto && s.giocatori[0].gettoni <= 0) { nota += ' ' + T.rotto; seduto = false; }
            salva();
        }
        await mostra({ prima });
        occupato = false;
        await mostra({});
        if (s.fase === 'fine') { if (vista.annuncia) vista.annuncia(nota); return; }
        if (cambio && vista.annuncia) vista.annuncia(descriviTavolo());
        prossimo();
    }
    const descriviTavolo = () => `${T.tavolo}: ${s.tavolo.length ? s.tavolo.map(c => window.OAKVX.disegno.nome(c, en ? 'en' : 'it')).join(', ') : T.vuoto}`;
    /** Se tocca a un avversario, ci pensa un po' e gioca. */
    function prossimo() {
        clearTimeout(timer);
        if (!inMano() || s.turno <= 0) return;
        const i = s.turno, veloce = s.giocatori[0].fuori || !seduto;
        timer = setTimeout(async () => {
            if (s.turno !== i || !inMano()) return;
            const m = decidi(s, AVVERSARI[i - 1].carattere, rnd);
            const prima = s;
            s = agisci(s, m);
            if (vista.mossa) vista.mossa(i, s.giocatori[i].ultima);
            if (vista.annuncia) vista.annuncia(`${nomeDi(i)}: ${T.mosse[s.giocatori[i].ultima] || ''}`);
            await dopoMossa(prima);
        }, doc.documentElement.classList.contains('calm') ? 60 : (veloce ? 420 : 700 + rnd() * 700));
    }
    function nuova() {
        // chi degli avversari è rimasto senza ricompra: il magazzino non chiude per così poco
        const ricomprano = [];
        s.giocatori.forEach((g, i) => { if (i && g.gettoni <= 0) { g.gettoni = BANCO_AVVERSARI; ricomprano.push(nomeDi(i)); } });
        const prima = s;
        s = nuovaMano(s, C.mischia(C.mazzoFrancese(), rnd));
        nota = ricomprano.map(T.ricompra).join(' ');
        salva();
        dopoMossa({ ...prima, fase: 'nuova' });
    }
    async function azione(nome) {
        if (occupato) return;
        if (nome === 'ricarica') { dep.ricarica(); aggiornaSaldo(); nota = ''; mostra(); return; }
        if (nome === 'siediti') {
            const n = Math.min(ENTRATA, dep.saldo());
            if (n < ENTRATA_MINIMA || !dep.scommetti(n)) return;
            aggiornaSaldo();
            s = { ...s, giocatori: s.giocatori.map((g, i) => (i ? g : { ...g, gettoni: n })) };
            seduto = true; nota = '';
            nuova(); return;
        }
        if (nome === 'alzati') {
            const v = s.giocatori[0].gettoni;
            dep.chiudiMano(v); aggiornaSaldo();
            s = { ...s, giocatori: s.giocatori.map((g, i) => (i ? g : { ...g, gettoni: 0, mano: [] })) };
            seduto = false; nota = T.alzato(numero(v)); salva();
            await mostra({ prima: s });
            return;
        }
        if (nome === 'prossima') { nuova(); return; }
        if (!tuoTurno()) return;
        const l = lecite(s);
        if (nome === 'meno' || nome === 'piu') {
            const a = Math.max(l.min, Math.min(l.max, rilancio || l.min));
            rilancio = Math.max(l.min, Math.min(l.max, a + (nome === 'piu' ? passo() : -passo())));
            await mostra({ rilancio: true });
            return;
        }
        const mossa = nome === 'lascia' ? { tipo: 'lascia' } : nome === 'chiama' ? { tipo: l.passa ? 'passa' : 'chiama' }
            : nome === 'tutto' ? { tipo: 'rilancia', a: l.max } : { tipo: 'rilancia', a: Math.max(l.min, Math.min(l.max, rilancio || l.min)) };
        const prima = s;
        s = agisci(s, mossa);
        if (vista.mossa) vista.mossa(0, s.giocatori[0].ultima);
        await dopoMossa(prima);
    }
    function tasto(e) {
        if (e.target.closest && e.target.closest('button')) return;
        const k = e.key.toLowerCase();
        const m = { f: 'lascia', l: 'lascia', c: 'chiama', p: 'chiama', r: 'rilancia', a: 'tutto', t: 'tutto', '+': 'piu', '-': 'meno', arrowup: 'piu', arrowdown: 'meno' }[k];
        if (m && azioni().some(a => a.nome === m && a.attiva)) { e.preventDefault(); azione(m); }
    }

    const qui = doc.currentScript && doc.currentScript.src;
    const el = (tag, cl, testo) => { const e = doc.createElement(tag); if (cl) e.className = cl; if (testo != null) e.textContent = testo; return e; };
    const bottoneAzione = (a, cl) => {
        const b = el('button', cl + (a.nome === 'meno' || a.nome === 'piu' ? ' texas__passo' : ''), a.etichetta); b.type = 'button';
        b.dataset.azione = a.nome;
        if (a.aria) b.setAttribute('aria-label', a.aria);
        if (!a.attiva) b.disabled = true;
        b.addEventListener('click', () => azione(a.nome));
        return b;
    };
    function rifaiBottoni(azioniEl, cls) {
        const fuoco = doc.activeElement && azioniEl.contains(doc.activeElement) ? doc.activeElement.dataset.azione : null;
        azioniEl.replaceChildren(...azioni().map(a => bottoneAzione(a, cls)));
        if (fuoco) {
            const b = azioniEl.querySelector(`[data-azione="${fuoco}"]:not(:disabled)`) || [...azioniEl.children].find(x => !x.disabled);
            if (b) b.focus();
        }
    }
    const visibili = i => s.fase === 'fine' && s.esito && s.esito.mostra && !s.giocatori[i].fuori;

    /* --- tavolo 2D: i posti in fila, le carte disegnate --- */
    function avvia2D() {
        radice.classList.remove('bj3d'); radice.classList.add('texas2d'); radice.replaceChildren();
        const posti = el('ol', 'texas2d__posti'), centro = el('div', 'texas2d__centro'), stato = el('p', 'texas2d__info t-meta'), msg = el('p', 'tavolo__messaggio'), barra = el('div', 'tavolo__azioni'), annuncio = el('p', 'tavolo__annuncio');
        annuncio.setAttribute('aria-live', 'polite');
        radice.append(posti, centro, stato, msg, barra, annuncio);
        const cartellino = window.OAKVX.turno.monta(radice, { prima: msg });
        const D = window.OAKVX.disegno;
        const carta = (c, coperta) => {
            const img = el('img', 'texas2d__carta' + (coperta ? ' texas2d__carta--coperta' : ''));
            img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(coperta ? D.dorso('francesi') : D.cartaDisegnata(c));
            img.alt = coperta ? '' : D.nome(c, en ? 'en' : 'it'); img.width = 60; img.height = 90;
            return img;
        };
        vista = {
            async mostra() {
                posti.replaceChildren(...s.giocatori.map((g, i) => {
                    const li = el('li', 'texas2d__posto');
                    if (s.turno === i && inMano()) li.dataset.turno = '';
                    if (g.fuori && inMano()) li.dataset.fuori = '';
                    const testa = el('p', 'texas2d__nome', nomeDi(i) + (s.dealer === i && inMano() ? ' · D' : ''));
                    const sotto = el('p', 'texas2d__gettoni t-meta', (i === 0 && !seduto ? '—' : numero(g.gettoni)) + (g.puntata ? ` · ${numero(g.puntata)}` : '') + (g.ultima && T.mosse[g.ultima] ? ` · ${T.mosse[g.ultima]}` : ''));
                    const mani = el('div', 'texas2d__mano');
                    if (g.mano.length && (i === 0 || !g.fuori)) g.mano.forEach(c => mani.append(carta(c, i !== 0 && !visibili(i))));
                    li.append(testa, mani, sotto);
                    return li;
                }));
                centro.replaceChildren(...s.tavolo.map(c => carta(c, false)));
                centro.setAttribute('aria-label', descriviTavolo());
                stato.textContent = info(); msg.textContent = messaggio();
                const t = turno(); cartellino.mostra(t.chi, t.testo);
                rifaiBottoni(barra, 'tavolo__azione');
            },
            annuncia(t) { annuncio.textContent = t; }
        };
        radice.addEventListener('keydown', tasto);
        mostra();
        prossimo();
    }

    /* --- scena 3D --- */
    async function avvia3D() {
        radice.classList.add('bj3d');
        radice.innerHTML = '<div class="bj3d__scena" tabindex="0"></div><div class="bj3d__barra"><p class="bj3d__msg" aria-live="polite"></p><p class="bj3d__saldo t-meta"></p><div class="bj3d__azioni"></div></div><p class="mine3d__annuncio" aria-live="polite"></p>';
        const contenitore = radice.querySelector('.bj3d__scena'), msg = radice.querySelector('.bj3d__msg'), infoEl = radice.querySelector('.bj3d__saldo'), azioniEl = radice.querySelector('.bj3d__azioni'), annuncio = radice.querySelector('.mine3d__annuncio');
        const cartellino = window.OAKVX.turno.monta(radice.querySelector('.bj3d__barra'), { prima: msg, cornice: radice });
        contenitore.setAttribute('role', 'application');
        contenitore.setAttribute('aria-label', en ? 'Poker table. F fold, C check or call, R raise, A all-in.' : 'Tavolo da poker. F lascia, C passa o chiama, R rilancia, A tutto.');
        const modulo = await import(new URL('texas3d.js', qui).href);
        const scena = await modulo.creaScena(contenitore, { avversari: AVVERSARI, foto: window.OAKVX.foto ? await window.OAKVX.foto.indirizzo() : null, nomeTu: T.tu, testi: { dealer: T.dealer, mosse: T.mosse } });
        contenitore.addEventListener('keydown', tasto);
        function bottoni() {
            msg.textContent = messaggio(); infoEl.textContent = info();
            const t = turno(); if (!(occupato && t.chi === 'tu')) cartellino.mostra(t.chi, t.testo);
            rifaiBottoni(azioniEl, 'bj3d__azione');
        }
        vista = {
            async mostra(opz = {}) {
                bottoni();
                if (opz.rilancio) return;
                await scena.aggiorna(s, { ...opz, seduto, visibili: s.giocatori.map((g, i) => visibili(i)) });
                bottoni();
            },
            mossa: (i, m) => scena.mossa(i, m),
            annuncia(t) { annuncio.textContent = t; }
        };
        await scena.aggiorna(s, { istantaneo: true, seduto, visibili: s.giocatori.map(() => false) });
        bottoni();
        prossimo();
    }

    if (qui && window.OAKVX.tavolo.usa3D()) avvia3D().catch(e => { console.warn('texas 3d non disponibile:', e); avvia2D(); });
    else avvia2D();
})();
