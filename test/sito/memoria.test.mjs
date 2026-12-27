import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carica } from './carica.mjs';

const { memoria: M } = await carica('assets/nero/memoria.js');
const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('voci: somma le chiavi uguali e scrive il peso', () => {
    assert.deepEqual(JSON.parse(JSON.stringify(M.voci([['lang', 6], ['oakvx-api-a', 1000], ['oakvx-api-b', 1048]]))),
        [{ nome: 'La lingua scelta', peso: '6 B' }, { nome: 'Copie di dati pubblici: GitHub e meteo', peso: '2 KB' }]);
    assert.equal(M.voci([['boh', 1]], true)[0].nome, 'Magazzino games and preferences');
});
test('memoria.js non manda niente fuori', () => assert.doesNotMatch(leggi('assets/nero/memoria.js'), /fetch|sendBeacon|XMLHttp/));

test('il laghetto si vede dal primo istante, e le ore della foto sono quelle di giorno.js', async () => {
    const { luceDelGiorno } = await import('../../assets/lago/giorno.js');
    const riga = leggi('stile/index.html').match(/<script>(\(\(\)=>\{const r=document\.documentElement;try\{const q.*?)<\/script>/)[1];
    for (let m = 0; m < 1440; m += 10) {
        const root = { dataset: {}, classList: { contains: () => false }, style: {} };
        const ora = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
        new Function('document', 'location', 'sessionStorage', riga)({ documentElement: root }, { search: '?ora=' + ora }, { getItem: () => null });
        assert.equal(root.dataset.momento, luceDelGiorno(m).momento, ora);
    }
    assert.match(leggi('stile/index.html'), /<html lang="it" class="con-lago/);
    assert.doesNotMatch(leggi('magazzino/index.html'), /class="con-lago/);
});
test('sw.js tiene solo il laghetto e Three.js, mai pagine o script del sito', () => {
    const re = new RegExp(leggi('sw.js').match(/NOSTRE = \/(.+)\/;/)[1]);
    for (const si of ['/assets/lago/papera.bin', '/assets/lago/attesa/notte.jpg', '/gioco/vendor/three/three.module.min.js']) assert.ok(re.test(si), si);
    for (const no of ['/', '/index.html', '/assets/lago/lago.js', '/assets/nero/nero.js', '/assets/magazzino/conto.js']) assert.ok(!re.test(no), no);
});
test('la pagina bianca c’è nelle pagine di prima finché manca l’acqua, si salta, e non copre chi arriva da un’altra pagina', () => {
    for (const f of ['stile/index.html', 'en/stile/index.html']) {
        const h = leggi(f), js = h.match(/<script>(\(\(\)=>\{const a=document\.querySelector\('\[data-lago-avviso\]'\).*?)<\/script>/)[1];
        const prova = (visto, search = '', { pagina = 'index', attesa = '' } = {}) => {
            const a = { hidden: true, tolto: false, torna: false, classList: { toggle: (n, si) => { a.torna = si; } }, remove() { this.tolto = true; }, addEventListener() {} }, eventi = [];
            new Function('document', 'localStorage', 'navigator', 'location', 'addEventListener', 'setTimeout', js)(
                { querySelector: () => a, body: { dataset: { pagina } }, documentElement: { style: { getPropertyValue: () => attesa } } }, { getItem: () => visto }, { userAgent: 'x' }, { search }, t => eventi.push(t), () => {});
            return { vista: !a.hidden, tolto: a.tolto, torna: a.torna, eventi };
        };
        assert.ok(prova(null).vista && prova(null).eventi.includes('pointerdown'));
        assert.ok(prova('1').vista && prova('1').torna);                              // ricaricando: bianca, non una foto
        assert.ok(prova('1', '?prima').vista && !prova('1', '?prima').torna);
        assert.ok(prova('1', '', { attesa: 'url(x)' }).tolto);
        assert.ok(prova('1', '', { pagina: 'metodo' }).tolto && prova(null, '', { pagina: 'metodo' }).vista);
    }
    assert.doesNotMatch(leggi('magazzino/index.html'), /data-lago-avviso/);
});
