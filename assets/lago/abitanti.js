/* Chi abita il laghetto: i koi con il loro nome e il loro carattere, e le cose che galleggiano.
   Qui solo dati e conti, senza three.js (test in test/sito/abitanti.test.mjs): per cambiare un nome
   o una battuta basta questo file. I modelli stanno in oggetti.js, il movimento in lago.js. */

/* Un carattere si scrive come differenza dal koi qualunque. */
const QUALUNQUE = {
    passo: 1,        // quanto nuota svelto
    fame: 1,         // quanto corre verso le briciole
    vista: 5,        // da che distanza le vede
    calma: 0,        // secondi prima di accorgersene
    paura: 2.4,      // da che distanza scappa da un tocco
    durata: 1,       // per quanto scappa
    curioso: 2.6,    // da che distanza va a vedere il cursore fermo (negativo: se ne va)
    ripensa: 0,      // quante volte su una torna indietro
    largo: 1         // quanto spazio lascia agli altri
};

/* Nello stesso ordine dei colori in lago.js (KOI). Sul telefono ci sono i primi sei. */
export const KOI = [
    { nome: 'Ping', it: 'va e torna.', en: 'goes out, comes back.', passo: 1.5, ripensa: 0.3 },
    { nome: 'Null', it: 'ha paura di tutto.', en: 'afraid of everything.', paura: 4.2, durata: 1.7, curioso: -2, vista: 2.2, calma: 2 },
    { nome: 'Arancino', it: 'arriva sempre primo, se si mangia.', en: 'always first, if there’s food.', passo: 1.1, fame: 1.9, vista: 20, paura: 1.2, durata: 0.5 },
    { nome: 'Kernel', it: 'non ha fretta. Mai.', en: 'never in a hurry. Ever.', passo: 0.55, fame: 0.7, paura: 1, durata: 0.5 },
    { nome: 'Limone', it: 'deve vedere cosa fai.', en: 'needs to see what you’re doing.', curioso: 6 },
    { nome: 'Ctrl+Z', it: 'ci ripensa di continuo.', en: 'keeps changing its mind.', ripensa: 0.75 },
    { nome: 'Bug', it: 'lo vedi, ti giri, è altrove.', en: 'you look away, it’s somewhere else.', passo: 1.35, paura: 3.2, durata: 1.3 },
    { nome: 'Merge', it: 'va addosso agli altri.', en: 'bumps into everyone.', largo: 0 },
    { nome: 'Todo', it: 'arriva. Prima o poi.', en: 'on its way. Eventually.', passo: 0.8, fame: 0.8, calma: 4 }
].map(k => ({ ...QUALUNQUE, ...k }));

/* Le cose che galleggiano: posto (-1..1 sullo schermo, lontano dal nome), ingombro, e cosa dicono
   se le tocchi: una frase per volta, in ordine. `lite`: il posto sul telefono; se manca, lì non c'è. */
export const OGGETTI = [
    {
        id: 'portalgun', posto: [0.36, -0.6], lite: [0.5, -0.62], raggio: 0.52, giro: -0.35,
        it: ['Si entra dal blu e si esce dall’arancione. Di solito.', 'La torta non c’è. Ho controllato.'],
        en: ['In through the blue, out through the orange. Usually.', 'There is no cake. I checked.']
    },
    {
        id: 'piede', posto: [-0.42, -0.62], lite: [-0.45, -0.68], raggio: 0.52, giro: 0.3,
        it: ['Per le casse. E per i bug che non vogliono uscire.', 'Il proprietario non parla molto.'],
        en: ['For crates. And for bugs that won’t come out.', 'The owner doesn’t say much.']
    },
    {
        id: 'carta', posto: [0.7, 0.42], lite: [0.55, 0.45], raggio: 0.3, giro: 0.4,
        it: ['Asso di denari. A briscola vale undici, in banca zero.'],
        en: ['Ace of coins. Worth eleven in briscola, nothing at the bank.']
    },
    {
        id: 'scratch', posto: [-0.62, 0.46], lite: [-0.5, 0.42], raggio: 0.42, giro: -0.15,
        it: ['Ho iniziato da qui, alle elementari.', 'Il punto e virgola, qui, non mancava mai.'],
        en: ['This is where I started, in primary school.', 'You could never forget a semicolon here.']
    },
    {
        id: 'cartuccia', posto: [0.08, 0.56], raggio: 0.28, giro: 0.6,
        it: ['Soffiarci dentro non serviva a niente. Lo facevamo lo stesso.'],
        en: ['Blowing into it never did anything. We did it anyway.']
    },
    {
        id: 'piastrella', posto: [-0.8, -0.48], raggio: 0.3, giro: 0.25,
        it: ['Dalle mie parti si piastrella tutto. Il laghetto è il prossimo.'],
        en: ['Around here they tile everything. The pond is next.']
    }
];

/** Gli oggetti di questo schermo, ciascuno con il suo posto. */
export const oggettiPer = lite => OGGETTI.filter(o => !lite || o.lite).map(o => ({ ...o, posto: lite ? o.lite : o.posto }));

/** La battuta numero `volta` (0, 1, 2…): finite le frasi si ricomincia. */
export function battuta(o, volta, lingua) {
    const frasi = lingua === 'en' ? o.en : o.it;
    return frasi[volta % frasi.length];
}

/** Quello più vicino al punto toccato, se ci si è finiti sopra; altrimenti null. */
export function toccato(lista, x, z, raggioDi) {
    let chi = null, meglio = 1;
    for (const o of lista) {
        const k = Math.hypot(o.x - x, o.z - z) / raggioDi(o);
        if (k < meglio) { meglio = k; chi = o; }
    }
    return chi;
}

/** Dove si aprono i due portali: il blu davanti a chi deve entrarci, l'arancione dalla parte opposta. */
export function postiPortali(chi, hx, hz, davanti = 0.9) {
    const dentro = (v, m) => Math.max(-m, Math.min(m, v));
    const blu = { x: dentro(chi.x + Math.cos(chi.ang) * davanti, hx * 0.72), z: dentro(chi.z + Math.sin(chi.ang) * davanti, hz * 0.7) };
    const lato = v => (v < 0 ? -1 : 1);
    return { blu, arancio: { x: -lato(blu.x) * hx * 0.6, z: -lato(blu.z) * hz * 0.5 } };
}
