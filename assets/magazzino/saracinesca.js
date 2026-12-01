/* Saracinesca d'ingresso del Magazzino. Una volta per sessione si apre: in three.js sul computer
   (saracinesca3d.js), in CSS sul telefono o senza WebGL. La tenda sale tutta insieme e sparisce nel cassonetto.
   Il suono è una registrazione vera (suoni/saracinesca-apre.mp3) e l'animazione va a tempo con lei.
   I browser non lasciano partire l'audio prima di un tocco: se l'audio è bloccato la saracinesca aspetta
   un tocco (o un clic) per qualche secondo, poi si apre lo stesso, muta. Un secondo tocco o Esc la completano.
   Con il movimento ridotto non c'è. Le decisioni sono funzioni pure (test in test/sito/magazzino-saracinesca.test.mjs). */
(() => {
    'use strict';

    const CHIAVE = 'oakvx-saracinesca';
    // tempi della registrazione: il colpo della serratura a 0, la lamiera che corre, il colpo contro il cassonetto
    const STRATTONE = 140, ARRIVO = 2320, RIMBALZO = 200, DURATA = ARRIVO + RIMBALZO;
    const ATTESA_TOCCO = 4000, ATTESA_3D = 2000;

    /** 'nessuna' | '3d' | 'css' */
    function modo({ calm, vista, forza, webgl, fine, larghezza }) {
        if (calm) return 'nessuna';
        if (vista && !forza) return 'nessuna';
        return webgl && fine && larghezza >= 900 ? '3d' : 'css';
    }

    /** Quanto è salita la tenda al tempo t (ms), da 0 (chiusa) a 1 (tutta nel cassonetto).
        Prima uno strattone per sbloccarla, poi accelera, corre, rallenta e batte contro il cassonetto. */
    function corsa(t) {
        if (t <= 0) return 0;
        if (t < STRATTONE) return .012 * Math.sin(Math.PI * t / STRATTONE);
        if (t >= ARRIVO) {
            const r = Math.min(1, (t - ARRIVO) / RIMBALZO);
            return 1 - .008 * Math.sin(Math.PI * r) * (1 - r);
        }
        // velocità a trapezio: accelera nel primo 22%, frena nell'ultimo 18%
        const u = (t - STRATTONE) / (ARRIVO - STRATTONE), a = .22, d = .18, v = 1 / (1 - (a + d) / 2);
        if (u < a) return v * u * u / (2 * a);
        if (u < 1 - d) return v * (a / 2 + (u - a));
        return v * (a / 2 + (1 - d - a) + d / 2 - (1 - u) ** 2 / (2 * d));
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.saracinesca = { modo, corsa, DURATA, ARRIVO, CHIAVE };

    const doc = window.document;
    const el = doc && doc.querySelector && doc.querySelector('[data-saracinesca]');
    if (!el || el.hidden) { window.OAKVX.saracinescaAperta = true; return; }
    const root = doc.documentElement;
    const qui = doc.currentScript && doc.currentScript.src;
    const en = root.lang === 'en';


    /* ------------------------------------------------------------ audio */
    const AC = window.AudioContext || window.webkitAudioContext;
    let ac = null, nastro = null, suonoInCorso = null;
    // il file arriva subito, la decodifica aspetta il contesto audio
    const file = qui ? fetch(new URL('suoni/saracinesca-apre.mp3', qui)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null) : Promise.resolve(null);

    function contesto() {
        if (!ac && AC) { try { ac = new AC(); } catch { ac = null; } }
        return ac;
    }
    function decodifica() {
        if (nastro) return nastro;
        nastro = file.then(b => b && contesto() ? new Promise(ok => ac.decodeAudioData(b.slice(0), ok, () => ok(null))) : null);
        return nastro;
    }
    // ogni tocco, clic o tasto sblocca l'audio (anche quello sul menu d'ingresso, prima che la saracinesca parta).
    // Safari vuole che resume() e un suono partano dentro il gesto: un campione muto basta.
    function sblocca() {
        const c = contesto();
        if (!c || c.state === 'running') return;
        try { c.resume().catch(() => {}); } catch {}
        try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch {}
    }
    const GESTI = ['pointerdown', 'touchend', 'click', 'keydown'];
    GESTI.forEach(g => addEventListener(g, sblocca, { capture: true, passive: true }));
    const audioLibero = () => !!ac && ac.state === 'running';

    /** Suona la registrazione come se fosse partita all'istante `inizio` (performance.now()).
        Se il contesto si sblocca dopo, parte dal punto giusto; se ha perso il colpo finale, sta zitta. */
    function suona(inizio) {
        const c = contesto();
        if (!c) return;
        decodifica().then(buf => {
            if (!buf || finita) return;
            const via = () => {
                if (finita || suonoInCorso) return;
                const passato = (performance.now() - inizio) / 1000;
                if (passato > ARRIVO / 1000 - .05) return;
                const s = c.createBufferSource(); s.buffer = buf;
                const g = c.createGain(); g.gain.value = .9;
                s.connect(g).connect(c.destination);
                s.start(c.currentTime, Math.max(0, passato));
                suonoInCorso = { s, g };
            };
            if (c.state === 'running') via();
            else c.addEventListener('statechange', () => { if (c.state === 'running') via(); }, { once: true });
        });
    }
    function abbassa() {
        if (!suonoInCorso || !ac) return;
        const { s, g } = suonoInCorso, t = ac.currentTime;
        try { g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .25); s.stop(t + .3); } catch {}
    }
    function vibra(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch {} }


    /* ------------------------------------------------------------ fine e salto */
    let finita = false, scena = null, partita = false, attesa = null, veloce = null;
    function fine() {
        if (finita) return;
        finita = true;
        try { sessionStorage.setItem(CHIAVE, '1'); } catch {}
        if (scena) { try { scena.distruggi(); } catch {} }
        el.hidden = true;
        root.classList.remove('saracinesca-chiusa');
        removeEventListener('keydown', tasto);
        GESTI.forEach(g => removeEventListener(g, sblocca, { capture: true }));
        window.OAKVX.saracinescaAperta = true;
        doc.dispatchEvent(new CustomEvent('mgp:saracinesca-aperta'));
    }
    function tasto(e) { if (e.key === 'Escape') completa(); else if (attesa && (e.key === 'Enter' || e.key === ' ')) attesa(); }
    function completa() {
        if (finita) return;
        if (attesa) { attesa(); return; }   // il primo tocco apre (con il suono), non salta
        if (!partita) { fine(); return; }
        abbassa();
        if (scena) { scena.completa(); setTimeout(fine, 300); return; }
        if (veloce) veloce();
    }
    el.addEventListener('pointerdown', completa);
    addEventListener('keydown', tasto);
    // dalla cache del browser (tasto Indietro) la pagina torna già aperta
    addEventListener('pageshow', e => { if (e.persisted) { finita = false; fine(); } });

    /** Se l'audio è bloccato, aspetta un tocco (o ATTESA_TOCCO ms) mostrando l'invito; poi apri. */
    function quandoPronta(apri) {
        if (audioLibero()) { apri(); return; }
        const invito = doc.createElement('span');
        invito.className = 'saracinesca__invito';
        invito.textContent = matchMedia('(pointer: fine)').matches ? (en ? 'Click to open' : 'Clicca per aprire') : (en ? 'Tap to open' : 'Tocca per aprire');
        el.appendChild(invito);
        requestAnimationFrame(() => invito.classList.add('visibile'));
        const timer = setTimeout(() => attesa && attesa(), ATTESA_TOCCO);
        attesa = () => {
            attesa = null;
            clearTimeout(timer);
            sblocca();
            invito.classList.remove('visibile');
            setTimeout(() => invito.remove(), 300);
            apri();
        };
    }


    /* ------------------------------------------------------------ versione CSS */
    function apriCss() {
        const rullo = el.querySelector('.saracinesca__rullo');
        const corsaPx = () => el.clientHeight - (rullo ? rullo.offsetHeight : 0) + 4;
        let inizio = 0, raf = 0, salto = 0, colpo = false;
        partita = true;
        veloce = () => { if (!salto) salto = 1; };
        inizio = performance.now();
        suona(inizio);
        vibra(12);
        function ciclo(ora) {
            let t = ora - inizio;
            // il salto accelera il tempo: quello che manca passa in 250 ms
            if (salto) { if (salto === 1) salto = { da: t, t0: t }; t = salto.t0 + (t - salto.da) * Math.max(1, (DURATA - salto.t0) / 250); }
            const p = corsa(Math.min(t, DURATA));
            // le stecche hanno gioco: in partenza le più basse restano un filo indietro, all'arrivo si chiudono
            const tira = t > STRATTONE && t < STRATTONE + 450 ? Math.sin(Math.PI * (t - STRATTONE) / 450) : 0;
            el.style.setProperty('--sale', (p * corsaPx()).toFixed(1) + 'px');
            el.style.setProperty('--gioco', (tira * 3).toFixed(2) + 'px');
            if (!colpo && t >= ARRIVO) { colpo = true; vibra(28); el.classList.add('saracinesca--arrivata'); }
            if (t < DURATA) raf = requestAnimationFrame(ciclo);
            else { el.classList.add('saracinesca--via'); setTimeout(fine, 260); }
        }
        raf = requestAnimationFrame(ciclo);
    }


    /* ------------------------------------------------------------ versione 3D */
    async function apri3d() {
        const tempo = new Promise((_, no) => setTimeout(() => no(new Error('lenta')), ATTESA_3D));
        try {
            const { creaSaracinesca } = await Promise.race([import(new URL('saracinesca3d.js', qui).href), tempo]);
            scena = await Promise.race([creaSaracinesca(el, { lingua: en ? 'en' : 'it', corsa, durata: DURATA }), tempo]);
            el.classList.add('saracinesca--3d');
        } catch (e) {
            if (scena) { try { scena.distruggi(); } catch {} scena = null; }
            el.classList.remove('saracinesca--3d');
            quandoPronta(apriCss);
            return;
        }
        quandoPronta(async () => {
            partita = true;
            suona(performance.now());
            await scena.apri();
            fine();
        });
    }

    function webgl() { try { const c = doc.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

    function parti() {
        const m = modo({
            calm: root.classList.contains('calm'), vista: false, forza: false,
            webgl: webgl(), fine: matchMedia('(pointer: fine)').matches, larghezza: innerWidth
        });
        if (m === 'nessuna') { fine(); return; }
        decodifica();
        if (m === '3d' && qui) apri3d(); else quandoPronta(apriCss);
    }

    // si apre dopo il menu d'ingresso e dopo l'arrivo col fascio di luce
    function quandoLibero(f) {
        if (!root.classList.contains('ingresso-attivo')) { setTimeout(f, root.classList.contains('sparo-arrivo') ? 500 : 150); return; }
        const o = new MutationObserver(() => { if (!root.classList.contains('ingresso-attivo')) { o.disconnect(); setTimeout(f, 150); } });
        o.observe(root, { attributes: true, attributeFilter: ['class'] });
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', () => quandoLibero(parti)); else quandoLibero(parti);
})();
