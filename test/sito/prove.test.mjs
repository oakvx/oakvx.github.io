// Le quattro demo della Home: i conti, senza pagina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { avanza, nuovo } from '../../assets/sito/prove/pacchi.js';
import { esito } from '../../assets/sito/prove/prenota.js';
import { PASSI, dopo, si } from '../../assets/sito/prove/piano.js';
import { parole, TEMPI } from '../../assets/sito/prove/testo.js';

const giraPer = (secondi, spento) => {
    const arrivi = { A: 0, B: 0 };
    let tutti = Array.from({ length: 8 }, (_, i) => nuovo(i, 8));
    for (let t = 0; t < secondi; t += 1 / 60) tutti = tutti.map(p => { const d = avanza(p, 1 / 60, spento); if (d.arrivato) arrivi[p.a ? 'B' : 'A']++; return d; });
    return arrivi;
};
test('YAG: con tutti e due accesi arrivano a tutti e due', () => { const a = giraPer(30, false); assert.ok(a.A > 5 && a.B > 5, JSON.stringify(a)); });
test('YAG: con B spento a B non arriva niente, e ad A sì', () => { const a = giraPer(30, true); assert.equal(a.B, 0); assert.ok(a.A > 5); });
test('YAG: un pacco che trova B spento torna indietro senza saltare', () => {
    let p = { ...nuovo(1, 8), q: .7, a: 1 };
    const d = avanza(p, 1 / 60, true);
    assert.ok(d.torna && d.urto && Math.abs(d.q - .7) < .02);
    for (let i = 0; i < 20; i++) { p = avanza(i ? p : d, 1 / 60, true); assert.ok(!p.urto); }
    assert.ok(p.q < .7);
});

const PRESI = [{ i: 1, nome: 'Taglio' }, { i: 5, nome: 'Colore' }];
test('Synk: un taglio dura un’ora, e chi c’è già non si sposta', () => {
    for (const [i, chi] of [[0, 'Taglio'], [1, 'Taglio'], [2, 'Taglio'], [4, 'Colore'], [6, 'Colore']]) assert.deepEqual(esito(i, PRESI), { ok: false, perche: 'preso', chi }, i);
    assert.deepEqual(esito(3, PRESI), { ok: true });
    assert.deepEqual(esito(7, PRESI), { ok: false, perche: 'chiuso' });
    assert.equal(esito(3, [...PRESI, { i: 3, nome: 'Tuo' }]).chi, 'Tuo');
});

test('Piko: senza un sì non si muove, e un no non esegue niente', () => {
    assert.equal(dopo('attesa'), 'attesa');
    assert.equal(dopo('no'), 'no');
    assert.equal(PASSI.no, 0);
    let s = si('attesa'); const visti = [s];
    while (dopo(s) !== s) visti.push(s = dopo(s));
    assert.deepEqual(visti, ['va', 'apre', 'scrive', 'salva', 'fatto']);
    assert.equal(si('scrive'), 'scrive');                 // un secondo clic non ricomincia da capo
    assert.equal(si('fatto'), 'va');
});

test('Brat: il testo a tempo', () => {
    assert.deepEqual(parole(2.95), { riga: 2, viste: 3 });   // quello che si vede da fermi: «codice e grafica»
    assert.deepEqual(parole(0), { riga: 0, viste: 0 });
    assert.deepEqual(parole(4.5), { riga: 4, viste: 1 });
    const h = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    for (const [riga, t] of Object.entries(TEMPI)) assert.equal(h.match(new RegExp(`data-riga="${riga}">(.*?)</div>`))[1].match(/<span/g).length, t.length);
});
