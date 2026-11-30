// Edge Function "scopa": la Scopa in due del Magazzino. È l'unica che vede le carte vere
// (tabella partite_segrete); a ogni giocatore restituisce solo la sua mano. Le regole sono le stesse del sito
// (regole.ts, generato da scripts/genera_scopa_server.py).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { scopa } from './regole.ts';

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const risposta = (dati: unknown, status = 200) => new Response(JSON.stringify(dati), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const errore = (msg: string, status = 400) => risposta({ errore: msg }, status);

const URL_SB = Deno.env.get('SUPABASE_URL')!;
const SERVIZIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const admin = createClient(URL_SB, SERVIZIO, { auth: { persistSession: false } });

const LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function nuovoCodice() {
    const b = crypto.getRandomValues(new Uint8Array(5));
    return Array.from(b, x => LETTERE[x % LETTERE.length]).join('');
}
const seme = () => crypto.getRandomValues(new Uint32Array(1))[0];

// la partita vista da un giocatore: lui è sempre il posto 0, dell'altro si vede solo quante carte ha
function vista(s: any, posto: number) {
    const altro = 1 - posto;
    const coperte = (n: number, p: string) => Array.from({ length: n }, (_, i) => ({ id: `${p}-${i}`, coperta: true }));
    const gira = <T>(a: T[]) => (posto === 0 ? a : [a[1], a[0]]);
    const u = s.ultimaMossa ? { ...s.ultimaMossa, chi: s.ultimaMossa.chi === posto ? 0 : 1 } : null;
    return {
        mazzo: coperte(s.mazzo.length, 'mazzo'),
        tavolo: s.tavolo,
        mani: [s.mani[posto], coperte(s.mani[altro].length, 'altro')],
        prese: gira(s.prese).map((p: unknown[]) => coperte(p.length, 'presa')),
        scope: gira(s.scope),
        turno: s.turno === posto ? 0 : 1,
        chiInizia: s.chiInizia === posto ? 0 : 1,
        ultimoAPrendere: s.ultimoAPrendere == null ? null : s.ultimoAPrendere === posto ? 0 : 1,
        fase: s.fase,
        punteggi: gira(s.punteggi),
        ultimaMossa: u,
        // alla fine di una smazzata si vedono le prese vere, per il conteggio
        conteggio: s.fase !== 'gioco' ? gira(scopa.conteggio(s)) : null
    };
}

async function leggi(codice: string) {
    const { data: st } = await admin.from('stanze').select('*').eq('codice', codice).maybeSingle();
    if (!st) return { st: null, partita: null };
    const { data: p } = await admin.from('partite_segrete').select('stato').eq('codice', codice).maybeSingle();
    return { st, partita: p ? p.stato : null };
}

// prima si prende il turno con la versione (chi arriva secondo perde), poi si scrivono le carte
async function salva(codice: string, s: any, versione: number) {
    const { data, error } = await admin.from('stanze').update({
        stato: s.fase === 'finita' ? 'finita' : 'in_corso', turno: s.turno, punteggi: s.punteggi,
        versione: versione + 1, aggiornata_il: new Date().toISOString()
    }).eq('codice', codice).eq('versione', versione).select('codice');
    if (error || !data || !data.length) return false;
    await admin.from('partite_segrete').upsert({ codice, stato: s });
    return true;
}

async function nomi(ids: (string | null)[]) {
    const { data } = await admin.from('profili').select('id, nome, avatar').in('id', ids.filter(Boolean) as string[]);
    return Object.fromEntries((data || []).map(p => [p.id, { nome: p.nome, avatar: p.avatar }]));
}

Deno.serve(async req => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return errore('solo POST', 405);

    // chi sei: dal token del login
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = await admin.auth.getUser(token);
    const io = u?.user?.id;
    if (!io) return errore('serve il login', 401);

    let corpo: any;
    try { corpo = await req.json(); } catch { return errore('richiesta non valida'); }
    const azione = corpo?.azione;
    const codice = typeof corpo?.codice === 'string' ? corpo.codice.toUpperCase() : '';

    if (azione === 'crea') {
        for (let i = 0; i < 5; i++) {
            const c = nuovoCodice();
            const { error } = await admin.from('stanze').insert({ codice: c, creatore: io });
            if (!error) return risposta({ codice: c });
        }
        return errore('non riesco a creare la stanza, riprova', 500);
    }

    if (!/^[A-Z0-9]{5}$/.test(codice)) return errore('codice non valido');
    let { st, partita } = await leggi(codice);
    if (!st) return errore('stanza inesistente', 404);

    if (azione === 'entra') {
        if (st.creatore !== io && st.ospite && st.ospite !== io) return errore('la stanza è piena', 409);
        if (st.creatore !== io && !st.ospite) {
            const { error } = await admin.from('stanze').update({ ospite: io }).eq('codice', codice).is('ospite', null);
            if (error) return errore('la stanza è piena', 409);
            const s = scopa.nuova(seme(), [0, 0], seme() % 2);
            await salva(codice, s, st.versione);
            ({ st, partita } = await leggi(codice));
        }
    }

    const posto = st.creatore === io ? 0 : st.ospite === io ? 1 : -1;
    if (posto < 0) return errore('non sei in questa stanza', 403);

    if (azione === 'gioca') {
        if (!partita || partita.fase !== 'gioco') return errore('non si gioca adesso', 409);
        if (partita.turno !== posto) return errore('non è il tuo turno', 409);
        const presa = Array.isArray(corpo.presa) ? corpo.presa.filter((x: unknown) => typeof x === 'string').slice(0, 10) : undefined;
        const dopo = scopa.gioca(partita, Number(corpo.indice), presa);
        if (dopo === partita) return errore('mossa non valida', 422);
        if (!(await salva(codice, dopo, st.versione))) return errore('qualcuno ha giocato prima, ricarico', 409);
        ({ st, partita } = await leggi(codice));
    } else if (azione === 'prossima') {
        if (!partita || (partita.fase !== 'contata' && partita.fase !== 'finita')) return errore('la smazzata non è finita', 409);
        const s = partita.fase === 'contata' ? scopa.nuova(seme(), partita.punteggi, 1 - partita.chiInizia) : scopa.nuova(seme(), [0, 0], seme() % 2);
        if (!(await salva(codice, s, st.versione))) return errore('già fatto dall’altro giocatore', 409);
        ({ st, partita } = await leggi(codice));
    } else if (azione !== 'entra' && azione !== 'vista') {
        return errore('azione sconosciuta');
    }

    const chi = await nomi([st.creatore, st.ospite]);
    const altro = posto === 0 ? st.ospite : st.creatore;
    return risposta({
        codice, versione: st.versione, stato: st.stato, posto,
        io: chi[io] || null, avversario: altro ? chi[altro] || null : null,
        partita: partita ? vista(partita, posto) : null
    });
});
