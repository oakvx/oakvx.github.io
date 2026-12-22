/* Presenza nel Magazzino (Supabase Realtime): chi è collegato, avvisi sugli amici e inviti a Scopa.
   Il canale si chiama ancora "capannone": cambiarlo separerebbe chi ha la pagina vecchia aperta.
   Eventi della pagina: ascolta "oakvx:conto" (profilo o null) e "oakvx:posizione" ({ x }); manda "oakvx:presenti" (lista). */
(() => {
    'use strict';

    const doc = window.document;
    if (!doc || !window.OAKVX || !window.OAKVX.conto) return;
    const sb = window.OAKVX.conto.sb;
    const en = doc.documentElement.lang === 'en';
    const T = en ? { sfida: n => `${n} challenges you to Scopa.`, si: 'Play', no: 'Not now', inviata: n => `Challenge sent to ${n}. Waiting in the room…`, errore: 'Couldn’t create the room. Try again.' }
        : { sfida: n => `${n} ti sfida a Scopa.`, si: 'Gioca', no: 'Non ora', inviata: n => `Sfida mandata a ${n}. Ti aspetto nella stanza…`, errore: 'Non riesco a creare la stanza. Riprova.' };
    const scopaUrl = codice => `${en ? '/en' : ''}/magazzino/scopa/?stanza=${codice}`;

    let canale = null, io = null, x = 0, attesa = 0;
    const presenti = new Map();

    const emetti = () => window.dispatchEvent(new CustomEvent('oakvx:presenti', { detail: [...presenti.values()] }));

    async function traccia() {
        if (!canale || !io) return;
        try { await canale.track({ id: io.id, nome: io.nome, personaggio: (io.avatar && io.avatar.personaggio) || 0, x }); } catch {}
    }

    function avvia(profilo) {
        if (canale) { sb.removeChannel(canale); canale = null; presenti.clear(); emetti(); }
        io = profilo;
        if (!profilo) return;
        canale = sb.channel('capannone', { config: { presence: { key: profilo.id }, broadcast: { self: false } } });
        canale
            .on('presence', { event: 'sync' }, () => {
                presenti.clear();
                for (const [chiave, lista] of Object.entries(canale.presenceState())) {
                    if (chiave === io.id || !lista.length) continue;
                    presenti.set(chiave, lista[lista.length - 1]);
                }
                emetti();
            })
            .on('broadcast', { event: 'sfida' }, ({ payload }) => { if (payload && payload.a === io.id) avviso(payload); })
            .on('broadcast', { event: 'amici' }, ({ payload }) => { if (payload && payload.a === io.id) window.dispatchEvent(new CustomEvent('oakvx:amici-cambiati')); })
            .subscribe(s => { if (s === 'SUBSCRIBED') traccia(); });
    }

    // avviso in basso: "X ti sfida a Scopa" con Gioca / Non ora
    function avviso({ nome, codice, testo }) {
        const vecchio = doc.querySelector('.mgp-avviso'); if (vecchio) vecchio.remove();
        const box = doc.createElement('div');
        box.className = 'mgp-avviso'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-live', 'assertive');
        const p = doc.createElement('p'); p.textContent = testo || T.sfida(nome);
        box.append(p);
        if (codice) {
            const si = doc.createElement('a'); si.className = 'mgp-avviso__si'; si.href = scopaUrl(codice); si.textContent = T.si; si.dataset.noVelo = '';
            const no = doc.createElement('button'); no.type = 'button'; no.className = 'mgp-avviso__no'; no.textContent = T.no; no.addEventListener('click', () => box.remove());
            box.append(si, no);
            setTimeout(() => si.focus(), 50);
        }
        doc.body.append(box);
        setTimeout(() => box.remove(), codice ? 30000 : 4000);
    }

    async function sfida(id) {
        const altro = presenti.get(id);
        const nome = altro ? altro.nome : '';
        try {
            const { data, error } = await sb.functions.invoke('scopa', { body: { azione: 'crea' } });
            if (error || !data || !data.codice) throw error || new Error('nessun codice');
            await canale.send({ type: 'broadcast', event: 'sfida', payload: { a: id, da: io.id, nome: io.nome, codice: data.codice } });
            avviso({ testo: T.inviata(nome) });
            setTimeout(() => { (window.OAKVX.vai || (u => { location.href = u; }))(scopaUrl(data.codice)); }, 900);
        } catch (e) { console.warn('sfida:', e); avviso({ testo: T.errore }); }
    }

    function avvisaAmici(id) { if (canale) canale.send({ type: 'broadcast', event: 'amici', payload: { a: id } }); }

    window.addEventListener('oakvx:conto', e => avvia(e.detail));
    window.addEventListener('oakvx:posizione', e => { x = Math.round((e.detail.x || 0) * 100) / 100; clearTimeout(attesa); attesa = setTimeout(traccia, 400); });
    if (window.OAKVX.conto.profilo()) avvia(window.OAKVX.conto.profilo());

    window.OAKVX.presenza = { presenti: () => presenti, sfida, avvisaAmici, online: id => presenti.has(id) };
})();
