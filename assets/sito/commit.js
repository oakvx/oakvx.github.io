/* I commit pubblici di oakvx, letti in diretta da GitHub e scritti a puntini. */
export const COLONNE = 72, RIGHE = 40;
const ACCOUNT = ['oakvx', 'oakvxish'], DEPOSITO = 'oakvx-public-commit-total-v1', ORA = 36e5, RIPROVA = 3e5;

// numeri di 5 per 7 puntini, disegnati per questo sito
const SEGNI = {
    0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['010', '110', '010', '010', '010', '010', '111'],
    2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
    6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
    '.': ['0', '0', '0', '0', '0', '1', '1'], ',': ['00', '00', '00', '00', '01', '01', '10'],
    K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    '—': ['00000', '00000', '00000', '11111', '00000', '00000', '00000']
};

/** il totale come ci sta nei puntini: 545, 12,3K, 2,5M */
export function scritta(n, lingua) {
    const unita = n >= 1e6 ? 1e6 : n >= 1e4 ? 1e3 : 1;
    return (n / unita).toLocaleString(lingua === 'en' ? 'en-US' : 'it-IT', { maximumFractionDigits: unita === 1 ? 0 : 1 }) + (unita === 1e6 ? 'M' : unita === 1e3 ? 'K' : '');
}
/** quali puntini della griglia si accendono per scriverlo, al centro */
export function puntini(testo) {
    const segni = [...testo].map(c => SEGNI[c]).filter(Boolean), largo = segni.reduce((l, s) => l + s[0].length + 2, -2), accesi = new Set();
    let x = Math.floor((COLONNE - largo) / 2);
    const y = Math.floor((RIGHE - 7) / 2);
    for (const s of segni) {
        s.forEach((riga, r) => [...riga].forEach((p, k) => { if (p === '1') accesi.add((y + r) * COLONNE + x + k); }));
        x += s[0].length + 2;
    }
    return accesi;
}
const rumore = (r, k) => { const h = Math.sin(r * 127.1 + k * 311.7) * 43758.5453; return h - Math.floor(h); };

export function avviaCommit(griglia, stato, { dice, lingua, calmo }) {
    let conto = 0, spento = false;
    function dipingi(testo) {
        const accesi = puntini(testo), pezzi = document.createDocumentFragment();
        for (let r = 0; r < RIGHE; r++) for (let k = 0; k < COLONNE; k++) {
            const i = document.createElement('i'), n = rumore(r, k);
            if (accesi.has(r * COLONNE + k)) { i.className = 'cifra'; if (n > 0.65) i.style.opacity = 0.88; } else if (n < 0.045) i.className = 'polvere';
            pezzi.append(i);
        }
        griglia.replaceChildren(pezzi);
    }
    function mostra(n) {
        griglia.setAttribute('aria-label', dice('commit.aria', { n: n.toLocaleString(lingua === 'en' ? 'en-US' : 'it-IT') }));
        dipingi(scritta(n, lingua));
    }
    // l'esito si vede solo se va storto; gli altri due bastano a chi ascolta
    const di = (k, muto) => { stato.textContent = dice('commit.' + k); stato.classList.toggle('solo-voce', muto); };
    async function totale(account) {
        const r = await fetch('https://api.github.com/search/commits?' + new URLSearchParams({ q: `author:${account} is:public`, per_page: '1' }), { headers: { Accept: 'application/vnd.github+json' } });
        const d = r.ok && await r.json();
        if (!d || d.incomplete_results || !Number.isSafeInteger(d.total_count)) throw new Error('GitHub non dà il totale');
        return d.total_count;
    }
    async function aggiorna() {
        di('leggo', true);
        let fra = RIPROVA;
        try {
            const n = (await Promise.all(ACCOUNT.map(totale))).reduce((s, x) => s + x, 0);
            if (spento) return;
            mostra(n); di('fatto', true);
            try { localStorage.setItem(DEPOSITO, JSON.stringify({ total: n, updated: Date.now() })); } catch {}
            fra = ORA;
        } catch { if (spento) return; di('errore', false); }
        conto = setTimeout(aggiorna, fra);
    }
    let prima = null;
    try { const v = JSON.parse(localStorage.getItem(DEPOSITO)); if (Number.isSafeInteger(v?.total) && Number.isFinite(v?.updated)) prima = v; } catch {}
    if (prima) mostra(prima.total); else dipingi('—');
    const eta = prima ? Date.now() - prima.updated : ORA;
    if (eta < ORA) { di('fatto', true); conto = setTimeout(aggiorna, ORA - eta); } else aggiorna();

    // i numeri si accendono quando ci si arriva
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting || calmo()) { griglia.classList.add('accesa'); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(griglia);
    return () => { spento = true; clearTimeout(conto); io.disconnect(); };
}
