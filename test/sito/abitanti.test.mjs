import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carica } from './carica.mjs';
import { KOI, OGGETTI, battuta, oggettiPer, postiPortali, toccato } from '../../assets/lago/abitanti.js';

const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('nove koi, tutti con un nome diverso e una riga nelle due lingue', () => {
    assert.equal(KOI.length, 9);
    assert.equal(new Set(KOI.map(k => k.nome)).size, 9);
    for (const k of KOI) assert.ok(k.it && k.en, k.nome);
});

test('i caratteri mantengono quello che dicono', () => {
    const di = n => KOI.find(k => k.nome === n), altri = n => KOI.filter(k => k.nome !== n);
    for (const k of altri('Arancino')) assert.ok(di('Arancino').fame > k.fame && di('Arancino').vista > k.vista, k.nome);
    for (const k of altri('Null')) assert.ok(di('Null').paura > k.paura, k.nome);
    for (const k of altri('Kernel')) assert.ok(di('Kernel').passo < k.passo, k.nome);
    assert.ok(di('Null').curioso < 0);
    // chi ha una parte che si nota sta tra i primi sei, quelli del telefono
    for (const n of ['Arancino', 'Null', 'Kernel']) assert.ok(KOI.indexOf(di(n)) < 6, n);
});

test('oggetti: frasi nelle due lingue, posti nello schermo e lontani dal nome', () => {
    for (const o of OGGETTI) {
        assert.equal(o.it.length, o.en.length, o.id);
        for (const [x, z] of [o.posto, o.lite].filter(Boolean)) {
            assert.ok(Math.abs(x) <= .85 && Math.abs(z) <= .8, o.id);
            assert.ok(Math.abs(z) >= .4 || Math.abs(x) >= .75, `${o.id} sopra il nome`);
        }
    }
    assert.ok(oggettiPer(true).length < oggettiPer(false).length);
    for (const id of ['portalgun', 'piede']) assert.ok(oggettiPer(true).some(o => o.id === id), id);
});

test('le battute girano in ordine e poi ricominciano', () => {
    const o = OGGETTI.find(o => o.it.length > 1);
    assert.equal(battuta(o, 0, 'it'), o.it[0]);
    assert.equal(battuta(o, 1, 'en'), o.en[1]);
    assert.equal(battuta(o, o.it.length, 'it'), o.it[0]);
});

test('si tocca il più vicino, e solo se ci si è sopra', () => {
    const a = { x: 0, z: 0 }, b = { x: .5, z: 0 };
    assert.equal(toccato([a, b], .1, 0, () => .4), a);
    assert.equal(toccato([a, b], .4, 0, () => .4), b);
    assert.equal(toccato([a, b], 0, 3, () => .4), null);
});

test('i due portali stanno sull’acqua e lontani tra loro', () => {
    for (let i = 0; i < 200; i++) {
        const hx = i % 2 ? 2.5 : 6, hz = 3.4;
        const { blu, arancio } = postiPortali({ x: Math.sin(i) * hx, z: Math.cos(i * 1.7) * hz, ang: i }, hx, hz);
        for (const p of [blu, arancio]) assert.ok(Math.abs(p.x) < hx && Math.abs(p.z) < hz);
        assert.ok(Math.hypot(blu.x - arancio.x, blu.z - arancio.z) > 1.5);
    }
});

test('riga "In ascolto": brano in corso, ultimo recente, o niente', async () => {
    const { adesso } = await carica(['assets/magazzino/disco.js', 'assets/muro/adesso.js']);
    const ora = 1_800_000_000, b = { titolo: 'Titolo', artista: 'Artista', ts: ora - 7200 };
    assert.equal(adesso.riga({ inAscolto: true, brani: [{ ...b, ts: null }] }, ora, 'it').brano, 'Titolo — Artista');
    assert.equal(adesso.riga({ inAscolto: false, brani: [b] }, ora, 'it').quando, '2 h fa');
    assert.equal(adesso.riga({ inAscolto: false, brani: [b] }, ora, 'en').quando, '2 h ago');
    assert.equal(adesso.riga({ inAscolto: false, brani: [{ ...b, ts: ora - 9 * 86400 }] }, ora, 'it'), null);
    assert.equal(adesso.riga({ inAscolto: false, brani: [{ ...b, ts: null }] }, ora, 'it'), null);
    assert.equal(adesso.riga({ inAscolto: false, brani: [] }, ora, 'it'), null);
});

for (const file of ['index.html', 'en/index.html']) {
    test(`${file}: riga degli ascolti nascosta finché non c'è un brano, e niente più sezione generica`, () => {
        const html = leggi(file);
        assert.match(html, /<a class="muro__adesso"[^>]*data-listenbrainz-user="oakvx"[^>]*hidden/);
        assert.ok(html.indexOf('magazzino/disco.js') > 0 && html.indexOf('magazzino/disco.js') < html.indexOf('muro/adesso.js'));
        assert.ok(!html.includes('id="strumenti"'));
    });
}
