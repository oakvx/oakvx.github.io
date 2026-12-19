// Ogni modulo ES di assets/ deve almeno analizzarsi: `node --check` su un .js con import/export
// non controlla nulla, quindi si passa da una copia .mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const radice = fileURLToPath(new URL('../../assets/', import.meta.url));
const elenco = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? elenco(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
const moduli = ['nero', 'magazzino'].flatMap(c => elenco(path.join(radice, c)))
    .filter(f => /^(import|export)\s/m.test(fs.readFileSync(f, 'utf8')));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'moduli-'));

test('ci sono moduli da controllare', () => assert.ok(moduli.length > 5));
for (const f of moduli) {
    test(`modulo valido: ${path.relative(radice, f)}`, () => {
        const copia = path.join(tmp, 'm.mjs');
        fs.copyFileSync(f, copia);
        const r = spawnSync(process.execPath, ['--check', copia], { encoding: 'utf8' });
        assert.equal(r.status, 0, r.stderr);
    });
}
