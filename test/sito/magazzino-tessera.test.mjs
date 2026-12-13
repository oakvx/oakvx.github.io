import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

test('la tessera si carica su richiesta e si chiude solo al cambio di profilo', async () => {
    const button = { hidden: true, textContent: 'La mia tessera' };
    const dialog = {
        setAttribute() {},
        append(child) { if (child.tag === 'iframe') this.frame = child; },
        querySelector() { return this.frame; },
        showModal() { this.open = true; },
        close() { this.open = false; this.onclose(); },
    };
    const events = {};
    const document = {
        documentElement: { lang: 'it' },
        currentScript: { src: 'https://example.org/assets/magazzino/tessera/apri.js' },
        querySelector: () => button,
        createElement: tag => tag === 'dialog' ? dialog : {
            tag, setAttribute() {}, remove() { delete dialog.frame; },
        },
        body: { append() {} },
    };
    await carica('assets/magazzino/tessera/apri.js', {
        document, HTMLDialogElement: class {},
        OAKVX: { conto: { profilo: () => ({ id: 'alice' }) } },
        addEventListener(type, listener) { events[type] = listener; },
    });
    assert.equal(button.hidden, false);
    assert.equal(dialog.frame, undefined);
    button.onclick();
    assert.equal(dialog.frame.src, 'https://example.org/assets/magazzino/tessera/index.html');
    events['oakvx:conto']({ detail: { id: 'alice' } });
    assert.equal(dialog.open, true);
    events['oakvx:conto']({ detail: null });
    assert.equal(dialog.open, false);
    assert.equal(dialog.frame, undefined);
});
