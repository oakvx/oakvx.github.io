/* L'invito del Magazzino: alla prima visita, dopo la saracinesca, un biglietto propone il conto.
   Non compare se c'è già una sessione (Supabase) o se è già stato chiuso una volta.
   Si riapre da qualunque [data-invito-apri]. «Prendi le chiavi» porta alla scheda del conto. */
(() => {
    'use strict';

    const doc = window.document;
    const dialogo = doc && doc.querySelector && doc.querySelector('[data-invito]');
    if (!dialogo || typeof dialogo.showModal !== 'function') return;
    const CHIAVE = 'oakvx-invito';
    const SESSIONE = 'sb-zxqmjliflfwvddaburfw-auth-token';

    const leggi = k => { try { return localStorage.getItem(k); } catch { return null; } };
    const segna = () => { try { localStorage.setItem(CHIAVE, 'visto'); } catch { /* niente */ } };

    function apri() {
        if (dialogo.open) return;
        dialogo.showModal();
        const primo = dialogo.querySelector('[data-invito-conto]');
        if (primo) primo.focus({ preventScroll: true });
        dialogo.scrollTop = 0;
    }
    function chiudi() { if (dialogo.open) dialogo.close(); }

    dialogo.addEventListener('close', segna);
    dialogo.querySelectorAll('[data-invito-chiudi]').forEach(b => b.addEventListener('click', chiudi));
    // clic fuori dal biglietto
    dialogo.addEventListener('click', e => { if (e.target === dialogo) chiudi(); });

    const conto = dialogo.querySelector('[data-invito-conto]');
    if (conto) conto.addEventListener('click', () => {
        chiudi();
        const scheda = doc.getElementById('scheda-conto');
        if (scheda) scheda.click();
        const registrati = doc.querySelector('[data-conto-modi] [data-modo="registrati"]');
        if (registrati) registrati.click();
        const pannello = doc.querySelector('.mgp-pannello') || scheda;
        if (pannello) pannello.scrollIntoView({ block: 'start', behavior: doc.documentElement.classList.contains('calm') ? 'auto' : 'smooth' });
        const email = doc.getElementById('conto-email');
        if (email && !email.closest('[hidden]')) setTimeout(() => email.focus({ preventScroll: true }), 350);
    });

    doc.querySelectorAll('[data-invito-apri]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); apri(); }));

    /* prima visita: aspetta che la saracinesca si sia tolta di mezzo */
    if (leggi(CHIAVE) || leggi(SESSIONE) || /access_token=|error_description=/.test(location.hash)) return;
    const saracinesca = doc.querySelector('.saracinesca');
    const libera = () => !saracinesca || saracinesca.hidden || getComputedStyle(saracinesca).display === 'none' || getComputedStyle(saracinesca).visibility === 'hidden';
    const inizio = Date.now();
    (function aspetta() {
        if (leggi(CHIAVE) || dialogo.open) return;
        if (libera()) { setTimeout(apri, 700); return; }
        if (Date.now() - inizio < 15000) setTimeout(aspetta, 300);
    })();
})();
