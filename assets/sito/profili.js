/* Il contatore dei follower di Fuori orario: conteggi da assets/social/social.json (li scrive ogni ora la GitHub
   Action), contenuti scelti a mano da scelte.json, conteggi scritti a mano da manuale.json. */
const GIORNO = 864e5, DA = '/assets/social/';

/** quanto tempo fa: una chiave di «fa» in parole.js e il numero da metterci */
export function fa(iso, adesso = Date.now()) {
    const min = Math.max(0, Math.round((adesso - new Date(iso)) / 60000));
    if (min < 1) return ['adesso'];
    const [n, uno, tanti] = min < 60 ? [min, 'minuto', 'minuti'] : min < 2880 ? [Math.round(min / 60), 'ora', 'ore'] : [Math.round(min / 1440), 'giorno', 'giorni'];
    return [n === 1 ? uno : tanti, n];
}

/** la storia dei follower a scalini, in un riquadro di 100 per 40: [[quando, quanti]…] → d */
export function traccia(storia, adesso = Date.now()) {
    if (storia.length < 2) return '';
    const punti = storia.map(([q, v]) => [new Date(q).getTime(), v]), t0 = punti[0][0], t1 = Math.max(adesso, punti.at(-1)[0]);
    const valori = punti.map(p => p[1]), basso = Math.min(...valori), alto = Math.max(...valori);
    const y = v => (38 - (v - basso) / (alto - basso || 1) * 30).toFixed(2);
    return `M0 ${y(punti[0][1])}` + punti.slice(1).map(([q, v]) => ` H${((q - t0) / (t1 - t0 || 1) * 100).toFixed(2)} V${y(v)}`).join('') + ' H100';
}

/** quanti erano trenta giorni prima, o null se la storia comincia dopo */
export function meseFa(storia, adesso = Date.now()) {
    const allora = adesso - 30 * GIORNO;
    let quanti = null;
    for (const [q, v] of storia) if (new Date(q).getTime() <= allora) quanti = v;
    return quanti;
}

const leggi = async nome => { try { return await (await fetch(`${DA}${nome}.json`, { cache: 'no-cache' })).json(); } catch { return {}; } };

/** accende le card dentro sezione; sulMare(el) dà il colpetto all'acqua quando il numero si ferma */
export async function avviaProfili(sezione, { dice, lingua, calmo, sulMare }) {
    const [social, scelte, manuale] = await Promise.all(['social', 'scelte', 'manuale'].map(leggi));
    if (!sezione.isConnected) return;
    const dati = social.account || {}, locale = lingua === 'en' ? 'en-GB' : 'it-IT';
    const scrivi = n => Math.round(n).toLocaleString(locale, { useGrouping: 'always' }), asset = p => DA + p.replace(/^assets\/social\//, '');
    // conteggi scritti a mano (Instagram): valgono solo se c'è il numero di follower
    for (const [chiave, v] of Object.entries(manuale)) {
        if (!v || typeof v !== 'object' || v.follower == null) continue;
        const [piattaforma, handle] = chiave.split(':');
        dati[chiave] = { piattaforma, handle, ...dati[chiave], ...v, aggiornato: v.aggiornato ? v.aggiornato + 'T12:00:00' : null, storia: dati[chiave]?.storia || [] };
    }

    function contaFino(el, valore) {
        const giro = el._giro = (el._giro || 0) + 1;
        if (calmo() || !('IntersectionObserver' in window)) { el.textContent = scrivi(valore); return; }
        const io = new IntersectionObserver(([e]) => {
            if (giro !== el._giro) return io.disconnect();
            if (!e.isIntersecting) return;
            io.disconnect();
            const da = performance.now();
            const passo = ora => {
                if (giro !== el._giro || !el.isConnected) return;
                const p = Math.min(1, (ora - da) / 1400);
                el.textContent = scrivi(valore * (1 - Math.pow(1 - p, 4)));
                if (p < 1) requestAnimationFrame(passo); else sulMare?.(el);
            };
            requestAnimationFrame(passo);
        });
        io.observe(el);
    }
    const pezzo = (n, parola) => {
        const s = document.createElement('span'), b = document.createElement('b');
        b.textContent = scrivi(n); s.append(b, ' ' + parola);
        return s;
    };
    function contenuto(it) {
        const el = document.createElement(it.link ? 'a' : 'figure'), img = new Image(), sotto = document.createElement('span');
        el.className = 'profilo__scelta-contenuto';
        if (it.link) { el.href = it.link; el.target = '_blank'; el.rel = 'noopener noreferrer'; }
        img.src = asset(it.immagine); img.alt = it.titolo || ''; img.loading = 'lazy';
        sotto.textContent = [it.tipo, it.titolo].filter(Boolean).join(' · ');
        el.append(img, sotto);
        return el;
    }

    const mese = sezione.querySelector('[data-mese]');
    for (const card of sezione.querySelectorAll('.profilo')) {
        const bottoni = [...card.querySelectorAll('[data-scegli]')], conta = k => dati[k]?.follower != null;
        // una card senza nessun conteggio disponibile resta nascosta
        if (!bottoni.some(b => conta(b.dataset.scegli))) { card.hidden = true; continue; }
        const campo = k => card.querySelector(`[data-campo="${k}"]`);
        const mostra = chiave => {
            const [piattaforma, handle] = chiave.split(':'), a = dati[chiave] || {}, storia = a.storia || [];
            card.dataset.account = chiave;
            for (const b of bottoni) b.setAttribute('aria-pressed', String(b.dataset.scegli === chiave));
            campo('nome').textContent = a.nome || handle;
            campo('handle').textContent = '@' + handle;
            campo('link').href = piattaforma === 'instagram' ? `https://www.instagram.com/${handle}/` : `https://www.tiktok.com/@${handle}`;
            contaFino(campo('follower'), a.follower);
            const numeri = piattaforma === 'instagram' ? [[a.seguiti, 'seguiti'], [a.post, 'post']] : [[a.seguiti, 'seguiti'], [a.miPiace, 'piace'], [a.video, 'video']];
            campo('dati').replaceChildren(...numeri.filter(([n]) => n != null).map(([n, k]) => pezzo(n, dice('social.' + k))));
            if (a.privato) { const s = document.createElement('span'); s.textContent = dice('social.privato'); campo('dati').append(s); }
            const [quando, n] = a.aggiornato ? fa(a.aggiornato) : [];
            campo('stato').textContent = quando ? dice('social.cambiato', { quando: dice('fa.' + quando, { n }) }) : dice('social.attesa');
            card.querySelector('.profilo__storia path').setAttribute('d', traccia(storia));
            const lista = scelte[chiave] || [];
            campo('scelte').hidden = !lista.length;
            campo('scelte').replaceChildren(...lista.map(contenuto));
            const allora = meseFa(storia);
            if (mese) { mese.hidden = allora === null; mese.textContent = allora === null ? '' : dice('social.mese', { n: scrivi(allora) }); }
        };
        for (const b of bottoni) {
            const a = dati[b.dataset.scegli], avatar = b.querySelector('.profilo__avatar');
            if (a?.avatar) { avatar.textContent = ''; avatar.style.backgroundImage = `url("${asset(a.avatar)}")`; }
            // un account senza conteggi non ha niente da mostrare: niente pulsante
            b.hidden = !conta(b.dataset.scegli);
            b.addEventListener('click', () => mostra(b.dataset.scegli));
        }
        // si parte dall'account indicato nella pagina, o dal primo che ha i conteggi
        mostra(conta(card.dataset.account) ? card.dataset.account : bottoni.map(b => b.dataset.scegli).find(conta));
    }
}
