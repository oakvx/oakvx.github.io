/* Modalità avanzata: gli errori di SQLite (e i nostri) in italiano o inglese, con un suggerimento quando c'è. */
import { PAROLE_CHIAVE, piuVicino } from './lessico.js';

const T = {
    it: {
        tempo: ['La query ci mette più di 3 secondi: l’ho fermata.', 'Una CTE ricorsiva senza condizione di uscita gira all’infinito: aggiungi un WHERE o un LIMIT.'],
        scrittura: ['Qui si legge soltanto.', 'Si possono usare SELECT, WITH, VALUES ed EXPLAIN. Il database è una copia nel tuo browser, ma resta in sola lettura.'],
        multipla: ['Una query alla volta.', 'Togli tutto quello che viene dopo il primo punto e virgola.'],
        pragma: ['I PRAGMA restano chiusi.', 'Per vedere le colonne di una tabella prova: SELECT * FROM pragma_table_info(\'games\');'],
        vuota: ['Non c’è niente da eseguire.', 'Scrivi una query, per esempio: SELECT * FROM games;'],
        memoria: ['La query ha chiesto troppa memoria.', 'Il limite è 32 MiB. Prova con meno righe o con un LIMIT.'],
        guasto: ['Il database non è partito.', 'Ricarica la pagina; se non basta, il browser potrebbe non supportare WebAssembly.'],
        tabella: (x, f) => [`La tabella “${x}” non c’è.`, f ? `Forse “${f}”?` : 'Le tabelle sono nell’elenco dello schema.'],
        colonna: (x, f) => [`La colonna “${x}” non c’è.`, f ? `Forse “${f}”?` : 'Le colonne di ogni tabella sono nell’elenco dello schema.'],
        sintassi: (x, f) => [`Errore di sintassi vicino a ${x}`, f ? `Forse volevi scrivere ${f}?` : 'Controlla virgole, parentesi e apici intorno a quel punto.'],
        tagliata: ['La query sembra tagliata.', 'Manca una parentesi chiusa, un apice o la fine di un’istruzione?'],
        ambigua: x => [`La colonna “${x}” è in più tabelle.`, `Scrivi da quale tabella la prendi, per esempio games.${x}.`],
        generico: m => ['SQLite non è d’accordo.', m]
    },
    en: {
        tempo: ['The query took more than 3 seconds: I stopped it.', 'A recursive CTE with no exit condition runs forever: add a WHERE or a LIMIT.'],
        scrittura: ['Read-only in here.', 'You can use SELECT, WITH, VALUES and EXPLAIN. The database is a copy in your browser, but it stays read-only.'],
        multipla: ['One query at a time.', 'Remove everything after the first semicolon.'],
        pragma: ['PRAGMAs stay closed.', 'To see a table’s columns try: SELECT * FROM pragma_table_info(\'games\');'],
        vuota: ['There is nothing to run.', 'Write a query, for example: SELECT * FROM games;'],
        memoria: ['The query asked for too much memory.', 'The limit is 32 MiB. Try fewer rows or a LIMIT.'],
        guasto: ['The database did not start.', 'Reload the page; if that does not help, the browser may not support WebAssembly.'],
        tabella: (x, f) => [`There is no table “${x}”.`, f ? `Maybe “${f}”?` : 'The tables are listed in the schema.'],
        colonna: (x, f) => [`There is no column “${x}”.`, f ? `Maybe “${f}”?` : 'Each table’s columns are listed in the schema.'],
        sintassi: (x, f) => [`Syntax error near ${x}`, f ? `Did you mean ${f}?` : 'Check commas, brackets and quotes around that point.'],
        tagliata: ['The query looks cut short.', 'Is a closing bracket, a quote or the end of a statement missing?'],
        ambigua: x => [`Column “${x}” is in more than one table.`, `Say which table it comes from, for example games.${x}.`],
        generico: m => ['SQLite does not agree.', m]
    }
};

const coppia = ([titolo, aiuto]) => ({ titolo, aiuto });

export function spiega(errore, schema = [], lingua = 'it') {
    const L = T[lingua === 'en' ? 'en' : 'it'];
    const codice = typeof errore === 'object' && errore ? errore.codice : null;
    const messaggio = String(typeof errore === 'object' && errore ? errore.message || errore.messaggio || '' : errore || '');
    if (codice && codice !== 'sqlite' && L[codice] && !(typeof L[codice] === 'function')) return coppia(L[codice]);
    if (codice === 'chiuso' || codice === 'dump') return coppia(L.guasto);
    if (!codice && L[messaggio] && typeof L[messaggio] !== 'function') return coppia(L[messaggio]);
    const tabelle = schema.map(t => t.tabella);
    const colonne = [...new Set(schema.flatMap(t => t.colonne.map(c => c.nome)))];
    let m;
    if ((m = /no such table: (?:main\.)?(\S+)/i.exec(messaggio))) return coppia(L.tabella(m[1], piuVicino(m[1], tabelle)));
    if ((m = /no such column: (\S+)/i.exec(messaggio))) {
        const nome = m[1].includes('.') ? m[1].split('.').pop() : m[1];
        return coppia(L.colonna(m[1], piuVicino(nome, colonne)));
    }
    if ((m = /near "([^"]*)": syntax error/i.exec(messaggio))) {
        const parola = m[1];
        const f = /^[A-Za-z_]+$/.test(parola) ? piuVicino(parola, PAROLE_CHIAVE, 2) : null;
        return coppia(L.sintassi(parola, f && f.toUpperCase() !== parola.toUpperCase() ? f : null));
    }
    if (/incomplete input|unrecognized token/i.test(messaggio)) return coppia(L.tagliata);
    if ((m = /ambiguous column name: (\S+)/i.exec(messaggio))) return coppia(L.ambigua(m[1]));
    if (/attempt to write a readonly database|query_only/i.test(messaggio)) return coppia(L.scrittura);
    return coppia(L.generico(messaggio));
}
