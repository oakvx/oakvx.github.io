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

    /* gioco per gioco: le viste classifica_vittorie e classifica_tempi (Supabase, migrazione 002) */
    const perGioco = box.querySelector('[data-classifica-gioco]');
    const scegli = perGioco && perGioco.querySelector('[data-classifica-scegli]');
    const livello = perGioco && perGioco.querySelector('[data-classifica-livello]');
    const livelloBox = perGioco && perGioco.querySelector('[data-classifica-livello-box]');
    const lista = perGioco && perGioco.querySelector('[data-classifica-gioco-lista]');
    const nessuno = perGioco && perGioco.querySelector('[data-classifica-gioco-vuota]');
    const A_TEMPO = ['sudoku', 'campo-minato'];
    let richiesta = 0;
    if (scegli) {
        const giochi = ((window.OAKVX.inventario || {}).giochi || []).filter(g => g.stato === 'aperta' && g.id !== 'wrapped');
        scegli.replaceChildren(...giochi.map(g => { const o = doc.createElement('option'); o.value = g.id; o.textContent = g.nome[en ? 'en' : 'it']; return o; }));
    }
    async function mostraGioco() {
        const C = window.OAKVX.conto;
        if (!scegli || !lista || !C || !C.classificaGioco) return;
        const gioco = scegli.value, aTempo = A_TEMPO.includes(gioco);
        livelloBox.hidden = !aTempo;
        if (!aTempo) livello.value = '';
        const tipo = aTempo && livello.value ? 'tempi' : 'vittorie';
        const n = ++richiesta;
        const righe = await C.classificaGioco(gioco, tipo, livello.value);
        if (n !== richiesta || !righe) return;
        const A = window.OAKVX.avatar;
        lista.replaceChildren(...righe.map(r => {
            const li = doc.createElement('li');
            const fig = doc.createElement('span'); fig.className = 'conto-classifica__avatar'; if (A) fig.innerHTML = A.img(r.avatar, '');
            const nome = doc.createElement('span'); nome.className = 'conto-classifica__nome'; nome.textContent = r.nome;
            const b = doc.createElement('b');
            b.textContent = tipo === 'tempi' ? orologio(r.miglior_tempo) : `${r.vinte.toLocaleString(locale)} / ${r.giocate.toLocaleString(locale)}`;
            li.append(fig, nome, b); return li;
        }));
        nessuno.hidden = !!righe.length;
    }
    if (scegli) { scegli.addEventListener('change', mostraGioco); livello.addEventListener('change', mostraGioco); }

    window.addEventListener('oakvx:statistiche', mostraMie);
    window.addEventListener('oakvx:conto', e => { if (ospite) ospite.hidden = !!e.detail; if (!box.hidden) mostraGioco(); });
    doc.addEventListener('mgp:scheda', e => { if (e.detail === 'scheda-classifica') { mostraMie(); mostraGioco(); } });
    if (ospite) ospite.hidden = !!(window.OAKVX.conto && window.OAKVX.conto.utente && window.OAKVX.conto.utente());
    mostraMie();
    if (!box.hidden) mostraGioco();
})();
