/* piko: il passo che aspetta il sì e il pulsante che ferma il sito. */
(function () {
    'use strict';

    /* Stato puro: attivo = ultimo passo acceso, attesa = indice del passo che aspetta il sì (o null). */
    function passo(stato, evento, totale, tuo) {
        const { attivo, attesa } = stato;
        if (evento === 'si') {
            return attesa === null ? { attivo, attesa } : { attivo: Math.min(tuo + 1, totale - 1), attesa: null };
        }
        if (evento === 'scorri') {
            if (attesa !== null) return { attivo, attesa };
            const prossimo = Math.min(attivo + 1, totale - 1);
            if (attivo < tuo && prossimo === tuo) return { attivo: prossimo, attesa: tuo };
            return { attivo: prossimo, attesa: null };
        }
        return { attivo, attesa };
    }

    function avvia() {
        const doc = document, root = doc.documentElement;
        const lista = doc.querySelector('[data-passi-tuo]');
        if (lista) avviaPassi(lista);
        const stop = doc.querySelector('[data-stop]');
        if (stop) avviaStop(stop);

        function avviaPassi(ol) {
            const voci = Array.from(ol.children);
            const tuo = Number(ol.dataset.passiTuo), totale = voci.length;
            const si = ol.querySelector('[data-si]');
            let stato = { attivo: 0, attesa: null };
            const mostra = () => {
                voci.forEach((li, i) => li.classList.toggle('passo--acceso', i <= stato.attivo));
                if (si) si.hidden = stato.attesa === null;
            };
            ol.classList.add('passi--vivi');
            mostra();
            let visto = 0; // il passo più in basso già entrato in vista
            const raggiungi = () => {
                while (stato.attivo < visto && stato.attesa === null) {
                    const prima = stato.attivo;
                    stato = passo(stato, 'scorri', totale, tuo);
                    if (stato.attivo === prima) break;
                }
            };
            if (si) si.addEventListener('click', () => { stato = passo(stato, 'si', totale, tuo); raggiungi(); mostra(); });
            if (!('IntersectionObserver' in window)) { // senza osservatore si scorre fino al passo tuo
                visto = totale - 1; // tutti i passi contano come visti: il v si accende dopo "Dico sì"
                for (let i = 0; i < totale; i++) stato = passo(stato, 'scorri', totale, tuo);
                mostra();
                return;
            }
            const io = new IntersectionObserver(voce => {
                voce.forEach(v => {
                    if (!v.isIntersecting) return;
                    visto = Math.max(visto, voci.indexOf(v.target));
                });
                raggiungi();
                mostra();
            }, { rootMargin: '0px 0px -20% 0px' });
            voci.forEach(li => io.observe(li));
        }

        /* Stessa azione di "Ferma animazioni": si preme quel pulsante, non c'è una seconda fonte di verità. */
        function avviaStop(btn) {
            const ferma = btn.querySelector('[data-stop-ferma]'), riparti = btn.querySelector('[data-stop-riparti]');
            const sync = () => {
                const fermo = root.classList.contains('paused');
                btn.setAttribute('aria-pressed', String(fermo));
                if (ferma) ferma.hidden = fermo;
                if (riparti) riparti.hidden = !fermo;
            };
            btn.addEventListener('click', () => {
                const t = doc.querySelector('[data-motion-toggle]');
                if (t) t.click();
            });
            addEventListener('nero:movimento', sync);
            sync();
        }
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.stop = { passo, avvia };

    if (typeof document !== 'undefined' && document.addEventListener) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => avvia());
        else avvia();
    }
})();
