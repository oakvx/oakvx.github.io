import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leggi = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

for (const file of ['magazzino/index.html', 'en/magazzino/index.html']) {
    test(`${file}: colonna social`, () => {
        const html = leggi(file);
        assert.ok(html.includes('href="https://discord.com/users/731520125093543998"'));
        assert.ok(html.includes('data-discord-id="731520125093543998"'));
        assert.ok(html.includes('oakvx!!'));
        assert.ok(html.includes('assets/magazzino/profilo/avatar.webp'));
        assert.ok(html.includes('data-tiktok'));
    });

    test(`${file}: schede e sezione Magazzino con i giochi di carte`, () => {
        const html = leggi(file);
        const schede = html.slice(html.indexOf('data-schede'), html.indexOf('role="tabpanel"'));
        assert.deepEqual(schede.match(/id="scheda-[a-z]+"/g), ['id="scheda-magazzino"', 'id="scheda-laboratorio"', 'id="scheda-classifica"', 'id="scheda-sql"', 'id="scheda-conto"']);
        for (const id of ['magazzino', 'laboratorio', 'classifica', 'sql', 'conto']) assert.ok(html.includes(`id="pannello-${id}"`), id);
        assert.ok(html.includes('data-distintivo') && html.includes('data-gettoni'), 'distintivo con i gettoni');
        assert.ok(html.includes('data-esperimento="quant-lab"'), 'Quant Lab nel laboratorio');
        const i = html.indexOf('role="tabpanel"');
        assert.ok(i > 0);
        const pannello = html.slice(i, html.indexOf('id="pannello-conto"'));
        for (const g of ['blackjack/', 'briscola/', 'scopa/', 'scala-40/', 'data-scaffale']) assert.ok(pannello.includes(g), g);
        assert.ok(!html.includes('data-binario'), 'il vecchio nastro è sparito');
        assert.equal((pannello.match(/<li class="cassa"/g) || []).length, 10, 'dieci giochi');
        assert.equal((pannello.match(/<a class="cassa__presa"/g) || []).length, 10, 'dieci giochi con il link');
        assert.ok(!pannello.includes('data-stato="in-arrivo"'), 'solo giochi che si aprono');
        assert.ok(html.includes('data-ae-monitor') && html.includes('data-ae-gioca'), 'monitor con «Gioca»');
        assert.ok(!/cassa3d|scaffal|\bcrates?\b|shel(f|ves)|mgv-collage/i.test(html.replace(/data-scaffale|scaffale\.js|scaffale:\w+/g, '')), 'niente scatoloni');
        assert.ok(!html.includes('data-capannone') && !html.includes('data-magazzino-3d'), 'niente capannone 3D');
        assert.ok(html.includes(file.startsWith('en/') ? 'Minesweeper' : 'Campo minato'));
        assert.ok(!pannello.includes('../gioco/'));
        assert.ok(!pannello.includes('term-titolo'));
    });
}

for (const file of ['magazzino/index.html', 'en/magazzino/index.html']) {
    test(`${file}: scheda del conto con login, avatar e classifica`, () => {
        const html = leggi(file);
        for (const c of ['id="pannello-conto"', 'data-conto-accesso', 'data-modo="registrati"', 'data-conto-dimenticata', 'data-conto-nuova', 'data-conto-discord', 'data-conto-avatar', 'data-conto-classifica', 'vendor/supabase/supabase.js', 'magazzino/conto.js']) assert.ok(html.includes(c), c);
    });
}
