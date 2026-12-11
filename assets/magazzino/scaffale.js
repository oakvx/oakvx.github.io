/* Lo scaffale del Magazzino: le casse sui ripiani (HTML generato da scripts/genera_inventario.py), i filtri per
   categoria, l'evidenziazione (ricerca e Modalità avanzata) e l'apertura: la cassa esce dal ripiano, vola verso di te
   e si apre in un banco (<dialog data-banco>) con i dettagli e «Gioca».
   - «Salta animazione», Esc o un clic durante il volo la chiudono subito; la scelta si ricorda (oakvx-scaffale-salta-v1)
   - con «riduci movimento» (html.calm) o qualità bassa il banco si apre e basta
   - senza JS ogni cassa aperta è un link al suo gioco
   OAKVX.qualita: 'alta' | 'media' | 'bassa' (calcolaQualita è pura, test in test/sito/magazzino-scaffale.test.mjs). */
(() => {
    'use strict';

    const OAKVX = window.OAKVX || (window.OAKVX = {});

    /** Quanto effetto si può permettere il dispositivo. */
    function calcolaQualita({ memoria, core, risparmio, calmo } = {}) {
        if (risparmio) return 'bassa';
        if ((memoria && memoria <= 2) || (core && core <= 4 && memoria && memoria <= 4)) return 'bassa';
        if (calmo) return 'media';
        if ((memoria == null || memoria >= 6) && (core == null || core >= 6)) return 'alta';
        return 'media';
    }
    /** Le tre fasi dell'apertura, come frazioni della durata. */
    const fasiApertura = () => [{ nome: 'estrai', da: 0, a: .25 }, { nome: 'vola', da: .25, a: .7 }, { nome: 'apri', da: .7, a: 1 }];
    OAKVX.scaffaleCalcoli = { calcolaQualita, fasiApertura };

    const doc = window.document;
    const radice = doc && doc.documentElement;
    if (radice && window.navigator) {
        const n = window.navigator;
        OAKVX.qualita = calcolaQualita({ memoria: n.deviceMemory, core: n.hardwareConcurrency, risparmio: n.connection && n.connection.saveData, calmo: radice.classList.contains('calm') });
        radice.classList.add('q-' + OAKVX.qualita);
    }
    const box = doc && doc.querySelector && doc.querySelector('[data-scaffale]');
    if (!box) return;

    const en = radice.lang === 'en';
    const L = en ? 'en' : 'it';
    const T = en
        ? { cat: 'Category', posto: 'Position', stato: 'Status', giocatori: 'Players', gioca: n => `Play ${n}`, bay: 'bay', slot: 'slot', shelf: 'shelf' }
        : { cat: 'Categoria', posto: 'Posizione', stato: 'Stato', giocatori: 'Giocatori', gioca: n => `Gioca a ${n}`, bay: 'campata', slot: 'posto', shelf: 'ripiano' };
    const STATI = en ? { aperta: 'Available', 'in-arrivo': 'Coming', manutenzione: 'Under maintenance' } : { aperta: 'Disponibile', 'in-arrivo': 'In arrivo', manutenzione: 'In manutenzione' };
    const CHIAVE_SALTA = 'oakvx-scaffale-salta-v1';
    const calmo = () => radice.classList.contains('calm');
    const inv = OAKVX.inventario || { giochi: [], categorie: [], posizioni: [] };
    const casse = [...box.querySelectorAll('[data-cassa]')];
    const cassa = id => casse.find(c => c.dataset.cassa === id);

    /* ------------------------------------------------ filtri */
    const filtri = [...box.querySelectorAll('[data-filtro]')];
    function filtra(categoria) {
        filtri.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.filtro || null) === (categoria || null))));
        casse.forEach(c => { c.hidden = !!categoria && c.dataset.categoria !== categoria; });
        box.querySelectorAll('.ripiano').forEach(r => { r.hidden = ![...r.querySelectorAll('[data-cassa]')].some(c => !c.hidden); });
    }
    filtri.forEach(b => b.addEventListener('click', () => { pulisci(); filtra(b.dataset.filtro || null); }));

    /* ------------------------------------------------ evidenziare */
    function evidenzia(ids, { scorri = true } = {}) {
        const trovate = (ids || []).map(cassa).filter(Boolean);
        if (!trovate.length) { pulisci(); return 0; }
        filtra(null);
        casse.forEach(c => { const si = trovate.includes(c); c.toggleAttribute('data-trovata', si); c.toggleAttribute('data-spenta', !si); });
        box.classList.add('scaffale--cerca');
        if (scorri) trovate[0].scrollIntoView({ behavior: calmo() ? 'auto' : 'smooth', block: 'center' });
        doc.dispatchEvent(new CustomEvent('mgp:evidenzia', { detail: trovate.map(c => c.dataset.cassa) }));
        return trovate.length;
    }
    function pulisci() {
        casse.forEach(c => { c.removeAttribute('data-trovata'); c.removeAttribute('data-spenta'); });
        box.classList.remove('scaffale--cerca');
    }

    /* ------------------------------------------------ il banco */
    const banco = doc.querySelector('[data-banco]'), volo = doc.querySelector('[data-banco-volo]');
    const $b = s => banco.querySelector(s);
    let aperta = null, animazione = null;

    function riempi(g) {
        const pos = inv.posizioni.find(p => p.codice === g.codice) || {};
        const cat = inv.categorie.find(c => c.id === g.categoria);
        $b('[data-banco-codice]').textContent = g.codice;
        $b('[data-banco-nome]').textContent = g.nome[L];
        $b('[data-banco-riga]').textContent = g.riga[L];
        const righe = [[T.cat, cat ? cat.nome[L] : g.categoria], [T.posto, `${pos.corsia || ''} · ${T.bay} ${pos.campata} · ${T.slot} ${pos.posto}`],
            [T.giocatori, g.giocatori[0] === g.giocatori[1] ? String(g.giocatori[0]) : g.giocatori.join('–')], [T.stato, STATI[g.stato] || g.stato]];
        $b('[data-banco-dati]').replaceChildren(...righe.flatMap(([k, v]) => { const dt = doc.createElement('dt'), dd = doc.createElement('dd'); dt.textContent = k; dd.textContent = v; return [dt, dd]; }));
        const gioca = $b('[data-banco-gioca]'), chiusa = $b('[data-banco-chiusa]');
        const link = cassa(g.id) && cassa(g.id).querySelector('a.cassa__presa');
        gioca.hidden = !link; chiusa.hidden = !!link;
        if (link) { gioca.href = link.href; gioca.textContent = T.gioca(g.nome[L]); }
        const copia = cassa(g.id).querySelector('.cassa3d').cloneNode(true);
        $b('[data-banco-cassa]').replaceChildren(copia);
    }

    function saltaSempre() { try { return localStorage.getItem(CHIAVE_SALTA) === '1'; } catch { return false; } }

    async function apri(id, { salta = false } = {}) {
        const g = inv.giochi.find(x => x.id === id), el = cassa(id);
        if (!g || !el || !banco || banco.open || animazione) return;
        aperta = el;
        riempi(g);
        const diretto = salta || calmo() || saltaSempre() || OAKVX.qualita === 'bassa' || !el.animate;
        if (!diretto) await vola(el);
        banco.showModal();
        banco.classList.toggle('banco--diretto', diretto);
        requestAnimationFrame(() => banco.classList.add('banco--aperto'));
        const gioca = $b('[data-banco-gioca]');
        (gioca.hidden ? $b('[data-banco-chiudi]') : gioca).focus({ preventScroll: true });
    }

    /* La cassa esce dal ripiano, vola al centro dello schermo e il coperchio si apre. */
    function vola(el) {
        const sorgente = el.querySelector('.cassa3d');
        const r = sorgente.getBoundingClientRect();
        const clone = sorgente.cloneNode(true);
        const guscio = doc.createElement('div');
        guscio.className = 'banco-volo__cassa';
        Object.assign(guscio.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
        guscio.append(clone);
        volo.append(guscio); volo.hidden = false;
        el.classList.add('cassa--fuori');
        const dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight * .42 - (r.top + r.height / 2);
        const s = Math.min(2.1, (innerWidth * .62) / r.width);
        const durata = 900, f = fasiApertura();
        const corpo = guscio.animate([
            { transform: 'translate(0,0) scale(1)', offset: 0 },
            { transform: 'translate(0,-14px) scale(1.06)', offset: f[0].a },
            { transform: `translate(${dx}px,${dy}px) scale(${s})`, offset: f[1].a },
            { transform: `translate(${dx}px,${dy}px) scale(${s})`, offset: 1 }
        ], { duration: durata, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
        const lid = clone.querySelector('.cassa3d__sopra');
        const coperchio = lid && lid.animate([
            { transform: getComputedStyle(lid).transform, offset: 0 },
            { transform: getComputedStyle(lid).transform, offset: f[2].da },
            { transform: getComputedStyle(lid).transform + ' rotateX(-110deg)', offset: 1 }
        ], { duration: durata, easing: 'ease-in-out', fill: 'forwards' });
        animazione = { finisci() { corpo.finish(); if (coperchio) coperchio.finish(); } };
        return corpo.finished.catch(() => {}).then(() => {
            animazione = null;
            volo.hidden = true; guscio.remove();
        });
    }

    function chiudi() {
        if (!banco.open) return;
        banco.classList.remove('banco--aperto');
        banco.close();
    }
    if (banco) {
        banco.addEventListener('close', () => {
            if (aperta) { aperta.classList.remove('cassa--fuori'); const p = aperta.querySelector('.cassa__presa'); if (p) p.focus({ preventScroll: true }); }
            aperta = null;
        });
        banco.addEventListener('click', e => { if (e.target === banco) chiudi(); });
        $b('[data-banco-chiudi]').addEventListener('click', chiudi);
    }
    if (volo) {
        volo.addEventListener('click', e => {
            if (e.target.closest('[data-banco-salta]')) { try { localStorage.setItem(CHIAVE_SALTA, '1'); } catch {} }
            if (animazione) animazione.finisci();
        });
        doc.addEventListener('keydown', e => { if (e.key === 'Escape' && animazione) animazione.finisci(); });
    }

    // un clic su una cassa la apre nel banco; con Ctrl/⌘/Maiusc o il tasto centrale il link fa il suo mestiere
    casse.forEach(c => {
        const presa = c.querySelector('.cassa__presa');
        if (!presa) return;
        presa.addEventListener('click', e => {
            if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            apri(c.dataset.cassa);
        });
    });

    OAKVX.scaffale = { evidenzia, pulisci, filtra, apri, chiudi };
})();
