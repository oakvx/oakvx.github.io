/* Wrapped, le schede: ognuna sa disegnarsi su un canvas 1080×1920 e descriversi a parole.
   `disegna(ctx, A)` riceve A(ritardo) → 0..1, l'avanzamento dell'entrata di quel pezzo (sempre 1 nei PNG).
   I testi sono qui, in italiano e in inglese; i dati arrivano da wrapped.js (calcola). */
import { VIOLA, PERVINCA, LIME, BIANCO } from './wrapped-scena.js';

export const LATO = [1080, 1920];
const GRIGIO = '#B9B9E0';

const TESTI = {
    it: {
        locale: 'it-IT',
        tuo: 'IL TUO', wrapped: 'WRAPPED',
        hai: 'QUEST’ANNO HAI ASCOLTATO', minuti: 'MINUTI DI MUSICA',
        media: (m, g) => `In media ${m} minuti al giorno. ${g >= 1 ? `Messi in fila, ${g} ${g === 1 ? 'giorno intero' : 'giorni interi'}.` : 'Messi in fila, meno di un giorno.'}`,
        primoT: 'IL TUO ANNO È INIZIATO COSÌ', primoQ: (d, o) => `${d}, ${o}`, primoNota: 'La prima cosa che hai messo. Il resto è venuto dopo.',
        artistiT: 'I TUOI ARTISTI', min: m => `${m} min`,
        artista: 'IL TUO ARTISTA N.1', quota: q => `${q}% DEL TUO ANNO`, statArtista: (m, a) => `${m} MINUTI · ${a} ASCOLTI`,
        giornoArtista: (d, m) => `Il ${d} l’hai messo per ${m} minuti.`, suo: b => `Il pezzo suo che hai messo di più: ${b}`,
        brani: 'I TUOI CINQUE BRANI', ascolti: n => `${n} ascolti`,
        ossT: 'LA TUA OSSESSIONE', ossN: n => `${n} VOLTE IN UNA SETTIMANA`, ossQ: (a, b) => `Dal ${a} al ${b}.`,
        ossDopo: n => n ? `E nel mese dopo, altre ${n}.` : 'Poi, per un mese intero, nemmeno una volta.',
        loopT: 'IN LOOP', loopN: 'VOLTE DI FILA', loopQ: (d, o) => `Il ${d}, alle ${o}. Senza cambiare.`,
        maraT: 'LA TUA MARATONA', durata: (h, m) => h ? `${h} ${h === 1 ? 'ORA' : 'ORE'} E ${m} MIN` : `${m} MINUTI`,
        maraQ: (d, a, b) => `Il ${d}, dalle ${a} alle ${b}.`, maraN: n => `${n} brani, senza staccare.`,
        orario: 'IL TUO ORARIO DI PUNTA', fasce: { notte: 'DI NOTTE', mattina: 'DI MATTINA', pomeriggio: 'DI POMERIGGIO', sera: 'DI SERA' },
        carico: (d, m) => `Il giorno più carico: ${d}, ${m} minuti.`,
        notteT: 'ALLE TRE DI NOTTE', notteN: n => `L’hai messa ${n} volte tra mezzanotte e le cinque.`, notteQ: q => `Il ${q}% della tua musica è notturna.`,
        settT: 'IL TUO GIORNO', giorni: ['LUNEDÌ', 'MARTEDÌ', 'MERCOLEDÌ', 'GIOVEDÌ', 'VENERDÌ', 'SABATO', 'DOMENICA'], giorniBrevi: ['L', 'M', 'M', 'G', 'V', 'S', 'D'],
        settNota: 'Il giorno della settimana in cui ascolti di più.',
        mesiT: 'IL TUO ANNO, MESE PER MESE', mesi: ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'],
        fedele: (a, k, n) => `${a}: il tuo n.1 in ${k} ${k === 1 ? 'mese' : 'mesi'} su ${n}.`,
        saltT: 'QUELLA CHE SALTI', saltN: n => `SALTATA ${n} VOLTE`,
        saltNota: n => n ? `Eppure ${n} ${n === 1 ? 'volta' : 'volte'} l’hai sentita fino in fondo.` : 'Mai arrivata in fondo. Nemmeno una volta.',
        scopT: 'LA SCOPERTA DELL’ANNO', scopQ: d => `Mai sentito prima del ${d}.`, scopM: m => `Da lì, ${m} minuti.`,
        segrT: 'LE COSE CHE SO', privati: 'SESSIONI PRIVATE', paesi: n => n === 1 ? 'PAESE DA CUI HAI ASCOLTATO' : 'PAESI DA CUI HAI ASCOLTATO',
        shuffle: 'DEGLI ASCOLTI IN SHUFFLE', offline: 'ASCOLTI SENZA RETE', segrNota: 'Stava tutto nello zip. Non l’ho tenuto io.',
        altri: 'GLI ALTRI NUMERI', album: a => `ALBUM PIÙ ASCOLTATO · ${a}`, saltati: 'DEI BRANI SALTATI', nuovi: 'ARTISTI MAI SENTITI PRIMA',
        serie: 'GIORNI DI FILA CON LA MUSICA', attivi: 'GIORNI CON ALMENO UN ASCOLTO', diversi: 'BRANI DIVERSI',
        persT: 'LA TUA PERSONALITÀ D’ASCOLTO',
        persone: {
            nottambulo: ['IL NOTTAMBULO', 'La musica migliore arriva quando gli altri dormono.'],
            fedele: ['IL FEDELE', 'Hai trovato il tuo artista e non lo molli.'],
            esploratore: ['L’ESPLORATORE', 'Sempre in giro: un artista nuovo dopo l’altro.'],
            ripetitore: ['IL RIPETITORE', 'Quando una canzone ti prende, la consumi.'],
            maratoneta: ['IL MARATONETA', 'Le cuffie le togli quando finisce la batteria.'],
            abitudinario: ['L’ABITUDINARIO', 'Sai cosa ti piace, e lo sai bene.'],
        },
        prove: {
            nottambulo: s => `${s.quotaNotte}% degli ascolti tra mezzanotte e le cinque`,
            fedele: s => `${s.quotaPrimo}% del tuo anno a ${s.topArtisti[0].nome}`,
            esploratore: s => `${s.artistiDiversi} artisti diversi in un anno`,
            ripetitore: s => `${s.loop.brano}, ${s.loop.volte} volte di fila`,
            maratoneta: s => `una sessione di ${Math.floor(s.sessione.minuti / 60)} ore e ${s.sessione.minuti % 60} minuti`,
            abitudinario: s => `${s.topBrani[0].nome}, ${s.topBrani[0].ascolti} volte`,
        },
        estateT: 'LA TUA CANZONE DELL’ESTATE', estateN: n => `${n} volte tra giugno e agosto.`,
        mollT: 'CHI HAI MOLLATO', mollQ: (p, m) => `L’anno scorso: n.${p}, ${m} minuti.`, mollOra: m => m ? `Quest’anno: ${m} minuti.` : 'Quest’anno, nemmeno un minuto.',
        inizioT: 'IL TUO PRIMO ASCOLTO', inizioQ: (d, o) => `Il ${d}, alle ${o}.`, inizioNota: 'Lo storico parte da qui. Da qualche parte bisognava cominciare.',
        dispT: 'DA DOVE ASCOLTI', disp: { telefono: 'DAL TELEFONO', computer: 'DAL COMPUTER', web: 'DAL BROWSER', cassa: 'DA UNA CASSA', tv: 'DALLA TV', console: 'DALLA CONSOLE', auto: 'IN MACCHINA', orologio: 'DALL’OROLOGIO', altro: 'DA ALTRO' },
        generiT: 'I TUOI GENERI', generiNota: 'Dal catalogo di Apple, pesati sui tuoi minuti.',
        epocaT: 'LA TUA MUSICA HA IN MEDIA', eta: n => n === 1 ? '1 ANNO' : `${n} ANNI`, decennio: d => `Il decennio che ascolti di più: gli anni ’${String(d).slice(2)}.`,
        vecchio: (b, a, y) => `Il pezzo più vecchio tra i tuoi preferiti: ${b} di ${a}, del ${y}.`, esplicito: q => q ? `Il ${q}% di quello che ascolti ha il bollino «explicit».` : 'Nemmeno un brano col bollino «explicit».',
        riepilogo: a => `IL TUO ${a}`, artistiTop: 'ARTISTI TOP', braniTop: 'BRANI TOP', artistiDiversi: 'ARTISTI DIVERSI',
    },
    en: {
        locale: 'en-US',
        tuo: 'YOUR', wrapped: 'WRAPPED',
        hai: 'THIS YEAR YOU LISTENED TO', minuti: 'MINUTES OF MUSIC',
        media: (m, g) => `${m} minutes a day on average. ${g >= 1 ? `Back to back, ${g} full ${g === 1 ? 'day' : 'days'}.` : 'Back to back, less than a day.'}`,
        primoT: 'YOUR YEAR STARTED LIKE THIS', primoQ: (d, o) => `${d}, ${o}`, primoNota: 'The first thing you played. Everything else came after.',
        artistiT: 'YOUR ARTISTS', min: m => `${m} min`,
        artista: 'YOUR NO.1 ARTIST', quota: q => `${q}% OF YOUR YEAR`, statArtista: (m, a) => `${m} MINUTES · ${a} PLAYS`,
        giornoArtista: (d, m) => `On ${d} you played them for ${m} minutes.`, suo: b => `Their track you played the most: ${b}`,
        brani: 'YOUR TOP FIVE TRACKS', ascolti: n => `${n} plays`,
        ossT: 'YOUR OBSESSION', ossN: n => `${n} TIMES IN ONE WEEK`, ossQ: (a, b) => `From ${a} to ${b}.`,
        ossDopo: n => n ? `And ${n} more the month after.` : 'Then, for a whole month, not once.',
        loopT: 'ON REPEAT', loopN: 'TIMES IN A ROW', loopQ: (d, o) => `On ${d}, at ${o}. Without switching.`,
        maraT: 'YOUR MARATHON', durata: (h, m) => h ? `${h} ${h === 1 ? 'HOUR' : 'HOURS'} ${m} MIN` : `${m} MINUTES`,
        maraQ: (d, a, b) => `On ${d}, from ${a} to ${b}.`, maraN: n => `${n} tracks, no breaks.`,
        orario: 'YOUR PEAK HOUR', fasce: { notte: 'AT NIGHT', mattina: 'IN THE MORNING', pomeriggio: 'IN THE AFTERNOON', sera: 'IN THE EVENING' },
        carico: (d, m) => `Your busiest day: ${d}, ${m} minutes.`,
        notteT: 'AT THREE IN THE MORNING', notteN: n => `You played it ${n} times between midnight and five.`, notteQ: q => `${q}% of your music happens at night.`,
        settT: 'YOUR DAY', giorni: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'], giorniBrevi: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
        settNota: 'The day of the week you listen the most.',
        mesiT: 'YOUR YEAR, MONTH BY MONTH', mesi: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
        fedele: (a, k, n) => `${a}: your no.1 in ${k} ${k === 1 ? 'month' : 'months'} out of ${n}.`,
        saltT: 'THE ONE YOU SKIP', saltN: n => `SKIPPED ${n} TIMES`,
        saltNota: n => n ? `And yet ${n} ${n === 1 ? 'time' : 'times'} you heard it to the end.` : 'Never made it to the end. Not once.',
        scopT: 'DISCOVERY OF THE YEAR', scopQ: d => `Never heard before ${d}.`, scopM: m => `Since then, ${m} minutes.`,
        segrT: 'THINGS I KNOW', privati: 'PRIVATE SESSIONS', paesi: n => n === 1 ? 'COUNTRY YOU LISTENED FROM' : 'COUNTRIES YOU LISTENED FROM',
        shuffle: 'OF PLAYS ON SHUFFLE', offline: 'PLAYS WITH NO CONNECTION', segrNota: 'It was all in the zip. I didn’t keep it.',
        altri: 'THE OTHER NUMBERS', album: a => `TOP ALBUM · ${a}`, saltati: 'OF TRACKS SKIPPED', nuovi: 'ARTISTS YOU’D NEVER HEARD BEFORE',
        serie: 'DAYS IN A ROW WITH MUSIC', attivi: 'DAYS WITH AT LEAST ONE PLAY', diversi: 'DIFFERENT TRACKS',
        persT: 'YOUR LISTENING PERSONALITY',
        persone: {
            nottambulo: ['THE NIGHT OWL', 'The best music comes when everyone else is asleep.'],
            fedele: ['THE LOYALIST', 'You found your artist and you’re not letting go.'],
            esploratore: ['THE EXPLORER', 'Always moving: one new artist after another.'],
            ripetitore: ['THE REPEATER', 'When a song gets you, you wear it out.'],
            maratoneta: ['THE MARATHONER', 'The headphones come off when the battery dies.'],
            abitudinario: ['THE CREATURE OF HABIT', 'You know what you like, and you know it well.'],
        },
        prove: {
            nottambulo: s => `${s.quotaNotte}% of plays between midnight and five`,
            fedele: s => `${s.quotaPrimo}% of your year on ${s.topArtisti[0].nome}`,
            esploratore: s => `${s.artistiDiversi} different artists in one year`,
            ripetitore: s => `${s.loop.brano}, ${s.loop.volte} times in a row`,
            maratoneta: s => `one session of ${Math.floor(s.sessione.minuti / 60)} hours ${s.sessione.minuti % 60} minutes`,
            abitudinario: s => `${s.topBrani[0].nome}, ${s.topBrani[0].ascolti} times`,
        },
        estateT: 'YOUR SONG OF THE SUMMER', estateN: n => `${n} times between June and August.`,
        mollT: 'WHO YOU LEFT BEHIND', mollQ: (p, m) => `Last year: no.${p}, ${m} minutes.`, mollOra: m => m ? `This year: ${m} minutes.` : 'This year, not a single minute.',
        inizioT: 'YOUR FIRST PLAY', inizioQ: (d, o) => `On ${d}, at ${o}.`, inizioNota: 'Your history starts here. Everything has to start somewhere.',
        dispT: 'WHERE YOU LISTEN', disp: { telefono: 'ON YOUR PHONE', computer: 'ON A COMPUTER', web: 'IN A BROWSER', cassa: 'ON A SPEAKER', tv: 'ON TV', console: 'ON A CONSOLE', auto: 'IN THE CAR', orologio: 'ON A WATCH', altro: 'ELSEWHERE' },
        generiT: 'YOUR GENRES', generiNota: 'From Apple’s catalogue, weighted by your minutes.',
        epocaT: 'YOUR MUSIC IS, ON AVERAGE', eta: n => n === 1 ? '1 YEAR OLD' : `${n} YEARS OLD`, decennio: d => `The decade you play the most: the ’${String(d).slice(2)}s.`,
        vecchio: (b, a, y) => `The oldest of your favourites: ${b} by ${a}, from ${y}.`, esplicito: q => q ? `${q}% of what you play carries the explicit tag.` : 'Not a single track with the explicit tag.',
        riepilogo: a => `YOUR ${a}`, artistiTop: 'TOP ARTISTS', braniTop: 'TOP TRACKS', artistiDiversi: 'DIFFERENT ARTISTS',
    },
};

/* ------------------------------------------------------------ testo */

function imposta(ctx, peso, px, larg = 'extra-condensed') {
    ctx.font = `${peso} ${px}px "Nero Sans", "Arial Narrow", sans-serif`;
    if ('fontStretch' in ctx) ctx.fontStretch = larg;
}
const usa = (ctx, b) => imposta(ctx, b.peso, b.px, b.larg);

/** Va a capo per parole e rimpicciolisce finché il testo entra in `maxRighe` righe larghe `maxW`. */
function blocco(ctx, testo, { peso = 800, px, min = px * 0.4, maxW, maxRighe = 1, larg }) {
    for (let p = px; ; p = Math.max(min, p - 4)) {
        imposta(ctx, peso, p, larg);
        const righe = [];
        let riga = '';
        for (const parola of String(testo).split(/\s+/)) {
            const prova = riga ? riga + ' ' + parola : parola;
            if (ctx.measureText(prova).width <= maxW || !riga) riga = prova; else { righe.push(riga); riga = parola; }
        }
        if (riga) righe.push(riga);
        const entra = righe.length <= maxRighe && righe.every(r => ctx.measureText(r).width <= maxW);
        if (entra || p === min) {
            const fuori = righe.slice(0, maxRighe);
            if (!entra) {
                let u = fuori[fuori.length - 1];
                if (righe.length > maxRighe) u += '…';
                while (u.length > 1 && ctx.measureText(u).width > maxW) u = u.slice(0, -2) + '…';
                fuori[fuori.length - 1] = u;
            }
            return { righe: fuori, px: p, peso, larg };
        }
    }
}

function cromo(ctx, testo, x, y, px, { colore = BIANCO, spost = 0.035 } = {}) {
    const o = px * spost;
    ctx.fillStyle = VIOLA; ctx.fillText(testo, x - o, y + o * 0.65);
    ctx.fillStyle = LIME; ctx.fillText(testo, x + o, y - o * 0.65);
    ctx.fillStyle = colore; ctx.fillText(testo, x, y);
}
function contorno(ctx, testo, x, y, px) {
    const o = px * 0.04;
    ctx.fillStyle = VIOLA; ctx.fillText(testo, x - o, y + o * 0.7);
    ctx.fillStyle = '#000'; ctx.fillText(testo, x, y);
    ctx.lineWidth = Math.max(2, px * 0.028); ctx.strokeStyle = LIME; ctx.lineJoin = 'round'; ctx.strokeText(testo, x, y);
}
function scritta(ctx, testo, x, y, { peso = 700, px = 44, colore = BIANCO, larg = 'normal', allinea = 'center', maxW = 940 } = {}) {
    const b = blocco(ctx, testo, { peso, px, min: px * 0.6, maxW, larg });
    usa(ctx, b); ctx.fillStyle = colore; ctx.textAlign = allinea;
    ctx.fillText(b.righe[0], x, y);
}
/** Un paragrafo centrato su più righe; restituisce la y dell'ultima. */
function paragrafo(ctx, testo, y, { px = 44, colore = GRIGIO, peso = 500, maxRighe = 3, passo = 1.3 } = {}) {
    const b = blocco(ctx, testo, { peso, px, min: px * 0.75, maxW: 900, maxRighe, larg: 'normal' });
    usa(ctx, b); ctx.fillStyle = colore; ctx.textAlign = 'center';
    b.righe.forEach((r, i) => ctx.fillText(r, 540, y + i * b.px * passo));
    return y + (b.righe.length - 1) * b.px * passo;
}
function occhiello(ctx, testo, y) {
    ctx.textAlign = 'center';
    const b = blocco(ctx, testo, { peso: 800, px: 64, maxW: 900, maxRighe: 1, larg: 'condensed' });
    usa(ctx, b); cromo(ctx, b.righe[0], 540, y, b.px, { spost: 0.03 });
}
/** Righe grandi centrate, dalla prima linea di base `y`; restituisce la y dell'ultima. */
function titolone(ctx, testo, y, { px = 240, min = 100, maxRighe = 2, stile = cromo, passo = 0.9, maxW = 960 } = {}) {
    const b = blocco(ctx, String(testo).toUpperCase(), { px, min, maxW, maxRighe });
    usa(ctx, b); ctx.textAlign = 'center';
    b.righe.forEach((r, i) => stile(ctx, r, 540, y + i * b.px * passo, b.px));
    return { y: y + (b.righe.length - 1) * b.px * passo, px: b.px };
}

/** Una copertina quadrata centrata in (cx, cy), con le due cornici sfasate viola e lime. `tonda` per gli artisti. */
function copertina(ctx, img, cx, cy, lato, { tonda = false, grigia = false } = {}) {
    const x = cx - lato / 2, y = cy - lato / 2, o = lato * 0.035;
    const forma = (dx, dy) => { ctx.beginPath(); if (tonda) ctx.arc(cx + dx, cy + dy, lato / 2, 0, Math.PI * 2); else ctx.rect(x + dx, y + dy, lato, lato); };
    ctx.save();
    ctx.shadowColor = VIOLA; ctx.shadowBlur = lato * 0.25;
    ctx.fillStyle = VIOLA; forma(-o, o); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = LIME; forma(o, -o); ctx.fill();
    forma(0, 0); ctx.clip();
    if (grigia) ctx.filter = 'grayscale(1) contrast(1.1)';
    ctx.drawImage(img, x, y, lato, lato);
    ctx.restore();
}

/** Un pezzo che entra: dissolvenza e un po' di salita. */
function entra(ctx, q, fn, dy = 60) {
    if (q <= 0) return;
    ctx.save();
    ctx.globalAlpha *= q;
    ctx.translate(0, (1 - q) * dy);
    fn();
    ctx.restore();
}

/* ------------------------------------------------------------ le schede */

/** Le schede di un anno. `s` è il risultato di calcola, `nome` quello del profilo (o null).
    `extra` (facoltativo) arriva da wrapped-copertine.js: { img(chiave) → immagine o null, riassunto, galleria }. */
export function schede(s, nome, lingua = 'it', extra = null) {
    const T = TESTI[lingua] || TESTI.it;
    const numero = n => new Intl.NumberFormat(T.locale, { useGrouping: 'always' }).format(n);
    const data = loc => {
        const d = new Date(typeof loc === 'number' ? loc : loc + 'T12:00:00Z').toLocaleDateString(T.locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
        return lingua === 'it' ? d.replace(/^1 /, '1º ') : d;
    };
    const ora = loc => { const d = new Date(loc); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
    const dataAnno = loc => new Date(loc).toLocaleDateString(T.locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, lingua === 'it' ? '1º ' : '1 ');
    const img = (brano, artista) => (extra && extra.img ? extra.img(brano + '\u0000' + artista) : null);
    const imgArtista = n => { for (const c of s.campione || []) if (c.artista === n) { const i = img(c.nome, c.artista); if (i) return i; } return null; };
    const R = extra && extra.riassunto;
    const anno = String(s.anno);
    const L = [];
    const scheda = (nome, v, testo, disegna) => L.push({ nome, v, testo, disegna });

    scheda('copertina', { scena: extra && extra.galleria ? 'galleria' : 'tunnel' }, `${nome || T.tuo} ${anno} ${T.wrapped}`, (ctx, A) => {
        const a = blocco(ctx, (nome || T.tuo).toUpperCase(), { px: 300, min: 120, maxW: 940, maxRighe: 2 });
        const passo = a.px * 0.9, totale = a.righe.length * passo + 2 * 290;
        const y0 = 960 - totale / 2 + a.px * 0.78;
        entra(ctx, A(0.1), () => { usa(ctx, a); ctx.textAlign = 'center'; a.righe.forEach((r, i) => cromo(ctx, r, 540, y0 + i * passo, a.px)); }, 120);
        const y = y0 + (a.righe.length - 1) * passo + 290 * 0.98;
        entra(ctx, A(0.35), () => { imposta(ctx, 800, 290); ctx.textAlign = 'center'; contorno(ctx, anno, 540, y, 290); }, 120);
        entra(ctx, A(0.6), () => { imposta(ctx, 800, 290); ctx.textAlign = 'center'; cromo(ctx, T.wrapped, 540, y + 290 * 0.92, 290); }, 120);
    });

    scheda('minuti', { freq: 32, seme: 2, buio: 0.36, centro: 0.05 }, `${T.hai} ${numero(s.minuti)} ${T.minuti}`, (ctx, A) => {
        entra(ctx, A(0.1), () => occhiello(ctx, T.hai, 600));
        const finale = blocco(ctx, numero(s.minuti), { px: 380, min: 160, maxW: 960 });
        const q = A(0.3, 1.4);
        entra(ctx, Math.min(1, q * 3), () => { usa(ctx, finale); ctx.textAlign = 'center'; cromo(ctx, numero(Math.round(s.minuti * q)), 540, 1040, finale.px); }, 0);
        entra(ctx, A(0.9), () => scritta(ctx, T.minuti, 540, 1190, { peso: 800, px: 120, colore: LIME, larg: 'extra-condensed' }));
        entra(ctx, A(1.2), () => paragrafo(ctx, T.media(numero(s.mediaGiorno), Math.round(s.minuti / 1440)), 1320));
    });

    scheda('primo', { freq: 22, seme: 8, buio: 0.42, tavolozza: 2 }, `${T.primoT}: ${s.primo.brano}, ${s.primo.artista}`, (ctx, A) => {
        const c = img(s.primo.brano, s.primo.artista), su = c ? -260 : 0, giu = c ? 170 : 0;
        entra(ctx, A(0.1), () => occhiello(ctx, T.primoT, 560 + su));
        if (c) entra(ctx, A(0.25), () => copertina(ctx, c, 540, 560, 380), 80);
        entra(ctx, A(0.35), () => scritta(ctx, T.primoQ(data(s.primo.quando), ora(s.primo.quando)).toUpperCase(), 540, c ? 860 : 720, { peso: 800, px: 96, colore: LIME, larg: 'extra-condensed' }));
        let fine = 1000 + giu;
        entra(ctx, A(0.6), () => { fine = titolone(ctx, s.primo.brano, 960 + giu, { px: c ? 180 : 220, min: 90 }).y; }, 80);
        entra(ctx, A(0.9), () => scritta(ctx, s.primo.artista, 540, fine + 120, { peso: 700, px: 64, larg: 'semi-condensed' }));
        entra(ctx, A(1.3), () => paragrafo(ctx, T.primoNota, fine + 240));
    });

    scheda('artisti', { freq: 26, seme: 9, buio: 0.6 }, `${T.artistiT}: ${s.topArtisti.map((a, i) => `${i + 1}. ${a.nome}`).join(', ')}`, (ctx, A) => {
        entra(ctx, A(0.1), () => occhiello(ctx, T.artistiT, 430));
        s.topArtisti.forEach((a, i) => entra(ctx, A(0.3 + i * 0.18), () => {
            const y = 650 + i * 235, c = imgArtista(a.nome), x = c ? 420 : 290;
            ctx.textAlign = 'center'; imposta(ctx, 800, c ? 130 : i ? 150 : 190); contorno(ctx, String(i + 1), c ? 120 : 170, y + 28, c ? 130 : i ? 150 : 190);
            if (c) copertina(ctx, c, 300, y - 18, 170, { tonda: true });
            ctx.textAlign = 'left';
            const t = blocco(ctx, a.nome.toUpperCase(), { px: i ? 100 : 130, min: 50, maxW: 960 - x });
            usa(ctx, t); cromo(ctx, t.righe[0], x, y, t.px, { spost: 0.025 });
            scritta(ctx, T.min(numero(a.minuti)), x, y + 56, { peso: 600, px: 38, colore: GRIGIO, allinea: 'left', maxW: 960 - x });
        }, 40));
    });

    const top = s.topArtisti[0];
    scheda('artista', { scena: 'vinile', freq: 24, seme: 3, buio: 0.25, vinileY: -0.24, etichetta: imgArtista(top.nome) }, `${T.artista}: ${top.nome}`, (ctx, A) => {
        entra(ctx, A(0.1), () => occhiello(ctx, T.artista, 330));
        let y = 600;
        entra(ctx, A(0.35), () => { y = titolone(ctx, top.nome, 560, { px: 240, min: 100 }).y; }, 100);
        entra(ctx, A(0.7), () => scritta(ctx, T.quota(s.quotaPrimo), 540, y + 130, { peso: 800, px: 84, colore: LIME, larg: 'extra-condensed' }));
        entra(ctx, A(0.9), () => scritta(ctx, T.statArtista(numero(top.minuti), numero(top.ascolti)), 540, y + 215, { peso: 700, px: 46, larg: 'condensed' }));
        entra(ctx, A(1.2), () => {
            const z = paragrafo(ctx, T.giornoArtista(data(s.giornoPrimo.data), numero(s.giornoPrimo.minuti)), y + 300, { maxRighe: 2 });
            if (s.branoDelPrimo) paragrafo(ctx, T.suo(s.branoDelPrimo), z + 60, { maxRighe: 2 });
        });
    });

    scheda('brani', { freq: 36, seme: 4, buio: 0.62 }, `${T.brani}: ${s.topBrani.map((b, i) => `${i + 1}. ${b.nome} (${b.artista})`).join(', ')}`, (ctx, A) => {
        entra(ctx, A(0.1), () => occhiello(ctx, T.brani, 430));
        s.topBrani.forEach((b, i) => entra(ctx, A(0.3 + i * 0.18), () => {
            const y = 640 + i * 235, c = img(b.nome, b.artista), x = c ? 420 : 290;
            ctx.textAlign = 'center'; imposta(ctx, 800, c ? 130 : 170); contorno(ctx, String(i + 1), c ? 120 : 180, y + 30, c ? 130 : 170);
            if (c) copertina(ctx, c, 300, y - 10, 170);
            ctx.textAlign = 'left';
            const t = blocco(ctx, b.nome.toUpperCase(), { px: 92, min: 50, maxW: 960 - x });
            usa(ctx, t); cromo(ctx, t.righe[0], x, y - 10, t.px, { spost: 0.025 });
            scritta(ctx, `${b.artista} · ${T.ascolti(numero(b.ascolti))}`, x, y + 50, { peso: 500, px: 40, colore: GRIGIO, allinea: 'left', maxW: 960 - x });
        }, 40));
    });

    if (R && R.generi.length >= 2) {
        const [g0] = R.generi;
        scheda('generi', { freq: 26, seme: 18, buio: 0.6, tavolozza: 1 }, `${T.generiT}: ${R.generi.map(g => `${g.nome} ${g.quota}%`).join(', ')}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.generiT, 420));
            entra(ctx, A(0.3), () => titolone(ctx, g0.nome, 640, { px: 230, min: 90, maxRighe: 2 }), 100);
            const max = R.generi[0].quota;
            R.generi.forEach((g, i) => {
                const q = A(0.7 + i * 0.15, 0.6);
                if (q <= 0) return;
                const y = 900 + i * 150, w = Math.max(20, g.quota / max * 560) * q;
                ctx.save(); ctx.globalAlpha = q;
                scritta(ctx, g.nome.toUpperCase(), 120, y, { peso: 800, px: 54, allinea: 'left', larg: 'extra-condensed', maxW: 840, colore: i ? BIANCO : LIME });
                ctx.shadowColor = i ? VIOLA : LIME; ctx.shadowBlur = 24; ctx.fillStyle = i ? VIOLA : LIME;
                ctx.fillRect(120, y + 24, w, 30); ctx.shadowBlur = 0;
                scritta(ctx, `${Math.round(g.quota * q)}%`, 120 + w + 20, y + 52, { peso: 800, px: 44, allinea: 'left', larg: 'condensed', maxW: 200 });
                ctx.restore();
            });
            entra(ctx, A(1.5), () => paragrafo(ctx, T.generiNota, 1760, { px: 36 }));
        });
    }

    if (R && R.eta !== null) {
        const v = R.vecchio, cv = v && img(v.brano, v.artista);
        scheda('epoca', { freq: 22, seme: 19, buio: 0.45, tavolozza: 2, centro: 0.1 }, `${T.epocaT} ${T.eta(R.eta)}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.epocaT, 360));
            const q = A(0.3, 1.2);
            entra(ctx, Math.min(1, q * 3), () => { imposta(ctx, 800, 400); ctx.textAlign = 'center'; contorno(ctx, String(Math.round(R.eta * q)), 540, 760, 400); }, 0);
            entra(ctx, A(0.8), () => scritta(ctx, T.eta(R.eta).replace(/^\d+\s*/, ''), 540, 890, { peso: 800, px: 110, colore: LIME, larg: 'extra-condensed' }));
            let y = 1010;
            if (R.decennio) entra(ctx, A(1.0), () => paragrafo(ctx, T.decennio(R.decennio), y, { colore: BIANCO, maxRighe: 2 }));
            if (v) entra(ctx, A(1.25), () => {
                if (cv) copertina(ctx, cv, 540, 1290, 240);
                paragrafo(ctx, T.vecchio(v.brano, v.artista, v.anno), cv ? 1490 : 1140, { maxRighe: 3 });
            });
            if (R.esplicito !== null) entra(ctx, A(1.5), () => paragrafo(ctx, T.esplicito(R.esplicito), cv ? 1700 : 1340, { maxRighe: 2, colore: LIME, peso: 700 }));
        });
    }

    if (s.ossessione) {
        const o = s.ossessione;
        scheda('ossessione', { freq: 44, seme: 11, buio: 0.4, tavolozza: 1, amp: 0.2 }, `${T.ossT}: ${o.brano}, ${T.ossN(o.volte)}`, (ctx, A) => {
            const c = img(o.brano, o.artista);
            entra(ctx, A(0.1), () => occhiello(ctx, T.ossT, c ? 300 : 520));
            if (c) entra(ctx, A(0.25), () => copertina(ctx, c, 540, 560, 400), 80);
            let y = c ? 1000 : 800;
            entra(ctx, A(0.4), () => { y = titolone(ctx, o.brano, c ? 960 : 760, { px: c ? 180 : 220, min: 90 }).y; }, 100);
            entra(ctx, A(0.75), () => scritta(ctx, o.artista, 540, y + 110, { peso: 700, px: 60, larg: 'semi-condensed' }));
            entra(ctx, A(1.0), () => scritta(ctx, T.ossN(o.volte), 540, y + 240, { peso: 800, px: 96, colore: LIME, larg: 'extra-condensed' }));
            entra(ctx, A(1.3), () => paragrafo(ctx, `${T.ossQ(data(o.dal), data(o.al))} ${T.ossDopo(o.dopo)}`, y + 350, { colore: BIANCO }));
        });
    }

    if (s.loop) {
        const l = s.loop;
        scheda('loop', { scena: 'tunnel' }, `${T.loopT}: ${l.brano}, ${l.volte} ${T.loopN}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.loopT, 520));
            const q = A(0.3, 1);
            entra(ctx, Math.min(1, q * 3), () => { imposta(ctx, 800, 520); ctx.textAlign = 'center'; contorno(ctx, String(Math.max(1, Math.round(l.volte * q))), 540, 1000, 520); }, 0);
            entra(ctx, A(0.8), () => scritta(ctx, T.loopN, 540, 1120, { peso: 800, px: 100, colore: LIME, larg: 'extra-condensed' }));
            entra(ctx, A(1.0), () => scritta(ctx, l.brano.toUpperCase(), 540, 1260, { peso: 800, px: 90, larg: 'extra-condensed' }));
            entra(ctx, A(1.15), () => scritta(ctx, l.artista, 540, 1330, { peso: 600, px: 46, colore: GRIGIO, larg: 'semi-condensed' }));
            entra(ctx, A(1.4), () => paragrafo(ctx, T.loopQ(data(l.quando), ora(l.quando)), 1440, { colore: BIANCO }));
        });
    }

    if (s.sessione && s.sessione.minuti >= 60) {
        const m = s.sessione;
        scheda('maratona', { freq: 20, seme: 12, buio: 0.38, centro: 0.06 }, `${T.maraT}: ${T.durata(Math.floor(m.minuti / 60), m.minuti % 60)}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.maraT, 600));
            const h = Math.floor(m.minuti / 60), mm = m.minuti % 60;
            entra(ctx, A(0.35), () => { imposta(ctx, 800, 300); ctx.textAlign = 'center'; cromo(ctx, `${h}:${String(mm).padStart(2, '0')}`, 540, 940, 300); }, 120);
            entra(ctx, A(0.7), () => scritta(ctx, T.durata(h, mm), 540, 1070, { peso: 800, px: 96, colore: LIME, larg: 'extra-condensed' }));
            entra(ctx, A(1.0), () => paragrafo(ctx, T.maraQ(data(m.inizio), ora(m.inizio), ora(m.fine)), 1200, { colore: BIANCO }));
            entra(ctx, A(1.25), () => paragrafo(ctx, T.maraN(numero(m.brani)), 1270));
        });
    }

    scheda('orario', { freq: 28, seme: 5, buio: 0.5, centro: 0.15 }, `${T.orario}: ${String(s.oraTop).padStart(2, '0')}:00, ${T.fasce[s.fascia]}`, (ctx, A) => {
        entra(ctx, A(0.1), () => occhiello(ctx, T.orario, 520));
        entra(ctx, A(0.3), () => { ctx.textAlign = 'center'; imposta(ctx, 800, 320); cromo(ctx, `${String(s.oraTop).padStart(2, '0')}:00`, 540, 840, 320); }, 100);
        entra(ctx, A(0.6), () => scritta(ctx, T.fasce[s.fascia], 540, 960, { peso: 800, px: 96, colore: LIME, larg: 'extra-condensed' }));
        const x0 = 130, larg = 820, base = 1420, alto = 300, max = Math.max(1, ...s.ore), passo = larg / 24;
        s.ore.forEach((m, i) => {
            const q = A(0.7 + i * 0.03, 0.4);
            if (q <= 0) return;
            const hh = Math.max(6, m / max * alto) * q;
            ctx.shadowColor = i === s.oraTop ? LIME : VIOLA; ctx.shadowBlur = 24;
            ctx.fillStyle = i === s.oraTop ? LIME : PERVINCA; ctx.globalAlpha = i === s.oraTop ? 1 : 0.7;
            ctx.fillRect(x0 + i * passo + 4, base - hh, passo - 8, hh);
        });
        ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        [0, 6, 12, 18, 24].forEach(o => scritta(ctx, String(o), x0 + o * passo, base + 50, { peso: 600, px: 32, colore: GRIGIO }));
        entra(ctx, A(1.5), () => paragrafo(ctx, T.carico(data(s.giornoTop.data), numero(s.giornoTop.minuti)), 1580));
    });

    if (s.notte) {
        const n = s.notte;
        scheda('notte', { freq: 18, seme: 13, buio: 0.45, tavolozza: 2, centro: -0.05 }, `${T.notteT}: ${n.brano}, ${n.artista}`, (ctx, A) => {
            const c = img(n.brano, n.artista);
            entra(ctx, A(0.1), () => occhiello(ctx, T.notteT, c ? 300 : 520));
            if (c) entra(ctx, A(0.2), () => copertina(ctx, c, 540, 540, 340), 80);
            entra(ctx, A(0.3), () => { imposta(ctx, 800, c ? 150 : 200); ctx.textAlign = 'center'; contorno(ctx, '03:00', 540, c ? 860 : 740, c ? 150 : 200); });
            let y = c ? 1080 : 1000;
            entra(ctx, A(0.6), () => { y = titolone(ctx, n.brano, c ? 1050 : 980, { px: c ? 170 : 200, min: 90 }).y; }, 100);
            entra(ctx, A(0.9), () => scritta(ctx, n.artista, 540, y + 110, { peso: 700, px: 60, larg: 'semi-condensed' }));
            entra(ctx, A(1.2), () => { const z = paragrafo(ctx, T.notteN(numero(n.volte)), y + 230, { colore: BIANCO }); paragrafo(ctx, T.notteQ(s.quotaNotte), z + 70); });
        });
    }

    const giorno = s.giornoSettimana;
    scheda('settimana', { freq: 30, seme: 14, buio: 0.55, centro: 0.1 }, `${T.settT}: ${T.giorni[giorno]}`, (ctx, A) => {
        entra(ctx, A(0.1), () => occhiello(ctx, T.settT, 520));
        entra(ctx, A(0.35), () => titolone(ctx, T.giorni[giorno], 820, { px: 260, maxRighe: 1 }), 100);
        const max = Math.max(1, ...s.settimana), x0 = 160, passo = 760 / 7, base = 1400;
        s.settimana.forEach((m, i) => {
            const q = A(0.7 + i * 0.08, 0.5);
            if (q <= 0) return;
            const hh = Math.max(8, m / max * 380) * q;
            ctx.shadowColor = i === giorno ? LIME : VIOLA; ctx.shadowBlur = 30;
            ctx.fillStyle = i === giorno ? LIME : PERVINCA; ctx.globalAlpha = i === giorno ? 1 : 0.65;
            ctx.fillRect(x0 + i * passo + 14, base - hh, passo - 28, hh);
            ctx.shadowBlur = 0; ctx.globalAlpha = 1;
            scritta(ctx, T.giorniBrevi[i], x0 + i * passo + passo / 2, base + 60, { peso: 800, px: 44, colore: i === giorno ? LIME : GRIGIO, larg: 'condensed' });
        });
        entra(ctx, A(1.4), () => paragrafo(ctx, T.settNota, 1590));
    });

    const mesi = s.mesi.map((m, i) => m && { ...m, i }).filter(Boolean);
    if (mesi.length >= 3) {
        scheda('mesi', { freq: 24, seme: 15, buio: 0.95 }, `${T.mesiT}: ${mesi.map(m => `${T.mesi[m.i]} ${m.artista}`).join(', ')}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.mesiT, 260));
            const max = Math.max(...mesi.map(m => m.minuti));
            s.mesi.forEach((m, i) => entra(ctx, A(0.25 + i * 0.07, 0.4), () => {
                const y = 380 + i * 105;
                scritta(ctx, T.mesi[i], 110, y, { peso: 800, px: 48, colore: m && i === s.meseTop.mese ? LIME : GRIGIO, allinea: 'left', larg: 'condensed' });
                if (!m) return;
                const w = 30 + m.minuti / max * 260;
                ctx.shadowColor = VIOLA; ctx.shadowBlur = 18;
                ctx.fillStyle = i === s.meseTop.mese ? LIME : VIOLA;
                ctx.fillRect(240, y - 34, w, 36);
                ctx.shadowBlur = 0;
                scritta(ctx, m.artista.toUpperCase(), 240 + w + 26, y, { peso: 800, px: 52, allinea: 'left', larg: 'extra-condensed', maxW: 940 - (240 + w + 26) + 60 });
            }, 20));
            entra(ctx, A(1.3), () => paragrafo(ctx, T.fedele(s.fedele.nome, s.fedele.mesi, s.fedele.su), 1700, { colore: BIANCO, maxRighe: 2 }));
        });
    }

    if (s.estate) {
        const e = s.estate, c = img(e.brano, e.artista);
        scheda('estate', { freq: 30, seme: 20, buio: 0.4, tavolozza: 2, amp: 0.18 }, `${T.estateT}: ${e.brano}, ${e.artista}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.estateT, c ? 300 : 560));
            if (c) entra(ctx, A(0.25), () => copertina(ctx, c, 540, 560, 400), 80);
            let y = c ? 1000 : 860;
            entra(ctx, A(0.4), () => { y = titolone(ctx, e.brano, c ? 960 : 820, { px: c ? 180 : 230, min: 90 }).y; }, 100);
            entra(ctx, A(0.75), () => scritta(ctx, e.artista, 540, y + 110, { peso: 700, px: 60, larg: 'semi-condensed' }));
            entra(ctx, A(1.05), () => paragrafo(ctx, T.estateN(numero(e.volte)), y + 230, { colore: LIME, peso: 700, px: 52 }));
        });
    }

    if (s.saltata) {
        const k = s.saltata;
        scheda('saltata', { freq: 40, seme: 16, buio: 0.42, tavolozza: 1 }, `${T.saltT}: ${k.brano}, ${T.saltN(k.volte)}`, (ctx, A) => {
            const c = img(k.brano, k.artista);
            entra(ctx, A(0.1), () => occhiello(ctx, T.saltT, c ? 300 : 520));
            if (c) entra(ctx, A(0.25), () => copertina(ctx, c, 540, 560, 400, { grigia: true }), 80);
            let y = c ? 1000 : 800;
            entra(ctx, A(0.35), () => { y = titolone(ctx, k.brano, c ? 960 : 780, { px: c ? 180 : 220, min: 90 }).y; }, 100);
            entra(ctx, A(0.7), () => scritta(ctx, k.artista, 540, y + 110, { peso: 700, px: 60, larg: 'semi-condensed' }));
            entra(ctx, A(0.95), () => scritta(ctx, T.saltN(numero(k.volte)), 540, y + 250, { peso: 800, px: 110, colore: LIME, larg: 'extra-condensed' }));
            entra(ctx, A(1.3), () => paragrafo(ctx, T.saltNota(k.intere), y + 360, { colore: BIANCO }));
        });
    }

    if (s.scoperta) {
        const d = s.scoperta;
        scheda('scoperta', { scena: 'tunnel' }, `${T.scopT}: ${d.nome}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.scopT, 560));
            let y = 900;
            entra(ctx, A(0.4), () => { y = titolone(ctx, d.nome, 900, { px: 260, min: 100 }).y; }, 120);
            entra(ctx, A(0.9), () => { const z = paragrafo(ctx, T.scopQ(data(d.dal)), y + 150, { colore: BIANCO }); paragrafo(ctx, T.scopM(numero(d.minuti)), z + 70); });
        });
    }

    if (s.segreti) {
        const g = s.segreti, righe = [];
        if (g.privati) righe.push([numero(g.privati), T.privati]);
        if (g.paesi.length) righe.push([numero(g.paesi.length), `${T.paesi(g.paesi.length)} · ${g.paesi.slice(0, 6).join(' ')}`]);
        if (g.shuffle !== null) righe.push([`${g.shuffle}%`, T.shuffle]);
        if (g.offline) righe.push([numero(g.offline), T.offline]);
        if (righe.length >= 2) scheda('segreti', { freq: 34, seme: 17, buio: 0.75, tavolozza: 2 }, `${T.segrT}: ${righe.map(r => r.join(' ')).join(', ')}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.segrT, 400));
            righe.slice(0, 4).forEach(([valore, etichetta], i) => entra(ctx, A(0.35 + i * 0.25), () => {
                const y = 660 + i * 270;
                imposta(ctx, 800, 190); ctx.textAlign = 'center'; cromo(ctx, valore, 540, y, 190);
                scritta(ctx, etichetta, 540, y + 70, { peso: 700, px: 40, colore: LIME, larg: 'semi-condensed', maxW: 900 });
            }, 50));
            entra(ctx, A(1.5), () => paragrafo(ctx, T.segrNota, 1720));
        });
    }

    if (s.mollato) {
        const m = s.mollato, c = imgArtista(m.nome);
        scheda('mollato', { freq: 16, seme: 21, buio: 0.5, tavolozza: 1, centro: -0.05 }, `${T.mollT}: ${m.nome.replace(/\.+$/, '')}. ${T.mollQ(m.posto, numero(m.prima))} ${T.mollOra(m.ora && numero(m.ora))}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.mollT, c ? 330 : 560));
            if (c) entra(ctx, A(0.25), () => { ctx.globalAlpha *= 0.85; copertina(ctx, c, 540, 590, 360, { tonda: true, grigia: true }); }, 80);
            let y = c ? 1000 : 860;
            entra(ctx, A(0.4), () => { y = titolone(ctx, m.nome, c ? 960 : 820, { px: c ? 190 : 240, min: 90 }).y; }, 100);
            entra(ctx, A(0.8), () => paragrafo(ctx, T.mollQ(m.posto, numero(m.prima)), y + 140, { colore: BIANCO, px: 50 }));
            entra(ctx, A(1.2), () => paragrafo(ctx, T.mollOra(m.ora && numero(m.ora)), y + 220, { colore: LIME, px: 50, peso: 700 }));
        });
    }

    if (s.dispositivi && s.dispositivi.length) {
        const D = s.dispositivi.slice(0, 4), [d0] = D;
        scheda('dispositivi', { freq: 38, seme: 22, buio: 0.55 }, `${T.dispT}: ${D.map(d => `${d.quota}% ${T.disp[d.nome]}`).join(', ')}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.dispT, 460));
            const q = A(0.3, 1.1);
            entra(ctx, Math.min(1, q * 3), () => { imposta(ctx, 800, 360); ctx.textAlign = 'center'; cromo(ctx, `${Math.round(d0.quota * q)}%`, 540, 820, 360); }, 0);
            entra(ctx, A(0.8), () => scritta(ctx, T.disp[d0.nome], 540, 950, { peso: 800, px: 110, colore: LIME, larg: 'extra-condensed' }));
            D.slice(1).forEach((d, i) => entra(ctx, A(1.1 + i * 0.15), () => {
                const y = 1150 + i * 150;
                scritta(ctx, `${d.quota}%`, 330, y, { peso: 800, px: 96, allinea: 'right', larg: 'extra-condensed', maxW: 260 });
                scritta(ctx, T.disp[d.nome], 370, y, { peso: 800, px: 56, allinea: 'left', larg: 'condensed', maxW: 600, colore: PERVINCA });
            }));
        });
    }

    if (s.inizio && s.anno - new Date(s.inizio.quando).getUTCFullYear() >= 1) {
        const p = s.inizio, c = img(p.brano, p.artista);
        scheda('inizio', { scena: 'tunnel' }, `${T.inizioT}: ${p.brano}, ${p.artista}. ${T.inizioQ(dataAnno(p.quando), ora(p.quando))}`, (ctx, A) => {
            entra(ctx, A(0.1), () => occhiello(ctx, T.inizioT, 420));
            entra(ctx, A(0.3), () => { const y = new Date(p.quando).getUTCFullYear(); imposta(ctx, 800, 340); ctx.textAlign = 'center'; contorno(ctx, String(y), 540, 760, 340); }, 100);
            let y = 1060;
            entra(ctx, A(0.6), () => { y = titolone(ctx, p.brano, 1040, { px: 190, min: 90 }).y; }, 100);
            entra(ctx, A(0.9), () => scritta(ctx, p.artista, 540, y + 110, { peso: 700, px: 60, larg: 'semi-condensed' }));
            entra(ctx, A(1.2), () => { const z = paragrafo(ctx, T.inizioQ(dataAnno(p.quando), ora(p.quando)), y + 230, { colore: BIANCO }); paragrafo(ctx, T.inizioNota, z + 70); });
        });
    }

    const numeri = [];
    if (s.topAlbum) numeri.push([s.topAlbum.nome.toUpperCase(), T.album(s.topAlbum.artista), true]);
    if (s.saltati !== null) numeri.push([`${s.saltati}%`, T.saltati]);
    if (s.nuovi !== null) numeri.push([numero(s.nuovi), T.nuovi]);
    numeri.push([numero(s.serie), T.serie], [numero(s.giorniAttivi), T.attivi], [numero(s.braniDiversi), T.diversi]);
    const quattro = numeri.slice(0, 4);
    scheda('numeri', { freq: 34, seme: 6, buio: 0.7 }, `${T.altri}: ${quattro.map(r => `${r[0]} ${r[1]}`).join(', ')}`, (ctx, A) => {
        entra(ctx, A(0.1), () => occhiello(ctx, T.altri, 420));
        quattro.forEach(([valore, etichetta, lungo], i) => entra(ctx, A(0.35 + i * 0.22), () => {
            const y = 690 + i * 290;
            const b = blocco(ctx, valore, { px: lungo ? 120 : 190, min: 60, maxW: 920 });
            usa(ctx, b); ctx.textAlign = 'center'; cromo(ctx, b.righe[0], 540, y, b.px);
            scritta(ctx, etichetta, 540, y + 70, { peso: 700, px: 40, colore: LIME, larg: 'semi-condensed', maxW: 900 });
        }, 50));
    });

    const [persona, frase] = T.persone[s.personalita];
    scheda('personalita', { scena: 'tunnel' }, `${T.persT}: ${persona}. ${frase}`, (ctx, A) => {
        entra(ctx, A(0.1), () => occhiello(ctx, T.persT, 560));
        let y = 900;
        entra(ctx, A(0.45), () => { y = titolone(ctx, persona, 860, { px: 250, min: 110 }).y; }, 140);
        entra(ctx, A(0.9), () => { const z = paragrafo(ctx, frase, y + 160, { colore: BIANCO, px: 52 }); paragrafo(ctx, T.prove[s.personalita](s), z + 90, { colore: LIME, peso: 700 }); });
    });

    scheda('riepilogo', { freq: 22, seme: 7, buio: 0.62, centro: -0.1 }, `${T.riepilogo(anno)}: ${numero(s.minuti)} ${T.minuti}`, (ctx, A) => {
        const strisce = s.topBrani.map(b => img(b.nome, b.artista)).filter(Boolean).slice(0, 5);
        strisce.forEach((c, i) => entra(ctx, A(0.05 + i * 0.08), () => copertina(ctx, c, 540 + (i - (strisce.length - 1) / 2) * 175, 150, 140), 40));
        entra(ctx, A(0.1), () => { ctx.textAlign = 'center'; imposta(ctx, 800, 170); cromo(ctx, T.riepilogo(anno), 540, 400, 170); });
        const colonna = (x, titolo, voci, d) => entra(ctx, A(d), () => {
            scritta(ctx, titolo, x, 560, { peso: 800, px: 52, colore: LIME, larg: 'condensed', allinea: 'left', maxW: 420 });
            voci.forEach((v, i) => scritta(ctx, `${i + 1} ${v}`, x, 650 + i * 82, { peso: 700, px: 52, larg: 'condensed', allinea: 'left', maxW: 420 }));
        });
        colonna(110, T.artistiTop, s.topArtisti.map(a => a.nome), 0.35);
        colonna(570, T.braniTop, s.topBrani.map(b => b.nome), 0.55);
        entra(ctx, A(0.8), () => {
            scritta(ctx, T.minuti, 110, 1180, { peso: 800, px: 44, colore: LIME, larg: 'condensed', allinea: 'left', maxW: 420 });
            scritta(ctx, T.artistiDiversi, 570, 1180, { peso: 800, px: 44, colore: LIME, larg: 'condensed', allinea: 'left', maxW: 420 });
            ctx.textAlign = 'left'; imposta(ctx, 800, 150); cromo(ctx, numero(s.minuti), 110, 1330, 150); cromo(ctx, numero(s.artistiDiversi), 570, 1330, 150);
        });
        entra(ctx, A(1.1), () => {
            const [p] = T.persone[s.personalita];
            scritta(ctx, T.persT, 110, 1480, { peso: 800, px: 44, colore: LIME, larg: 'condensed', allinea: 'left', maxW: 860 });
            ctx.textAlign = 'left'; const b = blocco(ctx, p, { px: 130, min: 70, maxW: 860 }); usa(ctx, b); cromo(ctx, b.righe[0], 110, 1620, b.px);
        });
    });

    return L;
}

/** Sfondo + velo + scheda + firma, su un canvas 2D w×h. `p` sono i secondi dall'entrata (Infinity = tutto fermo e finito). */
export function componi(ctx, w, h, scheda, sfondo, p = Infinity, ripiego) {
    ctx.save();
    if (sfondo) ctx.drawImage(sfondo, 0, 0, w, h); else ripiego(ctx, w, h, scheda.v);
    ctx.scale(w / LATO[0], h / LATO[1]);
    // il tunnel è luminoso fin dentro il centro: lì il velo serve più scuro e più largo
    const tunnel = scheda.v.scena === 'tunnel' || scheda.v.scena === 'galleria';
    const velo = ctx.createRadialGradient(540, 960, 100, 540, 960, tunnel ? 1100 : 900);
    velo.addColorStop(0, tunnel ? 'rgba(0,0,0,.8)' : 'rgba(0,0,0,.55)'); velo.addColorStop(tunnel ? 0.55 : 0, tunnel ? 'rgba(0,0,0,.6)' : 'rgba(0,0,0,.55)'); velo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = velo; ctx.fillRect(0, 0, LATO[0], LATO[1]);
    ctx.textBaseline = 'alphabetic';
    const facile = x => 1 - Math.pow(1 - x, 3);
    const A = (ritardo, durata = 0.55) => facile(Math.min(1, Math.max(0, (p - ritardo) / durata)));
    scheda.disegna(ctx, A);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    scritta(ctx, 'OAKVX.GITHUB.IO/MAGAZZINO/WRAPPED', 540, 1840, { peso: 700, px: 28, colore: '#8a89b0', larg: 'semi-condensed' });
    ctx.restore();
}
