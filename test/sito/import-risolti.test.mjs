// Il browser risolve solo gli import relativi e i nomi scritti nell'importmap delle pagine («three»):
// un nome in più, o un file che non c'è, e il modulo non parte (il laghetto è sparito così).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const radice = fileURLToPath(new URL('../../', import.meta.url));
const mappa = JSON.parse(fs.readFileSync(path.join(radice, 'index.html'), 'utf8')
    .match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const elenco = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? elenco(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
const IMPORT = /^\s*(?:import|export)\s(?:[^'";]*?\sfrom\s*)?['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/gm;

test('ogni import di assets/ si risolve nel browser', () => {
    const rotti = [];
    let visti = 0;
    for (const f of elenco(path.join(radice, 'assets'))) {
        for (const m of fs.readFileSync(f, 'utf8').matchAll(IMPORT)) {
            const nome = m[1] ?? m[2];
            if (/^https?:/.test(nome)) continue;
            visti++;
            const url = mappa[nome] ?? nome;
            const file = url.startsWith('/') ? path.join(radice, url)
                : /^\.\.?\//.test(url) ? path.resolve(path.dirname(f), url) : null;
            if (!file || !fs.existsSync(file.split('?')[0])) rotti.push(`${path.relative(radice, f)}: ${nome}`);
        }
    }
    assert.ok(visti > 20, `visti solo ${visti} import`);
    assert.deepEqual(rotti, []);
});
