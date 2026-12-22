/* Quanto può permettersi il computer che guarda: i livelli del laghetto e chi decide quando cambiarli.
   Niente Three.js qui: sono conti, si provano da soli (test/sito/ritmo.test.mjs).

   Ogni livello dice quanti pixel disegnare e cosa lasciar perdere. Prima cala l'acqua, che è morbida e
   sfocata di suo, poi il resto. Oltre l'ultimo livello c'è la foto ferma: la pagina resta fluida comunque. */

/* pixel: tetto ai pixel disegnati · acqua, sotto: risoluzione di acqua e fondale rispetto alla tela
   onde: lato lungo della mappa con onde e caustiche · passi: passi d'onda recuperati in un fotogramma lento */
export const LIVELLI = [
    { pixel: 4.2e6, acqua: 1, sotto: 0.6, onde: 512, riflessi: true, passi: 2, fps: 60 },
    { pixel: 1.6e6, acqua: 0.8, sotto: 0.55, onde: 448, riflessi: false, passi: 2, fps: 60 },
    { pixel: 1.0e6, acqua: 0.7, sotto: 0.5, onde: 384, riflessi: false, passi: 1, fps: 60 },
    { pixel: 0.62e6, acqua: 0.65, sotto: 0.5, onde: 320, riflessi: false, passi: 1, fps: 60 },
    { pixel: 0.36e6, acqua: 0.6, sotto: 0.5, onde: 256, riflessi: false, passi: 1, fps: 60 },
    { pixel: 0.26e6, acqua: 0.6, sotto: 0.5, onde: 224, riflessi: false, passi: 1, fps: 30 },
];
export const ULTIMO = LIVELLI.length - 1;
export const FERMO = LIVELLI.length;

/** pixel per punto dello schermo, senza passare il tetto del livello né la densità voluta */
export function densita(livello, w, h, massima) {
    return Math.min(massima, Math.sqrt(LIVELLI[livello].pixel / Math.max(1, w * h)));
}

/** C'è un ricordo ancora buono? */
export const valido = (ricordo, adesso = Date.now()) => { const m = /^(\d),(\d+)$/.exec(ricordo || ''); return !!m && +m[1] < FERMO && adesso - +m[2] < 7 * 864e5; };

/** Da dove si comincia: il livello dell'ultima volta, o quello che promette la scheda grafica. */
export function partenza(ricordo, scheda = '', adesso = Date.now()) {
    const m = /^(\d),(\d+)$/.exec(ricordo || '');
    if (m && +m[1] <= FERMO) {
        // la foto ferma scade in un'ora: magari quel giorno il computer era solo occupato
        const dura = +m[1] === FERMO ? 36e5 : 7 * 864e5;
        const eta = adesso - +m[2];
        if (eta >= 0 && eta < dura) return +m[1];
        if (+m[1] >= ULTIMO) return ULTIMO - 1;
    }
    if (/swiftshader|llvmpipe|software|basic render/i.test(scheda)) return ULTIMO;
    if (/intel.*(hd|uhd|gma)|mali-[34t]|adreno.{0,8} [345]\d\d/i.test(scheda)) return 2;
    return 1;
}

/* Guarda ogni quanto arrivano i fotogrammi. Scende in fretta, risale con calma, e un livello che non ha
   retto non si riprova subito: altrimenti salirebbe e scenderebbe all'infinito, ogni volta con uno scatto. */
export function creaRitmo(livello, primo = 0, ricordato = false) {
    const FINESTRA = 24, bocciati = new Map();
    // se il livello viene dall'altra pagina, quello sopra è già stato provato: non si riprova a ogni clic
    if (ricordato) bocciati.set(livello - 1, { volte: 1, fino: null });
    let nato = null, campioni = [], salta = 20, buone = 0, pessime = 0, storte = 0, regge = -1;   // regge: il livello da cui si è appena saliti
    const cambia = l => { livello = l; campioni = []; salta = 14; buone = pessime = storte = 0; return l; };
    return {
        get livello() { return livello; },
        /** le misure prese finora non valgono più: è cambiato quello che si chiede (scorrimento, 30 fotogrammi…) */
        scorda() { campioni = []; salta = Math.max(salta, 8); },
        /** dt e adesso in secondi, atteso = durata voluta di un fotogramma. Restituisce il livello nuovo, o null.
            velato: si chiedono meno fotogrammi del solito, quindi reggere non dimostra niente e non si sale */
        campione(dt, adesso, atteso, velato = false) {
            if (nato === null) { nato = adesso; for (const b of bocciati.values()) b.fino ??= adesso + 120; }
            if (dt > 0.6) { campioni = []; salta = 14; return null; }      // la scheda del browser era nascosta
            if (salta > 0) { salta--; return null; }                       // appena cambiato: scatta comunque
            campioni.push(dt);
            if (campioni.length < FINESTRA) return null;
            const lenti = campioni.filter(d => d > atteso * 1.4).length / FINESTRA;
            const media = campioni.reduce((a, b) => a + b, 0) / FINESTRA;
            campioni = [];
            if (lenti > 0.15) {
                buone = 0;
                if (livello >= ULTIMO) return media > 0.048 && ++pessime >= 3 ? cambia(FERMO) : null;
                // all'inizio la pagina si sta aprendo e carica altro: un momento storto e breve può essere colpa sua
                if (adesso - nato < 8 && media * FINESTRA < 1.5 && ++storte < 2) return null;
                const volte = (bocciati.get(livello)?.volte || 0) + 1;
                bocciati.set(livello, { volte, // i primi secondi non fanno testo: la pagina sta ancora caricando e il ritardo può essere suo
                    fino: adesso + (adesso - nato < 8 ? 10 : 60 * 2 ** Math.min(5, volte)) });
                // stava salendo: si torna dove andava bene, non più giù
                if (regge === livello + 1) return cambia(regge);
                return cambia(Math.min(ULTIMO, livello + (media > atteso * 3 ? 3 : media > atteso * 1.9 ? 2 : 1)));
            }
            pessime = storte = 0;
            if (lenti > 0.05) { buone = 0; return null; }
            if (velato || livello <= primo || ++buone < 5) return null;
            if ((bocciati.get(livello - 1)?.fino || 0) > adesso) { buone = 0; return null; }
            regge = livello;
            return cambia(livello - 1);
        },
    };
}
