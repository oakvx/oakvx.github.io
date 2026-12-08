// inquadra e avvioPigro di scena.js. scena.js importa 'three' dall'import map del browser:
// qui si riscrive l'import verso il pacchetto vendorizzato, in un file temporaneo.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const radice = new URL('../../', import.meta.url);
const three = new URL('gioco/vendor/three/three.module.min.js', radice).href;
const sorgente = fs.readFileSync(new URL('assets/nero/scena.js', radice), 'utf8').replace("from 'three'", `from '${three}'`);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scena-'));
const file = path.join(dir, 'scena.mjs');
fs.writeFileSync(file, sorgente);
const THREE = await import(three);

// un documento minimo: classList su <html>, osservatori finti che si pilotano a mano
const html = { classList: { s: new Set(), contains(c) { return this.s.has(c); } } };
globalThis.document = { documentElement: html, hidden: false };
globalThis.window = globalThis.window || globalThis;
const osservatori = [];
globalThis.IntersectionObserver = class { constructor(f) { this.f = f; this.vivo = true; osservatori.push(this); } observe() {} disconnect() { this.vivo = false; } };
globalThis.MutationObserver = class { constructor(f) { this.f = f; this.vivo = true; osservatori.push(this); } observe() {} disconnect() { this.vivo = false; } };
const { inquadra, avvioPigro } = await import(pathToFileURL(file).href);

test('inquadra: tutti i punti dentro il riquadro, e il margine regola l\'aria', () => {
    const punti = [];
    for (const x of [-3, 3]) for (const y of [0, 1]) for (const z of [-2, 2]) punti.push(new THREE.Vector3(x, y, z));
    const dir = new THREE.Vector3(0.3, 0.4, 1).normalize();
    const cam = (aspect) => { const c = new THREE.PerspectiveCamera(30, aspect, 0.1, 100); return c; };
    for (const aspect of [0.7, 1.6]) {
        const c = cam(aspect);
        inquadra(c, punti, dir, new THREE.Vector3(0, 0.5, 0), 1.08);
        c.updateMatrixWorld();
        let m = 0;
        for (const p of punti) { const q = p.clone().project(c); m = Math.max(m, Math.abs(q.x), Math.abs(q.y)); }
        assert.ok(m <= 1 + 1e-6, `dentro il riquadro (aspect ${aspect}, max ${m})`);
        assert.ok(m > 0.85, `riempie la tela (aspect ${aspect}, max ${m})`);
    }
    const stretta = cam(1), larga = cam(1);
    const a = inquadra(stretta, punti, dir, new THREE.Vector3(0, 0.5, 0), 1.0);
    const b = inquadra(larga, punti, dir, new THREE.Vector3(0, 0.5, 0), 1.3);
    assert.ok(b.dist > a.dist, 'margine più grande, camera più lontana');
});

test('inquadra: punti come array [x, y, z] e come Vector3 danno lo stesso risultato', () => {
    const dir = new THREE.Vector3(0, 0.3, 1).normalize();
    const v = [[-1, 0, -1], [1, 2, 1], [1, 0, -1]];
    const c1 = new THREE.PerspectiveCamera(40, 1.2, 0.1, 100), c2 = new THREE.PerspectiveCamera(40, 1.2, 0.1, 100);
    inquadra(c1, v, dir, new THREE.Vector3(0, 1, 0), 1.1, 30);
    inquadra(c2, v.map(p => new THREE.Vector3(...p)), dir, new THREE.Vector3(0, 1, 0), 1.1, 30);
    assert.equal(JSON.stringify(c1.position.toArray()), JSON.stringify(c2.position.toArray()));
});

test('inquadra: non modifica il centro iniziale passato', () => {
    const centro = new THREE.Vector3(0, 1, 0);
    inquadra(new THREE.PerspectiveCamera(40, 1, 0.1, 100), [[3, 3, 3], [-1, 0, 2]], new THREE.Vector3(0, 0, 1), centro);
    assert.equal(JSON.stringify(centro.toArray()), JSON.stringify([0, 1, 0]));
});

test('avvioPigro: parte quando è vicino e pronto, una sola volta, poi stacca gli osservatori', () => {
    osservatori.length = 0; html.classList.s.clear();
    let pronto = false, chiamate = 0;
    const el = { addEventListener() {} };
    avvioPigro(el, () => { chiamate++; return null; }, { pronto: () => pronto });
    const [io, mo] = osservatori;
    io.f([{ isIntersecting: false }]);
    assert.equal(chiamate, 0);
    io.f([{ isIntersecting: true }]);
    assert.equal(chiamate, 0, 'vicino ma non pronto');
    pronto = true; mo.f();
    assert.equal(chiamate, 1);
    assert.equal(io.vivo || mo.vivo, false, 'osservatori staccati anche se avvia ha restituito null');
    io.f([{ isIntersecting: true }]); mo.f();
    assert.equal(chiamate, 1, 'nessun secondo tentativo');
});

test('avvioPigro: in calma non parte; quando la calma finisce sì; registra l\'esito', () => {
    osservatori.length = 0; html.classList.s.add('calm');
    delete globalThis.OAKVX;
    let persa = null, chiamate = 0;
    const el = { addEventListener(n, f) { if (n === 'oakvx:scena-persa') persa = f; } };
    avvioPigro(el, () => { chiamate++; return { ok: 1 }; }, { registra: 'prova' });
    const [io, mo] = osservatori;
    io.f([{ isIntersecting: true }]);
    assert.equal(chiamate, 0);
    html.classList.s.delete('calm'); mo.f();
    assert.equal(chiamate, 1);
    assert.equal(globalThis.OAKVX.prova.ok, 1);
    persa();
    assert.equal(globalThis.OAKVX.prova, null);
    html.classList.s.clear();
});
