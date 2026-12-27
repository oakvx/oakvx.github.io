/* Le frasi che cambiano mentre si usa la pagina. Quelle scritte nell'HTML le traduce build_static.py. */
export const PAROLE = {
    it: {
        ferma: 'Ferma le animazioni', riavvia: 'Riavvia le animazioni',
        arriva: 'Tieniti pronto, sta arrivando il laghetto.', copiata: 'Indirizzo copiato',
        yag: {
            spegni: 'Spegni modello B', riaccendi: 'Riaccendi modello B',
            va: 'Entrano tre protocolli, ne esce uno solo. I triangoli e i quadrati diventano cerchi: è tutta lì la fatica.',
            spento: 'Modello B non risponde: il circuito si apre e le sue richieste tornano subito indietro. Il modello A non se ne accorge.'
        },
        synk: {
            taglio: 'Taglio', colore: 'Colore', tuo: 'Tuo',
            chiuso: 'Il salone chiude alle 18:00. Nemmeno il database fa straordinari.',
            preso: 'ERROR: conflicting key value violates exclusion constraint. Dalle {ora} finisci addosso a: {chi}.',
            ok: 'INSERT 1. {ora} prenotata, in coda per Google Calendar.'
        },
        piko: {
            attesa: 'Piano pronto. Aspetto il tuo sì.', no: 'Va bene. Non ho toccato niente.', va: 'Apro Blocco note…', apre: 'Apro Blocco note…',
            scrive: 'Scrivo…', salva: 'Salvo…', fatto: 'Finestra confrontata: torna tutto.', frase: 'Fatto. Ma solo perché hai detto sì.',
            approva: 'Approva', rifallo: 'Rifallo', senza: 'Senza titolo'
        },
        brat: { pausa: 'Pausa', riproduci: 'Riproduci' }
    },
    en: {
        ferma: 'Stop the animations', riavvia: 'Restart the animations',
        arriva: 'Hold on, the pond is on its way.', copiata: 'Address copied',
        yag: {
            spegni: 'Turn off model B', riaccendi: 'Turn model B back on',
            va: 'Three protocols go in, one comes out. The triangles and squares turn into circles: that is the whole struggle.',
            spento: 'Model B is not answering: the circuit opens and its requests come straight back. Model A does not even notice.'
        },
        synk: {
            taglio: 'Cut', colore: 'Colour', tuo: 'Yours',
            chiuso: 'The salon closes at 18:00. Not even the database works overtime.',
            preso: 'ERROR: conflicting key value violates exclusion constraint. At {ora} you land on top of: {chi}.',
            ok: 'INSERT 1. {ora} booked, queued for Google Calendar.'
        },
        piko: {
            attesa: 'Plan ready. Waiting for your yes.', no: 'Fine. I touched nothing.', va: 'Opening Notepad…', apre: 'Opening Notepad…',
            scrive: 'Typing…', salva: 'Saving…', fatto: 'Window compared: it all adds up.', frase: 'Done. But only because you said yes.',
            approva: 'Approve', rifallo: 'Do it again', senza: 'Untitled'
        },
        brat: { pausa: 'Pause', riproduci: 'Play' }
    }
};

/** dice('synk.preso', { ora, chi }) → la frase nella lingua della pagina */
export function creaDice(lingua) {
    const tutte = PAROLE[lingua] || PAROLE.it;
    return (chiave, vuoti = {}) => {
        const frase = chiave.split('.').reduce((o, k) => o?.[k], tutte);
        if (typeof frase !== 'string') throw new Error(`manca la frase ${chiave}`);
        return frase.replace(/\{(\w+)\}/g, (_, k) => vuoti[k]);
    };
}
