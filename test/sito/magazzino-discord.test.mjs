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
    assert.deepEqual(a, { tipo: 'spotify', titolo: 'Canzone', riga: 'Artista, Altro', immagine: 'https://i.scdn.co/image/x', inizio: 1000, fine: 2000 });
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
