/* Il corridoio del Magazzino: le casse scorrono in orizzontale.
   - la rotella verticale sposta il corridoio finché non arriva a un capo, poi torna a scorrere la pagina
   - frecce Avanti/Indietro e barra di avanzamento ([data-binario-barra] riceve --avanzamento 0..1)
   - col mouse si può trascinare; sopra una cassa la cassa segue il puntatore
   Con «riduci movimento» (html.calm) niente inclinazione e niente scorrimento morbido. */
(() => {
    'use strict';

    const doc = window.document;
    const binario = doc && doc.querySelector && doc.querySelector('[data-binario]');
    if (!binario) return;
    const radice = doc.documentElement;
    const calmo = () => radice.classList.contains('calm');
    const corridoio = binario.closest('.mgv-corridoio') || doc;
    const barra = corridoio.querySelector('[data-binario-barra]');
    const prec = corridoio.querySelector('[data-binario-prec]');
    const succ = corridoio.querySelector('[data-binario-succ]');

    const corsa = () => Math.max(0, binario.scrollWidth - binario.clientWidth);

    /* ------------------------------------------------ barra e frecce */
    let attesa = 0;
    function aggiorna() {
        attesa = 0;
        const max = corsa();
        const x = Math.abs(binario.scrollLeft);
        const p = max ? Math.min(1, x / max) : 0;
        if (barra) barra.style.setProperty('--avanzamento', p.toFixed(4));
        if (prec) prec.disabled = x <= 2;
        if (succ) succ.disabled = x >= max - 2;
    }
    const pianifica = () => { if (!attesa) attesa = requestAnimationFrame(aggiorna); };
    binario.addEventListener('scroll', pianifica, { passive: true });
    window.addEventListener('resize', pianifica);
    aggiorna();

    const sposta = verso => binario.scrollBy({ left: verso * binario.clientWidth * .8, behavior: calmo() ? 'auto' : 'smooth' });
    if (prec) prec.addEventListener('click', () => sposta(-1));
    if (succ) succ.addEventListener('click', () => sposta(1));

    /* ------------------------------------------------ rotella */
    binario.addEventListener('wheel', e => {
        if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;   // zoom, o già orizzontale
        const max = corsa();
        const x = binario.scrollLeft;
        const passo = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * binario.clientWidth : e.deltaY;
        if ((passo > 0 && x >= max - 1) || (passo < 0 && x <= 1)) return;  // al capo: scorre la pagina
        e.preventDefault();
        binario.scrollLeft = x + passo;
    }, { passive: false });

    /* ------------------------------------------------ trascinare col mouse */
    let presa = null;
    binario.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        if (e.target.closest('input, button, select, textarea, .mg3d')) return;
        presa = { x: e.clientX, sinistra: binario.scrollLeft, mosso: false, id: e.pointerId };
    });
    binario.addEventListener('pointermove', e => {
        if (!presa || e.pointerId !== presa.id) return;
        const dx = e.clientX - presa.x;
        if (!presa.mosso && Math.abs(dx) < 6) return;
        if (!presa.mosso) {
            presa.mosso = true;
            binario.classList.add('trascina');
            try { binario.setPointerCapture(e.pointerId); } catch { /* niente */ }
        }
        binario.scrollLeft = presa.sinistra - dx;
    });
    const lascia = () => {
        if (!presa) return;
        const mosso = presa.mosso;
        presa = null;
        binario.classList.remove('trascina');
        if (mosso) {
            // il click che segue un trascinamento non deve aprire la cassa
            binario.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
            setTimeout(() => binario.dispatchEvent(new Event('scroll')), 0);
        }
    };
    binario.addEventListener('pointerup', lascia);
    binario.addEventListener('pointercancel', lascia);
    binario.addEventListener('dragstart', e => { if (presa) e.preventDefault(); });

    /* ------------------------------------------------ la cassa segue il puntatore */
    if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        binario.querySelectorAll('.gioco-card a').forEach(a => {
            const cassa = a.querySelector('.cassa3d');
            if (!cassa) return;
            a.addEventListener('pointermove', e => {
                if (calmo() || presa) return;
                const r = a.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - .5;
                const y = (e.clientY - r.top) / r.height - .5;
                cassa.classList.add('segue');
                cassa.style.setProperty('--ry', (x * 44).toFixed(1) + 'deg');
                cassa.style.setProperty('--rx', (-6 - y * 22).toFixed(1) + 'deg');
            });
            a.addEventListener('pointerleave', () => {
                cassa.classList.remove('segue');
                cassa.style.removeProperty('--ry');
                cassa.style.removeProperty('--rx');
            });
        });
    }
})();
