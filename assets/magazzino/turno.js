/* Di chi è il turno, detto in grande: un cartellino sopra i comandi ("Tocca a te" rosso, "Tocca al computer"
   scuro con i puntini), il bordo della scena che si accende quando giochi tu e, quando il turno passa a te,
   la scritta al centro per un attimo. Lo usano i giochi a turni, nel tavolo 2D (tavolo.js) e nelle scene 3D.
   radice prende data-turno="tu" | "altro": lo stile e le scene ci si possono appoggiare. */
(() => {
    'use strict';

    /** Monta il cartellino in `dove`, prima di `prima` se c'è; `cornice` è l'elemento che prende data-turno e il lampo. */
    function monta(dove, { prima = null, cornice = dove } = {}) {
        const doc = dove.ownerDocument || window.document;
        const el = doc.createElement('p');
        el.className = 'turno';
        el.hidden = true;
        el.setAttribute('role', 'status');
        el.innerHTML = '<span class="turno__testo"></span><span class="turno__puntini" aria-hidden="true"><i></i><i></i><i></i></span>';
        const testo = el.querySelector('.turno__testo');
        const lampo = doc.createElement('div');
        lampo.className = 'turno-lampo';
        lampo.setAttribute('aria-hidden', 'true');
        if (prima && prima.parentNode === dove) dove.insertBefore(el, prima); else dove.append(el);
        cornice.append(lampo);

        let chi = null, timer = 0;
        /** chi: 'tu', 'altro' o null (nessun turno: partita finita, attesa); testo: cosa scrivere nel cartellino. */
        function mostra(nuovo, scritta = '') {
            nuovo = nuovo === 'tu' || nuovo === 'altro' ? nuovo : null;
            el.hidden = !nuovo;
            el.dataset.chi = nuovo || '';
            if (testo.textContent !== scritta) testo.textContent = scritta;
            if (nuovo) cornice.dataset.turno = nuovo; else delete cornice.dataset.turno;
            if (nuovo === 'tu' && chi === 'altro') {
                lampo.textContent = scritta;
                lampo.classList.remove('acceso');
                void lampo.offsetWidth;                     // riparte l'animazione anche due volte di fila
                lampo.classList.add('acceso');
                clearTimeout(timer);
                timer = setTimeout(() => lampo.classList.remove('acceso'), 1400);
            }
            chi = nuovo;
        }
        return { mostra, el, distruggi() { clearTimeout(timer); el.remove(); lampo.remove(); delete cornice.dataset.turno; } };
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.turno = { monta };
})();
