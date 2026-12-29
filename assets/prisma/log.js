/* Gli ultimi commit della home ("git log -5"), in diretta da GitHub.
   Nella pagina ci sono già quelli scritti alla pubblicazione (genera_pagine.py); qui si
   aggiornano dall'API pubblica, con la stessa regola: niente merge e niente aggiornamenti
   automatici dei contatori. Cache di un'ora; senza rete restano quelli della pagina. */
(() => {
    'use strict';
    const elenco = document.querySelector('[data-prism-log]');
    if (!elenco || !('fetch' in window)) return;
    const CACHE = 'oakvx-prism-log-v1';
    const QUANTI = 5;

    const disegna = voci => {
        if (!Array.isArray(voci) || !voci.length) return;
        const frag = document.createDocumentFragment();
        voci.slice(0, QUANTI).forEach(v => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.className = 'prism-log__voce';
            a.href = 'https://github.com/oakvx/oakvx.github.io/commit/' + v.sha;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            const sha = document.createElement('code');
            sha.className = 'prism-log__sha';
            sha.textContent = v.sha.slice(0, 7);
            const testo = document.createElement('span');
            testo.className = 'prism-log__testo';
            testo.textContent = v.testo;
            const data = document.createElement('time');
            data.className = 'prism-log__data';
            data.dateTime = v.data;
            data.textContent = v.data;
            a.append(sha, testo, data);
            li.append(a);
            frag.append(li);
        });
        elenco.replaceChildren(frag);
    };

    const dataLocale = iso => {
        const d = new Date(iso);
        if (isNaN(d)) return '';
        const z = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
    };

    const leggi = async () => {
        const r = await fetch('https://api.github.com/repos/oakvx/oakvx.github.io/commits?per_page=40', { headers: { Accept: 'application/vnd.github+json' } });
        if (!r.ok) throw new Error('GitHub ' + r.status);
        const lista = await r.json();
        return lista
            .filter(c => (c.parents || []).length < 2)
            .filter(c => !/\[bot\]$/.test(c.commit?.author?.name || '') && c.author?.type !== 'Bot')
            .slice(0, QUANTI)
            .map(c => ({ sha: c.sha, testo: (c.commit.message || '').split('\n')[0], data: dataLocale(c.commit.author?.date || c.commit.committer?.date) }));
    };

    let cache = null;
    try { cache = JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch {}
    if (cache && Date.now() - cache.quando < 3600e3) { disegna(cache.voci); return; }

    const parti = () => leggi()
        .then(voci => {
            if (!voci.length) return;
            disegna(voci);
            try { localStorage.setItem(CACHE, JSON.stringify({ quando: Date.now(), voci })); } catch {}
        })
        .catch(() => { if (cache) disegna(cache.voci); });

    // si chiede a GitHub solo quando la faccia sta per arrivare, come per il grafico dei commit
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); parti(); } }, { rootMargin: '600px' });
        io.observe(elenco);
    } else parti();
})();
