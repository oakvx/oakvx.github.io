/* Schede del pannello del Magazzino: tablist accessibile (frecce, Home, Fine), una scheda per sezione.
   Una sezione nuova = un <button role="tab"> nella barra e un role="tabpanel" con lo stesso id in aria-controls. */
(() => {
    'use strict';

    const doc = window.document;
    const barra = doc && doc.querySelector && doc.querySelector('[data-schede]');
    if (!barra) return;
    const schede = [...barra.querySelectorAll('[role="tab"]')];
    const pannello = s => doc.getElementById(s.getAttribute('aria-controls'));

    function scegli(s, fuoco) {
        schede.forEach(x => {
            const su = x === s;
            x.setAttribute('aria-selected', String(su));
            x.tabIndex = su ? 0 : -1;
            const p = pannello(x);
            if (p) p.hidden = !su;
        });
        if (fuoco) s.focus();
        doc.dispatchEvent(new CustomEvent('mgp:scheda', { detail: s.id }));
    }

    schede.forEach(s => s.addEventListener('click', () => scegli(s, false)));
    barra.addEventListener('keydown', e => {
        const i = schede.indexOf(doc.activeElement);
        if (i < 0) return;
        const vai = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: schede.length - 1 }[e.key];
        if (vai == null) return;
        e.preventDefault();
        scegli(schede[(vai + schede.length) % schede.length], true);
    });

    const dalHash = schede.find(s => location.hash && pannello(s)?.id === 'pannello-' + location.hash.slice(1));
    scegli(dalHash || schede.find(s => s.getAttribute('aria-selected') === 'true') || schede[0], false);
})();
