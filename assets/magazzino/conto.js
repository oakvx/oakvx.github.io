/* Conto del Magazzino (Supabase): login con link via email o con Discord, profilo con nome e personaggio 3D,
   saldo dei gettoni tenuto dal database, classifica e amici. Senza conto i giochi restano com'erano.
   Il saldo si muove solo con le funzioni del database punta / incassa / ricarica (vedi docs/supabase/). */
(() => {
    'use strict';

    const URL_SB = 'https://zxqmjliflfwvddaburfw.supabase.co';
    const CHIAVE = 'sb_publishable_hsC1S7L0GEGwijKUdpIrlw_2JUp01nN';   // chiave pubblicabile: è fatta per stare nel sito

    const doc = window.document;
    if (!doc || !window.supabase || !window.OAKVX || !window.OAKVX.deposito || !window.OAKVX.avatar) return;
    const en = doc.documentElement.lang === 'en';
    const locale = en ? 'en-GB' : 'it-IT';
    const T = en ? {
        mandato: 'Check your inbox: there’s a link to sign in.', erroreMail: 'That didn’t work. Check the address and try again in a minute.',
        discordNo: 'Discord sign-in isn’t switched on yet.', salvato: 'Saved.', nomeNo: '3–20 characters: letters, numbers, dot or underscore.',
        nomePreso: 'Someone already has that name.', sync: 'The database didn’t accept that move: the balance is back to the real one.',
        motivi: { puntata: 'Bet', vincita: 'Win', 'mano persa': 'Lost hand', ricarica: 'Top-up' }, tu: 'you', nessuno: 'Nobody here yet.',
        personaggio: n => `Character ${n}`, tessera: 'Your Warehouse card', accetta: 'Accept', rifiuta: 'Decline', annulla: 'Cancel', attesa: 'waiting', togli: 'Remove', sfida: 'Challenge',
        online: 'online', offline: 'offline', nonTrovato: 'Nobody with that name.', giaAmici: 'You’re already connected.', richiesta: 'Request sent.', seStesso: 'That’s you.',
        nessunAmico: 'No friends yet. Add someone by name.', ricevute: 'Requests', inviate: 'Sent',
        benvenuto: 'Welcome to the Warehouse. Pick your name and your character, then Save.',
        credenziali: 'Wrong email or password.', nonConfermata: 'Confirm your email first: there’s a link in your inbox.', registrato: 'Account created. Check your inbox to confirm the email, then sign in.',
        giaRegistrato: 'There’s already an account with this email: sign in, or use “Forgot your password?”.', pwCorta: 'The password needs at least 8 characters.',
        recupero: 'If the email is right, a link to choose a new password is on its way.', scriviMail: 'Type your email first.', pwSalvata: 'Password saved.', troppe: 'Too many attempts. Wait a minute and try again.', troppeMail: 'Too many emails sent in the last hour. Try again later, or sign in with your password or Discord.', ritornoNo: 'Sign-in didn’t go through: '
    } : {
        mandato: 'Guarda nella posta: c’è un link per entrare.', erroreMail: 'Non è andata. Controlla l’indirizzo e riprova tra un minuto.',
        discordNo: 'L’accesso con Discord non è ancora attivo.', salvato: 'Salvato.', nomeNo: 'Da 3 a 20 caratteri: lettere, numeri, punto o trattino basso.',
        nomePreso: 'Quel nome ce l’ha già qualcuno.', sync: 'Il database non ha accettato la mossa: il saldo torna quello vero.',
        motivi: { puntata: 'Puntata', vincita: 'Vincita', 'mano persa': 'Mano persa', ricarica: 'Ricarica' }, tu: 'tu', nessuno: 'Ancora nessuno.',
        personaggio: n => `Personaggio ${n}`, tessera: 'La tua tessera del Magazzino', accetta: 'Accetta', rifiuta: 'Rifiuta', annulla: 'Annulla', attesa: 'in attesa', togli: 'Togli', sfida: 'Sfida',
        online: 'online', offline: 'non c’è', nonTrovato: 'Nessuno con quel nome.', giaAmici: 'Siete già collegati.', richiesta: 'Richiesta mandata.', seStesso: 'Sei tu.',
        nessunAmico: 'Ancora nessun amico. Aggiungi qualcuno per nome.', ricevute: 'Richieste', inviate: 'Mandate',
        benvenuto: 'Benvenuto nel Magazzino. Scegli come ti chiami e il tuo personaggio, poi Salva.',
        credenziali: 'Email o password sbagliate.', nonConfermata: 'Prima conferma l’email: c’è un link nella posta.', registrato: 'Conto creato. Guarda nella posta per confermare l’email, poi entra.',
        giaRegistrato: 'Con questa email c’è già un conto: entra, oppure usa «Password dimenticata?».', pwCorta: 'La password deve avere almeno 8 caratteri.',
        recupero: 'Se l’email è giusta, ti arriva un link per scegliere una nuova password.', scriviMail: 'Prima scrivi la tua email.', pwSalvata: 'Password salvata.', troppe: 'Troppi tentativi. Aspetta un minuto e riprova.', troppeMail: 'Troppe email mandate nell’ultima ora. Riprova più tardi, oppure entra con password o con Discord.', ritornoNo: 'L’accesso non è andato a buon fine: '
    };

    /* dopo il login si torna dove si era (per esempio nella stanza della Scopa): ?dopo=/percorso, solo dentro il sito */
    const DOPO = 'oakvx-dopo-login';
    const sicuro = u => { try { const x = new URL(u, location.href); return x.origin === location.origin ? x.pathname + x.search + x.hash : null; } catch { return null; } };
    const dopoQui = sicuro(new URLSearchParams(location.search).get('dopo') || '');
    function tornaSeServe() {
        let d = null;
        try { d = localStorage.getItem(DOPO); localStorage.removeItem(DOPO); } catch {}
        d = sicuro(d || dopoQui || '');
        if (d && d !== location.pathname + location.search + location.hash) (window.OAKVX.vai || (u => { location.href = u; }))(d);
    }

    // ritorno da Discord: se l'indirizzo è finito come #conto#access_token=… il client non lo riconosce, lo si rimette in forma
    (() => {
        const h = location.hash, i = h.search(/(access_token|error_description|error)=/);
        if (i > 1) history.replaceState(null, '', location.pathname + location.search + '#' + h.slice(i));
    })();
    const APRI = 'oakvx-apri-conto';
    // errore al ritorno da Discord o da un link via email (#error=…&error_description=…): lo si legge prima che il client pulisca l'indirizzo
    const erroreRitorno = (() => {
        const q = new URLSearchParams(location.hash.slice(1) + '&' + location.search.slice(1));
        if (!q.get('error') && !q.get('error_code')) return null;
        history.replaceState(null, '', location.pathname + '#conto');
        return (q.get('error_description') || q.get('error') || '').replace(/\+/g, ' ');
    })();

    const sb = window.supabase.createClient(URL_SB, CHIAVE, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } });
    const dep = window.OAKVX.deposito.crea();
    const A = window.OAKVX.avatar;
    let utente = null, profilo = null, avatarBozza = null;

    const $ = (s, r = doc) => r.querySelector(s);
    const box = $('[data-conto]');
    const annuncia = (el, testo) => { if (el) el.textContent = testo || ''; };
    const el = (tag, cls, testo) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e; };

    /* ---------- saldo: il database ha l'ultima parola ---------- */
    function saldoVero(n) {
        if (!Number.isInteger(n)) return;
        dep.forza(n);
        window.dispatchEvent(new CustomEvent('oakvx:gettoni'));
        if (profilo) profilo.saldo = n;
        mostraProfilo();
    }
    let coda = Promise.resolve();
    window.addEventListener('oakvx:movimento', e => {
        if (!utente) return;
        const { tipo, n } = e.detail || {};
        coda = coda.then(async () => {
            const chiamata = tipo === 'punta' ? sb.rpc('punta', { quanto: n }) : tipo === 'incassa' ? sb.rpc('incassa', { quanto: n }) : tipo === 'ricarica' ? sb.rpc('ricarica') : null;
            if (!chiamata) return;
            const { data, error } = await chiamata;
            if (error) { console.warn('conto:', error.message); await caricaProfilo(); annuncia(box && $('[data-conto-sync]', box), T.sync); return; }
            saldoVero(data);
            caricaMovimenti();
        });
    });

    /* ---------- profilo ---------- */
    async function caricaProfilo() {
        if (!utente) { profilo = null; mostraProfilo(); window.dispatchEvent(new CustomEvent('oakvx:conto', { detail: null })); return; }
        const { data, error } = await sb.from('profili').select('id, nome, avatar, saldo, in_gioco, creato_il, aggiornato_il').eq('id', utente.id).maybeSingle();
        if (error || !data) return;
        profilo = data;
        dep.forza(data.saldo);
        window.dispatchEvent(new CustomEvent('oakvx:gettoni'));
        window.dispatchEvent(new CustomEvent('oakvx:conto', { detail: { id: data.id, nome: data.nome, avatar: A.normalizza(data.avatar) } }));
        mostraProfilo();
        caricaMovimenti();
        caricaClassifica();
        caricaAmici();
        benvenuto();
    }

    // primo ingresso: il profilo ha ancora il nome automatico e non è mai stato salvato
    function benvenuto() {
        if (!box || !profilo) return;
        const nuovo = /_[0-9a-f]{6}$/.test(profilo.nome) && Math.abs(new Date(profilo.aggiornato_il) - new Date(profilo.creato_il)) < 5000;
        const b = $('[data-conto-benvenuto]', box);
        b.hidden = !nuovo;
        if (!nuovo) return;
        b.textContent = T.benvenuto;
        const nome = $('[data-conto-nome]', box);
        nome.value = profilo.nome.replace(/_[0-9a-f]{6}$/, '');
        doc.getElementById('scheda-conto')?.click();
        setTimeout(() => { nome.focus(); nome.select(); }, 300);
    }

    /* Al posto del ritratto, la tessera del Magazzino appesa al suo cordino (tessera/?incorpora),
       che segue il personaggio e il nome mentre li scegli. Si carica la prima volta che serve. */
    function tessera() {
        const posto = $('[data-conto-avatar]', box);
        let f = posto.querySelector('iframe');
        const manda = () => f.contentWindow?.postMessage({ tipo: 'tessera:profilo', nome: $('[data-conto-nome]', box).value, volto: A.nome(avatarBozza) }, location.origin);
        if (!f) {
            f = el('iframe', 'conto__tessera');
            f.title = T.tessera;
            f.loading = 'lazy';
            f.src = new URL(A.anteprima(avatarBozza).replace(/personaggi\/.*$/, 'tessera/index.html?incorpora'), location.href).href;
            f.addEventListener('load', () => setTimeout(manda, 50));
            posto.replaceChildren(f);
            $('[data-conto-nome]', box).addEventListener('input', manda);
        }
        manda();
    }

    function mostraProfilo() {
        doc.documentElement.classList.toggle('conto-dentro', !!profilo);
        if (!box) return;
        $('[data-conto-fuori]', box).hidden = !!profilo;
        $('[data-conto-dentro]', box).hidden = !profilo;
        if (!profilo) return;
        if (!avatarBozza) avatarBozza = A.normalizza(profilo.avatar);
        const nome = $('[data-conto-nome]', box);
        if (doc.activeElement !== nome) nome.value = profilo.nome;
        tessera();
        $('[data-conto-saldo]', box).textContent = profilo.saldo.toLocaleString(locale);
        const griglia = $('[data-conto-personaggi]', box);
        if (griglia && !griglia.children.length) {
            griglia.replaceChildren(...A.PERSONAGGI.map((_, i) => {
                const b = el('button', 'conto-personaggio'); b.type = 'button'; b.dataset.i = i;
                b.innerHTML = A.img({ personaggio: i }, T.personaggio(i + 1));
                b.addEventListener('click', () => { avatarBozza = { personaggio: i }; mostraProfilo(); });
                return b;
            }));
            const mia = el('button', 'conto-personaggio conto-personaggio--foto'); mia.type = 'button'; mia.dataset.fotoApri = '';
            mia.setAttribute('aria-haspopup', 'dialog');
            mia.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
            griglia.append(mia);
            window.OAKVX.foto?.vesti?.(mia);
        }
        griglia?.querySelectorAll('button[data-i]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.i) === avatarBozza.personaggio)));
    }

    async function caricaMovimenti() {
        const ul = box && $('[data-conto-movimenti]', box);
        if (!ul || !utente) return;
        const { data } = await sb.from('movimenti').select('delta, motivo, creato_il').order('creato_il', { ascending: false }).limit(6);
        ul.replaceChildren(...(data || []).map(m => {
            const li = el('li');
            const b = el('b', m.delta >= 0 ? 'piu' : 'meno', (m.delta > 0 ? '+' : '') + m.delta.toLocaleString(locale));
            li.append(el('span', null, T.motivi[m.motivo] || m.motivo), b); return li;
        }));
    }

    async function caricaClassifica() {
        const ol = $('[data-conto-classifica]');
        if (!ol) return;
        const { data, error } = await sb.from('profili').select('id, nome, avatar, saldo').order('saldo', { ascending: false }).limit(10);
        if (error) return;
        if (!data.length) { ol.replaceChildren(el('li', null, T.nessuno)); return; }
        ol.replaceChildren(...data.map(p => {
            const li = el('li');
            if (utente && p.id === utente.id) li.classList.add('io');
            const fig = el('span', 'conto-classifica__avatar'); fig.innerHTML = A.img(p.avatar, '');
            li.append(fig, el('span', 'conto-classifica__nome', p.nome + (utente && p.id === utente.id ? ` (${T.tu})` : '')), el('b', null, p.saldo.toLocaleString(locale)));
            return li;
        }));
    }

    /* ---------- amici ---------- */
    let amicizie = [], persone = {};
    async function caricaAmici() {
        if (!utente) return;
        const { data } = await sb.from('amicizie').select('id, da, a, stato');
        amicizie = data || [];
        const ids = [...new Set(amicizie.map(x => (x.da === utente.id ? x.a : x.da)))];
        persone = {};
        if (ids.length) {
            const { data: p } = await sb.from('profili').select('id, nome, avatar').in('id', ids);
            (p || []).forEach(x => { persone[x.id] = x; });
        }
        mostraAmici();
        window.dispatchEvent(new CustomEvent('oakvx:amici', { detail: [...amiciAccettati()] }));
    }
    // gli amici veri (richiesta accettata)
    const amiciAccettati = () => new Set(utente ? amicizie.filter(x => x.stato === 'accettata').map(x => (x.da === utente.id ? x.a : x.da)) : []);

    function mostraAmici() {
        const ul = box && $('[data-conto-amici]', box);
        if (!ul || !utente) return;
        const P = window.OAKVX.presenza;
        const riga = (x, altri) => {
            const id = x.da === utente.id ? x.a : x.da, p = persone[id] || { nome: '…', avatar: {} };
            const li = el('li', 'conto-amico');
            const fig = el('span', 'conto-amico__avatar'); fig.innerHTML = A.img(p.avatar, '');
            const testo = el('span', 'conto-amico__nome', p.nome);
            if (x.stato === 'accettata') {
                const on = !!(P && P.online(id));
                const pallino = el('span', 'conto-amico__stato', on ? T.online : T.offline);
                pallino.dataset.online = String(on);
                testo.append(pallino);
            }
            li.append(fig, testo);
            for (const [etichetta, fa, cls] of altri(id)) {
                const b = el('button', cls || 'conto__secondario', etichetta); b.type = 'button'; b.addEventListener('click', fa); li.append(b);
            }
            return li;
        };
        const accettate = amicizie.filter(x => x.stato === 'accettata');
        const ricevute = amicizie.filter(x => x.stato === 'attesa' && x.a === utente.id);
        const inviate = amicizie.filter(x => x.stato === 'attesa' && x.da === utente.id);
        const out = [];
        if (ricevute.length) out.push(el('li', 'conto-amici__titolo', T.ricevute));
        ricevute.forEach(x => out.push(riga(x, () => [[T.accetta, () => cambia(x, 'accetta'), 'conto__bottone'], [T.rifiuta, () => cambia(x, 'togli')]])));
        accettate.forEach(x => out.push(riga(x, id => {
            const on = P && P.online(id);
            const azioni = [];
            if (on) azioni.push([T.sfida, () => P.sfida(id), 'conto__bottone']);
            azioni.push([T.togli, () => cambia(x, 'togli')]);
            return azioni;
        })));
        if (inviate.length) out.push(el('li', 'conto-amici__titolo', T.inviate));
        inviate.forEach(x => out.push(riga(x, () => [[T.annulla, () => cambia(x, 'togli')]])));
        if (!out.length) out.push(el('li', 'conto-amici__vuoto', T.nessunAmico));
        ul.replaceChildren(...out);
    }

    async function cambia(x, cosa) {
        const altro = x.da === utente.id ? x.a : x.da;
        if (cosa === 'accetta') await sb.from('amicizie').update({ stato: 'accettata' }).eq('id', x.id);
        else await sb.from('amicizie').delete().eq('id', x.id);
        window.OAKVX.presenza && window.OAKVX.presenza.avvisaAmici(altro);
        caricaAmici();
    }

    /** Chiede l'amicizia a un profilo (per id o per nome, dal modulo). Restituisce un messaggio. */
    async function aggiungi({ id, nome }) {
        if (!utente) return '';
        if (!id) {
            const { data } = await sb.from('profili').select('id').eq('nome', nome).maybeSingle();
            if (!data) return T.nonTrovato;
            id = data.id;
        }
        if (id === utente.id) return T.seStesso;
        const { error } = await sb.from('amicizie').insert({ da: utente.id, a: id });
        if (error) return error.code === '23505' ? T.giaAmici : error.message;
        window.OAKVX.presenza && window.OAKVX.presenza.avvisaAmici(id);
        caricaAmici();
        return T.richiesta;
    }

    window.addEventListener('oakvx:presenti', mostraAmici);
    window.addEventListener('oakvx:amici-cambiati', caricaAmici);

    /* ---------- login ---------- */
    async function sessione(s) {
        utente = s ? s.user : null;
        // appena rientrati da Discord o da un'email: si apre la scheda del conto
        if (utente) { let apri = null; try { apri = localStorage.getItem(APRI); localStorage.removeItem(APRI); } catch {} if (apri) doc.getElementById('scheda-conto')?.click(); }
        await caricaProfilo();
        if (!utente) caricaClassifica();
        else if (profilo && !$('[data-conto-benvenuto]:not([hidden])')) tornaSeServe();
    }
    sb.auth.getSession().then(({ data }) => sessione(data.session));
    sb.auth.onAuthStateChange((evento, s) => { if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT') { avatarBozza = null; if ((s && s.user && s.user.id) !== (utente && utente.id)) sessione(s); } });

    // niente #conto qui: Supabase ci attacca i token dopo un altro #, e il client non li leggerebbe
    const ritorno = () => location.origin + location.pathname;
    const ricordaConto = () => { try { localStorage.setItem(APRI, '1'); } catch {} };

    if (box) {
        const stato = $('[data-conto-stato]', box);
        // tre modi per entrare: password, registrazione, link via email
        const modulo = $('[data-conto-accesso]', box);
        const modo = () => modulo.dataset.modoAttivo;
        const modi = $('[data-conto-modi]', box);
        const cursoreModi = () => { if (window.OAKVX.cursore && modi) requestAnimationFrame(() => window.OAKVX.cursore(modi, $('[aria-selected="true"]', modi))); };
        function mostraModo(m) {
            modulo.dataset.modoAttivo = m;
            box.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.modo === m)));
            cursoreModi();
            modulo.querySelectorAll('[data-solo]').forEach(x => { x.hidden = !x.dataset.solo.split(' ').includes(m); });
            const pw = modulo.password;
            pw.autocomplete = m === 'registrati' ? 'new-password' : 'current-password';
            annuncia(stato, '');
        }
        box.querySelectorAll('[data-modo]').forEach(b => b.addEventListener('click', () => mostraModo(b.dataset.modo)));
        mostraModo('entra');
        doc.addEventListener('mgp:scheda', cursoreModi);
        if (erroreRitorno) { annuncia(stato, T.ritornoNo + erroreRitorno); doc.getElementById('scheda-conto')?.click(); }
        const errore = err => {
            const m = (err && (err.code || err.message) || '').toLowerCase();
            if (m.includes('invalid_credentials') || m.includes('invalid login')) return T.credenziali;
            if (m.includes('email_not_confirmed') || m.includes('not confirmed')) return T.nonConfermata;
            if (m.includes('already') || m.includes('user_already_exists')) return T.giaRegistrato;
            if (m.includes('weak_password') || m.includes('password should')) return T.pwCorta;
            if (m.includes('over_email_send_rate_limit') || m.includes('email rate')) return T.troppeMail;
            if (m.includes('rate') || m.includes('too many')) return T.troppe;
            return T.erroreMail;
        };
        modulo.addEventListener('submit', async e => {
            e.preventDefault();
            const email = modulo.email.value.trim(), password = modulo.password.value;
            const bottone = $('[data-conto-invia]', modulo);
            bottone.disabled = true;
            try { if (dopoQui) localStorage.setItem(DOPO, dopoQui); } catch {}
            try {
                if (modo() === 'entra') {
                    const { error } = await sb.auth.signInWithPassword({ email, password });
                    if (error) annuncia(stato, errore(error));
                } else if (modo() === 'registrati') {
                    if (password.length < 8) { annuncia(stato, T.pwCorta); return; }
                    const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: ritorno() } });
                    // con un'email già registrata Supabase risponde senza errore ma senza identità
                    if (error) annuncia(stato, errore(error));
                    else if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) annuncia(stato, T.giaRegistrato);
                    else if (!data.session) { ricordaConto(); annuncia(stato, T.registrato); }
                }
            } finally { bottone.disabled = false; }
        });
        $('[data-conto-dimenticata]', box)?.addEventListener('click', async () => {
            const email = modulo.email.value.trim();
            if (!email) { annuncia(stato, T.scriviMail); modulo.email.focus(); return; }
            ricordaConto();
            const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: ritorno() });
            annuncia(stato, error ? errore(error) : T.recupero);
        });
        // nuova password: dopo il link di recupero, o quando la si vuole impostare dal conto
        const nuova = $('[data-conto-nuova]', box);
        const apriNuova = () => { nuova.hidden = false; setTimeout(() => nuova.password.focus(), 100); };
        sb.auth.onAuthStateChange(evento => { if (evento === 'PASSWORD_RECOVERY') { doc.getElementById('scheda-conto')?.click(); apriNuova(); } });
        $('[data-conto-imposta]', box)?.addEventListener('click', apriNuova);
        nuova.addEventListener('submit', async e => {
            e.preventDefault();
            const { error } = await sb.auth.updateUser({ password: nuova.password.value });
            annuncia($('[data-conto-nuova-esito]', box), error ? errore(error) : T.pwSalvata);
            if (!error) { nuova.password.value = ''; setTimeout(() => { nuova.hidden = true; }, 1500); }
        });
        $('[data-conto-discord]', box)?.addEventListener('click', async () => {
            try { if (dopoQui) localStorage.setItem(DOPO, dopoQui); } catch {}
            ricordaConto();
            const { error } = await sb.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: ritorno() } });
            if (error) annuncia(stato, T.discordNo);
        });
        $('[data-conto-esci]', box)?.addEventListener('click', () => sb.auth.signOut());
        $('[data-conto-caso]', box)?.addEventListener('click', () => { avatarBozza = A.aCaso(); mostraProfilo(); });
        $('[data-conto-salva]', box)?.addEventListener('submit', async e => {
            e.preventDefault();
            const nome = $('[data-conto-nome]', box).value.trim();
            const esito = $('[data-conto-esito]', box);
            if (!/^[A-Za-z0-9_.]{3,20}$/.test(nome)) { annuncia(esito, T.nomeNo); return; }
            const { error } = await sb.from('profili').update({ nome, avatar: avatarBozza }).eq('id', utente.id);
            if (error) { annuncia(esito, error.code === '23505' ? T.nomePreso : error.message); return; }
            annuncia(esito, T.salvato);
            avatarBozza = null;
            await caricaProfilo();
            tornaSeServe();
        });
        $('[data-conto-aggiungi]', box)?.addEventListener('submit', async e => {
            e.preventDefault();
            const campo = e.target.nome;
            annuncia($('[data-conto-amici-esito]', box), await aggiungi({ nome: campo.value.trim() }));
            campo.value = '';
        });
    }

    /* ---------- classifiche per gioco (tabella punteggi, docs/supabase/002_classifiche_per_gioco.sql) ---------- */
    async function registraPartita(gioco, esito) {
        if (!utente) return;
        try {
            await sb.rpc('registra_partita', { gioco, livello: esito.livello || '', vinta: !!esito.vinta, tempo: Number.isInteger(esito.tempo) ? esito.tempo : null });
        } catch {}
    }
    async function classificaGioco(gioco, tipo = 'vittorie', livello = '') {
        const vista = tipo === 'tempi' ? 'classifica_tempi' : 'classifica_vittorie';
        let q = sb.from(vista).select('nome, avatar, giocate, vinte, miglior_tempo').eq('gioco', gioco);
        if (tipo === 'tempi') q = q.eq('livello', livello);
        const { data, error } = await q.limit(10);
        return error ? null : data;
    }

    window.OAKVX.conto = { sb, registraPartita, classificaGioco, utente: () => utente, profilo: () => (profilo ? { id: profilo.id, nome: profilo.nome, avatar: A.normalizza(profilo.avatar) } : null), aggiungi, amici: amiciAccettati };
})();
