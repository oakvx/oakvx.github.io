/* Conto del Magazzino (Supabase): login con link via email o con Discord, profilo con nome e avatar,
   saldo dei gettoni tenuto dal database e classifica. Senza conto i giochi restano com'erano (gettoni nel browser).
   Il saldo si muove solo con le funzioni del database punta / incassa / ricarica (vedi docs/supabase/). */
(() => {
    'use strict';

    const URL_SB = 'https://zxqmjliflfwvddaburfw.supabase.co';
    const CHIAVE = 'sb_publishable_hsC1S7L0GEGwijKUdpIrlw_2JUp01nN';   // chiave pubblicabile: è fatta per stare nel sito

    const doc = window.document;
    if (!doc || !window.supabase || !window.OAKVX || !window.OAKVX.deposito) return;
    const en = doc.documentElement.lang === 'en';
    const locale = en ? 'en-GB' : 'it-IT';
    const T = en ? {
        mandato: 'Check your inbox: there’s a link to sign in.', erroreMail: 'That didn’t work. Check the address and try again in a minute.',
        discordNo: 'Discord sign-in isn’t switched on yet.', salvato: 'Saved.', nomeNo: '3–20 characters: letters, numbers, dot or underscore.',
        nomePreso: 'Someone already has that name.', esci: 'Sign out', sync: 'The database didn’t accept that move: the balance is back to the real one.',
        motivi: { puntata: 'Bet', vincita: 'Win', 'mano persa': 'Lost hand', ricarica: 'Top-up' }, tu: 'you', gettoni: 'chips', nessuno: 'Nobody here yet.'
    } : {
        mandato: 'Guarda nella posta: c’è un link per entrare.', erroreMail: 'Non è andata. Controlla l’indirizzo e riprova tra un minuto.',
        discordNo: 'L’accesso con Discord non è ancora attivo.', salvato: 'Salvato.', nomeNo: 'Da 3 a 20 caratteri: lettere, numeri, punto o trattino basso.',
        nomePreso: 'Quel nome ce l’ha già qualcuno.', esci: 'Esci', sync: 'Il database non ha accettato la mossa: il saldo torna quello vero.',
        motivi: { puntata: 'Puntata', vincita: 'Vincita', 'mano persa': 'Mano persa', ricarica: 'Ricarica' }, tu: 'tu', gettoni: 'gettoni', nessuno: 'Ancora nessuno.'
    };

    const sb = window.supabase.createClient(URL_SB, CHIAVE, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } });
    const dep = window.OAKVX.deposito.crea();
    const A = window.OAKVX.avatar;
    let utente = null, profilo = null;

    const $ = (s, r = doc) => r.querySelector(s);
    const box = $('[data-conto]');
    const annuncia = (el, testo) => { if (el) el.textContent = testo || ''; };

    /* ---------- saldo: il database ha l'ultima parola ---------- */
    function saldoVero(n) {
        if (!Number.isInteger(n)) return;
        dep.forza(n);
        window.dispatchEvent(new CustomEvent('oakvx:gettoni'));
        if (profilo) profilo.saldo = n;
        mostraProfilo();
    }

    // le mosse vanno al database una alla volta, nell'ordine in cui sono avvenute
    let coda = Promise.resolve();
    window.addEventListener('oakvx:movimento', e => {
        if (!utente) return;
        const { tipo, n } = e.detail || {};
        coda = coda.then(async () => {
            const chiamata = tipo === 'punta' ? sb.rpc('punta', { quanto: n }) : tipo === 'incassa' ? sb.rpc('incassa', { quanto: n }) : tipo === 'ricarica' ? sb.rpc('ricarica') : null;
            if (!chiamata) return;
            const { data, error } = await chiamata;
            if (error) { console.warn('conto:', error.message); await caricaProfilo(); annuncia($('[data-conto-sync]'), T.sync); return; }
            saldoVero(data);
            caricaMovimenti();
        });
    });

    /* ---------- profilo ---------- */
    async function caricaProfilo() {
        if (!utente) { profilo = null; mostraProfilo(); return; }
        const { data, error } = await sb.from('profili').select('id, nome, avatar, saldo, in_gioco').eq('id', utente.id).maybeSingle();
        if (error || !data) return;
        profilo = data;
        dep.forza(data.saldo);
        window.dispatchEvent(new CustomEvent('oakvx:gettoni'));
        mostraProfilo();
        caricaMovimenti();
        caricaClassifica();
    }

    let avatarBozza = null;
    function mostraProfilo() {
        doc.documentElement.classList.toggle('conto-dentro', !!profilo);
        if (!box) return;
        $('[data-conto-fuori]', box).hidden = !!profilo;
        $('[data-conto-dentro]', box).hidden = !profilo;
        if (!profilo) return;
        if (!avatarBozza) avatarBozza = A.normalizza(profilo.avatar);
        $('[data-conto-avatar]', box).innerHTML = A.svg(avatarBozza, profilo.nome);
        const nome = $('[data-conto-nome]', box);
        if (doc.activeElement !== nome) nome.value = profilo.nome;
        $('[data-conto-saldo]', box).textContent = profilo.saldo.toLocaleString(locale);
        box.querySelectorAll('[data-scelta]').forEach(el => {
            const k = el.dataset.scelta;
            el.querySelector('output').textContent = `${avatarBozza[k] + 1} / ${A.SCELTE[k].length}`;
        });
    }

    async function caricaMovimenti() {
        const ul = box && $('[data-conto-movimenti]', box);
        if (!ul || !utente) return;
        const { data } = await sb.from('movimenti').select('delta, motivo, saldo_dopo, creato_il').order('creato_il', { ascending: false }).limit(6);
        ul.replaceChildren(...(data || []).map(m => {
            const li = doc.createElement('li');
            const a = doc.createElement('span'); a.textContent = T.motivi[m.motivo] || m.motivo;
            const b = doc.createElement('b'); b.textContent = (m.delta > 0 ? '+' : '') + m.delta.toLocaleString(locale); b.className = m.delta >= 0 ? 'piu' : 'meno';
            li.append(a, b); return li;
        }));
    }

    async function caricaClassifica() {
        const ol = box && $('[data-conto-classifica]', box);
        if (!ol) return;
        const { data, error } = await sb.from('profili').select('id, nome, avatar, saldo').order('saldo', { ascending: false }).limit(10);
        if (error) return;
        if (!data.length) { const li = doc.createElement('li'); li.textContent = T.nessuno; ol.replaceChildren(li); return; }
        ol.replaceChildren(...data.map(p => {
            const li = doc.createElement('li');
            if (utente && p.id === utente.id) li.classList.add('io');
            const fig = doc.createElement('span'); fig.className = 'conto-classifica__avatar'; fig.innerHTML = A.svg(p.avatar, p.nome);
            const n = doc.createElement('span'); n.className = 'conto-classifica__nome'; n.textContent = p.nome + (utente && p.id === utente.id ? ` (${T.tu})` : '');
            const s = doc.createElement('b'); s.textContent = p.saldo.toLocaleString(locale);
            li.append(fig, n, s); return li;
        }));
    }

    /* ---------- login ---------- */
    async function sessione(s) {
        utente = s ? s.user : null;
        await caricaProfilo();
        if (!utente) caricaClassifica();
    }
    sb.auth.getSession().then(({ data }) => sessione(data.session));
    sb.auth.onAuthStateChange((evento, s) => { if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT') { avatarBozza = null; sessione(s); } });

    const ritorno = () => location.origin + location.pathname + '#conto';

    if (box) {
        const stato = $('[data-conto-stato]', box);
        $('[data-conto-form]', box)?.addEventListener('submit', async e => {
            e.preventDefault();
            const email = e.target.email.value.trim();
            const bottone = e.target.querySelector('button');
            bottone.disabled = true;
            const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: ritorno() } });
            bottone.disabled = false;
            annuncia(stato, error ? T.erroreMail : T.mandato);
        });
        $('[data-conto-discord]', box)?.addEventListener('click', async () => {
            const { error } = await sb.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: ritorno() } });
            if (error) annuncia(stato, T.discordNo);
        });
        $('[data-conto-esci]', box)?.addEventListener('click', () => sb.auth.signOut());

        // editor dell'avatar: frecce per ogni scelta, "a caso", salva
        box.querySelectorAll('[data-scelta]').forEach(el => {
            const k = el.dataset.scelta;
            el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
                const n = A.SCELTE[k].length;
                avatarBozza[k] = (avatarBozza[k] + (b.dataset.verso === '-' ? n - 1 : 1)) % n;
                mostraProfilo();
            }));
        });
        $('[data-conto-caso]', box)?.addEventListener('click', () => { avatarBozza = A.aCaso(); mostraProfilo(); });
        $('[data-conto-salva]', box)?.addEventListener('submit', async e => {
            e.preventDefault();
            const nome = $('[data-conto-nome]', box).value.trim();
            const esito = $('[data-conto-esito]', box);
            if (!/^[A-Za-z0-9_.]{3,20}$/.test(nome)) { annuncia(esito, T.nomeNo); return; }
            const { error } = await sb.from('profili').update({ nome, avatar: avatarBozza }).eq('id', utente.id);
            if (error) { annuncia(esito, error.code === '23505' ? T.nomePreso : error.message); return; }
            annuncia(esito, T.salvato);
            await caricaProfilo();
        });
    }

    window.OAKVX.conto = { sb, utente: () => utente, profilo: () => profilo };
})();
