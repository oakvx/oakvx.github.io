/* Modalità avanzata: l'editor. Una <textarea> vera (tastiera, selezione, incolla, lettori di schermo) sopra un
   <pre> colorato dal tokenizzatore; sotto, la lista dei suggerimenti (role=listbox). */
import { tokenizza, suggerisci } from './lessico.js';

let numero = 0;

export function creaEditor(box, { schema = [], onEsegui = () => {}, etichetta = 'SQL', etichettaLista = '' } = {}) {
    const doc = box.ownerDocument;
    const el = (tag, cls) => { const e = doc.createElement(tag); if (cls) e.className = cls; return e; };
    const id = `sqled-lista-${++numero}`;
    box.classList.add('sqled');
    const pre = el('pre', 'sqled__colori'); pre.setAttribute('aria-hidden', 'true');
    const code = el('code'); pre.append(code);
    const ta = el('textarea', 'sqled__testo');
    Object.assign(ta, { spellcheck: false, rows: 6 });
    for (const [k, v] of Object.entries({ autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', 'aria-label': etichetta,
        role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': id, 'aria-multiline': 'true', enterkeyhint: 'go' })) ta.setAttribute(k, v);
    const lista = el('ul', 'sqled__lista'); lista.id = id; lista.setAttribute('role', 'listbox'); lista.hidden = true;
    if (etichettaLista) lista.setAttribute('aria-label', etichettaLista);
    box.append(pre, ta, lista);

    let voci = [], scelta = 0, ambito = null;

    function dipingi() {
        code.replaceChildren(...tokenizza(ta.value).map(t => {
            if (t.tipo === 'spazio') return doc.createTextNode(t.testo);
            const s = el('span', 't-' + t.tipo); s.textContent = t.testo; return s;
        }), doc.createTextNode('\n'));
        pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft;
    }
    function chiudiLista() {
        voci = []; lista.hidden = true; lista.replaceChildren();
        ta.setAttribute('aria-expanded', 'false'); ta.removeAttribute('aria-activedescendant');
    }
    function evidenzia() {
        [...lista.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === scelta)));
        const li = lista.children[scelta];
        if (li) { ta.setAttribute('aria-activedescendant', li.id); li.scrollIntoView && li.scrollIntoView({ block: 'nearest' }); }
    }
    function aggiornaLista() {
        if (doc.activeElement !== ta || ta.selectionStart !== ta.selectionEnd) { chiudiLista(); return; }
        const s = suggerisci(ta.value, ta.selectionStart, schema);
        if (!s.voci.length) { chiudiLista(); return; }
        voci = s.voci; ambito = s; scelta = 0;
        lista.replaceChildren(...voci.map((v, i) => {
            const li = el('li', 'sqled__voce sqled__voce--' + v.tipo);
            li.id = `${id}-${i}`; li.setAttribute('role', 'option');
            const t = el('span'); t.textContent = v.testo;
            const k = el('small'); k.textContent = v.di || v.tipo;
            li.append(t, k);
            li.addEventListener('mousedown', e => { e.preventDefault(); scelta = i; accetta(); });
            return li;
        }));
        lista.hidden = false; ta.setAttribute('aria-expanded', 'true'); evidenzia();
    }
    function sostituisci(da, a, testo) {
        ta.focus();
        ta.setSelectionRange(da, a);
        // execCommand tiene l'annulla del browser; dove non c'è, si scrive a mano
        if (!(doc.execCommand && doc.execCommand('insertText', false, testo))) {
            ta.value = ta.value.slice(0, da) + testo + ta.value.slice(a);
            ta.setSelectionRange(da + testo.length, da + testo.length);
        }
        dipingi();
    }
    function accetta() {
        const v = voci[scelta];
        if (!v || !ambito) return;
        sostituisci(ambito.da, ambito.a, v.testo + (v.tipo === 'funzione' ? '(' : ''));
        chiudiLista();
    }

    ta.addEventListener('input', () => { dipingi(); aggiornaLista(); });
    ta.addEventListener('scroll', () => { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; });
    ta.addEventListener('blur', () => setTimeout(chiudiLista, 120));
    ta.addEventListener('click', chiudiLista);
    ta.addEventListener('keydown', e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); chiudiLista(); onEsegui(ta.value); return; }
        if (!voci.length) { if (e.key === ' ' && e.ctrlKey) { e.preventDefault(); aggiornaLista(); } return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); scelta = (scelta + 1) % voci.length; evidenzia(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); scelta = (scelta - 1 + voci.length) % voci.length; evidenzia(); }
        else if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); accetta(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudiLista(); }
    });
    dipingi();

    return {
        valore: () => ta.value,
        imposta(sql) { ta.value = sql; dipingi(); chiudiLista(); },
        inserisci(testo) { sostituisci(ta.selectionStart, ta.selectionEnd, testo); },
        focus() { ta.focus(); },
        schema(s) { schema = s; }
    };
}
