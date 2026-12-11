/* Modalità avanzata: la porta. Fino al clic su «Apri la console» non si scarica niente (né sql.js né il dump).
   Senza WebAssembly o senza Worker lo dice, invece di lasciare un bottone rotto. */
(() => {
    'use strict';

    const doc = window.document;
    const radice = doc.querySelector && doc.querySelector('[data-sql]');
    if (!radice) return;
    const bottone = radice.querySelector('[data-sql-apri]'), senza = radice.querySelector('[data-sql-senza]');
    const presto = radice.querySelector('[data-sql-presto]');
    const base = (doc.currentScript && doc.currentScript.src) || doc.baseURI;
    const puo = typeof window.WebAssembly === 'object' && typeof window.Worker === 'function';
    if (presto) presto.hidden = true;
    if (!puo) { if (bottone) bottone.hidden = true; if (senza) senza.hidden = false; return; }
    if (!bottone) return;
    bottone.hidden = false;
    let aperta = null;
    bottone.addEventListener('click', () => {
        if (aperta) return;
        bottone.disabled = true;
        aperta = import(new URL('console.js', base).href)
            .then(m => m.monta(radice))
            .then(c => { radice.querySelector('[data-sql-porta]').hidden = true; c.editor.focus(); })
            .catch(e => {
                aperta = null; bottone.disabled = false;
                const st = radice.querySelector('[data-sql-stato]');
                if (st) st.textContent = '';
                if (senza) { senza.hidden = false; senza.textContent = (doc.documentElement.lang === 'en' ? 'The database did not start: ' : 'Il database non è partito: ') + (e && e.message || e); }
            });
    });
})();
