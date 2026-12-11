/* Modalità avanzata: SQLite (sql.js, WebAssembly) in un Web Worker.
   Protocollo:
     {tipo:'apri', dump, statistiche, wasm?}  → {tipo:'pronto', schema:[{tabella, vista, colonne:[{nome, tipo}]}]}
     {tipo:'esegui', id, sql}                 → {tipo:'risultato', id, colonne, righe, n, troncato, ms}
                                              | {tipo:'errore', id, codice, messaggio}
   Il limite di tempo lo impone la pagina (terminate() e un worker nuovo); qui ci sono la memoria, le righe e la
   sola lettura. */
'use strict';
importScripts('../../vendor/sqljs/sql-wasm.js', 'regole.js');

const LIMITE_RIGHE = 1000, LIMITE_CONTA = 100000, LIMITE_MEMORIA = 33554432;
let db = null;

const valore = v => (v instanceof Uint8Array ? `[blob · ${v.length} byte]` : v);

function leggiSchema() {
    const oggetti = db.exec("SELECT name, type FROM sqlite_schema WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name");
    if (!oggetti.length) return [];
    return oggetti[0].values.map(([nome, tipo]) => {
        const r = db.exec('SELECT name, type FROM pragma_table_info(?)', [nome]);
        return { tabella: nome, vista: tipo === 'view', colonne: r.length ? r[0].values.map(([n, t]) => ({ nome: n, tipo: t || '' })) : [] };
    });
}

async function apri({ dump, statistiche = [], wasm }) {
    const SQL = await self.initSqlJs({
        locateFile: f => new URL('../../vendor/sqljs/' + f, self.location.href).href,
        ...(wasm ? { wasmBinary: wasm } : {})
    });
    db = new SQL.Database();
    db.exec(`PRAGMA hard_heap_limit = ${LIMITE_MEMORIA};`);
    db.exec(dump);
    const ins = db.prepare('INSERT OR REPLACE INTO player_stats (game_id, played, won, best_time_s, chips_won, updated_at) SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM games WHERE id = ?1)');
    for (const r of statistiche) { if (Array.isArray(r) && r.length >= 6) ins.run(r.slice(0, 6).map(v => (v === undefined ? null : v))); }
    ins.free();
    db.exec('PRAGMA query_only = ON;');
    return leggiSchema();
}

function esegui(testo) {
    const c = self.OAKVX.sqlRegole.controlla(testo);
    if (!c.ok && c.codice === 'inizio') return { tipo: 'errore', codice: 'sqlite', messaggio: `near "${c.parola}": syntax error` };
    if (!c.ok) return { tipo: 'errore', codice: c.codice, messaggio: '' };
    const t0 = performance.now();
    let st;
    try {
        st = db.prepare(c.sql);
        const colonne = st.getColumnNames();
        const righe = [];
        let n = 0, troncato = false;
        while (st.step()) {
            n++;
            if (righe.length < LIMITE_RIGHE) righe.push(st.get().map(valore)); else troncato = true;
            if (n >= LIMITE_CONTA) { troncato = true; break; }
        }
        return { tipo: 'risultato', colonne, righe, n, troncato, ms: Math.round((performance.now() - t0) * 10) / 10, contaFermata: n >= LIMITE_CONTA };
    } catch (e) {
        const m = String(e && e.message || e);
        return { tipo: 'errore', codice: /out of memory|nomem/i.test(m) ? 'memoria' : /readonly|read-only|query_only/i.test(m) ? 'scrittura' : 'sqlite', messaggio: m };
    } finally {
        if (st) st.free();
    }
}

self.onmessage = async e => {
    const m = e.data || {};
    if (m.tipo === 'apri') {
        try { self.postMessage({ tipo: 'pronto', schema: await apri(m) }); }
        catch (err) { self.postMessage({ tipo: 'guasto', messaggio: String(err && err.message || err) }); }
    } else if (m.tipo === 'esegui') {
        self.postMessage({ ...(db ? esegui(m.sql) : { tipo: 'errore', codice: 'chiuso', messaggio: '' }), id: m.id });
    }
};
