import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const finestra = { innerWidth: 1200 };
const { ventaglio: v } = await carica(['assets/nero/calcoli.js', 'assets/nero/ventaglio.js'], finestra);
const J = JSON.stringify;

test('angoli: simmetrici, a passo costante', () => {
    assert.equal(J(v.angoli(5, 14)), J([-28, -14, 0, 14, 28]));
    assert.equal(J(v.angoli(4, 10)), J([-15, -5, 5, 15]));
    assert.equal(J(v.angoli(1, 14)), J([0]));
    assert.equal(J(v.angoli(0, 14)), J([]));
});

test('inclinazione: centro, bordi, fuori dal rettangolo, rettangolo vuoto', () => {
    const r = { left: 0, top: 0, width: 100, height: 100 };
    assert.equal(J(v.inclinazione(50, 50, r, 8)), J({ rx: 0, ry: 0 }));
    assert.equal(v.inclinazione(100, 50, r, 8).ry, 8);
    assert.equal(v.inclinazione(0, 50, r, 8).ry, -8);
    assert.equal(v.inclinazione(50, 0, r, 8).rx, 8);
    assert.equal(v.inclinazione(50, 100, r, 8).rx, -8);
    assert.equal(v.inclinazione(500, 50, r, 8).ry, 8);
    assert.equal(J(v.inclinazione(10, 10, { left: 0, top: 0, width: 0, height: 100 }, 8)), J({ rx: 0, ry: 0 }));
    assert.equal(J(v.inclinazione(10, 10, { left: 0, top: 0, width: 100, height: 0 }, 8)), J({ rx: 0, ry: 0 }));
});

test('posaCarta: angolo, alzata e profondità', () => {
    assert.equal(v.posaCarta(0, 5, 2, 1).angolo, -28);
    assert.equal(v.posaCarta(2, 5, 2, 1).su, 0.28);
    assert.equal(v.posaCarta(3, 5, 2, 1).su, 0);
    assert.ok(v.posaCarta(2, 5, 2, 1).z > v.posaCarta(4, 5, 2, 1).z);
    for (let i = 0; i < 5; i++) {
        const p = v.posaCarta(i, 5, 2, 0);
        assert.equal(p.angolo, 0);
        assert.equal(p.su, 0);
    }
    assert.equal(v.posaCarta(0, 5, 2, 0.5).angolo, -14);
    assert.equal(v.posaCarta(2, 5, 2, 0.5).su, 0.14);
    assert.equal(v.posaCarta(1, 5, 2, 1, { passo: 10 }).angolo, -10);
    assert.equal(v.posaCarta(2, 5, 2, 1, { alzata: 1 }).su, 1);
});

/* DOM finto locale: dom-finto.mjs non ha selettori ad attributo, template né CustomEvent. */
class El {
    constructor(tag, attr = {}) {
        this.tag = tag; this.attr = { ...attr }; this.figli = []; this.ascolt = {}; this.stile = {};
        this.style = { setProperty: (k, val) => { this.stile[k] = val; } };
        this.testo = ''; this.parent = null;
    }
    add(...f) { f.forEach(x => { x.parent = this; this.figli.push(x); }); return this; }
    tutti() { return this.figli.flatMap(c => [c, ...c.tutti()]); }
    corrisponde(sel) {
        const m = /^(\w+)?\[([\w-]+)\]$/.exec(sel);
        return !!m && (!m[1] || m[1] === this.tag) && m[2] in this.attr;
    }
    querySelectorAll(sel) { return this.tutti().filter(n => n.corrisponde(sel)); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    setAttribute(k, x) { this.attr[k] = String(x); }
    getAttribute(k) { return k in this.attr ? this.attr[k] : null; }
    addEventListener(t, fn) { (this.ascolt[t] ||= []).push(fn); }
    dispatchEvent(ev) { (this.ascolt[ev.type] || []).forEach(fn => fn(ev)); }
    click() { this.dispatchEvent({ type: 'click' }); }
    replaceChildren(...f) { this.figli = []; this.add(...f); }
    set textContent(x) { this.figli = []; this.testo = String(x); }
    get textContent() { return this.testo + this.figli.map(c => c.textContent).join(''); }
}
/* un frammento clonabile, come template.content */
function modello(markup) {
    const t = new El('template', { 'data-gioco-nota': '' });
    t.content = { cloneNode: () => new El('#frammento').add(Object.assign(new El('#testo'), { testo: markup })) };
    return t;
}

async function scena(note, larghezza = 1200) {
    const f = { innerWidth: larghezza, CustomEvent: class { constructor(tipo, o) { this.type = tipo; this.detail = o.detail; } } };
    const { ventaglio } = await carica('assets/nero/ventaglio.js', f);
    const nota = new El('p', { 'data-ventaglio-nota': '', 'aria-live': 'polite' });
    const carte = note.map(n => {
        const c = new El('button', { 'data-gioco': '' });
        if (typeof n === 'string') c.add(modello(n));
        else if (n && n.attr) c.attr['data-nota'] = n.attr;
        return c;
    });
    const radice = new El('div', { 'data-ventaglio': '' }).add(...carte, nota);
    const eventi = [];
    radice.addEventListener('oakvx:gioco', e => eventi.push(e.detail.indice));
    ventaglio.avvia(radice);
    return { ventaglio, radice, carte, nota, eventi };
}

test('avvia: --a per carta, carta centrale scelta', async () => {
    const s = await scena(['a', 'b', 'c', 'd', 'e']);
    const att = s.ventaglio.angoli(5, 14);
    s.carte.forEach((c, i) => assert.equal(parseFloat(c.stile['--a']), att[i]));
    assert.equal(J(s.carte.map(c => c.getAttribute('aria-pressed'))), J(['false', 'false', 'true', 'false', 'false']));
    assert.equal(s.nota.textContent, 'c');
    assert.equal(s.nota.getAttribute('aria-live'), 'polite');
});

test('avvia: sotto gli 820 px il passo è 9', async () => {
    const s = await scena(['a', 'b', 'c'], 600);
    assert.equal(parseFloat(s.carte[0].stile['--a']), -9);
});

test('avvia: il click sceglie, scrive la nota e lancia oakvx:gioco', async () => {
    const s = await scena(['a', 'b', 'c', 'd', 'e']);
    s.carte[3].click();
    assert.equal(J(s.carte.map(c => c.getAttribute('aria-pressed'))), J(['false', 'false', 'false', 'true', 'false']));
    assert.equal(s.nota.textContent, 'd');
    assert.equal(J(s.eventi), J([3]));
});

test('avvia: nota con markup (spoiler) clonata; senza nota svuota, mai undefined', async () => {
    const s = await scena(['a', 'b', 'c', null, { attr: 'testo semplice' }]);
    s.carte[0].click();
    assert.equal(s.nota.textContent, 'a');
    s.carte[3].click();
    assert.equal(s.nota.textContent, '');
    s.carte[4].click();
    assert.equal(s.nota.textContent, 'testo semplice');
    assert.ok(!s.nota.textContent.includes('undefined'));
});

test('avvia: senza carte non fa nulla', async () => {
    const s = await scena([]);
    assert.equal(s.nota.textContent, '');
});

/* markup della pagina generata, italiana e inglese */
import { readFileSync } from 'node:fs';
const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

for (const file of ['fuori-orario/index.html', 'en/fuori-orario/index.html']) {
    test(`${file}: giochi del cuore a ventaglio, cinque carte`, () => {
        const html = leggi(file);
        for (const s of ['data-ventaglio', 'data-ventaglio-tela', 'data-ventaglio-nota', 'Fran Bow', 'Sally Face']) assert.ok(html.includes(s), s);
        const carte = html.match(/<[a-z]+[^>]*\sdata-gioco[\s>=][^>]*>/g) || [];
        assert.equal(carte.length, 5);
        for (const c of carte) assert.ok(c.startsWith('<button'), c);
        assert.equal((html.match(/<template data-gioco-nota>/g) || []).length, 5);
        assert.ok(!html.includes('<article class="gioco"'));
        assert.ok(/<script[^>]+src="[^"]*nero\/ventaglio\.js"/.test(html));
        assert.ok(/<script type="module"[^>]+src="[^"]*nero\/ventaglio3d\.js"/.test(html));
        assert.ok(html.indexOf('nero/ventaglio.js') < html.indexOf('nero/ventaglio3d.js'));
        assert.ok(!/steam/i.test(html.slice(html.indexOf('data-ventaglio'), html.indexOf('data-ventaglio-nota'))));
    });
}

test('en/fuori-orario: le note dentro i template sono tradotte', () => {
    const html = leggi('en/fuori-orario/index.html');
    const sezione = html.slice(html.indexOf('data-ventaglio'), html.indexOf('data-ventaglio-nota'));
    assert.ok(sezione.includes('One of my favourite games.'));
    assert.ok(sezione.includes('<summary'));
    assert.ok(!sezione.includes('Tra i miei giochi preferiti.'));
});

/* blocco Adesso e frase sui luoghi */
const adesso = html => {
    const i = html.indexOf('id="adesso-titolo"');
    assert.ok(i > 0, 'adesso-titolo');
    return html.slice(html.lastIndexOf('<section', i), html.indexOf('</section>', i));
};
for (const [file, en] of [['fuori-orario/index.html', false], ['en/fuori-orario/index.html', true]]) {
    test(`${file}: blocco Adesso con il link al Magazzino`, () => {
        const s = adesso(leggi(file));
        assert.ok(s.includes(en ? 'href="/en/magazzino/"' : 'href="../magazzino/"'));
        assert.ok(s.includes('data-i18n="fo.nowLink"'));
        if (en) assert.ok(!/\b(ascolto|Magazzino|basso)\b/.test(s), 'testo italiano rimasto');
        else assert.ok(s.includes('Magazzino'));
    });
    test(`${file}: la frase sui luoghi non nomina marchi né famiglia`, () => {
        const html = leggi(file);
        const i = html.indexOf('Sicil');
        assert.ok(i > 0 && html.slice(i - 400, i + 400).includes('Motor Valley'), 'frase luoghi');
        const frase = html.slice(html.lastIndexOf('<p', i), html.indexOf('</p>', i));
        assert.ok(!/ferrari|genitori|parents/i.test(frase));
    });
}

test('nero.css: gli stili delle carte restano dentro il ventaglio (le sezioni .gioco del Magazzino non li prendono)', () => {
    const css = leggi('assets/nero/nero.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const selettori = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap(m => m[1].split(',').map(s => s.trim()));
    const fuori = selettori.filter(s => /\.gioco/.test(s) && !/\.ventaglio/.test(s) && !/\.gioco:where\(:not\(\[data-gioco\]\)\)/.test(s));
    assert.equal(J(fuori), J([]));
});

test('nero.css: nel nastro orizzontale la testa di "Adesso" è a colonna unica, come quella dei giochi', () => {
    const css = leggi('assets/nero/nero.css').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.match(css, /\.pagina\.orizzontale \.adesso \.sezione-testa\s*\{[^}]*grid-template-columns:\s*1fr/);
    assert.match(css, /\.pagina\.orizzontale \.adesso \.sezione-testa > \*\s*\{[^}]*grid-column:\s*1 \/ -1/);
});

test('inclinazione: ventaglio la rilancia da calcoli', async () => {
    const { calcoli } = await carica('assets/nero/calcoli.js', {});
    assert.equal(typeof v.inclinazione, 'function');
    const r = { left: 0, top: 0, width: 100, height: 100 };
    assert.equal(J(v.inclinazione(100, 0, r, 8)), J(calcoli.inclinazione(100, 0, r, 8)));
});
