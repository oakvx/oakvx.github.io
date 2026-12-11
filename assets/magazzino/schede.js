/* Schede del pannello del Magazzino: tablist accessibile (frecce, Home, Fine), una scheda per sezione.
   Una sezione nuova = un <button role="tab"> nella barra e un role="tabpanel" con lo stesso id in aria-controls. */
(() => {
    'use strict';

    const doc = window.document;
    const OAKVX = window.OAKVX || (window.OAKVX = {});
    /* cursore che scivola sotto la scheda scelta: il contenitore riceve --cur-x e --cur-w */
    OAKVX.cursore = function (contenitore, scelto) {
        if (!contenitore || !scelto) return;
        const fisso = !contenitore.classList.contains('ha-cursore');
        contenitore.style.setProperty('--cur-x', scelto.offsetLeft + 'px');
        contenitore.style.setProperty('--cur-w', scelto.offsetWidth + 'px');
        if (fisso) requestAnimationFrame(() => contenitore.classList.add('ha-cursore'));
    };
    const barra = doc && doc.querySelector && doc.querySelector('[data-schede]');
    if (!barra) return;
    const schede = [...barra.querySelectorAll('[role="tab"]')];
    const pannello = s => doc.getElementById(s.getAttribute('aria-controls'));

    // l'hash dice la sezione (#magazzino, #laboratorio, #classifica, #sql, #conto) e la segue quando cambia.
    // Un hash con «=» è il ritorno di Supabase (#access_token=…): quello non si tocca mai.
    const sezione = s => s.id.replace(/^scheda-/, '');
    const hashLibero = () => !location.hash || !location.hash.includes('=');
    let attuale = -1;
    function scegli(s, fuoco, scrivi) {
        const i = schede.indexOf(s);
        if (attuale >= 0 && i !== attuale) barra.parentElement.dataset.verso = i > attuale ? 'avanti' : 'indietro';
        attuale = i;
        schede.forEach(x => {
            const su = x === s;
            x.setAttribute('aria-selected', String(su));
            x.tabIndex = su ? 0 : -1;
            const p = pannello(x);
            if (p) p.hidden = !su;
        });
        OAKVX.cursore(barra, s);
        if (fuoco) s.focus();
        if (scrivi && hashLibero() && location.hash !== '#' + sezione(s)) {
            try { history.replaceState(history.state, '', location.pathname + location.search + '#' + sezione(s)); } catch {}
        }
        doc.dispatchEvent(new CustomEvent('mgp:scheda', { detail: s.id }));
    }

    schede.forEach(s => s.addEventListener('click', () => scegli(s, false, true)));
    barra.addEventListener('keydown', e => {
        const i = schede.indexOf(doc.activeElement);
        if (i < 0) return;
        const vai = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: schede.length - 1 }[e.key];
        if (vai == null) return;
        e.preventDefault();
        scegli(schede[(vai + schede.length) % schede.length], true, true);
    });

    // su telefono la barra sta in fondo allo schermo solo finché il pannello è in vista (non copre il footer)
    const pan = barra.closest('.mgp-pannello');
    if (pan && window.IntersectionObserver) new IntersectionObserver(([e]) => pan.classList.toggle('fuori-vista', !e.isIntersecting), { rootMargin: '0px 0px -40% 0px' }).observe(pan);

    // il cursore segue la scheda anche quando cambiano i caratteri o la larghezza
    const riallinea = () => { const s = schede.find(x => x.getAttribute('aria-selected') === 'true'); if (s) OAKVX.cursore(barra, s); };
    addEventListener('resize', riallinea);
    doc.fonts && doc.fonts.ready.then(riallinea);
    const dalHash = () => schede.find(s => location.hash && pannello(s)?.id === 'pannello-' + location.hash.slice(1));
    scegli(dalHash() || schede.find(s => s.getAttribute('aria-selected') === 'true') || schede[0], false);
    addEventListener('hashchange', () => { const s = dalHash(); if (s) scegli(s, false); });
    // su telefono il pannello sta sotto il profilo: chi arriva con #classifica (o un'altra sezione) ci finisce davanti
    if (dalHash() && pan && window.matchMedia && matchMedia('(max-width: 719px)').matches) requestAnimationFrame(() => pan.scrollIntoView({ block: 'start' }));
    /** Porta a una sezione per nome: OAKVX.vaiA('classifica'). */
    OAKVX.vaiA = nome => { const s = schede.find(x => sezione(x) === nome); if (s) scegli(s, false, true); return !!s; };
})();
