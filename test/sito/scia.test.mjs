import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { scia } = await carica('assets/nero/scia.js');

test('punti: tiene solo i non scaduti con opacità proporzionale all\'età', () => {
    const storia = [{ x: 1, y: 1, t: 0 }, { x: 2, y: 2, t: 400 }, { x: 3, y: 3, t: 800 }];
    const p = scia.punti(storia, 900, 650);
    assert.equal(p.length, 2);
    assert.ok(Math.abs(p[0].a - (1 - 500 / 650)) < 1e-9);
    assert.ok(Math.abs(p[1].a - (1 - 100 / 650)) < 1e-9);
    assert.deepEqual([p[0].x, p[1].y], [2, 3]);
});

test('punti: storia vuota', () => {
    assert.equal(JSON.stringify(scia.punti([], 100, 650)), '[]');
});

test('punti: a sta sempre in (0, 1]', () => {
    const storia = Array.from({ length: 50 }, (_, i) => ({ x: i, y: i, t: i * 20 }));
    scia.punti(storia, 1000, 650).forEach(q => assert.ok(q.a > 0 && q.a <= 1));
});
