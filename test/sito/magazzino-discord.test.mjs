import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { discord: D } = await carica('assets/magazzino/discord.js');
const j = x => JSON.parse(JSON.stringify(x));

const REALE = {
    kv: {},
    discord_user: {
        avatar: 'dfb82128287267ee89979d38b796b27b', discriminator: '0', display_name: 'oakvx!!', global_name: 'oakvx!!',
        id: '731520125093543998', username: 'oakvxx',
        primary_guild: { badge: 'ba8a90eede32aca30ce7305dfb77b4cd', identity_enabled: true, identity_guild_id: '1408201417834893385', tag: 'LUA' }
    },
    activities: [], discord_status: 'online', listening_to_spotify: false, spotify: null
};

test('dataDaId: luglio 2020', () => {
    assert.ok(D.dataDaId('731520125093543998').toISOString().startsWith('2020-07-11'));
});

test('avatarUrl: webp o gif, null senza hash', () => {
    assert.equal(D.avatarUrl(REALE.discord_user), 'https://cdn.discordapp.com/avatars/731520125093543998/dfb82128287267ee89979d38b796b27b.webp?size=256');
    assert.ok(D.avatarUrl({ id: '1', avatar: 'a_x' }).endsWith('.gif?size=256'));
    assert.equal(D.avatarUrl({ id: '1', avatar: null }), null);
});

test('badgeUrl: solo con identità attiva', () => {
    assert.equal(D.badgeUrl(REALE.discord_user.primary_guild), 'https://cdn.discordapp.com/clan-badges/1408201417834893385/ba8a90eede32aca30ce7305dfb77b4cd.png?size=32');
    assert.equal(D.badgeUrl({ ...REALE.discord_user.primary_guild, identity_enabled: false }), null);
    assert.equal(D.badgeUrl(null), null);
});

test('immagineAttivita: mp, spotify, app-assets', () => {
    assert.equal(D.immagineAttivita('9', 'mp:external/abc/x.png'), 'https://media.discordapp.net/external/abc/x.png');
    assert.equal(D.immagineAttivita('9', 'spotify:ab67'), 'https://i.scdn.co/image/ab67');
    assert.equal(D.immagineAttivita('9', '12345'), 'https://cdn.discordapp.com/app-assets/9/12345.png');
    assert.equal(D.immagineAttivita('9', null), null);
    assert.equal(D.immagineAttivita(null, '12345'), null);
});

test('vista: il profilo reale', () => {
    const v = j(D.vista(REALE, 'it'));
    assert.equal(v.nome, 'oakvx!!');
    assert.equal(v.username, 'oakvxx');
    assert.equal(v.tag, 'LUA');
    assert.equal(v.stato, 'online');
    assert.equal(v.statoTesto, 'Online');
    assert.equal(v.attivita, null);
    assert.equal(D.vista({ ...REALE, discord_status: 'dnd' }, 'en').statoTesto, 'Do not disturb');
});

test('vista: Spotify prima del gioco', () => {
    const d = {
        ...REALE, listening_to_spotify: true,
        spotify: { song: 'Canzone', artist: 'Artista; Altro', album_art_url: 'https://i.scdn.co/image/x', timestamps: { start: 1000, end: 2000 } },
        activities: [{ type: 0, name: 'Gioco', application_id: '5' }, { type: 2, name: 'Spotify' }]
    };
    const a = j(D.vista(d, 'it').attivita);
    const { tipo, titolo, riga, immagine, inizio, fine } = a;
    assert.deepEqual({ tipo, titolo, riga, immagine, inizio, fine }, { tipo: 'spotify', titolo: 'Canzone', riga: 'Artista, Altro', immagine: 'https://i.scdn.co/image/x', inizio: 1000, fine: 2000 });
});

test('vista: gioco senza immagini', () => {
    const a = D.vista({ ...REALE, activities: [{ type: 0, name: 'Minecraft', details: 'Survival', timestamps: { start: 5 } }] }, 'it').attivita;
    assert.equal(a.tipo, 'gioco');
    assert.equal(a.titolo, 'Minecraft');
    assert.equal(a.riga, 'Survival');
    assert.equal(a.immagine, null);
    assert.equal(a.inizio, 5);
    assert.equal(a.fine, null);
});

test('vista: stato personalizzato con sola emoji', () => {
    const a = D.vista({ ...REALE, activities: [{ type: 4, name: 'Custom Status', emoji: { name: '🎏' } }] }, 'it').attivita;
    assert.equal(a.tipo, 'stato');
    assert.equal(a.titolo, '🎏');
    assert.equal(a.riga, '');
});

test('vista: dati vuoti non rompono', () => {
    const v = D.vista(null, 'it');
    assert.equal(v.stato, 'offline');
    assert.equal(v.attivita, null);
});

test('avanzamento: tra 0 e 1', () => {
    assert.equal(D.avanzamento(0, 100, 150), 1);
    assert.equal(D.avanzamento(0, 100, -5), 0);
    assert.equal(D.avanzamento(0, 100, 50), .5);
    assert.equal(D.avanzamento(0, null, 50), 0);
});

const PROFILO = {
    user: { id: '731520125093543998', banner: null, banner_color: '#faedd9', accent_color: 16444889, bio: '', pronouns: '', avatar_decoration_data: null },
    user_profile: { bio: '', accent_color: 16444889, pronouns: '', profile_effect: null },
    connected_accounts: [], badges: []
};

test('colore: interi e stringhe', () => {
    assert.equal(D.colore(16444889), '#faedd9');
    assert.equal(D.colore('#FAEDD9'), '#faedd9');
    assert.equal(D.colore(null), null);
    assert.equal(D.colore('rosso'), null);
});

test('tema: banner_color senza Nitro, theme_colors con Nitro', () => {
    assert.deepEqual(j(D.tema(PROFILO)), { primario: '#faedd9', secondario: '#faedd9', nitro: false, chiaro: true });
    const t = D.tema({ ...PROFILO, user_profile: { theme_colors: [0x1a1a2e, 0xc81035] } });
    assert.deepEqual(j(t), { primario: '#1a1a2e', secondario: '#c81035', nitro: true, chiaro: false });
    assert.equal(D.tema(null).primario, '#faedd9');
});

test('collegamenti: url per tipo, tipi sconosciuti saltati', () => {
    const c = j(D.collegamenti([
        { type: 'github', name: 'oakvx', id: '1', verified: true },
        { type: 'spotify', name: 'Gabri', id: 'abc', verified: true },
        { type: 'domain', name: 'oakvx.github.io', id: 'oakvx.github.io', verified: true },
        { type: 'battlenet', name: 'x', id: '2' }
    ]));
    assert.deepEqual(c.map(x => x.url), ['https://github.com/oakvx', 'https://open.spotify.com/user/abc', 'https://oakvx.github.io']);
    assert.equal(c[2].icona, 'sito');
    assert.equal(c[0].verificato, true);
});

test('badge e banner', () => {
    assert.deepEqual(j(D.badge([{ id: 'hypesquad', description: 'HypeSquad', icon: 'abc', link: null }, { id: 'x' }])),
        [{ id: 'hypesquad', nome: 'HypeSquad', icona: 'https://cdn.discordapp.com/badge-icons/abc.png', link: null }]);
    assert.equal(D.bannerUrl({ id: '1', banner: 'a_b' }), 'https://cdn.discordapp.com/banners/1/a_b.gif?size=600');
    assert.equal(D.bannerUrl({ id: '1', banner: null }), null);
});

test('profilo: il tuo profilo vero, vuoto ma valido', () => {
    const p = j(D.profilo(PROFILO));
    assert.equal(p.bio, '');
    assert.equal(p.banner, null);
    assert.equal(p.tema.primario, '#faedd9');
    assert.deepEqual(p.collegamenti, []);
    assert.deepEqual(D.profilo(null).badge.length, 0);
});

test('attivitaTutte: Spotify, gioco con immagine piccola e stato, tutti insieme', () => {
    const l = j(D.attivitaTutte({
        listening_to_spotify: true, spotify: { song: 'S', artist: 'A', album: 'Disco', track_id: 't1', timestamps: { start: 1, end: 2 } },
        activities: [
            { type: 4, name: 'Custom Status', state: 'huh?' },
            { type: 2, name: 'Spotify' },
            { type: 0, name: 'Gioco', application_id: '42', details: 'Livello 3', state: 'In squadra', timestamps: { start: 10 },
              assets: { large_image: 'grande', large_text: 'Mappa', small_image: 'mp:external/x.png', small_text: 'Rango' } }
        ]
    }));
    assert.deepEqual(l.map(a => a.tipo), ['spotify', 'gioco', 'stato']);
    assert.equal(l[0].url, 'https://open.spotify.com/track/t1');
    assert.deepEqual(l[0].righe, ['A', 'Disco']);
    assert.deepEqual(l[1].righe, ['Livello 3', 'In squadra']);
    assert.ok(l[1].immagine.endsWith('/app-assets/42/grande.png'));
    assert.equal(l[1].piccola, 'https://media.discordapp.net/external/x.png');
    assert.equal(l[1].testoPiccola, 'Rango');
    assert.equal(l[2].titolo, 'huh?');
});

test('durata: minuti e ore', () => {
    assert.equal(D.durata(65000), '1:05');
    assert.equal(D.durata(3723000), '1:02:03');
    assert.equal(D.durata(-5), '0:00');
});

test('steam: in gioco con rich presence, offline, errore', () => {
    const g = j(D.steam({ id: '76561198000000000', profilo: 'https://steamcommunity.com/profiles/76561198000000000', nome: 'oakvx', stato: 'in-game',
        gioco: { nome: 'Counter-Strike 2', copertina: 'https://cdn.cloudflare.steamstatic.com/steam/apps/730/header.jpg' }, presenza: 'Competitiva - Dust II' }));
    assert.equal(g.stato, 'gioco'); assert.equal(g.gioco.nome, 'Counter-Strike 2'); assert.equal(g.riga, 'Competitiva - Dust II');
    assert.equal(g.profilo, 'https://steamcommunity.com/profiles/76561198000000000');
    const o = j(D.steam({ id: '1', profilo: 'https://steamcommunity.com/id/altro', stato: 'offline', messaggio: 'Online 3 ore fa' }, 'en'));
    assert.equal(o.stato, 'offline'); assert.equal(o.riga, 'Online 3 ore fa'); assert.equal(o.profilo, null, 'solo link /profiles/<id numerico>');
    assert.equal(D.steam({ errore: 'profilo non configurato' }), null);
});
