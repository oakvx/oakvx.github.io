import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.mjs';

const { disco: D } = await carica('assets/magazzino/disco.js');
const j = x => JSON.parse(JSON.stringify(x));

test('urlLastfm: metodo, utente, chiave, formato e limite, con codifica', () => {
    const u = D.urlLastfm('u', 'k');
    for (const parte of ['method=user.getrecenttracks', 'user=u', 'api_key=k', 'format=json', 'limit=6']) assert.ok(u.includes(parte), parte);
    assert.ok(D.urlLastfm('u', 'k', 3).includes('limit=3'));
    const c = D.urlLastfm('a b&c', 'k');
    assert.ok(c.includes('user=a%20b%26c') || c.includes('user=a+b%26c'));
    assert.ok(!c.includes('a b&c'));
});

const traccia = (titolo, artista, extra = {}) => ({ name: titolo, artist: { '#text': artista }, image: [{ size: 'small', '#text': 's.png' }, { size: 'large', '#text': 'l.png' }], ...extra });

test('leggiAscolti: tre brani, il primo in corso', () => {
    const r = D.leggiAscolti({ recenttracks: { track: [
        traccia('A', 'X', { '@attr': { nowplaying: 'true' } }),
        traccia('B', 'Y', { date: { uts: '1700000000' } }),
        { ...traccia('C', 'Z', { date: { uts: '1699999000' } }), image: [{ size: 'large', '#text': '' }] }
    ] } });
    assert.equal(r.inAscolto, true);
    assert.equal(r.brani.length, 3);
    assert.equal(r.brani[0].ts, null);
    assert.equal(r.brani[1].ts, 1700000000);
    assert.equal(r.brani[0].artista, 'X');
    assert.equal(r.brani[0].titolo, 'A');
    assert.equal(r.brani[0].copertina, 'l.png');
    assert.equal(r.brani[2].copertina, null);
});

test('leggiAscolti: un solo track come oggetto', () => {
    const r = D.leggiAscolti({ recenttracks: { track: traccia('A', 'X', { date: { uts: '5' } }) } });
    assert.equal(r.brani.length, 1);
});

test('leggiAscolti: risposte vuote o rotte non lanciano', () => {
    for (const x of [{ recenttracks: { track: [] } }, {}, null, { error: 6 }]) {
        assert.equal(JSON.stringify(D.leggiAscolti(x)), JSON.stringify({ inAscolto: false, brani: [] }));
    }
});

test('leggiAscolti: senza brano in corso il primo ha il suo ts', () => {
    const r = D.leggiAscolti({ recenttracks: { track: [traccia('B', 'Y', { date: { uts: '1700000000' } })] } });
    assert.equal(r.inAscolto, false);
    assert.equal(typeof r.brani[0].ts, 'number');
});

test('poseDisco: riposo, sopra, calma', () => {
    assert.equal(JSON.stringify(D.poseDisco({ sopra: false, calma: false })), JSON.stringify({ inclina: 0.95, braccio: 0.1 }));
    assert.equal(JSON.stringify(D.poseDisco({ sopra: true, calma: false })), JSON.stringify({ inclina: 0.5, braccio: 0.42 }));
    assert.equal(JSON.stringify(D.poseDisco({ sopra: true, calma: true })), JSON.stringify({ inclina: 0.95, braccio: 0.1 }));
});

test('quandoFa: it e en', () => {
    assert.equal(D.quandoFa(1000, 1030, 'it'), 'adesso');
    assert.equal(D.quandoFa(1000, 1000 + 5 * 60, 'it'), '5 min fa');
    assert.equal(D.quandoFa(1000, 1000 + 3 * 3600, 'it'), '3 h fa');
    assert.equal(D.quandoFa(1000, 1000 + 2 * 86400, 'it'), '2 g fa');
    assert.equal(D.quandoFa(1000, 1030, 'en'), 'just now');
    assert.equal(D.quandoFa(1000, 1000 + 5 * 60, 'en'), '5 min ago');
    assert.equal(D.quandoFa(1000, 1000 + 3 * 3600, 'en'), '3 h ago');
    assert.equal(D.quandoFa(1000, 1000 + 2 * 86400, 'en'), '2 d ago');
});
