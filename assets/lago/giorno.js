/* La luce del laghetto ora per ora, a Sassuolo.
   Quattro momenti (alba, giorno, tramonto, notte) e, in mezzo, passaggi morbidi:
   luceDelGiorno(minuti) restituisce direzione e colori della luce, del cielo che si
   specchia nell'acqua, della nebbia e quante lucciole e pollini ci sono.
   Funzioni pure, senza three.js: le prova test/sito/giorno.test.mjs. */

const norm = ([x, y, z]) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/* i quattro momenti; le direzioni puntano verso la luce: x a destra, y in alto, z verso chi guarda.
   Una luce con x negativo si specchia a sinistra dello schermo, con z negativo in alto. */
export const MOMENTI = {
    notte: {
        dir: norm([0.06, Math.cos(0.2618), -Math.sin(0.2618) - 0.3]),   // la luna dietro al laghetto, com'era sempre stata
        lampada: hex('#ffd9a0'), lampadaForza: 1,
        sole: hex('#bcd2f0'), soleForza: 1.5,
        cieloOrizzonte: [0.16, 0.3, 0.5], cieloZenit: [0.025, 0.06, 0.15], nuvole: [0.22, 0.3, 0.42], stelle: 0.95,
        diffusione: [0.012, 0.07, 0.15],
        emiCielo: hex('#9bbbe0'), emiTerra: hex('#0b2426'), emiForza: 0.95,
        sottoCielo: hex('#a9d6ea'), sottoTerra: hex('#0f323c'), sottoForza: 1.2, soleSotto: hex('#d6e4ff'), soleSottoForza: 0.9,
        sfondo: hex('#041a22'),
        esposizione: 1.12,
        nebbia: 0.24, nebbiaColore: [0.32, 0.4, 0.52],
        lucciole: 1, pollini: 0.35, bagliore: 0.9
    },
    alba: {
        dir: norm([-0.55, 0.74, -0.38]),
        lampada: hex('#ffc6a8'), lampadaForza: 0.9,
        sole: hex('#ffc2a0'), soleForza: 2.1,
        cieloOrizzonte: [0.96, 0.7, 0.66], cieloZenit: [0.42, 0.52, 0.74], nuvole: [0.98, 0.78, 0.76], stelle: 0.12,
        diffusione: [0.05, 0.1, 0.16],
        emiCielo: hex('#f0cfc8'), emiTerra: hex('#20343a'), emiForza: 1.15,
        sottoCielo: hex('#f2dcd2'), sottoTerra: hex('#24414a'), sottoForza: 1.45, soleSotto: hex('#ffd8bc'), soleSottoForza: 1.3,
        sfondo: hex('#0e2a30'),
        esposizione: 1.2,
        nebbia: 0.24, nebbiaColore: [0.98, 0.86, 0.84],
        lucciole: 0.35, pollini: 0.85, bagliore: 0.7
    },
    giorno: {
        dir: norm([0.12, 1, -0.24]),
        lampada: hex('#fff6e6'), lampadaForza: 1.1,
        sole: hex('#fff3df'), soleForza: 2.8,
        cieloOrizzonte: [0.66, 0.8, 0.93], cieloZenit: [0.3, 0.52, 0.84], nuvole: [0.94, 0.96, 0.98], stelle: 0,
        diffusione: [0.03, 0.13, 0.17],
        emiCielo: hex('#d4ecff'), emiTerra: hex('#1d3a33'), emiForza: 1.3,
        sottoCielo: hex('#e2f6ff'), sottoTerra: hex('#1f4a4c'), sottoForza: 1.9, soleSotto: hex('#fff1d8'), soleSottoForza: 1.7,
        sfondo: hex('#0b3038'),
        esposizione: 1.25,
        nebbia: 0.07, nebbiaColore: [0.84, 0.9, 0.94],
        lucciole: 0.22, pollini: 0.6, bagliore: 0.35
    },
    tramonto: {
        dir: norm([0.6, 0.68, -0.4]),
        lampada: hex('#ffb070'), lampadaForza: 1,
        sole: hex('#ffa45e'), soleForza: 2.3,
        cieloOrizzonte: [1, 0.56, 0.32], cieloZenit: [0.32, 0.24, 0.5], nuvole: [0.95, 0.6, 0.5], stelle: 0.1,
        diffusione: [0.035, 0.075, 0.14],
        emiCielo: hex('#ffc9a6'), emiTerra: hex('#1e2a30'), emiForza: 1.05,
        sottoCielo: hex('#ffe4c8'), sottoTerra: hex('#1f3640'), sottoForza: 1.4, soleSotto: hex('#ffcf98'), soleSottoForza: 1.25,
        sfondo: hex('#0f2228'),
        esposizione: 1.18,
        nebbia: 0.13, nebbiaColore: [1, 0.8, 0.56],
        lucciole: 0.85, pollini: 0.8, bagliore: 1
    }
};

/* in che ore cade ogni momento: tra un punto e il successivo la luce sfuma */
export const TAPPE = [
    [0, 'notte'], [5.5, 'notte'], [7, 'alba'], [9, 'giorno'], [16.5, 'giorno'], [18.5, 'tramonto'], [20.5, 'notte'], [24, 'notte']
];

const liscia = t => t * t * (3 - 2 * t);
const mescola = (a, b, t) => {
    if (typeof a === 'number') return a + (b - a) * t;
    return a.map((v, i) => v + (b[i] - v) * t);
};

/** minuti dalla mezzanotte (0..1439) → la luce di quel momento */
export function luceDelGiorno(minuti) {
    const ore = (((minuti / 60) % 24) + 24) % 24;
    let i = 0;
    while (i < TAPPE.length - 2 && ore >= TAPPE[i + 1][0]) i++;
    const [h0, m0] = TAPPE[i], [h1, m1] = TAPPE[i + 1];
    const t = h1 > h0 ? liscia((ore - h0) / (h1 - h0)) : 0;
    const a = MOMENTI[m0], b = MOMENTI[m1];
    const out = {};
    for (const k of Object.keys(a)) out[k] = mescola(a[k], b[k], t);
    out.dir = norm(out.dir);
    out.momento = t < 0.5 ? m0 : m1;
    return out;
}

/** "HH:MM" → minuti, oppure null se la stringa non è un orario */
export function leggiOra(s) {
    const m = /^(\d{1,2})[:.]?(\d{2})?$/.exec(String(s || '').trim());
    if (!m) return null;
    const h = Number(m[1]), mi = Number(m[2] || 0);
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
}

/** i minuti di adesso a Sassuolo, qualunque sia il fuso di chi guarda */
export function minutiASassuolo(data = new Date()) {
    try {
        const parti = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(data);
        const h = Number(parti.find(p => p.type === 'hour').value), m = Number(parti.find(p => p.type === 'minute').value);
        return h * 60 + m;
    } catch {
        return data.getHours() * 60 + data.getMinutes();
    }
}
