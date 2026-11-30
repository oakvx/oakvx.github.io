/* Saracinesca d'ingresso del Magazzino. Una volta per sessione si apre stecca per stecca:
   in three.js sul computer (saracinesca3d.js), in CSS/SVG sul telefono o senza WebGL.
   Non blocca mai: si apre da sola, un clic, un tocco o Esc la completano, e con il movimento ridotto non c'è.
   Le decisioni sono funzioni pure (test in test/sito/magazzino-saracinesca.test.mjs). */
(() => {
    'use strict';

    const CHIAVE = 'oakvx-saracinesca';
    const DURATA_STECCA = 700, TOTALE = 1500, ATTESA_3D = 2000;

    /** 'nessuna' | '3d' | 'css' */
    function modo({ calm, vista, forza, webgl, fine, larghezza }) {
        if (calm) return 'nessuna';
        if (vista && !forza) return 'nessuna';
        return webgl && fine && larghezza >= 900 ? '3d' : 'css';
    }

    /** Ritardo della stecca i contando dal basso (0 = la più bassa, parte per prima). */
    function ritardoStecca(i, n) {
        if (n <= 1) return 0;
        return Math.round(i * (TOTALE - DURATA_STECCA) / (n - 1));
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.saracinesca = { modo, ritardoStecca, DURATA_STECCA, CHIAVE };

    const doc = window.document;
    const el = doc && doc.querySelector && doc.querySelector('[data-saracinesca]');
    if (!el || el.hidden) { window.OAKVX.saracinescaAperta = true; return; }
    const root = doc.documentElement;
    const qui = doc.currentScript && doc.currentScript.src;

    let finita = false, scena = null;
    function fine() {
        if (finita) return;
        finita = true;
        try { sessionStorage.setItem(CHIAVE, '1'); } catch {}
        if (scena) { try { scena.distruggi(); } catch {} }
        el.hidden = true;
        root.classList.remove('saracinesca-chiusa');
        removeEventListener('keydown', tasto);
        window.OAKVX.saracinescaAperta = true;
        doc.dispatchEvent(new CustomEvent('mgp:saracinesca-aperta'));
    }
    function tasto(e) { if (e.key === 'Escape') completa(); }
    function completa() {
        if (finita) return;
        if (audio) { audio.close().catch(() => {}); audio = null; }
        if (scena) { scena.completa(); setTimeout(fine, 250); return; }
        el.classList.add('saracinesca--subito');
        fine();
    }
    el.addEventListener('pointerdown', completa);
    addEventListener('keydown', tasto);
    // dalla cache del browser (tasto Indietro) la pagina torna già aperta
    addEventListener('pageshow', e => { if (e.persisted) { finita = false; fine(); } });


    /* Suono: il colpo della serratura (Kenney, CC0), poi il rombo della lamiera e un "tac" per ogni stecca
       che entra nel rullo, generati con Web Audio. Se il browser non lascia partire l'audio, niente suono. */
    let audio = null;
    function suona(tempiStecche, durata) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        let ac;
        try { ac = new AC(); } catch { return; }
        audio = ac;
        const via = () => {
            if (ac.state !== 'running') { ac.close().catch(() => {}); audio = null; return; }
            const t0 = ac.currentTime + .02, fine = t0 + durata / 1000;
            const uscita = ac.createGain(); uscita.gain.value = .55; uscita.connect(ac.destination);
            // rumore bianco riusabile
            const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
            let marrone = 0;
            for (let i = 0; i < d.length; i++) { const b = Math.random() * 2 - 1; marrone = (marrone + .02 * b) / 1.02; d[i] = i % 2 ? b : marrone * 3.5; }
            // il rombo: rumore scuro, sale e poi si spegne contro il rullo
            const rombo = ac.createBufferSource(); rombo.buffer = buf; rombo.loop = true;
            const passa = ac.createBiquadFilter(); passa.type = 'lowpass'; passa.frequency.setValueAtTime(260, t0); passa.frequency.linearRampToValueAtTime(520, fine);
            const vol = ac.createGain(); vol.gain.setValueAtTime(0, t0); vol.gain.linearRampToValueAtTime(.7, t0 + .12); vol.gain.setValueAtTime(.7, fine - .25); vol.gain.linearRampToValueAtTime(0, fine + .05);
            rombo.connect(passa).connect(vol).connect(uscita); rombo.start(t0); rombo.stop(fine + .1);
            // il tintinnio delle stecche: un colpo metallico breve per ognuna
            tempiStecche.forEach((ms, i) => {
                const t = t0 + ms / 1000;
                const c = ac.createBufferSource(); c.buffer = buf;
                const banda = ac.createBiquadFilter(); banda.type = 'bandpass'; banda.Q.value = 9; banda.frequency.value = 1800 + (i % 3) * 420 + Math.random() * 300;
                const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.9, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
                c.connect(banda).connect(g).connect(uscita); c.start(t, Math.random() * 1.5, .12);
            });
            // il colpo della serratura, all'inizio
            fetch(new URL('suoni/saracinesca.ogg', qui)).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(colpo => {
                const s = ac.createBufferSource(); s.buffer = colpo;
                const g = ac.createGain(); g.gain.value = .9;
                s.connect(g).connect(uscita); s.start(Math.max(ac.currentTime, t0));
            }).catch(() => {});
            setTimeout(() => { ac.close().catch(() => {}); audio = null; }, durata + 1500);
        };
        if (ac.state === 'running') via();
        else ac.resume().then(via, via);
    }

    function apriCss() {
        const stecche = [...el.querySelectorAll('.saracinesca__stecca')];
        const n = stecche.length;
        // la stecca più bassa è l'ultima nell'HTML
        stecche.forEach((s, k) => s.style.setProperty('--ritardo', ritardoStecca(n - 1 - k, n) + 'ms'));
        suona(Array.from({ length: n }, (_, i) => ritardoStecca(i, n) + DURATA_STECCA * .8), TOTALE);
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('saracinesca--aperta')));
        setTimeout(fine, TOTALE + 120);
    }

    async function apri3d() {
        const tempo = new Promise((_, no) => setTimeout(() => no(new Error('lenta')), ATTESA_3D));
        try {
            const { creaSaracinesca } = await Promise.race([import(new URL('saracinesca3d.js', qui).href), tempo]);
            scena = await Promise.race([creaSaracinesca(el, { lingua: root.lang === 'en' ? 'en' : 'it' }), tempo]);
            el.classList.add('saracinesca--3d');
            // nel 3D le stecche entrano nel rullo dall'alto, una dopo l'altra, sempre più in fretta
            suona(Array.from({ length: 14 }, (_, i) => 180 + 1250 * Math.sqrt((i + 1) / 14)), TOTALE);
            await scena.apri();
            fine();
        } catch (e) {
            if (scena) { try { scena.distruggi(); } catch {} scena = null; }
            el.classList.remove('saracinesca--3d');
            apriCss();
        }
    }

    function webgl() { try { const c = doc.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

    function parti() {
        const m = modo({
            calm: root.classList.contains('calm'), vista: false, forza: false,
            webgl: webgl(), fine: matchMedia('(pointer: fine)').matches, larghezza: innerWidth
        });
        if (m === 'nessuna') { fine(); return; }
        if (m === '3d' && qui) apri3d(); else apriCss();
    }

    // si apre dopo il menu d'ingresso e dopo l'arrivo col fascio di luce
    function quandoLibero(f) {
        if (!root.classList.contains('ingresso-attivo')) { setTimeout(f, root.classList.contains('sparo-arrivo') ? 500 : 150); return; }
        const o = new MutationObserver(() => { if (!root.classList.contains('ingresso-attivo')) { o.disconnect(); setTimeout(f, 150); } });
        o.observe(root, { attributes: true, attributeFilter: ['class'] });
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', () => quandoLibero(parti)); else quandoLibero(parti);
})();
