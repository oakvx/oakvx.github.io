/* Piko in Home: scrive il piano e aspetta. Senza un sì non parte niente. */
export const PASSI = { attesa: 0, no: 0, va: 1, apre: 1, scrive: 2, salva: 3, fatto: 4 };
const DOPO = { va: 'apre', apre: 'scrive', scrive: 'salva', salva: 'fatto' };
/** cosa succede dopo, da solo: da «attesa» non si esce senza un sì */
export const dopo = stato => DOPO[stato] || stato;
/** il sì vale solo se il piano aspetta, o per rifarlo da capo */
export const si = stato => ['attesa', 'no', 'fatto'].includes(stato) ? 'va' : stato;

const CURSORE = { attesa: ['62%', '34%'], no: ['62%', '34%'], va: ['9%', '8%'], apre: ['9%', '8%'], scrive: ['56%', '30%'], salva: ['28%', '8%'], fatto: ['66%', '38%'] };
const DURA = { va: 750, apre: 750, salva: 900 };

export function monta(el, { acqua, dice, calmo }) {
    const q = n => el.querySelector(`[data-${n}]`);
    const scritta = q('stato'), tastoSi = q('si'), tastoNo = q('no'), testo = q('scritto'), titolo = q('titolo-file'), cursore = q('cursore'), passi = [...el.querySelectorAll('li')];
    let stato = 'attesa', attesa = 0;
    function mostra(s) {
        const cambiaFrase = dice('piko.' + s) !== scritta.textContent;
        stato = s;
        if (cambiaFrase) scritta.textContent = dice('piko.' + s);
        const n = PASSI[s];
        passi.forEach((p, i) => { p.style.opacity = n === 0 || n === 4 || n === i + 1 ? 1 : 0.5; });
        el.toggleAttribute('data-aperta', n > 0 && s !== 'va');
        titolo.textContent = n >= 3 ? 'appunti.txt' : dice('piko.senza');
        tastoSi.textContent = dice(s === 'fatto' || s === 'no' ? 'piko.rifallo' : 'piko.approva');
        [cursore.style.left, cursore.style.top] = CURSORE[s];
    }
    const poi = (ms, f) => { attesa = setTimeout(f, ms); };
    function avanti() {
        mostra(dopo(stato));
        if (stato === 'fatto') return;
        if (stato !== 'scrive') return poi(DURA[stato], avanti);
        const frase = dice('piko.frase');
        let n = 0;
        (function batti() { testo.textContent = frase.slice(0, ++n); if (n < frase.length) poi(42, batti); else poi(400, avanti); })();
    }
    const approva = () => {
        const s = si(stato);
        if (s === stato) return;
        acqua.sotto(el, 0.5, 0.07, 0.5, 1.05);
        testo.textContent = '';
        if (calmo()) { testo.textContent = dice('piko.frase'); return mostra('fatto'); }
        mostra(s);
        poi(DURA.va, avanti);
    };
    const rifiuta = () => { clearTimeout(attesa); testo.textContent = ''; mostra('no'); };
    tastoSi.addEventListener('click', approva); tastoNo.addEventListener('click', rifiuta);
    return { smonta() { clearTimeout(attesa); tastoSi.removeEventListener('click', approva); tastoNo.removeEventListener('click', rifiuta); } };
}
