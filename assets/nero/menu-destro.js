/* Menu col tasto destro: cinque comandi utili al posto di quello del browser.
   posto(), voci() e fileCv() sono puri; avvia() costruisce il menu e ascolta il documento.
   Resta il menu del browser su campi di testo, con Maiusc e senza puntatore preciso. */
(function () {
    'use strict';

    const MARGINE = 8;
    const ETICHETTE = {
        it: { 'copia-email': 'Copia email', cv: 'Scarica CV', magazzino: 'Vai al Magazzino', fermo: 'Ferma animazioni', riavvio: 'Riavvia animazioni', copiata: 'Copiata', menu: 'Menu rapido', nascondi: 'Nascondi i cursori', mostra: 'Mostra i cursori' },
        en: { 'copia-email': 'Copy email', cv: 'Download CV', magazzino: 'Go to the Warehouse', fermo: 'Pause animations', riavvio: 'Restart animations', copiata: 'Copied', menu: 'Quick menu', nascondi: 'Hide cursors', mostra: 'Show cursors' }
    };

    /* porta il menu (w × h) dentro la finestra: se non entra va a sinistra o sopra il clic */
    function posto(x, y, w, h, vw, vh) {
        if (x + w > vw - MARGINE) x -= w;
        if (y + h > vh - MARGINE) y -= h;
        return { x: Math.max(MARGINE, x), y: Math.max(MARGINE, y) };
    }

    /* cursori: null = nessun comando (pagina senza cursori), 'nascondi' o 'mostra' secondo lo stato */
    function voci(lingua, calmo, cursori) {
        const e = ETICHETTE[lingua] || ETICHETTE.it;
        const lista = [
            { id: 'copia-email', etichetta: e['copia-email'] },
            { id: 'cv', etichetta: e.cv },
            { id: 'magazzino', etichetta: e.magazzino },
            { id: 'lingua', etichetta: lingua === 'en' ? 'Italiano' : 'English' },
            { id: 'animazioni', etichetta: calmo ? e.riavvio : e.fermo }
        ];
        if (cursori === 'nascondi' || cursori === 'mostra') lista.push({ id: 'cursori', etichetta: e[cursori] });
        return lista;
    }

    /* un PDF per lingua; percorso dalla radice perché le pagine inglesi stanno sotto /en/ */
    const fileCv = lingua => `/assets/cv/gabriele-lucia-cv-${lingua === 'en' ? 'en' : 'it'}.pdf`;

    function avvia() {
        if (!matchMedia('(pointer: fine)').matches) return;
        const root = document.documentElement;
        const lingua = () => (root.lang === 'en' ? 'en' : 'it');
        const calmo = () => root.classList.contains('paused');
        let menu = null, precedente = null;

        const emailPagina = () => {
            const a = document.querySelector('a[href^="mailto:"]');
            return a ? a.getAttribute('href').replace(/^mailto:/i, '').split('?')[0] : '';
        };
        const bottoneCursori = () => {
            const b = document.querySelector('[data-cursori-toggle]');
            return b && !b.hidden ? b : null;
        };

        function chiudi(ripristina = true) {
            if (!menu) return;
            menu.remove();
            menu = null;
            if (ripristina && precedente && precedente.isConnected) precedente.focus();
            precedente = null;
        }

        const azioni = {
            'copia-email'(bottone) {
                const email = emailPagina();
                if (!email || !navigator.clipboard) return chiudi();
                navigator.clipboard.writeText(email).then(() => {
                    bottone.textContent = ETICHETTE[lingua()].copiata;
                    setTimeout(chiudi, 700);
                }, () => chiudi());
            },
            cv() {
                const a = document.createElement('a');
                a.href = fileCv(lingua());
                a.download = '';
                document.body.appendChild(a);
                a.click();
                a.remove();
                chiudi();
            },
            magazzino() {
                const link = document.querySelector('.testata__magazzino');
                chiudi(false);
                if (link) location.href = link.href;
            },
            lingua() {
                const opposta = document.querySelector(`[data-lang-switch="${lingua() === 'en' ? 'it' : 'en'}"]`);
                chiudi(false);
                if (opposta) opposta.click();
            },
            animazioni() {
                chiudi();
                document.querySelector('[data-motion-toggle]')?.click();
            },
            cursori() {
                chiudi();
                bottoneCursori()?.click();
            }
        };

        function apri(e) {
            chiudi(false);
            precedente = document.activeElement;
            menu = document.createElement('div');
            menu.className = 'menu-destro';
            menu.setAttribute('role', 'menu');
            menu.setAttribute('aria-label', ETICHETTE[lingua()].menu);
            for (const v of voci(lingua(), calmo(), (b => b ? (b.getAttribute('aria-pressed') === 'true' ? 'mostra' : 'nascondi') : null)(bottoneCursori()))) {
                const b = document.createElement('button');
                b.type = 'button';
                b.setAttribute('role', 'menuitem');
                b.className = 't-meta';
                b.dataset.voce = v.id;
                b.textContent = v.etichetta;
                menu.appendChild(b);
            }
            menu.style.visibility = 'hidden';
            document.body.appendChild(menu);
            const p = posto(e.clientX, e.clientY, menu.offsetWidth, menu.offsetHeight, innerWidth, innerHeight);
            menu.style.left = p.x + 'px';
            menu.style.top = p.y + 'px';
            menu.style.visibility = '';
            menu.querySelector('button').focus();
        }

        document.addEventListener('contextmenu', e => {
            if (e.shiftKey || e.defaultPrevented) return;
            if (document.querySelector('dialog[open]:modal')) return;
            const t = e.target;
            if (t.closest && t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
            if (t.isContentEditable) return;
            e.preventDefault();
            apri(e);
        });

        document.addEventListener('click', e => {
            if (!menu) return;
            const b = e.target.closest && e.target.closest('.menu-destro button');
            if (b && menu.contains(b)) azioni[b.dataset.voce]?.(b);
            else chiudi(false);
        });
        document.addEventListener('keydown', e => {
            if (!menu) return;
            const bottoni = [...menu.querySelectorAll('button')];
            const i = bottoni.indexOf(document.activeElement);
            if (e.key === 'Escape') { e.preventDefault(); chiudi(); }
            else if (e.key === 'ArrowDown') { e.preventDefault(); bottoni[(i + 1) % bottoni.length].focus(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); bottoni[(i - 1 + bottoni.length) % bottoni.length].focus(); }
            else if (e.key === 'Tab') chiudi(false);
        });
        addEventListener('scroll', () => chiudi(false), { passive: true, capture: true });
        addEventListener('resize', () => chiudi(false));
        addEventListener('blur', () => chiudi(false));
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.menuDestro = { posto, voci, fileCv, avvia };

    if (typeof document !== 'undefined' && typeof matchMedia === 'function' && document.addEventListener) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => avvia());
        else avvia();
    }
})();
