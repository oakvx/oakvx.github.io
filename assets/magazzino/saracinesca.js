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
        if (scena) { scena.completa(); setTimeout(fine, 250); return; }
        el.classList.add('saracinesca--subito');
        fine();
    }
    el.addEventListener('pointerdown', completa);
    addEventListener('keydown', tasto);
    // dalla cache del browser (tasto Indietro) la pagina torna già aperta
    addEventListener('pageshow', e => { if (e.persisted) { finita = false; fine(); } });

    function apriCss() {
        const stecche = [...el.querySelectorAll('.saracinesca__stecca')];
        const n = stecche.length;
        // la stecca più bassa è l'ultima nell'HTML
        stecche.forEach((s, k) => s.style.setProperty('--ritardo', ritardoStecca(n - 1 - k, n) + 'ms'));
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('saracinesca--aperta')));
        setTimeout(fine, TOTALE + 120);
    }

    async function apri3d() {
        const tempo = new Promise((_, no) => setTimeout(() => no(new Error('lenta')), ATTESA_3D));
        try {
            const { creaSaracinesca } = await Promise.race([import(new URL('saracinesca3d.js', qui).href), tempo]);
            scena = await Promise.race([creaSaracinesca(el, { lingua: root.lang === 'en' ? 'en' : 'it' }), tempo]);
            el.classList.add('saracinesca--3d');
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
