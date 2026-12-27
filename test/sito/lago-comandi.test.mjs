import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

/* lago.js ha bisogno di una scheda grafica: qui si controlla solo che i comandi usati da assets/sito/ ci siano.
   Che funzionino lo dice scripts/controlla_passaggi.cjs, nel browser. */
const js = await fs.readFile('assets/lago/lago.js', 'utf8');
const controllo = js.slice(js.lastIndexOf('return {\n        start()'));

test('il laghetto offre i comandi che servono alle pagine', () => {
    for (const nome of ['vista(x, z, k)', 'goccia(cx, cy', 'briciola(cx, cy', 'copia(c', 'avanti(secondi)', 'get pronto()'])
        assert.ok(controllo.includes(nome), nome);
});
test('cambiando misura l’inquadratura resta quella scelta', () => {
    const resize = js.slice(js.indexOf('function resize(w, h)'), js.indexOf('resize(opts.width'));
    assert.match(resize, /costruisci\(\);\s+inquadra\(\);/);
});
