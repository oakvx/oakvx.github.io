/* Le scene del laghetto: che ora è, che tempo fa, cosa si inquadra e quanto si scurisce l'acqua sotto i testi.
   Funzioni pure: le prova test/sito/scene.test.mjs. Le segue acqua.js.

   Una Meta è { nome, m, v: [x, z, k], velo, tinta: [r, g, b], meteo, passa }:
   m sono i minuti (possono superare le 24 ore: vanno solo avanti), v l'inquadratura di lago.js,
   passa è vero nel mezzo schermo d'acqua fra due sezioni, dove si vede l'ora. */
import { tra, liscia, mix } from './conti.js';

const GIORNO = 1440;

/* senza «m» la scena è adesso; con meteo null è il tempo vero */
export const SCENE = {
    ora: { v: [0, 0, 1], velo: 0, tinta: [4, 16, 20], meteo: null },
    lavori: { m: 1070, v: [-0.3, -0.3, 0.84], velo: 0.35, tinta: [24, 12, 10], meteo: 'sereno' },
    yag: { m: 1115, v: [-0.7, -0.6, 0.55], velo: 0.42, tinta: [38, 12, 4], meteo: 'sereno' },
    synk: { m: 1380, v: [0.8, -0.5, 0.55], velo: 0.18, tinta: [4, 8, 24], meteo: 'pioggia' },
    piko: { m: 420, v: [0, 0.6, 0.5], velo: 0.42, tinta: [40, 16, 24], meteo: 'nebbia' },
    brat: { m: 750, v: [-0.8, 0.7, 0.55], velo: 0.47, tinta: [3, 24, 17], meteo: 'sereno' },
    percorso: { m: 1182, v: [0.6, 0.6, 0.6], velo: 0.46, tinta: [26, 8, 18], meteo: 'sereno' },
    contatti: { v: [0, 0, 1], velo: 0.54, tinta: [4, 16, 20], meteo: null }
};
/* le pagine che in Home non hanno una sezione si aprono sulla loro acqua. Chi sono e Fuori orario: poche parole, quindi poco velo */
export const APERTURE = {
    beautify: { m: 1150, v: [0.3, -0.5, 0.42], velo: 0.56, tinta: [26, 10, 44], meteo: 'sereno' },
    spinotto: { m: 735, v: [0.4, 0.4, 0.42], velo: 0.5, tinta: [5, 26, 18], meteo: 'sereno' },
    middle: { m: 1425, v: [-0.4, -0.6, 0.42], velo: 0.48, tinta: [10, 18, 24], meteo: 'nebbia' },
    lavori: { m: 610, v: [0, -0.2, 0.7], velo: 0.5, tinta: [6, 20, 26], meteo: 'sereno' },
    chi: { m: 432, v: [-1, 0.5, 0.28], velo: 0.06, tinta: [6, 18, 18], meteo: 'sereno' },
    fuori: { m: 1428, v: [-0.4, 0.2, 0.8], velo: 0.08, tinta: [4, 8, 22], meteo: 'sereno' }
};
/* le pagine a fondo sito stanno sull'acqua di adesso, col tempo che fa: scendendo l'inquadratura scivola */
const ADESSO = { v: [-0.35, -0.55, 0.5], velo: 0.57, tinta: [4, 16, 20] };
const FILA = ['ora', 'lavori', 'yag', 'synk', 'piko', 'brat', 'percorso', 'contatti'];

const dopo = (m, base) => { while (m < base) m += GIORNO; return m; };

/** i minuti di ogni scena scendendo dalla Home alle «adesso»: vanno solo avanti, qualunque ora sia */
export function oreDi(adesso) {
    const ore = {};
    let prima = adesso;
    for (const nome of FILA) prima = ore[nome] = nome === 'ora' ? adesso : dopo(SCENE[nome].m ?? adesso, prima + 1);
    return ore;
}

/** la scena di una sezione della Home */
export function scenaCasa(nome, { adesso = 0, meteoVero = 'sereno', telefono = false } = {}) {
    const s = SCENE[nome];
    return { nome, m: oreDi(adesso)[nome], v: [...s.v], velo: s.velo > 0.15 && telefono ? s.velo + 0.1 : s.velo, tinta: s.tinta, meteo: s.meteo ?? meteoVero };
}

/** dove una sezione comincia e finisce di comandare la scena: { nome, su, alto } in pixel → { nome, su, giu } */
export function riva({ nome, su, alto }, H) {
    let da = su, a = su + alto;
    if (nome === 'ora') a = H * 0.6;   // in cima alla pagina si è ancora tutti dentro ad adesso
    if (nome === 'lavori') da += H * 0.1;
    return { nome, su: da + H * 0.1, giu: a - H * 0.1 };
}

/** la scena della Home a una certa altezza di scorrimento */
export function metaCasa(y, H, rive, opz) {
    const c = y + H * 0.5;
    let i = 0;
    while (i < rive.length - 1 && c > rive[i + 1].su) i++;
    const qui = rive[i], poi = rive[i + 1];
    const a = scenaCasa(qui.nome, opz);
    const dentro = tra((c - qui.su) / Math.max(1, qui.giu - qui.su), 0, 1);
    if (a.v[2] < 1) a.v[1] = tra(a.v[1] + (dentro - 0.5) * 0.35, -1, 1);
    if (!poi || c < qui.giu) return { ...a, passa: false };
    const b = scenaCasa(poi.nome, opz);
    if (b.v[2] < 1) b.v[1] = tra(b.v[1] - 0.175, -1, 1);
    const grezzo = tra((c - qui.giu) / Math.max(1, poi.su - qui.giu), 0, 1), t = liscia(grezzo);
    return {
        ...fonde(a, b, t), nome: t > 0.5 ? poi.nome : qui.nome, meteo: t > 0.45 ? b.meteo : a.meteo,
        passa: qui.nome !== 'ora' && qui.nome !== 'lavori' && grezzo > 0.22 && grezzo < 0.78
    };
}
const fonde = (a, b, t) => ({
    m: mix(a.m, b.m, t), v: a.v.map((q, k) => mix(q, b.v[k], t)), velo: mix(a.velo, b.velo, t),
    tinta: a.tinta.map((q, k) => mix(q, b.tinta[k], t))
});

/** «x z k minuti velo meteo», come sta scritto in data-acqua: i minuti si sommano all'ora d'inizio della pagina */
export function leggiAcqua(testo) {
    const [x, z, k, m, velo, meteo] = String(testo).trim().split(/\s+/);
    const n = [x, z, k, m, velo].map(Number);
    if (n.some(q => !Number.isFinite(q))) throw new Error(`data-acqua sbagliata: ${testo}`);
    return { v: n.slice(0, 3), m: n[3], velo: n[4], meteo: meteo || null };
}

/** quanto velo in più serve sul telefono, dove i testi occupano tutta la larghezza */
export const VELO_TELEFONO = 0.08;

/** l'apertura di una pagina. Quella di un caso studio è più vicina e più scura della sua sezione in Home */
export function apertura(nome, opz) {
    const sua = APERTURE[nome];
    if (sua) return { nome, ...sua, v: [...sua.v], m: dopo(sua.m, opz?.adesso ?? 0), velo: sua.velo + (opz?.telefono ? VELO_TELEFONO : 0), passa: false };
    if (!SCENE[nome]) return { nome, m: opz?.adesso ?? 0, ...ADESSO, v: [...ADESSO.v], velo: ADESSO.velo + (opz?.telefono ? VELO_TELEFONO : 0), meteo: opz?.meteoVero ?? 'sereno', passa: false };
    const s = scenaCasa(nome, { ...opz, telefono: false });
    return { ...s, v: [s.v[0], s.v[1], 0.42], velo: Math.max(0.5, s.velo) + (opz?.telefono ? 0.06 : 0), passa: false };
}

/** la scena di una pagina a sezioni. rive: [{ su, giu, ...leggiAcqua() }] in pixel della pagina */
export function metaCaso(y, H, inizio, rive) {
    const c = y + H * 0.5;
    let da = inizio, fine = H * 0.5;
    for (const q of rive) {
        // dentro una sezione l'inquadratura scivola piano: si entra dal punto dove comincia a scivolare
        const a = t => [tra(q.v[0] + t * 0.12, -1, 1), tra(q.v[1] + (t - 0.5) * 0.3, -1, 1), q.v[2]];
        const qui = { ...inizio, v: a(0), m: inizio.m + q.m, velo: q.velo, meteo: q.meteo ?? inizio.meteo };
        const passo = tra((c - fine) / Math.max(1, q.su + H * 0.2 - fine), 0, 1);
        if (passo < 1) return { ...inizio, ...fonde({ ...da, tinta: inizio.tinta }, qui, liscia(passo)), meteo: liscia(passo) > 0.5 ? qui.meteo : da.meteo };
        da = { ...qui, v: a(tra((c - q.su - H * 0.2) / Math.max(1, q.giu - q.su - H * 0.4), 0, 1)) };
        fine = q.giu - H * 0.2;
    }
    return { ...inizio, ...da };
}

/** una pagina a fondo sito: la sua apertura che scivola di lato scendendo. giu va da 0 a 1 */
export const metaPiccola = (inizio, giu) => ({ ...inizio, v: [inizio.v[0] + giu * 0.7, inizio.v[1] + giu * 1.1, inizio.v[2]] });

/** l'ora di giorno m più vicina ad «adesso», avanti o indietro: per cambiare luce senza far girare il sole a vuoto */
export function piuVicina(m, adesso) {
    const giro = ((m - adesso) % GIORNO + GIORNO * 1.5) % GIORNO - GIORNO / 2;
    return adesso + giro;
}

/** minuti → «HH:MM» */
export function ora(m) {
    const q = ((Math.round(m) % GIORNO) + GIORNO) % GIORNO;
    return `${String(Math.floor(q / 60)).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`;
}
