import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { carica } from './carica.mjs';
import { apriDatabase } from '../../assets/magazzino/sql/client.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { sqlRegole: { controlla } } = await carica('assets/magazzino/sql/regole.js', {});
const inventario = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/magazzino/dati/inventario.json'), 'utf8'));
const dump = fs.readFileSync(path.join(ROOT, 'assets/magazzino/dati/inventario.sql'), 'utf8');
const wasm = fs.readFileSync(path.join(ROOT, 'assets/vendor/sqljs/sql-wasm.wasm'));

// un Worker di Node con la stessa faccia di quello del browser (onmessage, postMessage, terminate)
const creaWorker = () => {
    const w = new Worker(path.join(ROOT, 'test/sito/sql-worker-nodo.cjs'), { workerData: { file: path.join(ROOT, 'assets/magazzino/sql/worker.js') } });
    const finto = { onmessage: null, onerror: null, postMessage: m => w.postMessage(m), terminate: () => w.terminate() };
    w.on('message', data => finto.onmessage && finto.onmessage({ data }));
    w.on('error', e => finto.onerror && finto.onerror(e));
    return finto;
};

test('regole: solo lettura, una istruzione', () => {
    assert.equal(controlla('  -- ciao\n select 1').ok, true);
    assert.equal(controlla('WITH x AS (SELECT 1) SELECT * FROM x').ok, true);
    assert.equal(controlla("SELECT replace(name, 'a', 'b') FROM games").ok, true);
    assert.equal(controlla('DELETE FROM games').codice, 'scrittura');
    assert.equal(controlla('WITH x AS (SELECT 1) DELETE FROM games').codice, 'scrittura');
    assert.equal(controlla('SELECT 1; DROP TABLE games').codice, 'multipla');
    assert.equal(controlla('PRAGMA query_only=OFF').codice, 'pragma');
    assert.equal(controlla('ATTACH DATABASE x AS y').codice, 'scrittura');
    assert.equal(controlla('SELEC name FROM games').codice, 'inizio');
    assert.equal(controlla('SELEC name FROM games').parola, 'SELEC');
    assert.equal(controlla("SELECT ';' AS x").ok, true);
    assert.equal(controlla("SELECT 'drop table' AS x -- delete").ok, true);
    assert.equal(controlla('SELECT 1;').sql, 'SELECT 1');
    assert.equal(controlla('SELECT 1; -- fine').ok, true);
    assert.equal(controlla('   ').codice, 'vuota');
    assert.equal(controlla('/* solo */ -- commenti').codice, 'vuota');
});

const db = await apriDatabase({ creaWorker, dump, wasm, statistiche: [['sudoku', 3, 2, 312, 0, '2026-12-11'], ['inesistente', 1, 1, null, 0, null]], limiteMs: 1500 });
test.after(() => db.chiudi());

test('worker: schema letto dal database', () => {
    const nomi = db.schema.map(t => t.tabella);
    for (const t of ['categories', 'locations', 'games', 'inventory', 'experiments', 'player_stats', 'capannone']) assert.ok(nomi.includes(t), t);
    assert.ok(db.schema.find(t => t.tabella === 'games').colonne.some(c => c.nome === 'category'));
});

test('worker: la query del brief e le attese lette dal JSON', async () => {
    const r = await db.esegui("SELECT * FROM games WHERE category = 'cards' ORDER BY name;");
    const attese = inventario.giochi.filter(g => g.categoria === 'cards').map(g => g.nome.it).sort();
    assert.deepEqual(r.righe.map(x => x[r.colonne.indexOf('name')]), attese);
    assert.equal(r.n, attese.length);
});

test('worker: JOIN, GROUP BY, sottoquery, CTE', async () => {
    const j = await db.esegui('SELECT g.name, l.aisle, l.bay FROM games g JOIN inventory i ON i.game_id = g.id JOIN locations l ON l.code = i.crate_code');
    assert.equal(j.n, inventario.giochi.length);
    const g = await db.esegui('SELECT category, count(*) FROM games GROUP BY category ORDER BY category');
    assert.equal(g.righe.reduce((s, r) => s + r[1], 0), inventario.giochi.length);
    const s = await db.esegui('SELECT name FROM games WHERE category IN (SELECT id FROM categories WHERE id = \'sicilian\') ORDER BY name');
    assert.deepEqual(s.righe.flat(), ['Briscola', 'Scopa']);
    const c = await db.esegui('WITH aperti AS (SELECT * FROM games WHERE status = \'available\') SELECT count(*) FROM aperti');
    assert.equal(c.righe[0][0], inventario.giochi.filter(x => x.stato === 'aperta').length);
});

test('worker: righe troncate a 1000 e contate tutte', async () => {
    const r = await db.esegui('WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n WHERE x<5000) SELECT x FROM n');
    assert.equal(r.righe.length, 1000); assert.equal(r.n, 5000); assert.equal(r.troncato, true); assert.ok(r.ms >= 0);
});

test('worker: player_stats con le statistiche locali, solo giochi veri', async () => {
    const r = await db.esegui('SELECT game_id, played, won, best_time_s FROM player_stats');
    assert.deepEqual(r.righe, [['sudoku', 3, 2, 312]]);
});

test('worker: la scrittura non passa nemmeno aggirando le regole del client', async () => {
    await assert.rejects(db.esegui("INSERT INTO categories VALUES ('x','x','x')"), { codice: 'scrittura' });
    await assert.rejects(db.esegui('SELEC name FROM games'), e => e.codice === 'sqlite' && e.message === 'near "SELEC": syntax error');
    await assert.rejects(db.esegui('SELECT * FROM tabella_che_non_ce'), e => e.codice === 'sqlite' && /no such table/.test(e.message));
    assert.equal((await db.esegui('SELECT count(*) FROM categories')).righe[0][0], inventario.categorie.length);
});

test('worker: la query infinita si ferma e il database torna pronto', async () => {
    await assert.rejects(db.esegui('WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n) SELECT count(*) FROM n'), { codice: 'tempo' });
    assert.equal((await db.esegui('SELECT count(*) FROM games')).righe[0][0], inventario.giochi.length);
});

const { ESEMPI } = await import('../../assets/magazzino/sql/esempi.js');
const { casseNelRisultato, aggiungiStorico } = await import('../../assets/magazzino/sql/console.js');

test('esempi: sei query, tutte eseguite sul database vero con almeno una riga', async () => {
    assert.equal(ESEMPI.length, 6);
    for (const e of ESEMPI) {
        assert.ok(e.it && e.en, e.id);
        const r = await db.esegui(e.sql);
        assert.ok(r.n > 0, e.id);
    }
});

test('il capannone risponde in SQL', async () => {
    const r = await db.esegui('SELECT * FROM capannone;');
    assert.deepEqual(r.colonne, ['indizio', 'hint']);
});

test('casseNelRisultato: id, game_id, code e crate_code', () => {
    assert.deepEqual(casseNelRisultato(['id', 'name'], [['scopa', 'Scopa']], inventario), ['scopa']);
    assert.deepEqual(casseNelRisultato(['name'], [['Scopa']], inventario), []);
    assert.deepEqual(casseNelRisultato(['crate_code'], [['A-02'], ['Z-99']], inventario), ['briscola']);
    assert.deepEqual(casseNelRisultato(['id'], [['cards']], inventario), []);
});

test('storico: in cima, senza doppioni consecutivi, al massimo 30', () => {
    let s = [];
    for (const q of ['SELECT 1', 'SELECT 2', 'SELECT 2', '  ', 'SELECT 3']) s = aggiungiStorico(s, q);
    assert.deepEqual(s, ['SELECT 3', 'SELECT 2', 'SELECT 1']);
    for (let i = 0; i < 40; i++) s = aggiungiStorico(s, `SELECT ${i + 10}`);
    assert.equal(s.length, 30);
    assert.equal(s[0], 'SELECT 49');
});
