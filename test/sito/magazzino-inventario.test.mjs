import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { carica } from './carica.mjs';

const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const inv = JSON.parse(leggi('assets/magazzino/dati/inventario.json'));

test('inventario: dodici casse, codici, posizioni e categorie coerenti', () => {
    assert.equal(inv.giochi.length, 12);
    assert.equal(inv.giochi.filter(g => g.stato === 'aperta').length, 10);
    const codici = new Set(inv.posizioni.map(p => p.codice));
    for (const g of inv.giochi) {
        assert.ok(codici.has(g.codice), g.id);
        assert.ok(inv.categorie.some(c => c.id === g.categoria), g.id);
        if (g.categoria === 'sicilian') assert.equal(g.mazzo, 'siciliano', g.id);
        if (g.categoria === 'cards') assert.equal(g.mazzo, 'francese', g.id);
        assert.ok(g.nome.it && g.nome.en && g.riga.it && g.riga.en, g.id);
        if (g.stato === 'aperta') assert.ok(existsSync(new URL(`../../magazzino/${g.cartella}index.html`, import.meta.url)), g.id);
    }
    assert.equal(new Set(inv.giochi.map(g => g.codice)).size, inv.giochi.length);
    assert.equal(inv.giochi.find(g => g.id === 'scala-40').mazzo, 'francese', 'Scala 40 non si gioca con le siciliane');
});

test('inventario.js è lo stesso JSON', async () => {
    const O = await carica('assets/magazzino/dati/inventario.js');
    assert.deepEqual(JSON.parse(JSON.stringify(O.inventario)), inv);
});

test('inventario.sql crea le sei tabelle e una riga per gioco', () => {
    const sql = leggi('assets/magazzino/dati/inventario.sql');
    for (const t of ['categories', 'locations', 'games', 'inventory', 'experiments', 'player_stats']) assert.match(sql, new RegExp(`CREATE TABLE ${t}\\b`));
    assert.equal(sql.match(/INSERT INTO games\b/g).length, 12);
    assert.equal(sql.match(/INSERT INTO experiments\b/g).length, 1);
    assert.match(sql, /'Texas hold’em'/);
});

