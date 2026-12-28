import test from 'node:test';
import assert from 'node:assert/strict';
import { LARGA, ALTA, FORO, FUORI, DENTRO, DISEGNO, bordo, daRiquadro, passo } from '../../assets/sito/lettera-o.js';

const punti = c => { const n = c.filter(q => typeof q === 'number'); return n.reduce((o, v, i) => { if (i % 2) o.at(-1).push(v); else o.push([v]); return o; }, []); };
const SCHERMI = [[1440, 900], [390, 844], [2560, 1080], [844, 390]];

test('la lettera è centrata e sta nel suo riquadro, col foro dentro', () => {
    for (const [x, y] of punti(FUORI)) assert.ok(Math.abs(x) <= LARGA / 2 && Math.abs(y) <= ALTA / 2);
    for (const [x, y] of punti(DENTRO)) assert.ok(Math.abs(x) <= FORO[0] && Math.abs(y) <= FORO[1]);
    assert.equal(DISEGNO.match(/Z/g).length, 2);
});
test('si parte dalla porta e si arriva con lo schermo intero dentro al foro', () => {
    for (const [W, H] of SCHERMI) {
        const da = daRiquadro({ left: 80, top: 600, width: 150, height: 113 });
        const a = passo(0, da, W, H), b = passo(1, da, W, H);
        assert.ok(Math.abs(a.cx - da[0]) < 1e-6 && Math.abs(a.cy - da[1]) < 1e-6 && Math.abs(a.u - da[2]) < 1e-9);
        assert.ok(Math.abs(b.cx - W / 2) < 1e-6 && Math.abs(b.cy - H / 2) < 1e-6);
        // gli angoli dello schermo stanno dentro al foro: quattro quarti di curva, approssimati dal poligono dei suoi punti
        const P = punti(DENTRO).map(([x, y]) => [b.cx + x * b.u, b.cy + y * b.u]);
        const dentro = (x, y) => P.reduce((o, [x1, y1], i) => { const [x2, y2] = P[(i + 1) % P.length]; return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !o : o; }, false);
        for (const [x, y] of [[1, 1], [W - 1, 1], [1, H - 1], [W - 1, H - 1]]) assert.ok(dentro(x, y), `${W}×${H}: angolo ${x},${y}`);
    }
});
test('la lettera cresce sempre, senza tornare indietro', () => {
    let u = 0;
    for (let q = 0; q <= 1; q += 0.01) { const p = passo(q, [100, 700, 0.2], 1440, 900); assert.ok(p.u > u); u = p.u; }
});
test('il clip-path è un tracciato chiuso con un decimale al massimo', () => {
    const c = bordo(100, 200, 0.5);
    assert.match(c, /^path\("M/); assert.match(c, /Z"\)$/); assert.ok(!/\d\.\d\d/.test(c)); assert.ok(!/NaN|Infinity/.test(c));
});

test('il ritaglio gira con la lettera: di un quarto di giro il punto più in basso finisce a sinistra', () => {
    const [x, y] = bordo(100, 200, 1, 90).match(/M(\S+) (\S+)/).slice(1).map(Number);
    assert.deepEqual([x, y], [100 - 135, 200]);
    assert.equal(bordo(100, 200, 1), bordo(100, 200, 1, 0));
});
