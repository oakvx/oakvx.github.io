/* Le frasi che cambiano mentre si usa la pagina. Quelle scritte nell'HTML le traduce build_static.py. */
export const PAROLE = {
    it: {
        ferma: 'Ferma le animazioni', riavvia: 'Riavvia le animazioni',
        arriva: 'Tieniti pronto, sta arrivando il laghetto.', copiata: 'Indirizzo copiato',
        yag: {
            spegni: 'Spegni modello B', riaccendi: 'Riaccendi modello B',
            va: 'Entrano tre protocolli, ne esce uno solo. I triangoli e i quadrati diventano cerchi: è tutta lì la fatica.',
            spento: 'Modello B non risponde: il circuito si apre e le sue richieste tornano subito indietro. Il modello A non se ne accorge.',
            passa: 'Passa. Chiudi piano.', allarga: '413 Request too large. Entra solo se allarghi tu la porta.',
            troppo: '413 Request too large. Più di così la porta non si allarga, nemmeno se insisti.',
            ripesca: 'Ripesca la lettera', attimo: 'Un attimo', niente: 'Niente, manca davvero'
        },
        synk: {
            taglio: 'Taglio', colore: 'Colore', tuo: 'Tuo',
            chiuso: 'Il salone chiude alle 18:00. Nemmeno il database fa straordinari.',
            preso: 'ERROR: conflicting key value violates exclusion constraint. Dalle {ora} finisci addosso a: {chi}.',
            ok: 'INSERT 1. {ora} prenotata, in coda per Google Calendar.',
            stacca: 'Stacca Google', riattacca: 'Riattacca Google', libero: 'giovedì, 15:00: libero', muto: 'giovedì, 15:00: …',
            daccordo: 'Tutte e due dicono libero. Allora è libero.', solo: 'Google non risponde. Allora le 15:00 non sono libere, punto.'
        },
        piko: {
            attesa: 'Piano pronto. Aspetto il tuo sì.', no: 'Va bene. Non ho toccato niente.', va: 'Apro Blocco note…', apre: 'Apro Blocco note…',
            scrive: 'Scrivo…', salva: 'Salvo…', fatto: 'Finestra confrontata: torna tutto.', frase: 'Fatto. Ma solo perché hai detto sì.',
            approva: 'Approva', rifallo: 'Rifallo', senza: 'Senza titolo',
            consenti: 'Consenti tutto', fermatutto: 'Ferma tutto', sedici: 'Sedici cursori, zero domande.',
            aspetto: 'E non va avanti finché non rispondi. Provaci.', grazie: 'Grazie. Adesso sì che vado.', dico: 'Dico sì', ripensaci: 'Ripensaci',
            piano1: 'Magari bastasse.', piano2: 'Ci ho provato anch’io.', piano3: 'Il pulsante funziona benissimo. È il resto che manca.'
        },
        brat: { pausa: 'Pausa', riproduci: 'Riproduci',
            errori: 'Il primo messaggio è quello vero dell’app. Gli altri due dovrebbe averli.', nessuno: 'Nessun altro errore. Per ora.'
        },
        beautify: {
            taglio: 'Taglio', colore: 'Colore', piega: 'Piega', tuo: 'Tu', libero: 'libero', pieno: 'già pieno', corto: 'il servizio non ci sta',
            liberi: '{n} orari liberi per {durata} minuti.', uno: 'Un orario solo per {durata} minuti. Ci penserei poco.', nessuno: 'Nessun orario libero. O si assume, o si aspetta domani.',
            preso: 'Presa la corsia {corsia}, {ora}. Tocca di nuovo per liberarla.', nonsta: '{durata} minuti dalle {ora} non ci stanno: si chiude prima.',
            pieni: 'Alle {ora} sono già occupati tutti e {persone}.', solo: 'Alle {ora} l’unica persona che c’è ha già le mani occupate.'
        },
        spinotto: { spegni: 'Spegni la luce', accendi: 'Accendi la luce', torno: 'Torno subito', mai: 'Mai aperto' },
        middle: {
            v1: 'Non resta su. Sulla console vera l’osservatore non l’ho ancora provato.', v2: 'Non resta su. Ed è la candidata migliore a far saltare tutto.',
            v3: 'Non resta su. Il server, su questo, non si è mai espresso.', rifiutato: 'rifiutato'
        },
        vedo: { scuro: 'scuro', chiaro: 'chiaro' },
        memoria: { niente: 'Niente, per ora' },
        repo: { push: 'ultimo push {quando}' },
        chi: {
            bandiera: 'La bandierina si può cliccare. A tuo rischio.', gira: 'Il blocco «ferma tutto» non l’ho mai messo.', pausa: 'Pausa. Cinque minuti, non di più.',
            ricomincia: 'e ricomincia', giro: 'giro {n}', voce: 'Scegli un logo e ti dico a cosa mi serve.'
        },
        fuori: {
            fra: 'commit fra le {da} e le {a}', suona: 'Di {artista}. Sta suonando adesso: il disco gira a tempo e l’acqua gli va dietro.',
            ultimo: 'Di {artista}, l’ultima cosa che ho ascoltato: {quando}.', ultimoe: 'Di {artista}. È l’ultima cosa che ho ascoltato.'
        },
        social: {
            seguiti: 'seguiti', post: 'post', piace: 'mi piace', video: 'video', privato: 'profilo privato', attesa: 'in attesa del primo controllo',
            cambiato: 'ultimo cambiamento {quando}', mese: 'Un mese fa erano {n}. Il robot conta, non consola.'
        },
        fa: { adesso: 'adesso', minuto: '{n} minuto fa', minuti: '{n} minuti fa', ora: '{n} ora fa', ore: '{n} ore fa', giorno: '{n} giorno fa', giorni: '{n} giorni fa' },
        commit: { leggo: 'Leggo i commit pubblici da GitHub…', fatto: 'Totale pubblico aggiornato', errore: 'GitHub non risponde: il totale arriva appena torna.', aria: '{n} commit pubblici tra @oakvx e @oakvxish' }
    },
    en: {
        ferma: 'Stop the animations', riavvia: 'Restart the animations',
        arriva: 'Hold on, the pond is on its way.', copiata: 'Address copied',
        yag: {
            spegni: 'Turn off model B', riaccendi: 'Turn model B back on',
            va: 'Three protocols go in, one comes out. The triangles and squares turn into circles: that is the whole struggle.',
            spento: 'Model B is not answering: the circuit opens and its requests come straight back. Model A does not even notice.',
            passa: 'It fits. Close the door gently.', allarga: '413 Request too large. It fits only if you widen the door yourself.',
            troppo: '413 Request too large. The door gets no wider than this, not even if you insist.',
            ripesca: 'Fish the letter out', attimo: 'One moment', niente: 'No use, it really is missing'
        },
        synk: {
            taglio: 'Cut', colore: 'Colour', tuo: 'Yours',
            chiuso: 'The salon closes at 18:00. Not even the database works overtime.',
            preso: 'ERROR: conflicting key value violates exclusion constraint. At {ora} you land on top of: {chi}.',
            ok: 'INSERT 1. {ora} booked, queued for Google Calendar.',
            stacca: 'Unplug Google', riattacca: 'Plug Google back in', libero: 'Thursday, 15:00: free', muto: 'Thursday, 15:00: …',
            daccordo: 'Both of them say free. Then it’s free.', solo: 'Google is not answering. So 15:00 is not free, full stop.'
        },
        piko: {
            attesa: 'Plan ready. Waiting for your yes.', no: 'Fine. I touched nothing.', va: 'Opening Notepad…', apre: 'Opening Notepad…',
            scrive: 'Typing…', salva: 'Saving…', fatto: 'Window compared: it all adds up.', frase: 'Done. But only because you said yes.',
            approva: 'Approve', rifallo: 'Do it again', senza: 'Untitled',
            consenti: 'Allow everything', fermatutto: 'Stop everything', sedici: 'Sixteen cursors, zero questions.',
            aspetto: 'And it goes no further until you answer. Try it.', grazie: 'Thank you. Now I can go.', dico: 'I say yes', ripensaci: 'Think again',
            piano1: 'If only that were enough.', piano2: 'I tried that too.', piano3: 'The button works perfectly. It’s the rest that is missing.'
        },
        brat: { pausa: 'Pause', riproduci: 'Play',
            errori: 'The first message is the app’s real one, translated. It ought to have the other two.', nessuno: 'No more errors. For now.'
        },
        beautify: {
            taglio: 'Cut', colore: 'Colour', piega: 'Blow-dry', tuo: 'You', libero: 'free', pieno: 'already full', corto: 'the service does not fit',
            liberi: '{n} free times for {durata} minutes.', uno: 'Just one time left for {durata} minutes. I wouldn’t think too long.', nessuno: 'No free times. Either hire someone or wait for tomorrow.',
            preso: 'Lane {corsia} is yours at {ora}. Tap again to give it up.', nonsta: '{durata} minutes from {ora} don’t fit: closing time comes first.',
            pieni: 'At {ora} all {persone} of them are already busy.', solo: 'At {ora} the only person there already has their hands full.'
        },
        spinotto: { spegni: 'Turn the light off', accendi: 'Turn the light on', torno: 'Back in five', mai: 'Never opened' },
        middle: {
            v1: 'It won’t stay on. I haven’t tried the observer on the real console yet.', v2: 'It won’t stay on. It’s also the best candidate to sink the whole thing.',
            v3: 'It won’t stay on. The server has never commented on this.', rifiutato: 'refused'
        },
        vedo: { scuro: 'dark', chiaro: 'light' },
        memoria: { niente: 'Nothing, for now' },
        repo: { push: 'last push {quando}' },
        chi: {
            bandiera: 'You can click the green flag. At your own risk.', gira: 'I never added a “stop everything” block.', pausa: 'Break. Five minutes, no more.',
            ricomincia: 'and start again', giro: 'lap {n}', voce: 'Pick a logo and I’ll tell you what I use it for.'
        },
        fuori: {
            fra: 'commits between {da} and {a}', suona: 'By {artista}. Playing right now: the record keeps time and the water follows it.',
            ultimo: 'By {artista}, the last thing I listened to: {quando}.', ultimoe: 'By {artista}. It’s the last thing I listened to.'
        },
        social: {
            seguiti: 'following', post: 'posts', piace: 'likes', video: 'videos', privato: 'private profile', attesa: 'waiting for the first check',
            cambiato: 'last change {quando}', mese: 'A month ago there were {n}. The robot counts, it doesn’t console.'
        },
        fa: { adesso: 'just now', minuto: '{n} minute ago', minuti: '{n} minutes ago', ora: '{n} hour ago', ore: '{n} hours ago', giorno: '{n} day ago', giorni: '{n} days ago' },
        commit: { leggo: 'Reading public commits from GitHub…', fatto: 'Public total updated', errore: 'GitHub isn’t answering: the total will show up when it’s back.', aria: '{n} public commits across @oakvx and @oakvxish' }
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
