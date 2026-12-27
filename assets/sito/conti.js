/* I conti piccoli che usano tutti: funzioni pure, senza documento. */

/** v tenuto fra a e b */
export const tra = (v, a, b) => Math.min(b, Math.max(a, v));
/** parte svelto e arriva piano */
export const molle = x => 1 - Math.pow(1 - x, 3);
/** parte piano e arriva piano */
export const liscia = x => x * x * (3 - 2 * x);
export const mix = (a, b, t) => a + (b - a) * t;

/** dove si è lungo una lista di fotogrammi chiave [quando, valore, valore…] */
export function chiave(p, fotogrammi) {
    let i = 0;
    while (i < fotogrammi.length - 1 && p > fotogrammi[i + 1][0]) i++;
    const a = fotogrammi[i], b = fotogrammi[i + 1] || a;
    const t = b === a ? 0 : liscia(tra((p - a[0]) / (b[0] - a[0]), 0, 1));
    return a.slice(1).map((v, n) => mix(v, b[n + 1], t));
}

/** numeri a caso sempre uguali a parità di seme (mulberry32): le ninfee nascono dove stanno nelle foto */
export function seminato(seme) {
    let s = seme >>> 0;
    return () => {
        s = s + 0x6D2B79F5 | 0;
        let t = Math.imul(s ^ s >>> 15, 1 | s);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
