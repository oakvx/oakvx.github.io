/* Disco del Magazzino: lettura degli ultimi ascolti da Last.fm e pose del disco 3D.
   Funzioni pure (test in test/sito/magazzino-disco.test.mjs); la scena le applica. */
(() => {
    'use strict';

    const RIPOSO = { inclina: 0.95, braccio: 0.1 };
    const SOPRA = { inclina: 0.5, braccio: 0.42 };

    /** Indirizzo dell'API Last.fm per gli ultimi brani ascoltati. */
    function urlLastfm(utente, chiave, limite = 6) {
        const q = [
            ['method', 'user.getrecenttracks'], ['user', utente], ['api_key', chiave],
            ['format', 'json'], ['limit', limite]
        ].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
        return `https://ws.audioscrobbler.com/2.0/?${q}`;
    }

    /** Last.fm manda questa stella grigia quando un brano non ha copertina: vale come nessuna copertina. */
    const SEGNAPOSTO = '2a96cbd8b46e442fc41c2b86b821562f';
    const copertinaVera = (u) => (u && !String(u).includes(SEGNAPOSTO) ? String(u) : null);

    /** Dalla risposta di Last.fm ai brani; il primo è quello in corso o l'ultimo ascoltato. */
    function leggiAscolti(risposta) {
        const vuoto = { inAscolto: false, brani: [] };
        const grezzi = risposta && risposta.recenttracks && risposta.recenttracks.track;
        if (!grezzi) return vuoto;
        let inAscolto = false;
        const brani = [].concat(grezzi).filter(t => t && t.name).map((t, i) => {
            const incorso = !!(t['@attr'] && String(t['@attr'].nowplaying) === 'true');
            if (i === 0 && incorso) inAscolto = true;
            const img = [].concat(t.image || []).find(x => x && x.size === 'large');
            const uts = t.date && Number(t.date.uts);
            return {
                titolo: String(t.name),
                artista: String((t.artist && (t.artist['#text'] || t.artist.name)) || ''),
                copertina: copertinaVera(img && img['#text']),
                ts: incorso ? null : (Number.isFinite(uts) ? uts : null)
            };
        });
        return brani.length ? { inAscolto, brani } : vuoto;
    }

    /** "5 min fa" / "5 min ago"; ts e ora in secondi. */
    function quandoFa(ts, ora, lingua) {
        const en = lingua === 'en';
        const s = Math.max(0, ora - ts);
        if (s < 60) return en ? 'just now' : 'adesso';
        if (s < 3600) { const n = Math.floor(s / 60); return en ? `${n} min ago` : `${n} min fa`; }
        if (s < 86400) { const n = Math.floor(s / 3600); return en ? `${n} h ago` : `${n} h fa`; }
        const n = Math.floor(s / 86400);
        return en ? `${n} d ago` : `${n} g fa`;
    }

    /** Angoli (radianti) del disco e del braccio; con la calma sempre a riposo. */
    function poseDisco({ sopra, calma }) {
        return { ...(sopra && !calma ? SOPRA : RIPOSO) };
    }

    /* ---- la pagina: dati, pannello, fermo ---- */
    const CHIAVE = 'oakvx-disco';
    const OGNI = 60000, ATTESA = 6000;

    /** ascolti.json è già nella forma di leggiAscolti: si tengono solo i brani con un titolo. */
    function daRipiego(r) {
        const brani = (r && Array.isArray(r.brani) ? r.brani : []).filter(b => b && b.titolo).map(b => ({
            titolo: String(b.titolo), artista: String(b.artista || ''), copertina: copertinaVera(b.copertina), ts: Number.isFinite(b.ts) ? b.ts : null
        }));
        return { inAscolto: !!(r && r.inAscolto) && brani.length > 0, brani };
    }

    async function prendi(url, ms) {
        const ctl = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = ctl && setTimeout(() => ctl.abort(), ms);
        try {
            const r = await fetch(url, ctl ? { signal: ctl.signal, cache: 'no-store' } : undefined);
            if (!r.ok) throw new Error(String(r.status));
            return await r.json();
        } finally { if (timer) clearTimeout(timer); }
    }

    /** Collega il disco della pagina: legge gli ascolti, riempie il pannello, avvisa la scena. */
    function avvia(radice) {
        if (!radice || radice.dataset.discoPronto) return;
        radice.dataset.discoPronto = '';
        const doc = radice.ownerDocument;
        const $ = s => radice.querySelector(s);
        const en = doc.documentElement.lang === 'en';
        const bottone = $('[data-disco-apri]'), pannello = $('#disco-pannello');
        const ferma = $('[data-disco-ferma]'), lista = $('[data-disco-lista]');
        const copertina = $('.disco__copertina');
        const utente = (radice.dataset.lastfmUser || '').trim(), chiave = (radice.dataset.lastfmKey || '').trim();
        let ultimi = null;

        function mostra(dati) {
            ultimi = dati;
            const primo = dati.brani[0] || null;
            const ora = Math.floor(Date.now() / 1000);
            $('[data-disco-ora]').hidden = !(primo && dati.inAscolto);
            $('[data-disco-ultimo]').hidden = !(primo && !dati.inAscolto);
            $('[data-disco-vuoto]').hidden = !!primo;
            $('[data-disco-titolo]').textContent = primo ? primo.titolo : '';
            $('[data-disco-artista]').textContent = primo ? primo.artista : '';
            $('[data-disco-quando]').textContent = primo && primo.ts ? quandoFa(primo.ts, ora, en ? 'en' : 'it') : '';
            const altri = dati.brani.slice(1);
            $('[data-disco-prima]').hidden = !altri.length;
            lista.replaceChildren(...altri.map(b => {
                const li = doc.createElement('li');
                const t = doc.createElement('span'); t.className = 'disco__brano'; t.textContent = b.titolo;
                const a = doc.createElement('span'); a.className = 'disco__chi'; a.textContent = b.artista;
                li.append(t, a);
                if (b.ts) { const q = doc.createElement('span'); q.className = 'disco__fa'; q.textContent = quandoFa(b.ts, ora, en ? 'en' : 'it'); li.append(q); }
                return li;
            }));
            const url = primo && primo.copertina ? primo.copertina : null;
            // stesso indirizzo del giro scorso: l'immagine non si ricarica
            if (url !== (radice.dataset.copertina || null)) {
                if (url) { copertina.src = url; copertina.hidden = false; } else { copertina.removeAttribute('src'); copertina.hidden = true; }
            }
            if (url) radice.dataset.copertina = url; else delete radice.dataset.copertina;
            radice.toggleAttribute('data-in-ascolto', !!(primo && dati.inAscolto));
            radice.dispatchEvent(new CustomEvent('oakvx:disco', { detail: { copertina: url, inAscolto: !!(primo && dati.inAscolto) } }));
        }

        async function carica() {
            if (utente && chiave) {
                try {
                    const dati = leggiAscolti(await prendi(urlLastfm(utente, chiave), ATTESA));
                    if (dati.brani.length) return mostra(dati);
                } catch { /* si passa al ripiego */ }
            }
            if (ultimi && ultimi.brani.length) return;
            try { mostra(daRipiego(await prendi(radice.dataset.ripiego, ATTESA))); }
            catch { if (!ultimi) mostra({ inAscolto: false, brani: [] }); }
        }

        /* pannello */
        const apri = (si) => {
            bottone.setAttribute('aria-expanded', String(si));
            pannello.hidden = !si;
            radice.classList.toggle('disco--aperto', si);
        };
        bottone.addEventListener('click', () => apri(bottone.getAttribute('aria-expanded') !== 'true'));
        radice.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !pannello.hidden) { apri(false); bottone.focus(); }
        });
        doc.addEventListener('pointerdown', (e) => { if (!pannello.hidden && !radice.contains(e.target)) apri(false); });

        /* fermo, ricordato */
        const fermo = (si) => {
            radice.classList.toggle('disco--fermo', si);
            ferma.setAttribute('aria-pressed', String(si));
        };
        try { fermo(localStorage.getItem(CHIAVE) === 'fermo'); } catch { /* niente */ }
        ferma.addEventListener('click', () => {
            const si = !radice.classList.contains('disco--fermo');
            fermo(si);
            try { if (si) localStorage.setItem(CHIAVE, 'fermo'); else localStorage.removeItem(CHIAVE); } catch { /* niente */ }
        });

        /* gli avvisi in basso al centro: se coprono il disco, il disco si alza */
        const schiva = () => {
            radice.style.removeProperty('--disco-su');
            const avviso = doc.querySelector('.mgp-avviso');
            if (!avviso) return;
            // l'avviso entra con un'animazione: la misura giusta è a fine animazione
            if (avviso.getAnimations && avviso.getAnimations().length && !avviso.dataset.discoAtteso) {
                avviso.dataset.discoAtteso = '';
                avviso.addEventListener('animationend', schiva, { once: true });
                avviso.addEventListener('animationcancel', schiva, { once: true });
            }
            const a = avviso.getBoundingClientRect(), d = radice.getBoundingClientRect();
            if (a.left < d.right && a.right > d.left && a.top < d.bottom) radice.style.setProperty('--disco-su', `${Math.ceil(d.bottom - a.top + 8)}px`);
        };
        if (typeof MutationObserver === 'function') new MutationObserver(() => requestAnimationFrame(schiva)).observe(doc.body, { childList: true });
        window.addEventListener('resize', schiva);

        carica();
        if (utente && chiave) setInterval(() => { if (!doc.hidden) carica(); }, OGNI);
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.disco = { urlLastfm, leggiAscolti, daRipiego, quandoFa, poseDisco, avvia };

    const doc = window.document;
    if (doc && doc.querySelector) {
        const parti = () => { const r = doc.querySelector('[data-disco]'); if (r) avvia(r); };
        if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', parti); else parti();
    }
})();
