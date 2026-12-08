/* Beautify: le forbici che scorrono lungo una linea di taglio sotto il titolo e gli appuntamenti
   che si dispongono in corsie senza sovrapporsi. Tutto decorativo (aria-hidden): il titolo resta
   intero e leggibile, il taglio corre su una linea sotto di lui. Senza script, o in calma, la
   linea è tagliata per intero e gli appuntamenti sono già al loro posto. */
(function () {
    'use strict';

    /* Ogni blocco va nella prima corsia in cui entra senza sovrapporsi (capienza = durata della
       giornata); se non entra in nessuna ne apre una nuova. Ritorna i blocchi nell'ordine dato. */
    function incastra(durate, capienza) {
        const fine = [];
        return durate.map((durata) => {
            let corsia = fine.findIndex((f) => f + durata <= capienza);
            if (corsia < 0) { corsia = fine.length; fine.push(0); }
            const inizio = fine[corsia];
            fine[corsia] = inizio + durata;
            return { inizio, durata, corsia };
        });
    }

    /* valore in [da, a] riportato su [0, 1] */
    function fase(valore, da, a) {
        if (a <= da) return valore >= a ? 1 : 0;
        const q = (valore - da) / (a - da);
        return q < 0 ? 0 : q > 1 ? 1 : q;
    }

    if (typeof window !== 'undefined') {
        window.OAKVX = window.OAKVX || {};
        window.OAKVX.agenda = { incastra, fase };
    }
    if (typeof document === 'undefined' || !document.querySelector) return;

    const radice = document.documentElement;
    const main = document.querySelector('main.pagina');
    const forbici = document.querySelector('[data-forbici]');
    const agenda = document.querySelector('[data-agenda]');
    if (!forbici && !agenda) return;

    const calmo = () => radice.classList.contains('calm');
    const orizzontale = () => !!main && main.classList.contains('orizzontale');
    let blocchi = [];
    let attesa = false, origine = null;

    /* gli appuntamenti si costruiscono una volta: posizione e larghezza in percentuale */
    function costruisci() {
        const durate = (agenda.getAttribute('data-durate') || '').split(',').map(Number).filter((n) => n > 0);
        const capienza = Number(agenda.getAttribute('data-capienza')) || 5;
        const posti = incastra(durate, capienza);
        const corsie = posti.reduce((m, b) => Math.max(m, b.corsia + 1), 0);
        agenda.style.setProperty('--corsie', String(corsie));
        blocchi = posti.map((b) => {
            const el = document.createElement('span');
            el.className = 'agenda__blocco';
            el.style.left = (b.inizio / capienza * 100) + '%';
            el.style.width = (Math.min(b.durata, capienza - b.inizio) / capienza * 100) + '%';
            el.style.top = (b.corsia / corsie * 100) + '%';
            agenda.appendChild(el);
            return el;
        });
    }

    /* avanzamento proprio del taglio: dalla posizione naturale a poco più su (in verticale) o a un
       quarto di schermo più a sinistra (nel nastro); il disegno resta in vista per tutto il percorso */
    function tagliaPer() {
        const r = forbici.getBoundingClientRect();
        if (orizzontale()) {
            if (origine === null || r.left > origine) origine = r.left;
            return fase(origine - r.left, 0, innerWidth * 0.25);
        }
        origine = null;
        const naturale = r.top + (window.scrollY || 0);
        const corsa = Math.min(Math.max(naturale - innerHeight * 0.12, 120), innerHeight * 0.35);
        return fase(window.scrollY || 0, 0, corsa);
    }

    /* gli appuntamenti entrano a uno a uno mentre il blocco attraversa lo schermo */
    function entraPer(C) {
        const r = agenda.getBoundingClientRect();
        if (orizzontale()) {
            const p = C.progresso(r.left, r.width, innerWidth);
            return fase(p, C.progresso(innerWidth * 0.92, r.width, innerWidth), C.progresso(innerWidth * 0.45, r.width, innerWidth));
        }
        const p = C.progresso(r.top, r.height, innerHeight);
        return fase(p, C.progresso(innerHeight * 0.92, r.height, innerHeight), C.progresso(innerHeight * 0.4, r.height, innerHeight));
    }

    function disegna() {
        attesa = false;
        const C = window.OAKVX && window.OAKVX.calcoli;
        const fermo = calmo() || !C;
        if (forbici) {
            if (fermo) forbici.style.removeProperty('--p');
            else forbici.style.setProperty('--p', tagliaPer().toFixed(4));
        }
        if (agenda) {
            const q = fermo ? 1 : entraPer(C);
            const n = blocchi.length;
            blocchi.forEach((el, i) => {
                if (fermo) { el.style.removeProperty('opacity'); el.style.removeProperty('translate'); return; }
                const k = fase(q * (n + 2) - i, 0, 1);
                el.style.opacity = k.toFixed(3);
                el.style.translate = ((1 - k) * -1.2).toFixed(3) + 'rem 0';
            });
        }
    }
    function richiedi() {
        if (attesa) return;
        attesa = true;
        requestAnimationFrame(disegna);
    }

    if (agenda) costruisci();
    disegna();
    addEventListener('scroll', richiedi, { passive: true });
    addEventListener('resize', () => { origine = null; richiedi(); });
    addEventListener('nero:movimento', richiedi);
    addEventListener('nero:nastro', richiedi);
    new MutationObserver(richiedi).observe(radice, { attributes: true, attributeFilter: ['class'] });
})();
