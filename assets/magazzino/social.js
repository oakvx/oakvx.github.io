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
    const TIPI = en ? { spotify: 'Listening to Spotify', gioco: 'Playing', diretta: 'Streaming', ascolta: 'Listening to', guarda: 'Watching', compete: 'Competing in', altro: 'Activity', stato: 'Status' }
        : { spotify: 'Ascolta Spotify', gioco: 'Sta giocando', diretta: 'In diretta', ascolta: 'Ascolta', guarda: 'Guarda', compete: 'Compete in', altro: 'Attività', stato: 'Stato' };
    const TRASCORSI = en ? 'elapsed' : 'trascorsi', RESTANTI = en ? 'left' : 'rimasti';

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
    let statoPrima = null, barraTimer = 0;

    /* rich presence: una sezione per attività; ogni secondo si aggiornano solo tempi e barre */
    let firma = '';
    function tick() {
        const ora = Date.now();
        box.querySelectorAll('[data-rp-tempo]').forEach(t => {
            const inizio = Number(t.dataset.inizio) || null, fine = Number(t.dataset.fine) || null;
            if (inizio && fine) {
                t.querySelector('[data-rp-da]').textContent = D.durata(Math.min(ora, fine) - inizio);
                t.querySelector('[data-rp-a]').textContent = D.durata(fine - inizio);
                t.querySelector('.dc__barra').style.setProperty('--avanzamento', D.avanzamento(inizio, fine, ora).toFixed(4));
            } else if (fine) t.textContent = D.durata(fine - ora) + ' ' + RESTANTI;
            else if (inizio) t.textContent = D.durata(ora - inizio) + ' ' + TRASCORSI;
        });
    }
    function sezioneAttivita(a) {
        const el = (tag, cls, testo) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (testo) e.textContent = testo; return e; };
        const sez = el('section', 'dc__sezione dc__attivita');
        sez.dataset.tipo = a.tipo;
        sez.append(el('h3', 'dc__titoletto', a.tipo === 'gioco' || a.tipo === 'spotify' || a.tipo === 'stato' ? TIPI[a.tipo] : `${TIPI[a.sottotipo] || TIPI.altro}${a.sottotipo !== 'altro' ? ' ' + a.nome : ''}`));
        const riga = el('div', 'dc__attivita-riga');
        if (a.immagine) {
            const arte = el('div', 'dc__attivita-arte');
            const g = el('img', 'dc__attivita-img'); g.width = 60; g.height = 60; g.alt = ''; g.loading = 'lazy'; g.title = a.testoImmagine;
            g.onerror = () => arte.remove(); g.src = a.immagine; arte.append(g);
            if (a.piccola) {
                const pi = el('img', 'dc__attivita-piccola'); pi.width = 22; pi.height = 22; pi.alt = a.testoPiccola; pi.title = a.testoPiccola;
                pi.onerror = () => pi.remove(); pi.src = a.piccola; arte.append(pi);
            }
            riga.append(arte);
        }
        const testo = el('div', 'dc__attivita-testo');
        const titolo = el(a.url ? 'a' : 'p', 'dc__attivita-titolo', a.titolo);
        if (a.url) { titolo.href = a.url; titolo.target = '_blank'; titolo.rel = 'noopener noreferrer'; }
        testo.append(titolo);
        a.righe.forEach(r => testo.append(el('p', 'dc__attivita-sotto', r)));
        if (a.inizio || a.fine) {
            const t = el(a.inizio && a.fine ? 'div' : 'p', 'dc__attivita-tempo');
            t.dataset.rpTempo = ''; if (a.inizio) t.dataset.inizio = a.inizio; if (a.fine) t.dataset.fine = a.fine;
            if (a.inizio && a.fine) {
                const b = el('div', 'dc__barra'); b.append(el('i'));
                const tempi = el('p', 'dc__attivita-tempi'); const da = el('span'); da.dataset.rpDa = ''; const fi = el('span'); fi.dataset.rpA = '';
                tempi.append(da, fi); t.append(b, tempi);
            }
            testo.append(t);
        }
        riga.append(testo);
        sez.append(riga);
        return sez;
    }
    function mostraAttivita(lista) {
        const boxA = $('[data-discord-attivita]');
        if (!boxA) return;
        const nuova = JSON.stringify(lista);
        if (nuova !== firma) { firma = nuova; boxA.replaceChildren(...lista.map(sezioneAttivita)); }
        tick();
        clearInterval(barraTimer);
        if (lista.some(a => a.inizio || a.fine)) barraTimer = setInterval(tick, 1000);
    }

    function mostra(dati) {
        const v = D.vista(dati, lingua);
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

        mostraAttivita(v.attivitaTutte || []);
        // la decorazione dell'avatar arriva anche da Lanyard
        const dec = D.decorazioneUrl(dati && dati.discord_user && dati.discord_user.avatar_decoration_data);
        if (dec) immagine($('[data-dc-decorazione]'), dec);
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
    /* ---------- Steam: la funzione Supabase "steam" legge il profilo pubblico (gioco e rich presence), ogni minuto ---------- */
    const steamBox = $('[data-steam]');
    const STEAM = 'https://zxqmjliflfwvddaburfw.supabase.co/functions/v1/steam';
    let steamFirma = '';
    function mostraSteam(d) {
        const v = D.steam(d, lingua);
        steamBox.hidden = !v;
        if (!v) return;
        const firma = JSON.stringify(v);
        if (firma === steamFirma) return;
        steamFirma = firma;
        const el = (tag, cls, testo) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (testo) e.textContent = testo; return e; };
        steamBox.dataset.stato = v.stato;
        const testa = el('h3', 'dc__titoletto');
        const logo = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'); logo.setAttribute('class', 'dc__steam-logo'); logo.setAttribute('aria-hidden', 'true');
        const uso = doc.createElementNS('http://www.w3.org/2000/svg', 'use'); uso.setAttribute('href', sprite + '#si-steam'); logo.append(uso);
        testa.append(logo, doc.createTextNode(v.etichetta));
        const corpo = el(v.profilo ? 'a' : 'div', 'dc__steam-corpo');
        if (v.profilo) { corpo.href = v.profilo; corpo.target = '_blank'; corpo.rel = 'noopener noreferrer'; corpo.dataset.noVelo = ''; }
        if (v.gioco && v.gioco.copertina) { const img = el('img', 'dc__steam-copertina'); img.alt = ''; img.width = 460; img.height = 215; img.loading = 'lazy'; img.onerror = () => img.remove(); img.src = v.gioco.copertina; corpo.append(img); }
        const riga = el('div', 'dc__steam-riga');
        if (v.avatar) { const a = el('img', 'dc__steam-avatar'); a.alt = ''; a.width = 40; a.height = 40; a.loading = 'lazy'; a.onerror = () => a.remove(); a.src = v.avatar; riga.append(a); }
        const t = el('div', 'dc__attivita-testo');
        t.append(el('p', 'dc__attivita-titolo', v.gioco ? v.gioco.nome : v.nome));
        if (v.gioco && v.nome) t.append(el('p', 'dc__attivita-sotto', v.nome));
        if (v.riga) t.append(el('p', 'dc__attivita-sotto dc__steam-presenza', v.riga));
        riga.append(t); corpo.append(riga);
        steamBox.replaceChildren(testa, corpo);
    }
    function chiediSteam() {
        if (!steamBox || doc.hidden) return;
        fetch(STEAM, { cache: 'no-store' }).then(r => r.json()).then(mostraSteam).catch(() => {});
    }
    chiediSteam();
    setInterval(chiediSteam, 60000);
    doc.addEventListener('visibilitychange', () => { if (!doc.hidden) chiediSteam(); });

    const tk = doc.querySelector('[data-tiktok-follower]');
    if (tk) {
        fetch(new URL('../social/social.json', qui), { cache: 'no-cache' })
            .then(r => r.json())
            .then(j => { const n = j.account?.['tiktok:oakvx.sh']?.follower; if (n != null) tk.textContent = n.toLocaleString(lingua); })
            .catch(() => {});
    }
})();
