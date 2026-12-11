/* Statistiche dei giochi del Magazzino, solo in questo browser (oakvx-statistiche-v1):
   { [gioco]: { giocate, vinte, migliorTempo, gettoniVinti, agg } }.
   I record che c'erano già (oakvx-partita-sudoku-record-v1, oakvx-partita-campo-minato-record-v1) si leggono senza toccarli.
   I giochi a fine partita chiamano OAKVX.statistiche?.partita(id, { vinta, tempo, gettoni, livello }).
   Con un conto, la partita va anche alle classifiche per gioco (conto.js → registra_partita). */
(() => {
    'use strict';

    const CHIAVE = 'oakvx-statistiche-v1';
    const RECORD = { sudoku: 'oakvx-partita-sudoku-record-v1', 'campo-minato': 'oakvx-partita-campo-minato-record-v1' };
    let memoria = null;

    function crea(storage) {
        if (storage === undefined) { try { storage = window.localStorage; } catch { storage = null; } }
        const leggiJson = k => { try { const v = storage && storage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } };
        const leggi = () => { const v = leggiJson(CHIAVE); if (v && typeof v === 'object') return v; return memoria || {}; };
        const scrivi = v => { memoria = v; try { storage && storage.setItem(CHIAVE, JSON.stringify(v)); } catch {} };
        const intero = n => Number.isInteger(n) && n >= 0;

        /** Tutte le statistiche, con i record vecchi dentro (il tempo migliore tra tutti i livelli). */
        function tutte() {
            const s = JSON.parse(JSON.stringify(leggi()));
            for (const [id, k] of Object.entries(RECORD)) {
                const r = leggiJson(k);
                const tempi = r && typeof r === 'object' ? Object.values(r).filter(intero) : [];
                if (!tempi.length) continue;
                const v = s[id] || (s[id] = { giocate: 0, vinte: 0, migliorTempo: null, gettoniVinti: 0, agg: null });
                const m = Math.min(...tempi);
                if (v.migliorTempo == null || m < v.migliorTempo) v.migliorTempo = m;
            }
            return s;
        }

        function partita(id, esito = {}) {
            if (typeof id !== 'string' || !id) return;
            const s = leggi();
            const v = s[id] || { giocate: 0, vinte: 0, migliorTempo: null, gettoniVinti: 0, agg: null };
            v.giocate += 1;
            if (esito.vinta) {
                v.vinte += 1;
                if (intero(esito.tempo) && (v.migliorTempo == null || esito.tempo < v.migliorTempo)) v.migliorTempo = esito.tempo;
            }
            if (intero(esito.gettoni)) v.gettoniVinti += esito.gettoni;
            v.agg = new Date().toISOString();
            s[id] = v;
            scrivi(s);
            try { window.dispatchEvent(new CustomEvent('oakvx:statistiche', { detail: { id, esito } })); } catch {}
        }

        /** Righe per la tabella player_stats del database SQL: [game_id, played, won, best_time_s, chips_won, updated_at]. */
        const perSql = () => Object.entries(tutte()).sort(([a], [b]) => (a < b ? -1 : 1))
            .map(([id, v]) => [id, v.giocate, v.vinte, v.migliorTempo, v.gettoniVinti, v.agg]);

        return { tutte, partita, perSql };
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    const s = crea();
    OAKVX.statistiche = { ...s, crea, partita(id, esito) {
        s.partita(id, esito);
        try { const c = OAKVX.conto; if (c && c.registraPartita) c.registraPartita(id, esito || {}); } catch {}
    } };
})();
