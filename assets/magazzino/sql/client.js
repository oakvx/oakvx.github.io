/* Modalità avanzata: la pagina parla con il worker SQLite. Una query alla volta; se ci mette più di LIMITE_MS il
   worker viene chiuso e se ne apre un altro dallo stesso dump (che resta qui in memoria). */
export const LIMITE_MS = 3000, LIMITE_RIGHE = 1000, LIMITE_MEMORIA = 33554432;

const errore = (codice, messaggio = '') => Object.assign(new Error(messaggio || codice), { codice });

export async function apriDatabase({
    creaWorker = () => new Worker(new URL('./worker.js', import.meta.url)),
    dump = null,
    statistiche = [],
    wasm = undefined,
    limiteMs = LIMITE_MS
} = {}) {
    if (dump == null) {
        const r = await fetch(new URL('../dati/inventario.sql', import.meta.url));
        if (!r.ok) throw errore('dump');
        dump = await r.text();
    }
    let w = null, schema = null, inCorso = null, seq = 0, chiuso = false;

    function avvia() {
        return new Promise((risolvi, rifiuta) => {
            w = creaWorker();
            w.onmessage = e => {
                const m = e.data || {};
                if (m.tipo === 'pronto') { schema = m.schema; risolvi(schema); return; }
                if (m.tipo === 'guasto') { rifiuta(errore('guasto', m.messaggio)); return; }
                if (inCorso && m.id === inCorso.id) {
                    const c = inCorso; inCorso = null; clearTimeout(c.timer);
                    if (m.tipo === 'risultato') c.risolvi(m); else c.rifiuta(errore(m.codice, m.messaggio));
                }
            };
            w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); rifiuta(errore('guasto', e && e.message)); };
            w.postMessage({ tipo: 'apri', dump, statistiche, wasm });
        });
    }

    let pronto = avvia();
    await pronto;
    let coda = Promise.resolve();

    function una(sql) {
        return new Promise((risolvi, rifiuta) => {
            if (chiuso) { rifiuta(errore('chiuso')); return; }
            const id = ++seq;
            const timer = setTimeout(() => {
                if (!inCorso || inCorso.id !== id) return;
                inCorso = null;
                w.terminate();
                pronto = avvia();
                rifiuta(errore('tempo'));
            }, limiteMs);
            inCorso = { id, risolvi, rifiuta, timer };
            w.postMessage({ tipo: 'esegui', id, sql });
        });
    }

    return {
        get schema() { return schema; },
        esegui(sql) {
            const p = coda.then(() => pronto).then(() => una(sql));
            coda = p.catch(() => {});
            return p;
        },
        chiudi() { chiuso = true; if (w) w.terminate(); }
    };
}
