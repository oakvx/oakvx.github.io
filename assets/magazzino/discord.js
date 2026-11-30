/* Profilo Discord del Magazzino: dai dati di Lanyard a quello che si mostra. Funzioni pure
   (test in test/sito/magazzino-discord.test.mjs); social.js le applica alla pagina. */
(() => {
    'use strict';

    const CDN = 'https://cdn.discordapp.com';
    const EPOCA = 1420070400000n;

    const STATI = {
        it: { online: 'Online', idle: 'Inattivo', dnd: 'Non disturbare', offline: 'Offline' },
        en: { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' }
    };

    /** Data di creazione dell'account, dallo snowflake. */
    function dataDaId(id) {
        return new Date(Number((BigInt(id) >> 22n) + EPOCA));
    }

    function avatarUrl(user, size = 256) {
        if (!user || !user.id || !user.avatar) return null;
        const ext = user.avatar.startsWith('a_') ? 'gif' : 'webp';
        return `${CDN}/avatars/${user.id}/${user.avatar}.${ext}?size=${size}`;
    }

    function badgeUrl(g) {
        if (!g || !g.identity_enabled || !g.identity_guild_id || !g.badge) return null;
        return `${CDN}/clan-badges/${g.identity_guild_id}/${g.badge}.png?size=32`;
    }

    function immagineAttivita(appId, chiave) {
        if (!chiave) return null;
        if (chiave.startsWith('mp:')) return 'https://media.discordapp.net/' + chiave.slice(3);
        if (chiave.startsWith('spotify:')) return 'https://i.scdn.co/image/' + chiave.slice(8);
        if (!appId) return null;
        return `${CDN}/app-assets/${appId}/${chiave}.png`;
    }

    function attivita(d) {
        if (d.listening_to_spotify && d.spotify) {
            const s = d.spotify;
            return {
                tipo: 'spotify', titolo: s.song || 'Spotify', riga: (s.artist || '').split(';').map(x => x.trim()).filter(Boolean).join(', '),
                immagine: s.album_art_url || null, inizio: s.timestamps?.start ?? null, fine: s.timestamps?.end ?? null
            };
        }
        const lista = Array.isArray(d.activities) ? d.activities : [];
        const gioco = lista.find(a => a.type === 0) || lista.find(a => a.type !== 4 && a.type !== 2);
        if (gioco) {
            return {
                tipo: gioco.type === 0 ? 'gioco' : 'altro', titolo: gioco.name || '',
                riga: [gioco.details, gioco.state].filter(Boolean).join(' · '),
                immagine: immagineAttivita(gioco.application_id, gioco.assets?.large_image),
                inizio: gioco.timestamps?.start ?? null, fine: gioco.timestamps?.end ?? null
            };
        }
        const stato = lista.find(a => a.type === 4);
        if (stato && (stato.state || stato.emoji?.name)) {
            const emoji = stato.emoji && !stato.emoji.id ? stato.emoji.name : '';
            return { tipo: 'stato', titolo: [emoji, stato.state].filter(Boolean).join(' '), riga: '', immagine: null, inizio: null, fine: null };
        }
        return null;
    }

    function vista(dati, lingua = 'it') {
        const d = dati || {};
        const u = d.discord_user || {};
        const stato = ['online', 'idle', 'dnd'].includes(d.discord_status) ? d.discord_status : 'offline';
        return {
            nome: u.global_name || u.display_name || u.username || '',
            username: u.username || '',
            tag: u.primary_guild?.identity_enabled ? (u.primary_guild.tag || '') : '',
            badge: badgeUrl(u.primary_guild),
            avatar: avatarUrl(u),
            stato,
            statoTesto: (STATI[lingua] || STATI.it)[stato],
            attivita: attivita(d)
        };
    }

    function avanzamento(inizio, fine, ora) {
        if (inizio == null || fine == null || fine <= inizio) return 0;
        return Math.min(1, Math.max(0, (ora - inizio) / (fine - inizio)));
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.discord = { dataDaId, avatarUrl, badgeUrl, immagineAttivita, vista, avanzamento };
})();
