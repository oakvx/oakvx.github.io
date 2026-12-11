/* Il capannone del Magazzino, un easter egg: la scena 3D (magazzino3d.js) con la barra in HTML, la tastiera e le battute
   del magazziniere. Non sta nella vista principale: si apre in un <dialog data-capannone> solo dal cordino nascosto
   sullo scaffale, cercando «capannone» o «luce», o dalla Modalità avanzata (SELECT * FROM capannone).
   three.js e i modelli si scaricano solo alla prima apertura; chiuso il dialog la scena smette di disegnare
   (il suo IntersectionObserver la ferma). Senza WebGL, o con qualità bassa, il cordino non compare. */
(() => {
    'use strict';

    const doc = window.document;
    const sezione = doc && doc.querySelector && doc.querySelector('[data-magazzino-3d]');
    if (!sezione) return;
    const qui = doc.currentScript && doc.currentScript.src;
    const en = doc.documentElement.lang === 'en';
    const lingua = en ? 'en' : 'it';

    const BATTUTE = en ? {
        luce: 'Finally. The light.',
        idle: ['Come and play. It’s free anyway.', 'Go on, pick one. I’m not going anywhere.', 'Nothing to pay. Think about it.', 'Those boxes won’t open themselves.'],
        chiusa: 'That one’s still packed. Come back later.'
    } : {
        luce: 'Eh. Finalmente la luce.',
        idle: ['Venite a giocare. Tanto è gratis.', 'Scegliete pure. Io sto qui.', 'Non si paga niente. Pensateci.', 'Le casse non si aprono da sole.'],
        chiusa: 'Quella è ancora imballata. Torna dopo.'
    };

    // la battuta di ogni cassa sta nell'inventario (assets/magazzino/dati/inventario.json)
    BATTUTE.casse = {};
    ((window.OAKVX && window.OAKVX.inventario && window.OAKVX.inventario.giochi) || []).forEach(g => { if (g.battuta) BATTUTE.casse[g.id] = g.battuta[lingua]; });

    function webgl() { try { const c = doc.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
    const dialogo = doc.querySelector('[data-capannone]');
    const cordinoScaffale = doc.querySelector('[data-capannone-cordino]');
    const OAKVX = window.OAKVX || (window.OAKVX = {});
    if (!dialogo || !webgl() || !qui || /[?&]tavolo=2d/.test(location.search)) { OAKVX.capannone = { apri() { return false; } }; return; }

    // il testo di ogni cassa si legge dall'elenco in HTML, già nella lingua giusta
    const dalla = {};
    doc.querySelectorAll('[data-cassa]').forEach(li => {
        dalla[li.dataset.cassa] = { nome: (li.querySelector('.cassa__nome, .gioco-card__nome') || {}).textContent || '', riga: (li.querySelector('.cassa__riga, .gioco-card__riga') || {}).textContent || '' };
    });

    const scenaEl = sezione.querySelector('.mg3d__scena'), nomeEl = sezione.querySelector('.mg3d__nome'), rigaEl = sezione.querySelector('.mg3d__riga');
    const prec = sezione.querySelector('[data-prec]'), succ = sezione.querySelector('[data-succ]'), gioca = sezione.querySelector('[data-gioca]'), cordino = sezione.querySelector('[data-cordino]');
    const nav = sezione.querySelector('.mg3d__nav');
    const CHIAVE = 'oakvx-magazzino-luce';
    // dentro una pagina chiara il capannone parte con la luce accesa
    let giaAcceso = true;
    try { giaAcceso = sessionStorage.getItem(CHIAVE) !== '0'; } catch {}
    const calmo = () => doc.documentElement.classList.contains('calm');

    async function avvia() {
        const [{ creaMagazzino }] = await Promise.all([import(new URL('magazzino3d.js', qui).href)]);
        sezione.hidden = false;
        const K = window.OAKVX.corsia, CASSE = K.CASSE;
        const aperte = CASSE.map((c, i) => (c.aperta ? i : -1)).filter(i => i >= 0);
        const scena = await creaMagazzino(scenaEl, { acceso: giaAcceso, lingua });

        const mostraNav = acceso => { cordino.hidden = acceso; nav.hidden = !acceso; };
        mostraNav(scena.acceso());
        let ultimaBattuta = 0, parlando = false;
        const dice = async t => { if (parlando) return; parlando = true; ultimaBattuta = Date.now(); try { await scena.parla(t); } finally { parlando = false; } };

        function mostra(i) {
            const c = CASSE[i], d = dalla[c.id] || {};
            nomeEl.textContent = d.nome || (en ? c.nomeEn : c.nome);
            rigaEl.textContent = d.riga || '';
            gioca.href = new URL(c.href, location.href).href;
            gioca.hidden = false;
            gioca.setAttribute('aria-label', (en ? 'Play ' : 'Gioca a ') + nomeEl.textContent);
        }
        scena.su('seleziona', i => { mostra(i); setTimeout(() => { if (scena.selezionata() === i) dice(BATTUTE.casse[CASSE[i].id]); }, 500); });
        scena.su('gioca', () => { gioca.click(); });
        scena.su('chiusa', () => { dice(BATTUTE.chiusa); });

        const vai = verso => {
            const k = aperte.indexOf(scena.selezionata());
            scena.seleziona(aperte[Math.min(aperte.length - 1, Math.max(0, (k < 0 ? (verso > 0 ? -1 : aperte.length) : k) + verso))]);
        };
        prec.addEventListener('click', () => vai(-1));
        succ.addEventListener('click', () => vai(1));
        sezione.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight') { e.preventDefault(); vai(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); vai(-1); }
        });

        async function accendi() {
            cordino.disabled = true;
            await scena.accendi();
            try { sessionStorage.setItem(CHIAVE, '1'); } catch {}
            mostraNav(true);
            rigaEl.textContent = '';
            nomeEl.textContent = en ? 'Pick a crate' : 'Scegli una cassa';
            gioca.hidden = true;
            succ.focus({ preventScroll: true });
            dice(BATTUTE.luce);
        }
        cordino.addEventListener('click', accendi);
        // un clic sulla scena al buio accende: la scena lo segnala accendendosi
        const aspettaLuce = setInterval(() => { if (scena.acceso() && nav.hidden) { clearInterval(aspettaLuce); try { sessionStorage.setItem(CHIAVE, '1'); } catch {} mostraNav(true); nomeEl.textContent = en ? 'Pick a crate' : 'Scegli una cassa'; gioca.hidden = true; dice(BATTUTE.luce); } }, 200);
        if (scena.acceso()) { nomeEl.textContent = en ? 'Pick a crate' : 'Scegli una cassa'; gioca.hidden = true; setTimeout(() => dice(BATTUTE.idle[0]), 900); }

        // nel corridoio camminano solo io e i miei amici collegati in questo momento (presenza.js + amicizie accettate)
        const T2 = en ? { sfida: 'Challenge to Scopa' } : { sfida: 'Sfida a Scopa' };
        let io = window.OAKVX.conto && window.OAKVX.conto.profilo ? window.OAKVX.conto.profilo() : null, tutti = [], presenti = [], ultimaX = null;
        let amici = new Set(window.OAKVX.conto && window.OAKVX.conto.amici ? window.OAKVX.conto.amici() : []);
        const filtra = () => { presenti = tutti.filter(p => amici.has(p.id)); aggiornaGiocatori(); };
        const Av = () => window.OAKVX.avatar;
        function aggiornaGiocatori() {
            if (!Av()) return;
            const lista = presenti.map(p => ({ id: p.id, nome: p.nome, modello: Av().modello({ personaggio: p.personaggio }), x: p.x }));
            if (io) lista.push({ id: io.id, nome: io.nome, modello: Av().modello(io.avatar), x: scena.posizione(), io: true });
            scena.giocatori(lista);
        }
        window.addEventListener('oakvx:presenti', e => { tutti = e.detail || []; filtra(); });
        window.addEventListener('oakvx:amici', e => { amici = new Set(e.detail || []); filtra(); });
        window.addEventListener('oakvx:conto', e => { io = e.detail; if (!io) amici = new Set(); filtra(); });
        aggiornaGiocatori();
        setInterval(() => {
            const x = scena.posizione();
            if (ultimaX !== null && Math.abs(x - ultimaX) < .05) return;
            ultimaX = x;
            window.dispatchEvent(new CustomEvent('oakvx:posizione', { detail: { x } }));
            aggiornaGiocatori();
        }, 300);

        const menu = doc.createElement('div');
        menu.className = 'mg3d__menu'; menu.hidden = true; menu.setAttribute('role', 'menu');
        scenaEl.append(menu);
        scena.su('giocatore', g => {
            const p = presenti.find(x => x.id === g.id);
            if (!p) return;
            const nome = doc.createElement('b'); nome.textContent = p.nome;
            const sfida = doc.createElement('button'); sfida.type = 'button'; sfida.setAttribute('role', 'menuitem'); sfida.textContent = T2.sfida;
            sfida.addEventListener('click', () => { menu.hidden = true; window.OAKVX.presenza && window.OAKVX.presenza.sfida(p.id); });
            menu.replaceChildren(nome, sfida);
            menu.style.left = g.px + 'px'; menu.style.top = g.py + 'px';
            menu.hidden = false;
            sfida.focus({ preventScroll: true });
        });
        doc.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true; }, true);
        menu.addEventListener('keydown', e => { if (e.key === 'Escape') menu.hidden = true; });

        // ogni tanto il magazziniere dice qualcosa, senza alzare la testa
        setInterval(() => {
            if (doc.hidden || !dialogo.open || parlando || !scena.acceso() || Date.now() - ultimaBattuta < 12000) return;
            const r = scenaEl.getBoundingClientRect();
            if (r.bottom < 0 || r.top > innerHeight) return;
            dice(BATTUTE.idle[Math.floor(Math.random() * BATTUTE.idle.length)]);
        }, 3000);
    }

    let pronta = null;
    OAKVX.capannone = {
        /** Apre il capannone (la prima volta lo costruisce). */
        apri() {
            if (!dialogo.open) dialogo.showModal();
            if (!pronta) pronta = avvia().catch(e => { console.warn('capannone non disponibile:', e); dialogo.close(); pronta = null; });
            return true;
        },
        chiudi() { if (dialogo.open) dialogo.close(); }
    };
    dialogo.querySelector('[data-capannone-chiudi]').addEventListener('click', () => OAKVX.capannone.chiudi());
    dialogo.addEventListener('close', () => { if (cordinoScaffale) cordinoScaffale.focus({ preventScroll: true }); });
    if (cordinoScaffale && !doc.documentElement.classList.contains('q-bassa')) {
        cordinoScaffale.hidden = false;
        cordinoScaffale.addEventListener('click', () => { cordinoScaffale.classList.add('tirato'); setTimeout(() => cordinoScaffale.classList.remove('tirato'), 600); OAKVX.capannone.apri(); });
    }
})();
