// Rich presence di Steam per la colonna social del Magazzino.
// Il profilo si legge dalle pagine pubbliche di Steam (XML del profilo e miniprofilo), senza chiave API.
// Quale profilo: il segreto STEAM_ID64, oppure STEAM_VANITY (l'URL personalizzato) che qui si converte nell'ID numerico.
// L'URL personalizzato non esce mai da qui: al sito arriva solo l'ID numerico e il link /profiles/<ID>.
// Pubblica, senza login (verify_jwt: false); risposte in cache per 30 secondi.

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'GET, OPTIONS' };
const BASE = 76561197960265728n;
const UA = { 'User-Agent': 'oakvx-site/1.0', 'Accept-Language': 'it,en;q=0.8' };

let id64: string | null = Deno.env.get('STEAM_ID64') || null;
let cache: { quando: number; dati: unknown } | null = null;

const tag = (x: string, nome: string) => {
    const m = x.match(new RegExp(`<${nome}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${nome}>`));
    return m ? m[1].trim() : '';
};
const testo = (h: string) => h.replace(/<br\s*\/?>/gi, ' · ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const classe = (h: string, c: string) => { const m = h.match(new RegExp(`class="[^"]*\\b${c}\\b[^"]*"[^>]*>([\\s\\S]*?)</(?:span|div)>`)); return m ? testo(m[1]) : ''; };

async function quale(): Promise<string | null> {
    if (id64) return id64;
    const vanity = Deno.env.get('STEAM_VANITY');
    if (!vanity) return null;
    const x = await (await fetch(`https://steamcommunity.com/id/${encodeURIComponent(vanity)}/?xml=1`, { headers: UA })).text();
    const id = tag(x, 'steamID64');
    if (/^\d{17}$/.test(id)) id64 = id;
    return id64;
}

async function leggi() {
    const id = await quale();
    if (!id) return { errore: 'profilo non configurato' };
    const x = await (await fetch(`https://steamcommunity.com/profiles/${id}/?xml=1`, { headers: UA })).text();
    const stato = tag(x, 'onlineState') || 'offline';                       // online, offline, in-game
    const info = tag(x, 'inGameInfo');
    const link = info ? tag(info, 'gameLink') : '';
    const appid = (link.match(/\/app\/(\d+)/) || [])[1] || null;
    // il miniprofilo ha la riga della rich presence ("Competitivo - Dust II", "Nel menu principale"…)
    let presenza = '', giocoMini = '';
    try {
        const conto = (BigInt(id) - BASE).toString();
        const h = await (await fetch(`https://steamcommunity.com/miniprofile/${conto}`, { headers: UA })).text();
        presenza = classe(h, 'rich_presence');
        giocoMini = classe(h, 'miniprofile_game_name');
    } catch { /* il miniprofilo è un di più */ }
    return {
        id,
        profilo: `https://steamcommunity.com/profiles/${id}`,
        nome: tag(x, 'steamID'),
        avatar: tag(x, 'avatarFull') || tag(x, 'avatarMedium') || null,
        privato: tag(x, 'privacyState') !== 'public',
        stato,
        messaggio: testo(tag(x, 'stateMessage')),
        gioco: info || giocoMini ? {
            nome: (info && tag(info, 'gameName')) || giocoMini,
            appid,
            link: link || null,
            icona: info ? tag(info, 'gameIcon') || null : null,
            copertina: appid ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg` : (info ? tag(info, 'gameLogo') || null : null)
        } : null,
        presenza: presenza || null
    };
}

Deno.serve(async req => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    try {
        if (!cache || Date.now() - cache.quando > 30_000) cache = { quando: Date.now(), dati: await leggi() };
        return new Response(JSON.stringify(cache.dati), { headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30' } });
    } catch (e) {
        return new Response(JSON.stringify({ errore: String(e) }), { status: 502, headers: { ...CORS, 'Content-Type': 'application/json' } });
    }
});
