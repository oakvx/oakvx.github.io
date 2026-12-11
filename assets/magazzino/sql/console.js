/* Modalità avanzata: la console. Si carica con import() solo quando si apre (porta.js). */
import { apriDatabase } from './client.js';
import { creaEditor } from './editor.js';
import { spiega } from './errori.js';
import { ESEMPI } from './esempi.js';

export const CHIAVE_STORICO = 'oakvx-sql-storico-v1';
export const MAX_STORICO = 30;

/* Gli id di gioco che un risultato nomina, da colonne id/game_id (id del gioco) o code/crate_code (codice della cassa). */
export function casseNelRisultato(colonne, righe, inventario) {
    const giochi = (inventario && inventario.giochi) || [];
    const perId = new Set(giochi.map(g => g.id));
    const perCodice = new Map(giochi.map(g => [g.codice, g.id]));
    const trovate = new Set();
    colonne.forEach((c, k) => {
        const nome = String(c).toLowerCase();
        if (nome === 'id' || nome === 'game_id') righe.forEach(r => { if (perId.has(r[k])) trovate.add(r[k]); });
        if (nome === 'code' || nome === 'crate_code') righe.forEach(r => { if (perCodice.has(r[k])) trovate.add(perCodice.get(r[k])); });
    });
    return [...trovate];
}

/* La nuova query in cima, niente doppioni consecutivi, al massimo MAX_STORICO. */
export function aggiungiStorico(lista, sql, max = MAX_STORICO) {
    const s = String(sql).trim();
    if (!s) return lista.slice(0, max);
    return [s, ...lista.filter((x, i) => !(i === 0 && x === s))].slice(0, max);
}

const TESTI = {
    it: { avvio: 'Accendo il database…', pronto: 'Pronto', esegue: 'Eseguo…', righe: n => (n === 1 ? '1 riga' : `${n.toLocaleString('it-IT')} righe`),
        prime: (a, b) => `Mostro le prime ${a.toLocaleString('it-IT')} di ${b}`, oltre: 'più di 100.000', trova: n => `Trova sullo scaffale (${n})`,
        vuoto: 'Nessuna riga.', fermata: 'Fermata', errore: 'Errore', vista: 'vista', editor: 'Query SQL', lista: 'Suggerimenti', inserisci: n => `Inserisci ${n}`, ms: x => `${x.toLocaleString('it-IT')} ms` },
    en: { avvio: 'Starting the database…', pronto: 'Ready', esegue: 'Running…', righe: n => (n === 1 ? '1 row' : `${n.toLocaleString('en-GB')} rows`),
        prime: (a, b) => `Showing the first ${a.toLocaleString('en-GB')} of ${b}`, oltre: 'more than 100,000', trova: n => `Find on the shelf (${n})`,
        vuoto: 'No rows.', fermata: 'Stopped', errore: 'Error', vista: 'view', editor: 'SQL query', lista: 'Suggestions', inserisci: n => `Insert ${n}`, ms: x => `${x.toLocaleString('en-GB')} ms` }
};

export async function monta(radice, { apri = apriDatabase, storage = globalThis.localStorage } = {}) {
    const doc = radice.ownerDocument, win = doc.defaultView;
    const OAKVX = win.OAKVX || {};
    const L = doc.documentElement.lang === 'en' ? 'en' : 'it';
    const T = TESTI[L];
    const $ = s => radice.querySelector(s);
    const el = (tag, cls, testo) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e; };
    const stato = $('[data-sql-stato]'), banco = $('[data-sql-banco]'), erroreBox = $('[data-sql-errore]');
    const risultato = $('[data-sql-risultato]'), trova = $('[data-sql-trova]'), esegui = $('[data-sql-esegui]');
    const terminale = $('[data-sql-terminale]'), spia = $('[data-sql-spia]');
    const segna = (testo, modo) => { if (spia) spia.textContent = testo; if (terminale) terminale.dataset.stato = modo; };

    stato.textContent = T.avvio;
    const statistiche = OAKVX.statistiche && OAKVX.statistiche.perSql ? OAKVX.statistiche.perSql() : [];
    const db = await apri({ statistiche });
    banco.hidden = false;

    // schema: tabelle e viste con le colonne; un clic inserisce il nome nell'editor
    const editor = creaEditor($('[data-sql-editor]'), { schema: db.schema, onEsegui: lancia, etichetta: T.editor, etichettaLista: T.lista });
    $('[data-sql-schema]').replaceChildren(...db.schema.filter(t => !t.vista).map(t => {
        const li = el('li', 'sql-schema__tabella');
        const det = el('details'); det.open = t.tabella === 'games';
        const sum = el('summary', 'sql-schema__nome', t.tabella);
        const b = el('button', 'sql-schema__metti', '+'); b.type = 'button'; b.setAttribute('aria-label', T.inserisci(t.tabella));
        b.addEventListener('click', () => editor.inserisci(t.tabella));
        const ul = el('ul', 'sql-schema__colonne');
        ul.append(...t.colonne.map(c => {
            const cl = el('li'); const cb = el('button', null, c.nome); cb.type = 'button'; cb.setAttribute('aria-label', T.inserisci(c.nome));
            cb.addEventListener('click', () => editor.inserisci(c.nome));
            cl.append(cb, el('small', null, c.tipo.toLowerCase())); return cl;
        }));
        det.append(sum, ul); li.append(b, det); return li;
    }));

    // esempi
    $('[data-sql-esempi]').replaceChildren(...ESEMPI.map(x => {
        const li = el('li'); const b = el('button', null, x[L]); b.type = 'button';
        b.addEventListener('click', () => { editor.imposta(x.sql); lancia(x.sql); });
        li.append(b); return li;
    }));

    // storico, solo su questo browser
    let storico = [];
    try { storico = JSON.parse(storage.getItem(CHIAVE_STORICO) || '[]').filter(x => typeof x === 'string'); } catch { storico = []; }
    const disegnaStorico = () => {
        $('[data-sql-storico]').replaceChildren(...storico.map(q => {
            const li = el('li'); const b = el('button', null, q.replace(/\s+/g, ' ')); b.type = 'button'; b.title = q;
            b.addEventListener('click', () => { editor.imposta(q); editor.focus(); });
            li.append(b); return li;
        }));
        $('[data-sql-svuota]').hidden = !storico.length;
    };
    $('[data-sql-svuota]').addEventListener('click', () => { storico = []; try { storage.removeItem(CHIAVE_STORICO); } catch {} disegnaStorico(); });
    disegnaStorico();

    let ultime = [];
    trova.addEventListener('click', () => {
        if (!ultime.length) return;
        if (OAKVX.vaiA) OAKVX.vaiA('magazzino');
        setTimeout(() => OAKVX.scaffale && OAKVX.scaffale.evidenzia(ultime, { scorri: true }), 60);
    });

    function mostraErrore(e) {
        const s = spiega(e, db.schema, L);
        erroreBox.querySelector('strong').textContent = s.titolo;
        erroreBox.querySelector('p').textContent = s.aiuto;
        erroreBox.hidden = false;
    }
    function tabella(r) {
        const t = el('table', 'sql-tabella');
        const cap = el('caption', null, r.troncato ? `${T.prime(r.righe.length, r.contaFermata ? T.oltre : r.n.toLocaleString(L === 'en' ? 'en-GB' : 'it-IT'))} · ${T.ms(r.ms)}` : `${T.righe(r.n)} · ${T.ms(r.ms)}`);
        // il conteggio si legge già sul terminale: la didascalia resta per i lettori di schermo, e si vede solo se il risultato è tagliato
        if (!r.troncato) cap.className = 'sql-solo-lettori';
        const tr = el('tr'); tr.append(...r.colonne.map(c => { const th = el('th', null, c); th.scope = 'col'; return th; }));
        const thead = el('thead'); thead.append(tr);
        const tbody = el('tbody');
        tbody.append(...r.righe.map(riga => {
            const tr = el('tr');
            tr.append(...riga.map(v => {
                const td = el('td');
                if (v === null) td.append(el('em', 'sql-null', 'NULL'));
                else { td.textContent = String(v); if (typeof v === 'number') td.className = 'sql-numero'; }
                return td;
            }));
            return tr;
        }));
        t.append(cap, thead, tbody);
        if (!r.righe.length) { const p = el('p', 'sql-vuoto', T.vuoto); return [t, p]; }
        return [t];
    }

    let occupato = false;
    async function lancia(sql) {
        if (occupato) return;
        occupato = true; esegui.disabled = true;
        segna(T.esegue, 'lavora'); erroreBox.hidden = true; trova.hidden = true; ultime = [];
        storico = aggiungiStorico(storico, sql);
        try { storage.setItem(CHIAVE_STORICO, JSON.stringify(storico)); } catch {}
        disegnaStorico();
        try {
            const r = await db.esegui(sql);
            risultato.replaceChildren(...tabella(r));
            ultime = casseNelRisultato(r.colonne, r.righe, OAKVX.inventario);
            if (ultime.length) { trova.textContent = T.trova(ultime.length); trova.hidden = false; }
            segna(`${T.righe(r.n)} · ${T.ms(r.ms)}`, 'pronto');
            // l'easter egg: SELECT * FROM capannone;
            if (r.colonne.includes('indizio') && r.colonne.includes('hint') && OAKVX.capannone) setTimeout(() => OAKVX.capannone.apri(), 900);
        } catch (e) {
            risultato.replaceChildren();
            segna(e && e.codice === 'tempo' ? T.fermata : T.errore, 'errore');
            mostraErrore(e);
        } finally {
            occupato = false; esegui.disabled = false;
        }
    }
    esegui.addEventListener('click', () => lancia(editor.valore()));

    editor.imposta(storico[0] || ESEMPI[0].sql);
    stato.textContent = '';
    segna(T.pronto, 'pronto');
    return { editor, lancia, db };
}
