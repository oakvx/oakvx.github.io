/* Il personaggio da una foto: la scegli, lo sfondo sparisce da solo (ritaglio.js) e la persona si siede di fronte a te,
   contro il computer, a Scopa, Briscola, Scala 40, Texas hold'em e Blackjack.
   Resta in questo browser (IndexedDB): non va nel conto, quindi online e in classifica gli altri vedono il personaggio 3D.
   OAKVX.foto = { leggi, salva, togli, indirizzo, inquadra, posa }; inquadra e posa sono pure (test in test/sito/magazzino-foto.test.mjs).
   L'evento oakvx:foto dice alla pagina che la foto è cambiata. */
(() => {
    'use strict';

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    const W = 640, H = 640;                       // la sagoma salvata
    const ZOOM = [.3, 3], LATO = 1600;            // le foto dei telefoni si rimpiccioliscono subito

    /** Dove disegnare un'immagine w×h nella sagoma: a zoom 1 è alta quanto la sagoma. Non si può trascinare fuori del tutto. */
    function inquadra({ w, h }, { zoom = 1, x = 0, y = 0 } = {}) {
        const z = Math.min(ZOOM[1], Math.max(ZOOM[0], zoom)), s = H / h * z, lw = w * s, lh = h * s;
        const dentro = (v, max) => Math.min(max, Math.max(-max, v));
        const dx = dentro(x, (W + lw) / 2 - W * .25), dy = dentro(y, (H + lh) / 2 - H * .25);
        return { x: (W - lw) / 2 + dx, y: (H - lh) / 2 + dy, w: lw, h: lh, zoom: z, dx, dy };
    }

    /** La posa di partenza di una persona ritagliata: più grande che si può, seduta sul bordo del tavolo.
        Di una figura intera si tiene il mezzo busto, o la faccia sarebbe minuscola. */
    function posa({ w, h }) {
        const busto = Math.min(h, w * 1.35), s = Math.min(W * .98 / w, H * .97 / busto);
        return { zoom: h * s / H, x: 0, y: H - busto * s - (H - h * s) / 2 };
    }

    /* ------------------------------------------------ dove resta */
    function archivio(modo, fa) {
        return new Promise((ok, no) => {
            const r = window.indexedDB.open('oakvx-personaggio', 1);
            r.onupgradeneeded = () => r.result.createObjectStore('foto');
            r.onerror = () => no(r.error);
            r.onsuccess = () => {
                const db = r.result, t = db.transaction('foto', modo), q = fa(t.objectStore('foto'));
                t.oncomplete = () => { db.close(); ok(q.result); };
                t.onerror = t.onabort = () => { db.close(); no(t.error); };
            };
        });
    }
    const avvisa = () => { try { window.dispatchEvent(new CustomEvent('oakvx:foto')); } catch {} };
    const leggi = () => archivio('readonly', s => s.get('mia')).then(b => b || null).catch(() => null);
    const salva = blob => archivio('readwrite', s => s.put(blob, 'mia')).then(avvisa);
    const togli = () => archivio('readwrite', s => s.delete('mia')).then(avvisa);
    /** L'indirizzo della sagoma per i tavoli, o null se non ne hai caricata una. */
    const indirizzo = () => leggi().then(b => (b ? URL.createObjectURL(b) : null));
    OAKVX.foto = { leggi, salva, togli, indirizzo, inquadra, posa };

    /* ------------------------------------------------ l'editor */
    const doc = window.document, qui = doc && doc.currentScript && doc.currentScript.src;
    const box = doc && doc.querySelector && doc.querySelector('[data-foto-editor]');
    if (!box) return;
    const $ = s => box.querySelector(s);
    const en = doc.documentElement.lang === 'en';
    const T = en
        ? { no: 'I can’t read that file. Try a JPG or PNG photo.', pieno: 'The browser didn’t let me save it.', fatto: 'Saved. Where do you want to beat them?', toglie: 'Removing the background…', scarica: 'Removing the background. The first time it takes a few seconds.', pronto: 'Done. Drag to move, or save as it is.', nessuno: 'I can’t find a person in this photo, so I kept an oval.', rotto: 'I couldn’t remove the background, so I kept an oval. Try again in a moment.', tua: 'Your own character: change photo', carica: 'Upload your own' }
        : { no: 'Questo file non lo leggo. Prova con una foto JPG o PNG.', pieno: 'Il browser non me l’ha fatta salvare.', fatto: 'Salvato. Dove lo vuoi battere?', toglie: 'Tolgo lo sfondo…', scarica: 'Tolgo lo sfondo. La prima volta ci mette qualche secondo.', pronto: 'Fatto. Trascina per spostare, oppure salva così.', nessuno: 'In questa foto non trovo una persona: ho tenuto un ovale.', rotto: 'Non sono riuscito a togliere lo sfondo: ho tenuto un ovale. Riprova tra poco.', tua: 'Il tuo personaggio: cambia foto', carica: 'Carica il tuo' };
    const tela = $('canvas'), g = tela.getContext('2d'), file = $('input[type="file"]'), misura = $('input[type="range"]'), esito = $('[data-foto-esito]');
    let sorgente = null, trasparente = false, stato = { zoom: 1, x: 0, y: 0 };

    function disegna() {
        g.clearRect(0, 0, W, H);
        if (!sorgente) return;
        const r = inquadra({ w: sorgente.width, h: sorgente.height }, stato);
        stato = { zoom: r.zoom, x: r.dx, y: r.dy };
        g.drawImage(sorgente, r.x, r.y, r.w, r.h);
        if (trasparente) return;
        // foto con lo sfondo: resta solo un ovale dai bordi morbidi
        g.save();
        g.globalCompositeOperation = 'destination-in';
        g.translate(W / 2, H * .52); g.scale(W * .47, H * .5);
        const m = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        m.addColorStop(.9, '#000'); m.addColorStop(1, 'transparent');
        g.fillStyle = m; g.fillRect(-2, -2, 4, 4);
        g.restore();
    }
    /** Un'immagine ha già lo sfondo tolto se almeno un ventesimo dei punti è trasparente. */
    function giaRitagliata(c) {
        const p = doc.createElement('canvas'); p.width = p.height = 48;
        const k = p.getContext('2d', { willReadFrequently: true }); k.drawImage(c, 0, 0, 48, 48);
        const d = k.getImageData(0, 0, 48, 48).data; let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] < 40) n++;
        return n > 48 * 48 / 20;
    }
    let turno = 0, giaScaricato = false;
    async function carica(f) {
        const mio = ++turno;
        esito.textContent = ''; $('[data-foto-tavoli]').hidden = true; delete box.dataset.pronta;
        try {
            const b = await window.createImageBitmap(f), s = Math.min(1, LATO / Math.max(b.width, b.height));
            const c = doc.createElement('canvas'); c.width = Math.round(b.width * s); c.height = Math.round(b.height * s);
            c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close();
            if (mio !== turno) return;
            sorgente = c; trasparente = giaRitagliata(c);
        } catch { if (mio === turno) esito.textContent = T.no; return; }
        stato = { zoom: 1, x: 0, y: 0 };
        disegna();
        if (!trasparente) {
            box.dataset.lavora = ''; esito.textContent = giaScaricato ? T.toglie : T.scarica;
            let taglio = null, detto = T.nessuno;
            try { taglio = await (await import(new URL('ritaglio.js', qui).href)).ritaglia(sorgente); giaScaricato = true; }
            catch (e) { console.warn('ritaglio non riuscito:', e); detto = T.rotto; }
            if (mio !== turno) return;
            delete box.dataset.lavora;
            if (taglio) { sorgente = taglio; trasparente = true; stato = posa({ w: taglio.width, h: taglio.height }); detto = T.pronto; }
            esito.textContent = detto;
        }
        disegna();
        misura.value = stato.zoom;
        box.dataset.pronta = '';
    }

    let presa = null;
    tela.addEventListener('pointerdown', e => { if (!sorgente) return; presa = { x: e.clientX, y: e.clientY, da: { ...stato } }; tela.setPointerCapture(e.pointerId); });
    tela.addEventListener('pointermove', e => {
        if (!presa) return;
        const k = W / tela.getBoundingClientRect().width;
        stato = { ...stato, x: presa.da.x + (e.clientX - presa.x) * k, y: presa.da.y + (e.clientY - presa.y) * k };
        disegna();
    });
    for (const t of ['pointerup', 'pointercancel']) tela.addEventListener(t, () => { presa = null; });
    tela.addEventListener('keydown', e => {
        const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
        if (!d || !sorgente) return;
        e.preventDefault(); stato = { ...stato, x: stato.x + d[0], y: stato.y + d[1] }; disegna();
    });
    misura.addEventListener('input', () => { stato = { ...stato, zoom: Number(misura.value) }; disegna(); });
    file.addEventListener('change', () => { if (file.files[0]) carica(file.files[0]); file.value = ''; });
    $('[data-foto-chiudi]').addEventListener('click', () => box.close());
    $('[data-foto-togli]').addEventListener('click', async () => { try { await togli(); } catch {} box.close(); });
    $('[data-foto-salva]').addEventListener('click', async () => {
        const blob = await new Promise(ok => tela.toBlob(ok, 'image/webp', .9));
        try { await salva(blob); esito.textContent = T.fatto; $('[data-foto-tavoli]').hidden = false; } catch { esito.textContent = T.pieno; }
    });

    /* le caselle «Carica il tuo»: con la foto salvata fanno vedere quella */
    let miniatura = null;
    async function caselle() {
        const b = await leggi();
        if (miniatura) URL.revokeObjectURL(miniatura);
        miniatura = b ? URL.createObjectURL(b) : null;
        doc.querySelectorAll('[data-foto-apri]').forEach(vesti);
        $('[data-foto-togli]').hidden = !b;
    }
    function vesti(c) {
        c.classList.toggle('ha-foto', !!miniatura);
        c.setAttribute('aria-label', miniatura ? T.tua : T.carica);
        c.style.backgroundImage = miniatura ? `url("${miniatura}")` : '';
    }
    OAKVX.foto.vesti = vesti;
    doc.addEventListener('click', e => {
        if (!e.target.closest || !e.target.closest('[data-foto-apri]')) return;
        if (!('lavora' in box.dataset)) esito.textContent = '';
        $('[data-foto-tavoli]').hidden = true;
        box.showModal();
    });
    window.addEventListener('oakvx:foto', caselle);
    caselle();
})();
