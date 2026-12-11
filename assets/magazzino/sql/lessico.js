/* Modalità avanzata: il tokenizzatore per i colori dell'editor e i suggerimenti. Puro, senza DOM. */
export const PAROLE_CHIAVE = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'LIKE', 'GLOB', 'BETWEEN',
    'ORDER', 'BY', 'GROUP', 'HAVING', 'LIMIT', 'OFFSET', 'ASC', 'DESC', 'AS', 'DISTINCT', 'ALL', 'JOIN', 'INNER', 'LEFT',
    'RIGHT', 'FULL', 'OUTER', 'CROSS', 'NATURAL', 'ON', 'USING', 'UNION', 'INTERSECT', 'EXCEPT', 'WITH', 'RECURSIVE',
    'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'EXISTS', 'VALUES', 'EXPLAIN', 'QUERY', 'PLAN', 'CAST', 'COLLATE', 'NOCASE',
    'OVER', 'PARTITION', 'WINDOW', 'FILTER', 'TRUE', 'FALSE'];
export const FUNZIONI = ['count', 'sum', 'avg', 'min', 'max', 'total', 'group_concat', 'length', 'lower', 'upper', 'substr',
    'replace', 'trim', 'round', 'abs', 'coalesce', 'ifnull', 'nullif', 'printf', 'instr', 'date', 'time', 'datetime',
    'strftime', 'julianday', 'random', 'row_number', 'rank', 'dense_rank', 'json_object', 'json_group_array', 'typeof', 'iif'];
const CHIAVI = new Set(PAROLE_CHIAVE);

export function tokenizza(sql) {
    const out = [];
    const n = sql.length;
    let i = 0;
    const metti = (tipo, a) => { out.push({ tipo, testo: sql.slice(i, a), da: i, a }); i = a; };
    while (i < n) {
        const c = sql[i], d = sql[i + 1];
        if (/\s/.test(c)) { let j = i + 1; while (j < n && /\s/.test(sql[j])) j++; metti('spazio', j); continue; }
        if (c === '-' && d === '-') { const j = sql.indexOf('\n', i); metti('commento', j < 0 ? n : j); continue; }
        if (c === '/' && d === '*') { const j = sql.indexOf('*/', i + 2); metti('commento', j < 0 ? n : j + 2); continue; }
        if (c === "'" || c === '"' || c === '`' || c === '[') {
            const chiude = c === '[' ? ']' : c;
            let j = i + 1;
            while (j < n) { if (sql[j] === chiude) { if (sql[j + 1] === chiude && chiude !== ']') { j += 2; continue; } j++; break; } j++; }
            metti(c === "'" ? 'stringa' : 'identificatore', Math.min(j, n)); continue;
        }
        if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(d || ''))) {
            const m = /^(0x[0-9a-f]+|[0-9]*\.?[0-9]+(e[+-]?[0-9]+)?)/i.exec(sql.slice(i));
            metti('numero', i + (m ? m[0].length : 1)); continue;
        }
        if (/[A-Za-z_]/.test(c)) {
            let j = i + 1; while (j < n && /[A-Za-z0-9_$]/.test(sql[j])) j++;
            metti(CHIAVI.has(sql.slice(i, j).toUpperCase()) ? 'parola-chiave' : 'identificatore', j); continue;
        }
        const op = /^(<>|<=|>=|!=|==|\|\||<<|>>)/.exec(sql.slice(i));
        metti('operatore', i + (op ? 2 : 1));
    }
    return out;
}

const pulisci = s => s.replace(/^["`\[]|["`\]]$/g, '');

/* Gli alias delle tabelle: FROM games g, JOIN inventory AS i. */
export function alias(sql, schema) {
    const tabelle = new Set(schema.map(t => t.tabella.toLowerCase()));
    const t = tokenizza(sql).filter(x => x.tipo !== 'spazio' && x.tipo !== 'commento');
    const mappa = {};
    for (let k = 0; k < t.length; k++) {
        const p = t[k].testo.toUpperCase();
        if ((p === 'FROM' || p === 'JOIN' || t[k].testo === ',') && t[k + 1] && t[k + 1].tipo === 'identificatore') {
            const nome = pulisci(t[k + 1].testo).toLowerCase();
            if (!tabelle.has(nome)) continue;
            mappa[nome] = nome;
            let j = k + 2;
            if (t[j] && t[j].testo.toUpperCase() === 'AS') j++;
            if (t[j] && t[j].tipo === 'identificatore') mappa[pulisci(t[j].testo).toLowerCase()] = nome;
        }
    }
    return mappa;
}

export function suggerisci(sql, cursore, schema) {
    const prima = sql.slice(0, cursore);
    const m = /(?:([A-Za-z_][A-Za-z0-9_]*)\.)?([A-Za-z_][A-Za-z0-9_]*)?$/.exec(prima);
    const parola = (m && m[2]) || '', qualifica = m && m[1];
    const da = cursore - parola.length, a = cursore + ((/^[A-Za-z0-9_]*/.exec(sql.slice(cursore)) || [''])[0].length);
    const vuoto = { da, a, voci: [] };
    // dentro una stringa o un commento non si suggerisce niente
    const tok = tokenizza(prima);
    const ultimo = tok[tok.length - 1];
    if (ultimo && ultimo.a === prima.length) {
        const aperto = ultimo.tipo === 'stringa' ? !(ultimo.testo.length >= 2 && ultimo.testo.endsWith("'"))
            : ultimo.tipo === 'commento' ? (ultimo.testo.startsWith('--') || !ultimo.testo.endsWith('*/')) : false;
        if (aperto) return vuoto;
    }
    const conPrefisso = (voci) => {
        const p = parola.toLowerCase();
        return voci.filter(v => v.testo.toLowerCase().startsWith(p) && v.testo.toLowerCase() !== p);
    };
    const colonneDi = nome => {
        const t = schema.find(x => x.tabella.toLowerCase() === nome);
        return t ? t.colonne.map(c => ({ testo: c.nome, tipo: 'colonna', di: t.tabella })) : [];
    };
    if (qualifica) {
        const mappa = alias(sql, schema);
        const nome = mappa[qualifica.toLowerCase()] || qualifica.toLowerCase();
        return { da, a, voci: conPrefisso(colonneDi(nome)) };
    }
    const significativi = tok.filter(x => x.tipo !== 'spazio' && x.tipo !== 'commento');
    const precedente = significativi.length && significativi[significativi.length - 1].da >= da && parola ? significativi[significativi.length - 2] : significativi[significativi.length - 1];
    const dopoTabella = precedente && /^(FROM|JOIN|INTO)$/i.test(precedente.testo);
    const tabelle = schema.map(t => ({ testo: t.tabella, tipo: 'tabella' }));
    if (dopoTabella) return { da, a, voci: conPrefisso(tabelle) };
    if (!parola) return vuoto;
    const usate = Object.values(alias(sql, schema));
    const colonne = [...new Set(usate)].flatMap(colonneDi);
    const visti = new Set();
    const voci = [...colonne, ...tabelle, ...PAROLE_CHIAVE.map(k => ({ testo: k, tipo: 'parola-chiave' })), ...FUNZIONI.map(f => ({ testo: f, tipo: 'funzione' }))]
        .filter(v => { const k = v.tipo + v.testo; if (visti.has(k)) return false; visti.add(k); return true; });
    return { da, a, voci: conPrefisso(voci).slice(0, 12) };
}

/* Distanza di Levenshtein, per i «forse intendevi». */
export function distanza(a, b) {
    a = a.toLowerCase(); b = b.toLowerCase();
    const r = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        let prec = r[0]; r[0] = i;
        for (let j = 1; j <= b.length; j++) {
            const t = r[j];
            r[j] = Math.min(r[j] + 1, r[j - 1] + 1, prec + (a[i - 1] === b[j - 1] ? 0 : 1));
            prec = t;
        }
    }
    return r[b.length];
}

export function piuVicino(parola, candidati, massimo = 3) {
    let meglio = null, d = Infinity;
    for (const c of candidati) {
        const x = c.toLowerCase().startsWith(parola.toLowerCase()) || parola.toLowerCase().startsWith(c.toLowerCase()) ? Math.min(1, distanza(parola, c)) : distanza(parola, c);
        if (x < d) { d = x; meglio = c; }
    }
    return d <= Math.min(massimo, Math.max(1, Math.ceil(parola.length / 2))) ? meglio : null;
}
