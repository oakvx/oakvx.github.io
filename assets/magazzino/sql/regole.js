/* Modalità avanzata: il controllo di sola lettura. Puro, senza DOM: lo usano il worker (importScripts) e i test.
   Si accetta una sola istruzione che comincia con SELECT, WITH, VALUES o EXPLAIN e che non nomina, fuori da
   stringhe e commenti, nessuna parola che scrive. È il primo dei tre livelli: poi ci sono PRAGMA query_only e il
   fatto che il database è una copia in memoria nel browser di chi guarda. */
(() => {
    'use strict';

    const G = typeof self !== 'undefined' ? self : window;
    const OAKVX = G.OAKVX || (G.OAKVX = {});

    const INIZI = new Set(['SELECT', 'WITH', 'VALUES', 'EXPLAIN']);
    const SCRIVONO = new Set(['INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER', 'ATTACH', 'DETACH',
        'VACUUM', 'REINDEX', 'PRAGMA', 'BEGIN', 'COMMIT', 'ROLLBACK', 'SAVEPOINT', 'RELEASE']);

    /* Le parole fuori da stringhe, identificatori fra virgolette e commenti, e dove finisce la prima istruzione. */
    function scomponi(sql) {
        const parole = [];
        let i = 0, fine = -1;
        const n = sql.length;
        while (i < n) {
            const c = sql[i], d = sql[i + 1];
            if (c === '-' && d === '-') { const j = sql.indexOf('\n', i); i = j < 0 ? n : j + 1; continue; }
            if (c === '/' && d === '*') { const j = sql.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; continue; }
            if (c === "'" || c === '"' || c === '`' || c === '[') {
                const chiude = c === '[' ? ']' : c;
                let j = i + 1;
                while (j < n) { if (sql[j] === chiude) { if (sql[j + 1] === chiude && chiude !== ']') { j += 2; continue; } break; } j++; }
                if (fine >= 0) return { parole, fine, dopo: true };
                i = j + 1; continue;
            }
            if (c === ';') { if (fine < 0) fine = i; i++; continue; }
            if (/\s/.test(c)) { i++; continue; }
            if (fine >= 0) return { parole, fine, dopo: true };
            if (/[A-Za-z_]/.test(c)) {
                let j = i + 1;
                while (j < n && /[A-Za-z0-9_$]/.test(sql[j])) j++;
                parole.push(sql.slice(i, j).toUpperCase()); i = j; continue;
            }
            i++;
        }
        return { parole, fine, dopo: false };
    }

    function controlla(sql) {
        const testo = String(sql == null ? '' : sql);
        const { parole, fine, dopo } = scomponi(testo);
        if (!parole.length) return { ok: false, codice: 'vuota' };
        if (dopo) return { ok: false, codice: 'multipla' };
        if (parole[0] === 'PRAGMA') return { ok: false, codice: 'pragma' };
        if (SCRIVONO.has(parole[0]) || parole.some(p => SCRIVONO.has(p))) return { ok: false, codice: 'scrittura' };
        // una prima parola sconosciuta («SELEC») è un refuso, non una scrittura
        if (!INIZI.has(parole[0])) return { ok: false, codice: 'inizio', parola: parole[0] };
        return { ok: true, sql: fine >= 0 ? testo.slice(0, fine) : testo };
    }

    OAKVX.sqlRegole = { controlla, scomponi };
})();
