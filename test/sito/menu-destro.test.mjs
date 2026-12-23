import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { carica } from './carica.mjs';

const { menuDestro } = await carica('assets/nero/menu-destro.js');

test('posto: dentro la finestra resta dove è il clic', () => {
    assert.equal(JSON.stringify(menuDestro.posto(100, 100, 200, 150, 1000, 800)), JSON.stringify({ x: 100, y: 100 }));
});

test('posto: a destra si sposta a sinistra del clic con 8 px di margine', () => {
    const p = menuDestro.posto(900, 100, 200, 150, 1000, 800);
    assert.equal(p.x, 700);
    assert.ok(p.x <= 1000 - 200 - 8);
});

test('posto: in basso si sposta in alto', () => {
    const p = menuDestro.posto(100, 750, 200, 150, 1000, 800);
    assert.ok(p.y <= 800 - 150 - 8);
    assert.equal(p.y, 600);
});

test('posto: mai fuori dal margine di 8 px, nemmeno in una finestra piccola', () => {
    const p = menuDestro.posto(5, 5, 300, 300, 200, 200);
    assert.ok(p.x >= 8 && p.y >= 8);
});

test('voci: ordine degli id', () => {
    assert.equal(JSON.stringify(menuDestro.voci('it', false).map(v => v.id)),
        JSON.stringify(['copia-email', 'cv', 'magazzino', 'lingua', 'animazioni']));
});

test('voci: la lingua mostra quella opposta', () => {
    assert.equal(menuDestro.voci('it', false)[3].etichetta, 'English');
    assert.equal(menuDestro.voci('en', false)[3].etichetta, 'Italiano');
});

test('voci: animazioni dipende da calmo', () => {
    assert.match(menuDestro.voci('it', true)[4].etichetta, /Riavvia/);
    assert.match(menuDestro.voci('it', false)[4].etichetta, /Ferma/);
    assert.match(menuDestro.voci('en', true)[4].etichetta, /Restart/);
});

test('fileCv: un PDF per lingua, dalla radice del sito, e il file esiste', () => {
    assert.equal(menuDestro.fileCv('it'), '/assets/cv/gabriele-lucia-cv-it.pdf');
    assert.equal(menuDestro.fileCv('en'), '/assets/cv/gabriele-lucia-cv-en.pdf');
    for (const l of ['it', 'en']) assert.ok(fs.existsSync(new URL('../..' + menuDestro.fileCv(l), import.meta.url)));
});

test('pagina Contatti: ogni lingua rimanda al suo CV', () => {
    const pagina = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
    assert.match(pagina('contatti/index.html'), /href="\.\.\/assets\/cv\/gabriele-lucia-cv-it\.pdf"/);
    assert.match(pagina('en/contatti/index.html'), /href="\/assets\/cv\/gabriele-lucia-cv-en\.pdf"/);
});

test('vecchio indirizzo del CV: stesso file della versione inglese', () => {
    const pdf = f => fs.readFileSync(new URL('../../assets/cv/' + f, import.meta.url));
    assert.ok(pdf('gabriele-lucia-cv.pdf').equals(pdf('gabriele-lucia-cv-en.pdf')));
});
