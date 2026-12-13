/* Tessera del Magazzino. Gira dentro un iframe aperto da apri.js: legge lingua, calma e profilo
   dalla pagina che la ospita, non fa richieste sue. La tessera personale resta in questo browser,
   una per profilo (e una per l'ospite). */
(() => {
    'use strict';
    const ospite = window.parent;
    const radice = ospite.document.documentElement;
    const inglese = radice.lang === 'en';
    const calmo = radice.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calmo) document.documentElement.classList.add('calm');
    const profilo = ospite.OAKVX?.conto?.profilo?.();
    // ?incorpora: solo la tessera, dentro il conto; nome e personaggio arrivano dal conto mentre li scegli
    const incorporata = new URLSearchParams(location.search).has('incorpora');
    if (incorporata) document.documentElement.classList.add('incorporata');

    const EN = {
        'Nome': 'Name', 'Gioco': 'Game', 'Motto': 'Motto', 'Seme': 'Suit', 'Personaggio': 'Character',
        'Socio': 'Member', 'Tutti': 'All of them', 'Ospite': 'Guest',
        'Gira la tessera': 'Flip the card', 'Vedi il fronte': 'Show the front',
        'La mia tessera': 'My card', 'Inchiostro del timbro': 'Stamp ink', 'Salva la tessera': 'Save the card',
        'Resta su questo browser.': 'It stays in this browser.', 'Da salvare.': 'Not saved yet.',
        'Salvata.': 'Saved.', 'Questo browser non la può salvare.': 'This browser can’t save it.',
        'Scrivi un nome.': 'Write a name.', 'Di solito vinco.': 'I usually win.', 'Una partita e via.': 'Just one game.',
        'Se la trovi, riportala al Magazzino.': 'If found, bring it back to the Warehouse.',
        'Gira la tessera: dietro ci sono i miei link.': 'Flip the card: my links are on the back.',
        'Campo minato': 'Minesweeper', 'Solitario': 'Solitaire', 'Scala 40': 'Scala 40',
        'Cremisi': 'Crimson', 'Blu': 'Blue', 'Verde': 'Green', 'Nero': 'Black',
        'Fronte della tessera': 'Front of the card', 'Retro della tessera': 'Back of the card',
        'Ciao, sono io.': 'Hi, it’s me.',
    };
    const t = testo => (inglese && EN[testo]) || testo;
    if (inglese) {
        document.documentElement.lang = 'en';
        document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.textContent.trim()); });
        document.querySelectorAll('[aria-label]').forEach(el => el.setAttribute('aria-label', t(el.getAttribute('aria-label'))));
        document.querySelectorAll('option').forEach(o => { o.value = o.textContent; o.textContent = t(o.textContent); });
    }

    const $ = q => document.querySelector(q);
    const tessera = $('[data-tessera]'), fronte = $('.faccia--fronte'), retro = $('.faccia--retro');
    const modulo = $('[data-modulo]'), avviso = $('[data-avviso]'), gira = $('[data-gira]');
    const mia = $('[data-chi="mia"]'), mio = $('[data-chi="oakvx"]');

    const A = window.OAKVX.avatar;
    const volti = Object.fromEntries(A.PERSONAGGI.map((nome, personaggio) => [nome, A.anteprima({ personaggio })]));
    const INCHIOSTRI = [['Cremisi', '#c81035'], ['Blu', '#1f3a8a'], ['Verde', '#1d6b4f'], ['Nero', '#16120e']];
    let fotoOakvx = '../profilo/avatar.webp';

    /* ---------------------------------------------------- dati salvati */
    const CHIAVE = 'oakvx.tessera' + (profilo?.id ? '.' + profilo.id : '');
    let dati = {
        nome: profilo?.nome?.slice(0, 16) || t('Ospite'),
        volto: A.nome(profilo?.avatar || {}),
        gioco: 'Briscola', seme: '♥', motto: t('Di solito vinco.'), inchiostro: 0,
        numero: String(1000 + Math.floor(Math.random() * 9000)),
    };
    try {
        const s = JSON.parse(localStorage.getItem(CHIAVE));
        const scelta = (campo, v) => [...modulo.elements[campo].options].some(o => o.value === v);
        if (s && Object.hasOwn(volti, s.volto) && INCHIOSTRI[s.inchiostro] && /^\d{4}$/.test(s.numero)
            && typeof s.nome === 'string' && typeof s.motto === 'string' && scelta('gioco', s.gioco) && scelta('seme', s.seme)) dati = s;
    } catch {}
    for (const k of ['nome', 'gioco', 'seme', 'motto']) modulo.elements[k].value = dati[k];

    /* ---------------------------------------------------- disegno */
    let personale = true;
    const scrivi = (campo, testo) => document.querySelectorAll(`[data-campo="${campo}"]`).forEach(el => { el.textContent = testo; });
    /* Una sola descrizione della tessera, usata dal cartoncino in HTML e dalla scena 3D (tessera3d.js). */
    let vista = null;
    function disegna() {
        vista = personale ? {
            nome: dati.nome.trim() || t('Ospite'), gioco: t(dati.gioco), motto: dati.motto.trim() || t('Una partita e via.'),
            timbro: dati.seme + ' ' + t('Socio'), numero: dati.numero, retro: t('Se la trovi, riportala al Magazzino.'),
            inchiostro: INCHIOSTRI[dati.inchiostro][1], foto: volti[dati.volto], link: false,
        } : {
            nome: 'oakvx', gioco: t('Tutti'), motto: 'Gabriele Lucia, Sassuolo',
            timbro: '★ Staff', numero: '0001', retro: t('Ciao, sono io.'),
            inchiostro: INCHIOSTRI[0][1], foto: fotoOakvx, link: true,
        };
        vista.etichette = { nome: t('Nome'), gioco: t('Gioco'), motto: t('Motto'), numero: inglese ? 'Card no.' : 'Tessera n°' };
        for (const k of ['nome', 'gioco', 'motto', 'timbro', 'numero', 'retro']) scrivi(k, vista[k]);
        tessera.style.setProperty('--timbro', vista.inchiostro);
        $('[data-foto]').src = vista.foto;
        $('[data-link]').hidden = !vista.link;
        mia.querySelector('img').src = volti[dati.volto];
        mio.querySelector('img').src = fotoOakvx;
        modulo.querySelectorAll('[data-campo-scelta]').forEach(b => b.setAttribute('aria-pressed', String(dati[b.dataset.campoScelta]) === b.value));
        document.dispatchEvent(new CustomEvent('tessera:vista', { detail: vista }));
    }

    function bottone(campo, valore, etichetta, contenitore) {
        const b = document.createElement('button');
        b.type = 'button'; b.value = valore; b.dataset.campoScelta = campo;
        b.title = etichetta; b.setAttribute('aria-label', etichetta);
        b.onclick = () => { dati[campo] = campo === 'inchiostro' ? Number(valore) : valore; cambiato(); };
        contenitore.append(b);
        return b;
    }
    Object.keys(volti).sort().forEach((nome, i) => {
        const img = new Image(); img.src = volti[nome]; img.alt = '';
        bottone('volto', nome, t('Personaggio') + ' ' + (i + 1), $('[data-volti]')).append(img);
    });
    INCHIOSTRI.forEach(([nome, colore], i) => { bottone('inchiostro', i, t(nome), $('[data-inchiostri]')).style.background = colore; });

    function cambiato() { avviso.textContent = t('Da salvare.'); disegna(); }
    modulo.oninput = e => { if (e.target.name) { dati[e.target.name] = e.target.value; cambiato(); } };
    modulo.onsubmit = e => {
        e.preventDefault();
        if (!dati.nome.trim()) { avviso.textContent = t('Scrivi un nome.'); modulo.elements.nome.focus(); return; }
        try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); avviso.textContent = t('Salvata.'); }
        catch { avviso.textContent = t('Questo browser non la può salvare.'); }
    };

    function scegli(mia_) {
        if (tessera.classList.contains('girata')) giraTessera();
        personale = mia_;
        modulo.hidden = !personale;
        $('[data-mio]').hidden = personale;
        mia.setAttribute('aria-pressed', String(personale));
        mio.setAttribute('aria-pressed', String(!personale));
        disegna();
    }
    mia.onclick = () => scegli(true);
    mio.onclick = () => scegli(false);
    if (incorporata) addEventListener('message', e => {
        if (e.origin !== location.origin || e.data?.tipo !== 'tessera:profilo') return;
        dati.nome = String(e.data.nome || '').trim().slice(0, 16) || t('Ospite');
        if (Object.hasOwn(volti, e.data.volto)) dati.volto = e.data.volto;
        disegna();
    });

    /* ---------------------------------------------------- girare e inclinare */
    function giraTessera() {
        const girata = tessera.classList.toggle('girata');
        fronte.inert = girata; retro.inert = !girata;
        gira.textContent = t(girata ? 'Vedi il fronte' : 'Gira la tessera');
        document.dispatchEvent(new CustomEvent('tessera:gira', { detail: girata }));
    }
    gira.onclick = giraTessera;

    let presa = null;
    const inclina = (x, y) => { tessera.style.setProperty('--rx', x + 'deg'); tessera.style.setProperty('--ry', y + 'deg'); };
    tessera.onpointerdown = e => {
        if (!e.isPrimary || e.button !== 0 || e.target.closest('a')) return;
        presa = { x: e.clientX, y: e.clientY, mossa: false };
        tessera.setPointerCapture(e.pointerId);
    };
    tessera.onpointermove = e => {
        if (!presa) return;
        const dx = e.clientX - presa.x, dy = e.clientY - presa.y;
        if (Math.hypot(dx, dy) > 6) presa.mossa = true;
        if (calmo || !presa.mossa) return;
        tessera.classList.add('trascina');
        inclina(Math.max(-18, Math.min(18, -dy / 6)), Math.max(-28, Math.min(28, dx / 5)));
    };
    const lascia = () => { presa = null; tessera.classList.remove('trascina'); inclina(0, 0); };
    tessera.onpointerup = () => { const clic = presa && !presa.mossa; lascia(); if (clic) giraTessera(); };
    tessera.onpointercancel = lascia;

    /* la foto di oakvx è quella di Discord già caricata dal Magazzino, se c'è */
    const discord = ospite.document.querySelector('[data-discord-avatar]');
    if (discord) {
        const aggiorna = () => { if (discord.src) { fotoOakvx = discord.src; disegna(); } };
        const osserva = new MutationObserver(aggiorna);
        osserva.observe(discord, { attributes: true, attributeFilter: ['src'] });
        addEventListener('pagehide', () => osserva.disconnect(), { once: true });
        aggiorna();
    }

    addEventListener('keydown', e => {
        if (e.key === 'Escape' && !e.defaultPrevented) window.frameElement?.closest('dialog')?.close();
    });

    window.TESSERA = { gira: giraTessera, vista: () => vista, girata: () => tessera.classList.contains('girata'), calmo };
    scegli(true);
    document.fonts.ready.then(disegna);
})();
