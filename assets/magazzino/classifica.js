/* Sezione «Classifica» del Magazzino: la top 10 dei gettoni la riempie conto.js ([data-conto-classifica]);
   qui le tue partite (statistiche.js) con i nomi dall'inventario, e l'avviso per chi non ha un conto. */
(() => {
    'use strict';

    const doc = window.document;
    const box = doc && doc.querySelector && doc.querySelector('[data-classifica]');
    if (!box) return;
    const en = doc.documentElement.lang === 'en';
    const locale = en ? 'en-GB' : 'it-IT';
    const corpo = box.querySelector('[data-classifica-mie] tbody'), vuota = box.querySelector('[data-classifica-vuota]');
    const ospite = box.querySelector('[data-classifica-ospite]');

    const orologio = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const nomeDi = id => {
        const g = ((window.OAKVX.inventario || {}).giochi || []).find(x => x.id === id);
        return g ? g.nome[en ? 'en' : 'it'] : id;
    };

    function mostraMie() {
        const S = window.OAKVX.statistiche;
        if (!S || !corpo) return;
        const righe = Object.entries(S.tutte()).filter(([, v]) => v.giocate || v.migliorTempo != null)
            .sort(([, a], [, b]) => b.giocate - a.giocate);
        corpo.replaceChildren(...righe.map(([id, v]) => {
            const tr = doc.createElement('tr');
            const th = doc.createElement('th'); th.scope = 'row'; th.textContent = nomeDi(id);
            const td = t => { const c = doc.createElement('td'); c.textContent = t; return c; };
            tr.append(th, td(v.giocate.toLocaleString(locale)), td(v.vinte.toLocaleString(locale)), td(v.migliorTempo != null ? orologio(v.migliorTempo) : '—'));
            return tr;
        }));
        box.querySelector('[data-classifica-mie]').hidden = !righe.length;
        if (vuota) vuota.hidden = !!righe.length;
    }

    window.addEventListener('oakvx:statistiche', mostraMie);
    window.addEventListener('oakvx:conto', e => { if (ospite) ospite.hidden = !!e.detail; });
    doc.addEventListener('mgp:scheda', e => { if (e.detail === 'scheda-classifica') mostraMie(); });
    if (ospite) ospite.hidden = !!(window.OAKVX.conto && window.OAKVX.conto.utente && window.OAKVX.conto.utente());
    mostraMie();
})();
