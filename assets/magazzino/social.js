/* Colonna social del Magazzino: la scheda profilo di Discord.
   - dal vivo (Lanyard, REST e poi WebSocket): avatar, nome, tag del server, stato, attività, Spotify;
   - profilo pubblico (dcdn.dstn.to): banner, colori del tema, bio, pronomi, badge, collegamenti, decorazione;
   - follower TikTok da social.json.
   La scheda fissa è già nell'HTML: qui la si aggiorna, mai la si crea. Senza rete resta com'è. */
(() => {
    'use strict';

    const doc = window.document;
    const box = doc && doc.querySelector && doc.querySelector('[data-discord]');
    if (!box) return;
    const D = window.OAKVX.discord;
    const id = box.dataset.discordId;
    const en = doc.documentElement.lang === 'en';
    const lingua = en ? 'en' : 'it';
    const $ = s => box.querySelector(s);
    const qui = doc.currentScript ? doc.currentScript.src : location.href;
    const sprite = new URL('arte/social.svg', qui).href;
    const TIPI = en ? { spotify: 'Listening to Spotify', gioco: 'Playing', altro: 'Activity', stato: 'Status' }
        : { spotify: 'Ascolta Spotify', gioco: 'Sta giocando', altro: 'Attività', stato: 'Stato' };

    /* ---------- piccoli comandi ---------- */
    const altro = $('[data-altro]');
    altro?.addEventListener('click', () => {
        const aperto = altro.getAttribute('aria-expanded') !== 'true';
        altro.setAttribute('aria-expanded', String(aperto));
        box.classList.toggle('aperto', aperto);
        altro.textContent = aperto ? (en ? 'Less' : 'Meno') : (en ? 'More' : 'Altro');
    });

    const copia = $('[data-dc-copia]');
    copia?.addEventListener('click', () => {
        const nome = $('[data-discord-username]').textContent;
        (navigator.clipboard ? navigator.clipboard.writeText(nome) : Promise.reject()).then(() => {
            copia.classList.add('fatto');
            copia.setAttribute('aria-label', en ? 'Copied' : 'Copiato');
            setTimeout(() => { copia.classList.remove('fatto'); copia.setAttribute('aria-label', en ? 'Copy username' : 'Copia il nome utente'); }, 1600);
        }).catch(() => {});
    });

    try { $('[data-discord-dal]').textContent = D.dataDaId(id).toLocaleDateString(en ? 'en-US' : 'it-IT', { day: 'numeric', month: 'short', year: 'numeric' }); } catch {}

    function immagine(img, src) {
        if (!img) return;
        if (!src) { img.hidden = true; img.removeAttribute('src'); return; }
        img.onerror = () => { img.hidden = true; };
        img.onload = () => { img.hidden = false; };
        if (img.getAttribute('src') !== src) img.src = src;
    }

    /* ---------- dal vivo ---------- */
    let attuale = null, statoPrima = null, barraTimer = 0;

    function barra() {
        const b = $('[data-attivita-barra]');
        const a = attuale && attuale.attivita;
        if (!b) return;
        const vale = a && a.tipo === 'spotify' && a.inizio != null && a.fine != null;
        b.hidden = !vale;
        if (vale) b.style.setProperty('--avanzamento', D.avanzamento(a.inizio, a.fine, Date.now()).toFixed(4));
    }

    function mostra(dati) {
        const v = D.vista(dati, lingua);
        attuale = v;
        if (v.nome) $('[data-discord-nome]').textContent = v.nome;
        if (v.username) $('[data-discord-username]').textContent = v.username;
        $('[data-discord-tagbox]').hidden = !v.tag;
        if (v.tag) $('[data-discord-tag]').textContent = v.tag;
        immagine($('[data-discord-badge]'), v.badge);
        if (v.avatar) {
            const av = $('[data-discord-avatar]'), vero = new Image();
            vero.onload = () => { av.src = v.avatar; };
            vero.src = v.avatar;
        }
        $('[data-discord-pallino]').dataset.stato = v.stato;
        $('[data-dc-statopallino]').dataset.stato = v.stato;
        box.dataset.stato = v.stato;
        if (v.stato !== statoPrima) { $('[data-discord-stato]').textContent = v.statoTesto; statoPrima = v.stato; }

        const a = v.attivita, boxA = $('[data-discord-attivita]');
        boxA.hidden = !a;
        if (a) {
            boxA.dataset.tipo = a.tipo;
            $('[data-attivita-tipo]').textContent = TIPI[a.tipo];
            $('[data-attivita-titolo]').textContent = a.titolo;
            $('[data-attivita-riga]').textContent = a.riga;
            $('[data-attivita-riga]').hidden = !a.riga;
            immagine($('[data-attivita-img]'), a.immagine);
        }
        // la decorazione dell'avatar arriva anche da Lanyard
        const dec = D.decorazioneUrl(dati && dati.discord_user && dati.discord_user.avatar_decoration_data);
        if (dec) immagine($('[data-dc-decorazione]'), dec);
        barra();
        clearInterval(barraTimer);
        if (a && a.tipo === 'spotify') barraTimer = setInterval(barra, 1000);
    }

    let ripiego = 0;
    function chiedi() {
        return fetch(`https://api.lanyard.rest/v1/users/${id}`, { cache: 'no-store' })
            .then(r => r.json())
            .then(j => { if (j && j.success) mostra(j.data); })
            .catch(() => {});
    }
    function usaRest() { if (!ripiego) ripiego = setInterval(() => { if (!doc.hidden) chiedi(); }, 60000); }

    let tentativi = 0;
    function socket() {
        if (typeof WebSocket !== 'function') { usaRest(); return; }
        let ws, battito = 0;
        try { ws = new WebSocket('wss://api.lanyard.rest/socket'); } catch { usaRest(); return; }
        ws.onmessage = e => {
            let m; try { m = JSON.parse(e.data); } catch { return; }
            if (m.op === 1) {
                ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: id } }));
                clearInterval(battito);
                battito = setInterval(() => { try { ws.send(JSON.stringify({ op: 3 })); } catch {} }, m.d.heartbeat_interval);
            } else if (m.op === 0 && (m.t === 'INIT_STATE' || m.t === 'PRESENCE_UPDATE')) {
                tentativi = 0;
                clearInterval(ripiego); ripiego = 0;
                mostra(m.d);
            }
        };
        ws.onclose = () => {
            clearInterval(battito);
            usaRest();
            if (tentativi++ < 5) setTimeout(socket, Math.min(30000, 2000 * 2 ** tentativi));
        };
        ws.onerror = () => { try { ws.close(); } catch {} };
    }
    chiedi().then(socket);

    /* ---------- profilo pubblico ---------- */
    function icona(nome) {
        const ns = 'http://www.w3.org/2000/svg';
        const svg = doc.createElementNS(ns, 'svg'); svg.setAttribute('class', 'dc__ico'); svg.setAttribute('aria-hidden', 'true');
        const use = doc.createElementNS(ns, 'use'); use.setAttribute('href', `${sprite}#si-${nome}`); svg.appendChild(use);
        return svg;
    }

    function mostraProfilo(p) {
        const pr = D.profilo(p);
        // il colore del banner vale per il banner; i colori della scheda solo con il tema Nitro
        box.style.setProperty('--banner', pr.tema.primario);
        if (pr.tema.nitro) {
            box.style.setProperty('--tema-1', pr.tema.primario);
            box.style.setProperty('--tema-2', pr.tema.secondario);
            box.style.setProperty('--dc-fondo', pr.tema.primario);
            box.classList.add('dc--nitro');
            box.classList.toggle('dc--scuro', !pr.tema.chiaro);
        }
        const banner = $('[data-dc-banner]');
        if (pr.banner) banner.style.background = `url("${pr.banner}") center / cover no-repeat`;
        if (pr.bio) $('[data-dc-bio]').textContent = pr.bio;
        const pron = $('[data-dc-pronomi]');
        pron.hidden = !pr.pronomi; pron.textContent = pr.pronomi;
        if (pr.decorazione) immagine($('[data-dc-decorazione]'), pr.decorazione);

        const ul = $('[data-dc-badge]');
        ul.replaceChildren(...pr.badge.map(b => {
            const li = doc.createElement('li'), img = doc.createElement('img');
            img.src = b.icona; img.alt = b.nome; img.title = b.nome; img.width = 22; img.height = 22;
            li.appendChild(img); return li;
        }));
        ul.hidden = pr.badge.length === 0;

        // i collegamenti di Discord si aggiungono a quelli scritti a mano, senza doppioni
        const lista = $('[data-dc-collegamenti]');
        const ci = new Set([...lista.querySelectorAll('[data-tipo]')].map(a => `${a.dataset.tipo}:${a.dataset.nome.toLowerCase()}`));
        for (const c of pr.collegamenti) {
            if (ci.has(`${c.tipo}:${c.nome.toLowerCase()}`)) continue;
            const li = doc.createElement('li'), a = doc.createElement('a');
            a.className = 'dc__collegamento'; a.href = c.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
            a.dataset.noVelo = ''; a.dataset.tipo = c.tipo; a.dataset.nome = c.nome;
            const nome = doc.createElement('span'); nome.className = 'dc__collegamento-nome'; nome.textContent = c.nome;
            a.append(icona(c.icona), nome);
            if (c.verificato) a.insertAdjacentHTML('beforeend', '<svg class="dc__spunta" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8"/><path d="M4.6 8.3l2.2 2.2 4.6-4.8" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>');
            a.insertAdjacentHTML('beforeend', '<svg class="dc__fuori" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3h8v8M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>');
            li.appendChild(a); lista.appendChild(li);
        }
    }
    fetch(`https://dcdn.dstn.to/profile/${id}`, { cache: 'no-cache' })
        .then(r => (r.ok ? r.json() : null))
        .then(p => { if (p && p.user) mostraProfilo(p); })
        .catch(() => {});

    /* ---------- TikTok ---------- */
    const tk = doc.querySelector('[data-tiktok-follower]');
    if (tk) {
        fetch(new URL('../social/social.json', qui), { cache: 'no-cache' })
            .then(r => r.json())
            .then(j => { const n = j.account?.['tiktok:oakvx.sh']?.follower; if (n != null) tk.textContent = n.toLocaleString(lingua); })
            .catch(() => {});
    }
})();
