import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const file of ['contatti/index.html', 'en/contatti/index.html', 'scripts/pagine/corpi/contatti.html']) {
    test(`${file}: modulo con aeroplanino, niente muro di mattoni accanto`, () => {
        const html = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
        assert.match(html, /<textarea[^>]*data-spray-campo/);
        assert.match(html, /data-aereo/);
        assert.doesNotMatch(html, /data-spray[\s>]/);
        assert.doesNotMatch(html, /mattoni\.jpg/);
    });
}
