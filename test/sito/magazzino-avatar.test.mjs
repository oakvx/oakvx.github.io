import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { carica } from './carica.mjs';

const { avatar: A } = await carica('assets/magazzino/avatar.js');
const j = x => JSON.parse(JSON.stringify(x));

test('normalizza: valori mancanti o fuori scala tornano alla base', () => {
    assert.deepEqual(j(A.normalizza(null)), { personaggio: 0 });
    assert.deepEqual(j(A.normalizza({ personaggio: 99 })), { personaggio: 0 });
    assert.deepEqual(j(A.normalizza({ personaggio: 3, pelle: 2 })), { personaggio: 3 });
});

test('modello e anteprima puntano a file che esistono', () => {
    A.PERSONAGGI.forEach((n, i) => {
        assert.ok(A.modello({ personaggio: i }).endsWith(`assets/magazzino/personaggi/${n}.glb`));
        assert.ok(existsSync(new URL(`../../assets/magazzino/personaggi/${n}.glb`, import.meta.url)), n);
        assert.ok(existsSync(new URL(`../../assets/magazzino/personaggi/ritratti/${n}.webp`, import.meta.url)), n);
    });
});

test('img: alt sicuro, aCaso dentro la lista', () => {
    assert.ok(A.img({ personaggio: 1 }, 'a"<b').includes('alt="a&quot;&lt;b"'));
    assert.equal(A.aCaso(() => .999).personaggio, A.PERSONAGGI.length - 1);
});
