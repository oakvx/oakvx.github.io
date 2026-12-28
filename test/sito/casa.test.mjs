import test from 'node:test';
import assert from 'node:assert/strict';
import { zoomParola } from '../../assets/sito/pagine/casa.js';
import { FORO } from '../../assets/sito/lettera-o.js';

const SCHERMI = [{ W: 1440, H: 900 }, { W: 390, H: 844 }, { W: 2560, H: 1300 }];
const caso = ({ W, H }) => { const larga = W - 2 * Math.min(48, W * .032 + 6), u = larga / 4095; return { W, H, larga, ox: 48 + 375 * u, oy: H * .6 }; };

test('in cima la parola è intera e «Quattro progetti» non si vede', () => {
    for (const s of SCHERMI) { const z = zoomParola(0, caso(s)); assert.deepEqual([z.s, Math.abs(z.dx), Math.abs(z.dy), z.copre], [1, 0, 0, 0]); }
});
test('in fondo si è dentro la «o»: il foro copre lo schermo ed è al centro', () => {
    for (const s of SCHERMI) {
        const c = caso(s), z = zoomParola(1, c), u = c.larga / 4095;
        assert.equal(z.copre, 1);
        assert.ok(FORO[0] * u * z.s >= s.W / 2 && FORO[1] * u * z.s >= s.H / 2, JSON.stringify(s));
        assert.ok(Math.abs(c.ox + z.dx * u - s.W / 2) < .01 && Math.abs(c.oy + z.dy * u - s.H / 2) < .01);
    }
});
test('la «o» cresce sempre, senza scatti', () => {
    const c = caso(SCHERMI[0]); let prima = zoomParola(0, c);
    for (let p = .01; p <= 1; p += .01) { const z = zoomParola(p, c); assert.ok(z.s > prima.s && z.s / prima.s < 1.12 && z.copre >= prima.copre); prima = z; }
});
