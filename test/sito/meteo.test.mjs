import test from 'node:test';
import assert from 'node:assert/strict';
import { SERENO, tempoDaCodice, leggiMeteo, mescolaTempo, conMeteo } from '../../assets/lago/meteo.js';
import { luceDelGiorno } from '../../assets/lago/giorno.js';

test('i codici di Open-Meteo diventano il tempo giusto', () => {
    assert.deepEqual(tempoDaCodice(0), SERENO);
    assert.ok(tempoDaCodice(48).nebbia > .9);
    assert.ok(tempoDaCodice(65).pioggia > tempoDaCodice(61).pioggia);
    assert.ok(tempoDaCodice(61).pioggia > tempoDaCodice(51).pioggia);
    assert.ok(tempoDaCodice(75).neve > 0 && tempoDaCodice(75).pioggia === 0);
});
test('ogni codice usato dal meteo in testata è coperto e sta tra 0 e 1', () => {
    for (const c of [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99]) {
        const m = tempoDaCodice(c);
        for (const v of Object.values(m)) assert.ok(v >= 0 && v <= 1, `codice ${c}`);
        if (c > 1) assert.ok(m.nuvole > 0, `codice ${c}`);
    }
});
test('codice sconosciuto o assente: sereno', () => {
    for (const c of [undefined, null, 4, 'boh', NaN]) assert.deepEqual(tempoDaCodice(c), SERENO);
});
test('leggiMeteo accetta i nomi e scarta il resto', () => {
    assert.ok(leggiMeteo('pioggia').pioggia > 0);
    assert.ok(leggiMeteo(' Neve ').neve > 0);
    assert.deepEqual(leggiMeteo('sereno'), SERENO);
    for (const s of [null, '', 'grandine', 'toString', '__proto__']) assert.equal(leggiMeteo(s), null);
});
test('mescolaTempo parte da a e arriva a b', () => {
    const p = leggiMeteo('pioggia');
    assert.deepEqual(mescolaTempo(SERENO, p, 0), { ...SERENO });
    assert.deepEqual(mescolaTempo(SERENO, p, 1), { ...p });
    assert.ok(Math.abs(mescolaTempo(SERENO, p, .5).pioggia - p.pioggia / 2) < 1e-9);
});
test('col sereno la luce resta quella dell’ora', () => {
    for (const ore of [3, 7, 12, 18.5]) {
        const L = luceDelGiorno(ore * 60), M = conMeteo(L, SERENO);
        for (const k of Object.keys(L)) [L[k]].flat().forEach((v, i) => typeof v === 'number' ? assert.ok(Math.abs(v - [M[k]].flat()[i]) < 1e-9, k) : assert.equal(v, M[k]));
    }
});
test('la pioggia spegne sole, stelle e lucciole senza cambiare l’oggetto di partenza', () => {
    const L = luceDelGiorno(23 * 60), copia = structuredClone(L), M = conMeteo(L, leggiMeteo('temporale'));
    assert.deepEqual(L, copia);
    assert.ok(M.soleForza < L.soleForza && M.stelle < .01 && M.lucciole < L.lucciole * .1);
    assert.equal(M.momento, L.momento);
});
test('la nebbia si infittisce a ogni ora ma non copre mai tutto', () => {
    for (let h = 0; h < 24; h++) {
        const L = luceDelGiorno(h * 60), n = conMeteo(L, leggiMeteo('nebbia')).nebbia;
        assert.ok(n > L.nebbia && n < .65, `alle ${h}`);
    }
});
