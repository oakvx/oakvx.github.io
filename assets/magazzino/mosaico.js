/* Il mosaico in fondo al Magazzino: le copertine degli ultimi album ascoltati. Album e copertine li
   prepara scripts/album.mjs con una GitHub Action, usando la ultimiAlbum di questo file: qui si leggono file del sito.
   Conta l'album, non la canzone: dieci brani dello stesso disco sono una tessera sola, al posto del più recente.
   Si carica solo quando ci si avvicina scorrendo; senza risposta la sezione resta nascosta.
   ultimiAlbum è pura (test in test/sito/magazzino-mosaico.test.mjs). */
(() => {
    'use strict';

    const TESSERE = 24;
    const OAKVX = window.OAKVX || (window.OAKVX = {});
    const testo = v => (typeof v === 'string' ? v.trim() : '');

    /** Dalla risposta di ListenBrainz agli album, dal più recente: [{ titolo, artista, copertina }]. */
    function ultimiAlbum(risposta, quanti = TESSERE) {
        const ascolti = risposta && risposta.payload && Array.isArray(risposta.payload.listens) ? risposta.payload.listens : [];
        const album = new Map();
        for (const l of ascolti) {
            const m = l && l.track_metadata;
            const titolo = testo(m && m.release_name);
            if (!titolo) continue;
            // l'artista del disco, non del brano: con gli ospiti cambierebbe da una canzone all'altra
            const artista = testo(m.additional_info && m.additional_info.release_artist_name) || testo(m.artist_name);
            const chiave = `${titolo}|${artista}`.toLowerCase();
            const mbid = testo(m.mbid_mapping && m.mbid_mapping.caa_release_mbid);
            const copertina = /^[0-9a-f-]{36}$/i.test(mbid) ? `https://coverartarchive.org/release/${mbid}/front-250` : null;
            const gia = album.get(chiave);
            if (!gia) album.set(chiave, { titolo, artista, copertina });
            else if (!gia.copertina) gia.copertina = copertina;
        }
        return [...album.values()].slice(0, quanti);
    }
    OAKVX.mosaico = { ultimiAlbum };

    const doc = window.document;
    const box = doc && doc.querySelector && doc.querySelector('[data-mosaico]');
    if (!box) return;

    // accanto a questo file, così vale per l'italiano e per l'inglese
    const base = new URL('album/', doc.currentScript.src).href, elenco = base + 'album.json';

    function tessera(a) {
        const li = doc.createElement('li'), dati = doc.createElement('p');
        const nome = doc.createElement('b'), chi = doc.createElement('span');
        li.className = 'mosaico__album';
        dati.className = 'mosaico__dati';
        nome.textContent = a.titolo; chi.textContent = a.artista;
        dati.append(nome, chi);
        if (/^[0-9a-f-]{36}\.jpg$/.test(a.copertina)) {
            const img = doc.createElement('img');
            img.alt = ''; img.width = img.height = 250; img.loading = 'lazy'; img.decoding = 'async';
            // finché la copertina non c'è (o se manca) resta scritto il nome
            img.addEventListener('load', () => li.classList.add('mosaico__album--foto'));
            img.addEventListener('error', () => img.remove());
            img.src = base + a.copertina;
            li.append(img);
        }
        li.append(dati);
        return li;
    }

    async function carica() {
        try {
            const r = await fetch(elenco);
            const album = r.ok ? await r.json() : [];
            if (!album.length) return;
            box.querySelector('[data-mosaico-lista]').replaceChildren(...album.map(tessera));
            box.hidden = false;
        } catch { /* niente ascolti: la pagina finisce come prima */ }
    }

    // la sezione è nascosta, quindi si guarda quella subito dopo
    const vicino = box.nextElementSibling;
    if (!('IntersectionObserver' in window) || !vicino) { carica(); return; }
    const occhio = new IntersectionObserver(v => {
        if (!v.some(e => e.isIntersecting)) return;
        occhio.disconnect();
        carica();
    }, { rootMargin: '1200px 0px' });
    occhio.observe(vicino);
})();
