// Quali link passano dentro la «o» e quali li segue il browser da solo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { daSeguire, stessaPagina } from '../../assets/sito/rotte.js';

const QUI = new URL('https://oakvx.github.io/projects/yag/');
const clic = (extra = {}) => ({ button: 0, defaultPrevented: false, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...extra });
const link = (href, extra = {}) => ({ href: new URL(href, QUI).href, target: '', dataset: {}, hasAttribute: () => false, ...extra });
const va = (href, e, l) => daSeguire(clic(e), link(href, l), QUI);

test('i link fra le pagine del sito si seguono, àncora compresa', () => {
    assert.equal(va('/projects/synk/').pathname, '/projects/synk/');
    assert.equal(va('/#contatti').hash, '#contatti');
    assert.equal(va('/lavori/index.html').pathname, '/lavori/index.html');
});
for (const [nome, href, e, l] of [
    ['nuova scheda con Ctrl', '/projects/synk/', { ctrlKey: true }],
    ['nuova scheda con Cmd', '/projects/synk/', { metaKey: true }],
    ['nuova finestra con Maiusc', '/projects/synk/', { shiftKey: true }],
    ['Alt', '/projects/synk/', { altKey: true }],
    ['tasto centrale', '/projects/synk/', { button: 1 }],
    ['clic già usato da altri', '/projects/synk/', { defaultPrevented: true }],
    ['link che apre un’altra scheda', '/projects/synk/', {}, { target: '_blank' }],
    ['file da scaricare', '/projects/synk/', {}, { hasAttribute: n => n === 'download' }],
    ['altro sito', 'https://github.com/oakvx/yag'],
    ['posta', 'mailto:ciao@example.com'],
    ['PDF', '/assets/cv/gabriele-lucia-cv-it.pdf'],
    ['Magazzino', '/magazzino/scopa/'],
    ['Magazzino in inglese', '/en/magazzino/'],
    ['gioco 3D', '/gioco/'],
    ['cambio di lingua', '/en/projects/yag/', {}, { dataset: { lingua: 'en' } }],
    ['stessa pagina', '/projects/yag/'],
    ['àncora nella stessa pagina', '/projects/yag/#main'],
]) test(`non si segue: ${nome}`, () => assert.equal(va(href, e, l), null));

test('senza link non si segue niente', () => assert.equal(daSeguire(clic(), null, QUI), null));

test('stessa pagina: index.html e barra finale non contano', () => {
    const u = s => new URL(s, QUI);
    assert.ok(stessaPagina(u('/projects/yag/index.html'), u('/projects/yag/#main')));
    assert.ok(stessaPagina(u('/projects/yag'), u('/projects/yag/')));
    assert.ok(!stessaPagina(u('/'), u('/en/')));
});
