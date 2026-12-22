/* Tavolo comune dei giochi del Magazzino: avversari, tavolo, mano, azioni, annunci.
   Ogni carta giocabile è un <button>: si gioca col tocco, col clic, con Invio o Spazio;
   le frecce spostano il fuoco nella mano. Il gioco decide le regole, il tavolo mostra. */
(() => {
    'use strict';

    function monta(radice, { onGioca, onAzione, onTavolo } = {}) {
        const doc = radice.ownerDocument || window.document;
        const lingua = () => (doc.documentElement && doc.documentElement.lang === 'en') ? 'en' : 'it';
        const D = () => window.OAKVX.disegno;
        const el = (tag, classe, attr = {}) => {
            const e = doc.createElement(tag);
            if (classe) e.className = classe;
            for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
            return e;
        };

        // la foto caricata dal giocatore (foto.js): il primo avversario ha la sua faccia
        let faccia = null, vista = null;
        const avversari = el('div', 'tavolo__avversari');
        const centro = el('div', 'tavolo__centro');
        const messaggio = el('p', 'tavolo__messaggio');
        const mano = el('div', 'tavolo__mano', { role: 'group', 'aria-label': lingua() === 'en' ? 'Your hand' : 'La tua mano' });
        const azioni = el('div', 'tavolo__azioni');
        const annuncio = el('p', 'tavolo__annuncio', { 'aria-live': 'polite' });
        radice.classList.add('tavolo');
        radice.replaceChildren(avversari, centro, messaggio, mano, azioni, annuncio);
        // di chi è il turno (turno.js), se il gioco lo dice
        const turno = window.OAKVX.turno ? window.OAKVX.turno.monta(radice, { prima: messaggio }) : null;

        const bottoneCarta = (c, classe, etichetta) => {
            const b = el('button', classe, { type: 'button', 'aria-label': etichetta || D().nome(c, lingua()) });
            b.innerHTML = D().carta(c);
            b.dataset.carta = c.id;
            return b;
        };
        const dorsi = (n, tipo) => {
            const g = el('span', 'tavolo__dorsi', { 'aria-hidden': 'true' });
            for (let i = 0; i < Math.min(n, 13); i++) { const s = el('span', 'tavolo__dorso'); s.innerHTML = D().dorso(tipo); g.append(s); }
            return g;
        };

        // le frecce spostano il fuoco tra le carte della mano
        mano.addEventListener('keydown', e => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            const b = mano.querySelectorAll('button');
            const i = Array.prototype.indexOf.call(b, doc.activeElement);
            if (i < 0) return;
            e.preventDefault();
            b[(i + (e.key === 'ArrowRight' ? 1 : b.length - 1)) % b.length].focus();
        });

        function mostra(v) {
            vista = v;
            // ricorda dov'era il fuoco: dopo la ricostruzione torna lì
            const prima = doc.activeElement, eraQui = prima && radice.querySelectorAll('button').includes ? radice.querySelectorAll('button').includes(prima) : Array.prototype.indexOf.call(radice.querySelectorAll('button'), prima) >= 0;
            const fuocoCarta = eraQui && prima.dataset ? prima.dataset.carta : null, fuocoAzione = eraQui && !fuocoCarta ? prima.textContent : null;
            const tipo = v.dorso || 'siciliane';
            avversari.replaceChildren(...(v.avversari || []).map((a, i) => {
                const r = el('div', 'tavolo__avversario');
                if (faccia && i === 0) { r.classList.add('tavolo__avversario--foto'); r.append(faccia); }
                const n = el('span', 'tavolo__nome t-meta'); n.textContent = a.nome + (a.punti != null ? ` · ${a.punti}` : '');
                r.append(n, dorsi(a.carte || 0, tipo));
                return r;
            }));

            const voci = v.tavolo || [];
            // il mazzo coperto sul tavolo: tante carte impilate quante ne restano (una ogni otto, al massimo sei)
            const pile = [];
            if (v.pila > 0) {
                const pila = el('span', 'tavolo__pila', { role: 'img', 'aria-label': lingua() === 'en' ? `Deck: ${v.pila} cards` : `Mazzo: ${v.pila} carte` });
                for (let i = 0; i < Math.min(6, Math.ceil(v.pila / 8)); i++) { const c = el('span', 'tavolo__pila-carta'); c.style.setProperty('--i', i); c.innerHTML = D().dorso(tipo); pila.append(c); }
                const n = el('span', 'tavolo__pila-n'); n.textContent = String(v.pila); pila.append(n);
                pile.push(pila);
            }
            centro.replaceChildren(...pile, ...voci.map((x, i) => {
                const gruppo = Array.isArray(x) ? x : [x];
                const selezionata = (v.tavoloSelezionate || []).includes(i);
                if (onTavolo) {
                    const b = gruppo.length === 1 ? bottoneCarta(gruppo[0], 'tavolo__carta') : el('button', 'tavolo__gruppo', { type: 'button', 'aria-label': gruppo.map(c => D().nome(c, lingua())).join(', ') });
                    if (gruppo.length > 1) for (const c of gruppo) { const s = el('span', 'tavolo__carta'); s.innerHTML = D().carta(c); b.append(s); }
                    b.setAttribute('aria-pressed', selezionata ? 'true' : 'false');
                    b.addEventListener('click', () => onTavolo(i));
                    return b;
                }
                const nomeDi = c => c.coperta ? (lingua() === 'en' ? 'Face-down card' : 'Carta coperta') : D().nome(c, lingua());
                const g = el('span', gruppo.length > 1 ? 'tavolo__gruppo' : 'tavolo__posto', { role: 'img', 'aria-label': gruppo.map(nomeDi).join(', ') });
                for (const c of gruppo) { const s = el('span', 'tavolo__carta'); s.innerHTML = c.coperta ? D().dorso(tipo) : D().carta(c); g.append(s); }
                return g;
            }));
            if (v.mazzo != null) {
                const m = el('span', 'tavolo__mazzo t-meta'); m.textContent = String(v.mazzo);
                centro.append(m);
            }

            messaggio.textContent = v.messaggio || '';
            if (turno) turno.mostra(v.turno && v.turno.chi, (v.turno && v.turno.testo) || '');

            const scelte = v.selezionate || [];
            mano.replaceChildren(...(v.mano || []).map((c, i) => {
                const b = bottoneCarta(c, 'tavolo__carta tavolo__carta--mano');
                if (scelte.includes(i)) { b.classList.add('scelta'); b.setAttribute('aria-pressed', 'true'); }
                if (v.manoAttiva === false) b.setAttribute('disabled', '');
                b.addEventListener('click', () => { if (v.manoAttiva !== false && onGioca) onGioca(i); });
                return b;
            }));

            azioni.replaceChildren(...(v.azioni || []).map(a => {
                const b = el('button', 'tavolo__azione', { type: 'button' });
                b.textContent = a.etichetta;
                if (!a.attiva) b.setAttribute('disabled', '');
                b.addEventListener('click', () => { if (a.attiva && onAzione) onAzione(a.nome); });
                return b;
            }));

            if (fuocoCarta || fuocoAzione) rimettiFuoco(fuocoCarta, fuocoAzione);
        }

        function rimettiFuoco(fuocoCarta, fuocoAzione) {
            const b = Array.prototype.slice.call(radice.querySelectorAll('button')).filter(x => x.getAttribute('disabled') === null);
            const qui = b.find(x => fuocoCarta && x.dataset && x.dataset.carta === fuocoCarta) || b.find(x => fuocoAzione && !x.dataset.carta && x.textContent === fuocoAzione) || b[0];
            if (qui) qui.focus();
        }

        function annuncia(testo) { annuncio.textContent = testo; }

        if (window.OAKVX.foto) window.OAKVX.foto.indirizzo().then(u => {
            if (!u) return;
            faccia = el('img', 'tavolo__faccia', { src: u, alt: '' });
            if (vista) mostra(vista);
        });

        return { mostra, annuncia };
    }

    /** La scena 3D si può usare? WebGL c'è e nell'indirizzo non c'è ?tavolo=2d. */
    function usa3D() {
        if (/[?&]tavolo=2d/.test(window.location ? window.location.search : '')) return false;
        try { const c = window.document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.tavolo = { monta, usa3D };
})();
