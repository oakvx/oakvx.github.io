import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenizza, suggerisci, distanza } from '../../assets/magazzino/sql/lessico.js';
import { spiega } from '../../assets/magazzino/sql/errori.js';

const schema = [
    { tabella: 'games', colonne: [{ nome: 'id' }, { nome: 'name' }, { nome: 'category' }, { nome: 'code' }] },
    { tabella: 'inventory', colonne: [{ nome: 'crate_code' }, { nome: 'game_id' }] },
    { tabella: 'categories', colonne: [{ nome: 'id' }, { nome: 'name' }] }
];

test('tokenizza: tipi giusti e testo intatto', () => {
    const sql = "SELECT name FROM games WHERE category = 'it''s' AND \"id\" > 2.5 -- x";
    const t = tokenizza(sql);
    assert.equal(t.map(x => x.testo).join(''), sql);
    const senza = t.filter(x => x.tipo !== 'spazio');
    assert.deepEqual(senza.map(x => x.tipo), ['parola-chiave', 'identificatore', 'parola-chiave', 'identificatore', 'parola-chiave', 'identificatore', 'operatore', 'stringa', 'parola-chiave', 'identificatore', 'operatore', 'numero', 'commento']);
    assert.equal(senza[7].testo, "'it''s'");
    assert.equal(tokenizza("SELECT 'aperta").pop().tipo, 'stringa');
});

test('suggerisci: tabelle dopo FROM, colonne dopo il punto e con gli alias', () => {
    assert.equal(suggerisci('SELECT * FROM ga', 16, schema).voci[0].testo, 'games');
    const s = suggerisci('SELECT * FROM games WHERE games.', 32, schema);
    assert.deepEqual(s.voci.map(v => v.testo), ['id', 'name', 'category', 'code']);
    const a = suggerisci('SELECT * FROM games g WHERE g.ca', 32, schema);
    assert.deepEqual(a.voci.map(v => v.testo), ['category']);
    assert.equal(a.da, 30);
    const k = suggerisci('SEL', 3, schema);
    assert.equal(k.voci[0].testo, 'SELECT');
    const c = suggerisci('SELECT na FROM games', 9, schema);
    assert.equal(c.voci[0].testo, 'name');
    assert.equal(suggerisci("SELECT * FROM games WHERE name = 'ga", 36, schema).voci.length, 0);
    assert.equal(suggerisci('SELECT ', 7, schema).voci.length, 0);
});

test('distanza', () => {
    assert.equal(distanza('game', 'games'), 1);
    assert.equal(distanza('categoria', 'category'), 2);
});

test('spiega: errori in chiaro con il suggerimento', () => {
    assert.match(spiega('no such table: game', schema, 'it').aiuto, /games/);
    assert.match(spiega('no such column: categoria', schema, 'it').aiuto, /category/);
    assert.match(spiega('no such column: g.nme', schema, 'en').aiuto, /name/);
    const s = spiega('near "SELEC": syntax error', schema, 'it');
    assert.equal(s.titolo, 'Errore di sintassi vicino a SELEC');
    assert.match(s.aiuto, /SELECT/);
    assert.equal(spiega({ codice: 'tempo' }, schema, 'it').titolo, 'La query ci mette più di 3 secondi: l’ho fermata.');
    assert.equal(spiega({ codice: 'scrittura' }, schema, 'it').titolo, 'Qui si legge soltanto.');
    assert.equal(spiega({ codice: 'scrittura' }, schema, 'en').titolo, 'Read-only in here.');
    assert.match(spiega('incomplete input', schema, 'it').titolo, /tagliata/);
    assert.match(spiega({ codice: 'sqlite', message: 'misuse of aggregate: count()' }, schema, 'it').aiuto, /misuse/);
});
