/* Profilo Discord del Magazzino: dai dati di Lanyard (dal vivo) e di dcdn.dstn.to (profilo pubblico) a quello che si mostra. Funzioni pure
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

    /* Rich presence: tutte le attività, nell'ordine in cui le mostra Discord (Spotify, giochi, il resto, lo stato). */
    function attivitaTutte(d) {
        d = d || {};
        const out = [];
        const lista = Array.isArray(d.activities) ? d.activities : [];
        if (d.listening_to_spotify && d.spotify) {
            const s = d.spotify;
            const artisti = (s.artist || '').split(';').map(x => x.trim()).filter(Boolean).join(', ');
            out.push({
                tipo: 'spotify', nome: 'Spotify', titolo: s.song || 'Spotify', riga: artisti, righe: [artisti, s.album || ''].filter(Boolean),
                immagine: s.album_art_url || null, piccola: null, testoImmagine: s.album || '', testoPiccola: '',
                inizio: s.timestamps?.start ?? null, fine: s.timestamps?.end ?? null,
                url: s.track_id ? 'https://open.spotify.com/track/' + s.track_id : null
            });
        }
        const TIPO = { 0: 'gioco', 1: 'diretta', 2: 'ascolta', 3: 'guarda', 5: 'compete' };
        lista.filter(a => a.type !== 4 && !(a.type === 2 && a.name === 'Spotify' && out.length))
            .sort((a, b) => (a.type === 0 ? 0 : 1) - (b.type === 0 ? 0 : 1))
            .forEach(a => {
                const righe = [a.details, a.state].filter(Boolean);
                out.push({
                    tipo: a.type === 0 ? 'gioco' : 'altro', sottotipo: TIPO[a.type] || 'altro', nome: a.name || '', titolo: a.name || '',
                    riga: righe.join(' · '), righe,
                    immagine: immagineAttivita(a.application_id, a.assets?.large_image),
                    piccola: immagineAttivita(a.application_id, a.assets?.small_image),
                    testoImmagine: a.assets?.large_text || '', testoPiccola: a.assets?.small_text || '',
                    inizio: a.timestamps?.start ?? null, fine: a.timestamps?.end ?? null,
                    url: a.type === 1 && a.url ? a.url : null
                });
            });
        const stato = lista.find(a => a.type === 4);
        if (stato && (stato.state || stato.emoji?.name)) {
            const emoji = stato.emoji && !stato.emoji.id ? stato.emoji.name : '';
            out.push({ tipo: 'stato', nome: '', titolo: [emoji, stato.state].filter(Boolean).join(' '), riga: '', righe: [], immagine: null, piccola: null, testoImmagine: '', testoPiccola: '', inizio: null, fine: null, url: null });
        }
        return out;
    }
    const attivita = d => attivitaTutte(d)[0] || null;

    /** Tempo in m:ss (o h:mm:ss) per la rich presence. */
    function durata(ms) {
        const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = String(t % 60).padStart(2, '0');
        return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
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
            attivita: attivita(d),
            attivitaTutte: attivitaTutte(d)
        };
    }

    function avanzamento(inizio, fine, ora) {
        if (inizio == null || fine == null || fine <= inizio) return 0;
        return Math.min(1, Math.max(0, (ora - inizio) / (fine - inizio)));
    }


    /* --- profilo pubblico (dcdn.dstn.to): banner, tema, bio, badge, collegamenti --- */

    function bannerUrl(user, size = 600) {
        if (!user || !user.id || !user.banner) return null;
        const ext = user.banner.startsWith('a_') ? 'gif' : 'webp';
        return `${CDN}/banners/${user.id}/${user.banner}.${ext}?size=${size}`;
    }

    function decorazioneUrl(dec) {
        return dec && dec.asset ? `${CDN}/avatar-decoration-presets/${dec.asset}.png?size=160&passthrough=true` : null;
    }

    /** Un colore di Discord (intero o stringa) in #rrggbb, oppure null. */
    function colore(c) {
        if (c == null || c === '') return null;
        if (typeof c === 'string') return /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : null;
        if (!Number.isFinite(c) || c < 0) return null;
        return '#' + Math.round(c).toString(16).padStart(6, '0').slice(-6);
    }

    function chiaro(hex) {
        const n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
        const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
        return .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b) > .4;
    }

    const TEMA_BASE = '#faedd9';
    /** I due colori del profilo: quelli del tema Nitro se ci sono, altrimenti il colore del banner. */
    function tema(profilo) {
        const p = profilo || {}, u = p.user || {}, up = p.user_profile || {};
        const tc = Array.isArray(up.theme_colors) ? up.theme_colors.map(colore).filter(Boolean) : [];
        const primario = tc[0] || colore(u.banner_color) || colore(u.accent_color ?? up.accent_color) || TEMA_BASE;
        const secondario = tc[1] || primario;
        return { primario, secondario, nitro: tc.length > 0, chiaro: chiaro(primario) };
    }

    const LINK = {
        github: n => `https://github.com/${n}`, tiktok: n => `https://www.tiktok.com/@${n}`, instagram: n => `https://www.instagram.com/${n}`,
        twitch: n => `https://www.twitch.tv/${n}`, youtube: (n, id) => `https://www.youtube.com/channel/${id}`, twitter: n => `https://x.com/${n}`,
        x: n => `https://x.com/${n}`, reddit: n => `https://www.reddit.com/user/${n}`, spotify: (n, id) => `https://open.spotify.com/user/${id}`,
        steam: (n, id) => `https://steamcommunity.com/profiles/${id}`, soundcloud: n => `https://soundcloud.com/${n}`, kick: n => `https://kick.com/${n}`,
        domain: n => `https://${n}`
    };
    const ICONA = { twitter: 'x', domain: 'sito' };

    function collegamenti(lista) {
        return (Array.isArray(lista) ? lista : []).map(c => {
            const f = LINK[c && c.type];
            if (!f || !c.name) return null;
            return { tipo: c.type, nome: c.name, url: f(c.name, c.id), verificato: !!c.verified, icona: ICONA[c.type] || c.type };
        }).filter(Boolean);
    }

    function badge(lista) {
        return (Array.isArray(lista) ? lista : []).filter(b => b && b.icon).map(b => ({
            id: b.id, nome: b.description || b.id, icona: `${CDN}/badge-icons/${b.icon}.png`, link: b.link || null
        }));
    }

    function profilo(p) {
        const u = (p && p.user) || {}, up = (p && p.user_profile) || {};
        return {
            bio: (up.bio ?? u.bio ?? '').trim(), pronomi: (up.pronouns ?? u.pronouns ?? '').trim(),
            banner: bannerUrl(u), tema: tema(p), badge: badge(p && p.badges), collegamenti: collegamenti(p && p.connected_accounts),
            decorazione: decorazioneUrl(u.avatar_decoration_data)
        };
    }

    window.OAKVX = window.OAKVX || {};
    /* --- Steam (funzione Supabase "steam"): cosa mostrare, o null se non c'è niente da far vedere --- */
    function steam(d, lingua = 'it') {
        if (!d || d.errore || !d.id) return null;
        const en = lingua === 'en';
        const stato = d.gioco ? 'gioco' : d.stato === 'online' ? 'online' : 'offline';
        const etichetta = { gioco: en ? 'Playing on Steam' : 'Sta giocando su Steam', online: en ? 'Online on Steam' : 'Online su Steam', offline: en ? 'Steam · offline' : 'Steam · offline' }[stato];
        return {
            stato, etichetta,
            nome: d.nome || '',
            avatar: d.avatar || null,
            profilo: /^https:\/\/steamcommunity\.com\/profiles\/\d{17}$/.test(d.profilo || '') ? d.profilo : null,
            gioco: d.gioco ? { nome: d.gioco.nome || '', copertina: d.gioco.copertina || null, link: d.gioco.link || null } : null,
            riga: d.gioco ? (d.presenza || '') : (stato === 'offline' ? (d.messaggio || '') : '')
        };
    }

    window.OAKVX.discord = { steam, dataDaId, avatarUrl, badgeUrl, immagineAttivita, attivitaTutte, durata, vista, avanzamento, bannerUrl, decorazioneUrl, colore, tema, collegamenti, badge, profilo };
})();
