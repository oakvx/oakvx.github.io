/* Cursori condivisi: i puntatori degli altri visitatori della stessa pagina, come piccole frecce anonime.
   Canale Supabase Realtime "cursori", solo broadcast: niente tabelle, niente presenza, niente salvataggi.
   Esce dal browser { k, x, y, p }: un codice a caso valido finché la scheda è aperta, la posizione
   normalizzata in [0, 1] e il percorso della pagina. Nessun nome, nessun conto, nessun id vero.
   Spento con touch o senza hover, in calma, nei giochi e con "Nascondi i cursori" (ricordato).
   Se Supabase non risponde non succede niente. */

const URL_SB = 'https://zxqmjliflfwvddaburfw.supabase.co';
const CHIAVE = 'sb_publishable_hsC1S7L0GEGwijKUdpIrlw_2JUp01nN';   // la stessa chiave pubblicabile di magazzino/conto.js
const INTERVALLO = 80;      // ms tra due invii
const MASSIMO = 12;         // cursori in vista
const SCADENZA = 5000;      // ms senza notizie: il cursore sparisce
const CHIAVE_MEMORIA = 'cursori';

const doc = document;
const root = doc.documentElement;
const en = root.lang === 'en';
const ETICHETTA = en ? { nascondi: 'Hide cursors', mostra: 'Show cursors' } : { nascondi: 'Nascondi i cursori', mostra: 'Mostra i cursori' };

/* i giochi (Magazzino escluso l'ingresso, gioco 3D) non li vogliono */
const percorso = location.pathname.replace(/^\/en(?=\/|$)/, '').replace(/index\.html$/, '').replace(/\/?$/, '/');
const gioco = /^\/(magazzino\/[^/]+|gioco)\//.test(percorso);

function avvia() {
    const C = window.OAKVX && window.OAKVX.cursoriCalcoli;
    if (gioco || !C) return;
    const fine = matchMedia('(pointer: fine) and (hover: hover)');
    if (!fine.matches) return;

    const memoria = {
        leggi() { try { return localStorage.getItem(CHIAVE_MEMORIA) === 'off'; } catch { return false; } },
        scrivi(spento) { try { localStorage.setItem(CHIAVE_MEMORIA, spento ? 'off' : 'on'); } catch {} }
    };
    let nascosti = memoria.leggi();
    const mio = Math.random().toString(36).slice(2, 10);
    const altri = {};            // k → { t, x, y, el }
    let sb = null, canale = null, pronto = false, avviando = false, strato = null;
    let ultimo = 0, attesa = 0, daInviare = null, disegno = 0, pulizia = 0;

    const calmo = () => root.classList.contains('calm') || root.classList.contains('paused');
    const attivo = () => !nascosti && !calmo() && !doc.hidden;

    /* ---- comando nel menu ---- */
    const bottoni = [...doc.querySelectorAll('[data-cursori-toggle]')];
    function etichette() {
        for (const b of bottoni) {
            b.hidden = false;
            b.setAttribute('aria-pressed', String(nascosti));
            const l = b.querySelector('[data-cursori-label]') || b;
            l.textContent = nascosti ? ETICHETTA.mostra : ETICHETTA.nascondi;
        }
    }
    for (const b of bottoni) b.addEventListener('click', () => { nascosti = !nascosti; memoria.scrivi(nascosti); etichette(); aggiorna(); });
    etichette();

    /* ---- disegno ---- */
    function creaStrato() {
        if (strato) return strato;
        strato = doc.createElement('div');
        strato.className = 'cursori';
        strato.setAttribute('aria-hidden', 'true');
        doc.body.appendChild(strato);
        return strato;
    }
    function freccia() {
        const el = doc.createElement('span');
        el.className = 'cursore';
        el.innerHTML = '<svg viewBox="0 0 16 22" width="16" height="22" focusable="false"><path d="M1.5 1.5v16l4.4-4.1 3 6.6 2.9-1.3-3-6.5h6z"/></svg>';
        return el;
    }
    function disegna() {
        disegno = 0;
        const tieni = new Set(C.limita(altri, MASSIMO));
        for (const k of Object.keys(altri)) {
            const c = altri[k];
            if (!tieni.has(k)) { if (c.el) c.el.remove(); delete altri[k]; continue; }
            if (!c.el) { c.el = freccia(); creaStrato().appendChild(c.el); }
            c.el.style.transform = `translate3d(${(c.x * innerWidth).toFixed(1)}px, ${(c.y * innerHeight).toFixed(1)}px, 0)`;
        }
    }
    const pianifica = () => { if (!disegno) disegno = requestAnimationFrame(disegna); };
    function svuota() {
        for (const k of Object.keys(altri)) { if (altri[k].el) altri[k].el.remove(); delete altri[k]; }
        if (strato) { strato.remove(); strato = null; }
    }
    function sfoltisci() {
        const ora = Date.now();
        let cambiato = false;
        for (const k of Object.keys(altri)) if (ora - altri[k].t > SCADENZA) { if (altri[k].el) altri[k].el.remove(); delete altri[k]; cambiato = true; }
        if (cambiato && !Object.keys(altri).length && strato) { strato.remove(); strato = null; }
    }

    /* ---- rete ---- */
    function ricevi({ payload }) {
        if (!attivo() || !payload || typeof payload.k !== 'string' || payload.k.length > 16 || payload.k === mio) return;
        if (payload.p !== percorso) return;
        const k = payload.k;
        if (payload.off) { if (altri[k]) { if (altri[k].el) altri[k].el.remove(); delete altri[k]; } return; }
        if (typeof payload.x !== 'number' || typeof payload.y !== 'number') return;
        const n = C.normalizza(payload.x, payload.y, 1, 1);
        const c = altri[k] || (altri[k] = {});
        c.t = Date.now(); c.x = n.x; c.y = n.y;
        // niente crescita senza limite: oltre il quadruplo del massimo si buttano i più vecchi
        if (Object.keys(altri).length > MASSIMO * 4) {
            const tieni = new Set(C.limita(altri, MASSIMO));
            for (const x of Object.keys(altri)) if (!tieni.has(x)) { if (altri[x].el) altri[x].el.remove(); delete altri[x]; }
        }
        pianifica();
    }

    function carica() {
        if (window.supabase) return Promise.resolve();
        return new Promise((ok, no) => {
            const s = doc.createElement('script');
            s.src = new URL('../vendor/supabase/supabase.js', import.meta.url).href;
            s.onload = ok; s.onerror = no;
            doc.head.appendChild(s);
        });
    }
    async function connetti() {
        if (canale || avviando) return;
        avviando = true;
        try {
            // sul Magazzino c'è già il client: lo stesso
            sb = window.OAKVX && window.OAKVX.conto && window.OAKVX.conto.sb;
            if (!sb) {
                await carica();
                if (!window.supabase) return;
                sb = window.supabase.createClient(URL_SB, CHIAVE, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, realtime: { params: { eventsPerSecond: 12 } } });
            }
            if (!attivo()) return;
            canale = sb.channel('cursori', { config: { broadcast: { self: false } } });
            canale.on('broadcast', { event: 'p' }, ricevi)
                .subscribe(s => { pronto = s === 'SUBSCRIBED'; });
            pulizia = setInterval(sfoltisci, 1000);
        } catch { canale = null; pronto = false; }
        finally { avviando = false; }
    }
    function chiudi() {
        clearInterval(pulizia); clearTimeout(attesa); daInviare = null;
        if (disegno) { cancelAnimationFrame(disegno); disegno = 0; }
        if (canale && sb) { try { canale.send({ type: 'broadcast', event: 'p', payload: { k: mio, p: percorso, off: 1 } }); } catch {} try { sb.removeChannel(canale); } catch {} }
        canale = null; pronto = false;
        svuota();
    }
    function aggiorna() {
        if (attivo()) { connetti(); }
        else chiudi();
    }

    function invia() {
        attesa = 0;
        if (!daInviare || !canale || !pronto || !attivo()) { daInviare = null; return; }
        const d = daInviare; daInviare = null;
        ultimo = performance.now();
        try { canale.send({ type: 'broadcast', event: 'p', payload: { k: mio, p: percorso, x: +d.x.toFixed(4), y: +d.y.toFixed(4) } }); } catch {}
    }
    doc.addEventListener('pointermove', e => {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        if (!canale || !pronto || !attivo()) return;
        daInviare = C.normalizza(e.clientX, e.clientY, innerWidth, innerHeight);
        if (attesa) return;
        attesa = setTimeout(invia, Math.max(0, INTERVALLO - (performance.now() - ultimo)));
    }, { passive: true });
    doc.documentElement.addEventListener('mouseleave', () => {
        daInviare = null;
        if (canale && pronto) try { canale.send({ type: 'broadcast', event: 'p', payload: { k: mio, p: percorso, off: 1 } }); } catch {}
    });

    new MutationObserver(aggiorna).observe(root, { attributes: true, attributeFilter: ['class'] });
    doc.addEventListener('visibilitychange', aggiorna);
    addEventListener('pagehide', chiudi);
    addEventListener('nero:movimento', aggiorna);
    addEventListener('resize', () => { if (strato) pianifica(); }, { passive: true });

    // dopo che la pagina si è assestata: il canale non serve ai primi secondi
    (window.requestIdleCallback || (f => setTimeout(f, 1500)))(aggiorna, { timeout: 4000 });
}

try { avvia(); } catch { /* il sito funziona senza */ }
