/* Distintivo a destra della barra del Magazzino: avatar e nome di chi ha un conto (o «Ospite»), e i gettoni.
   Il saldo lo scrive deposito.js in [data-gettoni]; il profilo arriva con l'evento oakvx:conto da conto.js.
   Un clic porta alla sezione «Il tuo conto». */
(() => {
    'use strict';

    const doc = window.document;
    const box = doc && doc.querySelector && doc.querySelector('[data-distintivo]');
    if (!box) return;
    const en = doc.documentElement.lang === 'en';
    const nomeEl = box.querySelector('[data-distintivo-nome]'), avatarEl = box.querySelector('[data-distintivo-avatar]');
    const OSPITE = en ? 'Guest' : 'Ospite';

    function mostra(p) {
        box.dataset.stato = p ? 'conto' : 'ospite';
        if (nomeEl) nomeEl.textContent = p ? p.nome : OSPITE;
        if (!avatarEl) return;
        const A = window.OAKVX && window.OAKVX.avatar;
        if (p && A) { avatarEl.innerHTML = A.img(p.avatar, ''); } else { avatarEl.replaceChildren(); }
    }
    window.addEventListener('oakvx:conto', e => mostra(e.detail || null));
    const c = window.OAKVX && window.OAKVX.conto;
    mostra(c && c.profilo ? c.profilo() : null);
    box.addEventListener('click', () => { if (window.OAKVX && window.OAKVX.vaiA) window.OAKVX.vaiA('conto'); });
})();
