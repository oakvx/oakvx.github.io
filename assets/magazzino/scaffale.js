/* I giochi del Magazzino come una composizione di After Effects: sopra il monitor con il gioco scelto, sotto un livello
   per gioco (HTML generato da scripts/genera_inventario.py). Passi su un livello e il monitor cambia, ci clicchi e giochi:
   ogni livello è un link, quindi funziona anche senza JS. All'inizio è scelto l'ultimo gioco che hai giocato.
   OAKVX.scaffale lo usano la ricerca e la Modalità avanzata.
   nota è pura (test in test/sito/magazzino-scaffale.test.mjs). */
(() => {
    'use strict';

    const OAKVX = window.OAKVX || (window.OAKVX = {});

    const NOTE = {
        it: {
            fisse: { wrapped: 'Vuole lo zip di Spotify. Non lo vede nessuno, nemmeno io.', solitario: 'Per quando dovresti fare altro.', sudoku: 'La matita c’è. Usala.', briscola: 'Vacci lisciu!' },
            mai: 'Livello mai acceso, su questo browser.',
            perse: n => (n === 1 ? 'Una partita, persa. Capita.' : `${n} partite, 0 vinte. Serve un fotogramma chiave.`),
            bene: (v, n) => `${v} vinte su ${n}. Easing perfetto.`, male: (v, n) => `${v} vinte su ${n}. La curva scende.`,
            chiusi: n => (n === 1 ? 'Uno finito. Ancora?' : `${n} finiti. Ancora questo?`), record: t => `Record ${t}.`
        },
        en: {
            fisse: { wrapped: 'It wants your Spotify zip. Nobody sees it, not even me.', solitario: 'For when you should be doing something else.', sudoku: 'There is a pencil. Use it.', briscola: 'Vacci lisciu! (go easy)' },
            mai: 'Layer never switched on, in this browser.',
            perse: n => (n === 1 ? 'One game, lost. It happens.' : `${n} games, 0 won. Needs a keyframe.`),
            bene: (v, n) => `${v} won out of ${n}. Perfect easing.`, male: (v, n) => `${v} won out of ${n}. The curve goes down.`,
            chiusi: n => (n === 1 ? 'One finished. Again?' : `${n} finished. This one again?`), record: t => `Best ${t}.`
        }
    };
    /** La battuta accanto al gioco, dai numeri veri di questo browser. Solitario e sudoku contano solo le vittorie,
        Wrapped niente: per loro non si dice mai «mai giocato» né «persa». */
    function nota(id, s, lingua = 'it') {
        const T = NOTE[lingua] || NOTE.it, n = (s && s.giocate) || 0, v = (s && s.vinte) || 0, t = s && s.migliorTempo;
        const record = Number.isInteger(t) ? ' ' + T.record(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`) : '';
        if (id === 'wrapped') return T.fisse.wrapped;
        if (id === 'solitario' || id === 'sudoku') return v ? T.chiusi(v) + record : record.trim() || T.fisse[id];
        if (!n) return record.trim() || T.fisse[id] || T.mai;
        if (!v) return T.perse(n);
        return (v * 2 >= n ? T.bene : T.male)(v, n) + record;
    }
    OAKVX.scaffaleCalcoli = { nota };

    const doc = window.document;
    const radice = doc && doc.documentElement;
    const box = doc && doc.querySelector && doc.querySelector('[data-scaffale]');
    if (!box) return;

    const L = radice.lang === 'en' ? 'en' : 'it';
    const calmo = () => radice.classList.contains('calm');
    const $ = s => box.querySelector(s);
    const livelli = [...box.querySelectorAll('[data-cassa]')];
    const livello = id => livelli.find(c => c.dataset.cassa === id);
    const monitor = $('[data-ae-monitor]'), foto = $('[data-ae-foto]'), gioca = $('[data-ae-gioca]'), testina = $('[data-ae-testina]');
    const numeri = () => { try { return OAKVX.statistiche.tutte(); } catch { return {}; } };
    let scelto = null;

    function posaTestina() {
        const barra = scelto && scelto.querySelector('.ae__clip');
        if (barra && testina) testina.style.transform = `translateX(${barra.offsetLeft}px)`;
    }
    function scegli(el) {
        if (!el || el === scelto) return;
        scelto = el;
        livelli.forEach(c => c.toggleAttribute('data-scelto', c === el));
        const link = el.querySelector('.cassa__presa'), id = el.dataset.cassa;
        monitor.dataset.categoria = el.dataset.categoria;
        foto.src = el.querySelector('img').src;
        $('[data-ae-nome]').textContent = el.querySelector('.cassa__nome').textContent;
        $('[data-ae-riga]').textContent = el.querySelector('.cassa__riga').textContent;
        $('[data-ae-nota]').textContent = nota(id, numeri()[id], L);
        gioca.href = link.href;
        posaTestina();
        if (!calmo() && foto.animate) foto.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
    }
    livelli.forEach(c => {
        c.addEventListener('pointerenter', () => scegli(c));
        c.addEventListener('focusin', () => scegli(c));
    });
    window.addEventListener('resize', posaTestina);

    /** Accende i livelli trovati, spegne gli altri e porta il primo nel monitor. */
    function evidenzia(ids, { scorri = true } = {}) {
        const trovati = (ids || []).map(livello).filter(Boolean);
        if (!trovati.length) { pulisci(); return 0; }
        livelli.forEach(c => c.toggleAttribute('data-spenta', !trovati.includes(c)));
        scegli(trovati[0]);
        if (scorri) box.scrollIntoView({ behavior: calmo() ? 'auto' : 'smooth', block: 'start' });
        return trovati.length;
    }
    function pulisci() { livelli.forEach(c => c.removeAttribute('data-spenta')); }
    /** Porta un gioco nel monitor, con «Gioca» pronto da premere. */
    function apri(id) {
        const el = livello(id);
        if (!el) return;
        scegli(el);
        box.scrollIntoView({ behavior: calmo() ? 'auto' : 'smooth', block: 'start' });
        gioca.focus({ preventScroll: true });
    }

    const ultimo = Object.entries(numeri()).filter(([id, s]) => s.agg && livello(id)).sort((a, b) => (a[1].agg < b[1].agg ? 1 : -1))[0];
    scegli(ultimo ? livello(ultimo[0]) : livelli[0]);

    OAKVX.scaffale = { evidenzia, pulisci, apri };
})();
