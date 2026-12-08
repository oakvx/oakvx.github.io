import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { carica } from './carica.mjs';

const { torcia: t } = await carica(['assets/nero/torcia.js']);
const J = JSON.stringify;
const r = { left: 100, top: 40, width: 400, height: 300 };

test('cerchio: coordinate relative al rettangolo, raggio invariato', () => {
    assert.equal(J(t.cerchio(150, 90, r, 120)), J({ x: 50, y: 50, r: 120 }));
});
test('cerchio: fuori dal rettangolo x e y sono limitate', () => {
    assert.equal(J(t.cerchio(0, 0, r, 120)), J({ x: 0, y: 0, r: 120 }));
    assert.equal(J(t.cerchio(9999, 9999, r, 80)), J({ x: 400, y: 300, r: 80 }));
});

test('pagina: livello torcia decorativo, al massimo 6 note con traduzione', async () => {
    const corpo = await fs.readFile('scripts/pagine/corpi/fuori-orario.html', 'utf8');
    const livello = corpo.match(/<div class="lume"[^>]*data-lume[^>]*>([\s\S]*?)<\/div>\s*<h1/);
    assert.ok(livello, 'livello [data-torcia] nella sezione di apertura');
    assert.match(corpo.match(/<div class="lume"[^>]*>/)[0], /aria-hidden="true"/);
    const chiavi = [...livello[1].matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]);
    assert.ok(chiavi.length >= 1 && chiavi.length <= 6);
    const en = await fs.readFile('assets/nero/i18n-en.js', 'utf8');
    for (const k of chiavi) assert.ok(en.includes(`'${k}'`), `traduzione di ${k}`);
});

test('pagina: torcia.js è tra gli script di fuori-orario', async () => {
    const py = await fs.readFile('scripts/genera_pagine.py', 'utf8');
    assert.match(py, /'fuori-orario'[^\n]*nero\/torcia\.js/);
    await fs.access('assets/nero/torcia.js');
});

test('nomi: le classi del livello non coincidono con la torcia segreta (Alt) e il CSS esiste', async () => {
    const css = await fs.readFile('assets/nero/nero.css', 'utf8');
    for (const c of ['.lume', '.lume__nota', '.lume--attiva']) assert.ok(css.includes(c + ' {') || css.includes(c + ':'), `regola ${c}`);
    assert.match(css, /html\.calm \.lume--attiva/);
    assert.match(css, /max-height: 859px\) \{ \.lume/);
    const mie = ['lume', 'lume__nota', 'lume--attiva'];
    const alt = ['torcia', 'torcia__nota', 'torcia__box', 'torcia__griglia', 'torcia--attiva'];
    for (const c of mie) assert.ok(!alt.includes(c));
    const corpo = await fs.readFile('scripts/pagine/corpi/fuori-orario.html', 'utf8');
    assert.ok(!/class="torcia/.test(corpo) && !/data-torcia/.test(corpo));
});
