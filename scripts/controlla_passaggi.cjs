#!/usr/bin/env node
/*
 * Prova in un browser vero i passaggi fra le pagine del laghetto (assets/sito/rotte.js).
 * Playwright, solo in locale: non gira in CI.
 *
 *   node scripts/controlla_passaggi.cjs [--acqua]
 *
 * Avanti, indietro, «Torna ai lavori», archivio, pagine a fondo sito, ricarica, rete che cade, clic doppi e a metà strada; computer e telefono,
 * italiano e inglese, con e senza movimento ridotto, senza WebGL. Con --acqua prova anche l'acqua viva: senza scheda
 * grafica è lenta, e si fa da sola. Esce con 1 se qualcosa non torna.
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TIPI = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((q, r) => {
    let f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0])));
    if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPI[path.extname(f)] || 'application/octet-stream' }); r.end(d || ''); });
});

const IGNORA = /open-meteo|supabase|api\.github|ERR_FAILED|ERR_TUNNEL|GPU stall|GL Driver|KHR_parallel|ERR_INTERNET_DISCONNECTED|status of 404/;
const guai = [];
let fatte = 0;

async function apriPagina(browser, { vista = [1280, 800], calmo = false, tocco = false, acqua = false } = {}) {
    const c = await browser.newContext({ viewport: { width: vista[0], height: vista[1] }, locale: 'it-IT', reducedMotion: calmo ? 'reduce' : 'no-preference', hasTouch: tocco });
    await c.route(/open-meteo|supabase|api\.github/, r => r.abort());
    // o niente WebGL (si vedono le foto), o l'acqua disegnata dal processore: lenta, ma qui non si guarda la fluidità e il sito non si deve arrendere
    if (!acqua) await c.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    else await c.route('**/assets/lago/ritmo.js', async r => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace(/campione\(dt, adesso, atteso, velato = false\) \{/, '$& return null;') }); });
    const p = await c.newPage();
    p.setDefaultTimeout(acqua ? 25000 : 7000);
    p.errori = [];
    p.on('pageerror', e => p.errori.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !IGNORA.test(m.text() + m.location().url)) p.errori.push(m.text().slice(0, 200)); });
    return p;
}
const base = () => `http://127.0.0.1:${server.address().port}`;
async function vai(p, dove) {
    await p.goto(base() + dove);
    await p.waitForFunction(() => history.state?.k);
    await p.evaluate(() => { window.__viva = true; });      // sparisce se il browser ricarica davvero
}
const stato = p => p.evaluate(() => ({
    dove: location.pathname + location.hash, y: Math.round(scrollY), titolo: document.title, lingua: document.documentElement.lang, i: history.state?.i,
    modulo: document.getElementById('pagina').dataset.modulo, pagine: document.querySelectorAll('.pagina').length, canonico: document.querySelector('link[rel=canonical]').href,
    fuoco: document.activeElement.tagName + (document.activeElement.dataset?.porta || ''), viva: !!window.__viva, anello: getComputedStyle(document.querySelector('.anello')).visibility,
    sporco: [...document.querySelectorAll('.pagina, .acqua')].some(e => e.style.clipPath || e.style.visibility || e.style.zIndex), h1: document.querySelectorAll('h1').length,
    copia: document.querySelector('.acqua-ferma').hidden
}));
const arriva = (p, modulo) => p.waitForFunction(m => document.querySelectorAll('.pagina').length === 1 && document.getElementById('pagina')?.dataset.modulo === m && getComputedStyle(document.querySelector('.anello')).visibility === 'hidden', modulo);
const attimo = ms => new Promise(r => setTimeout(r, ms));
async function allaPorta(p, caso, quanto = 0.6) {
    await p.evaluate(([c, q]) => { const r = document.querySelector(`[data-porta="${c}"]`).getBoundingClientRect(); scrollTo({ top: scrollY + r.top - innerHeight * q, behavior: 'instant' }); }, [caso, quanto]);
    await attimo(350);
}

async function prova(nome, browser, opz, fai) {
    const p = await apriPagina(browser, opz), qui = [];
    const deve = (vero, cosa, visto) => { fatte++; if (!vero) qui.push(cosa + (visto === undefined ? '' : `: ${JSON.stringify(visto)}`)); };
    try { await fai(p, deve); } catch (e) { qui.push('si è fermata: ' + e.message.split('\n')[0]); }
    if (p.errori.length) qui.push('errori in console: ' + [...new Set(p.errori)].slice(0, 3).join(' | '));
    if (qui.length) guai.push(`${nome}\n    ${qui.join('\n    ')}`);
    console.log(`${qui.length ? 'NO' : 'ok'}  ${nome}`);
    await p.context().close();
}

/* Home → YAG → Synk → Torna ai lavori → indietro × 3 → avanti */
const giro = lingua => async (p, deve) => {
    const L = lingua === 'en' ? '/en' : '', a = (s, modulo, dove) => {
        deve(s.modulo === modulo, 'pagina', s.modulo); deve(s.dove === L + dove, 'indirizzo', s.dove); deve(s.pagine === 1 && s.h1 === 1, 'una pagina sola', [s.pagine, s.h1]);
        deve(s.viva, 'non si ricarica'); deve(s.lingua === (lingua || 'it'), 'lingua', s.lingua); deve(!s.sporco && s.copia && s.anello === 'hidden', 'strati rimessi a posto', s);
        deve(s.canonico === 'https://oakvx.github.io' + L + dove.split('#')[0], 'canonical', s.canonico);
    };
    await vai(p, L + '/');
    await allaPorta(p, 'yag');
    const casa = await stato(p);
    await p.click('[data-porta="yag"]');
    await arriva(p, 'yag');
    let s = await stato(p);
    a(s, 'yag', '/projects/yag/'); deve(s.y === 0, 'si parte dall’alto', s.y); deve(/^yag/i.test(s.titolo), 'titolo', s.titolo); deve(s.fuoco === 'H1', 'fuoco sul titolo', s.fuoco);
    await allaPorta(p, 'synk');
    const fondo = (await stato(p)).y;
    await p.click('[data-porta="synk"]');
    await arriva(p, 'synk');
    a(await stato(p), 'synk', '/projects/synk/');
    await p.click('[data-torna]');
    await arriva(p, 'casa');
    s = await stato(p);
    a(s, 'casa', '/#synk'); deve(s.i === 3, 'da un caso all’altro la Home è una voce nuova', s.i); deve(s.fuoco === 'Asynk', 'fuoco sulla porta', s.fuoco); deve(s.titolo === casa.titolo, 'titolo', s.titolo);
    deve(await p.evaluate(() => { const r = document.querySelector('[data-porta="synk"]').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }), 'la porta di Synk si vede');
    await p.goBack(); await arriva(p, 'synk'); a(await stato(p), 'synk', '/projects/synk/');
    await p.goBack(); await arriva(p, 'yag'); s = await stato(p); a(s, 'yag', '/projects/yag/'); deve(Math.abs(s.y - fondo) <= 4, 'stesso punto in YAG', [s.y, fondo]);
    await p.goBack(); await arriva(p, 'casa'); s = await stato(p); a(s, 'casa', '/'); deve(Math.abs(s.y - casa.y) <= 4, 'stesso punto in Home', [s.y, casa.y]); deve(s.fuoco === 'Ayag', 'fuoco sulla porta di partenza', s.fuoco);
    await p.goForward(); await arriva(p, 'yag'); a(await stato(p), 'yag', '/projects/yag/');
};

(async () => {
    await new Promise(ok => server.listen(0, '127.0.0.1', ok));
    if (process.argv.includes('--acqua')) {
        const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
        await prova('acqua viva: Home → YAG → Torna', b, { acqua: true, vista: [900, 600] }, async (p, deve) => {
            await vai(p, '/?ora=18:30');
            await p.waitForFunction(() => document.documentElement.classList.contains('viva'));
            await allaPorta(p, 'yag');
            const y = (await stato(p)).y;
            await p.click('[data-porta="yag"]');
            await p.waitForFunction(() => document.querySelectorAll('.pagina').length === 2);
            const s = await p.evaluate(() => ({ z: document.querySelector('.acqua').style.zIndex, copia: document.querySelector('.acqua-ferma').hidden, viva: document.documentElement.classList.contains('viva') }));
            deve(s.z === '3' && !s.copia && s.viva, 'l’acqua viva passa dentro la «o», quella di prima resta ferma', s);
            await arriva(p, 'yag');
            deve(!(await stato(p)).sporco && (await stato(p)).copia, 'strati rimessi a posto', await stato(p));
            await p.click('[data-torna]');
            await arriva(p, 'casa');
            const t = await stato(p);
            deve(Math.abs(t.y - y) <= 4 && t.i === 0, 'si torna al punto esatto', [t.y, y, t.i]);
            deve(await p.evaluate(() => document.documentElement.classList.contains('viva')), 'l’acqua non si è spenta');
        });
        await b.close();
    } else {
        const b = await chromium.launch(), tel = { vista: [390, 844], tocco: true };
        const prove = [
            ['giro in italiano, computer, senza WebGL', {}, giro('')],
            ['giro in inglese, computer', {}, giro('en')],
            ['giro in italiano, telefono', tel, giro('')],
            ['giro con movimento ridotto', { calmo: true }, giro('')],
            ['«Torna ai lavori» arrivando dalla Home torna davvero indietro', {}, async (p, deve) => {
                await vai(p, '/'); await allaPorta(p, 'piko', 0.4);
                const y = (await stato(p)).y;
                await p.click('[data-porta="piko"]'); await arriva(p, 'piko');
                await p.click('[data-torna]'); await arriva(p, 'casa');
                const s = await stato(p);
                deve(s.i === 0 && Math.abs(s.y - y) <= 4, 'voce e posizione', [s.i, s.y, y]);
            }],
            ['«Torna ai lavori» aprendo il caso direttamente va alla sua porta', {}, async (p, deve) => {
                await vai(p, '/projects/brat-animator/'); await p.click('[data-torna]'); await arriva(p, 'casa');
                const s = await stato(p);
                deve(s.dove === '/#brat' && s.viva && s.fuoco === 'Abrat', 'arrivo', s);
            }],
            ['dal menu a una sezione della Home', {}, async (p, deve) => {
                await vai(p, '/projects/yag/'); await p.click('nav [href="/#contatti"]'); await arriva(p, 'casa');
                const s = await stato(p), t = await p.evaluate(() => document.querySelector('#contatti').getBoundingClientRect().top);
                deve(s.dove === '/#contatti' && s.viva, 'arrivo', s);
                deve(Math.abs(t) <= 4 || await p.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 4), 'la sezione è in cima', t);
            }],
            ['àncora nella stessa pagina e ritorno', {}, async (p, deve) => {
                await vai(p, '/'); await p.click('nav [href="/#contatti"]'); await p.waitForFunction(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 4 || document.querySelector('#contatti').getBoundingClientRect().top < 4); await attimo(350);
                deve((await stato(p)).y > 2000, 'si è scesi', (await stato(p)).y);
                await p.goBack(); await p.waitForFunction(() => scrollY < 5).catch(() => {});
                deve((await stato(p)).y < 5, 'si torna in cima', (await stato(p)).y);
            }],
            ['ricaricando si resta allo stesso punto', {}, async (p, deve) => {
                await vai(p, '/'); await allaPorta(p, 'synk'); const y = (await stato(p)).y;
                await p.reload(); await p.waitForFunction(() => history.state?.k); await attimo(400);
                deve(Math.abs((await stato(p)).y - y) <= 4, 'posizione', [(await stato(p)).y, y]);
                await p.click('[data-porta="synk"]'); await arriva(p, 'synk'); await p.goBack(); await arriva(p, 'casa');
                deve(Math.abs((await stato(p)).y - y) <= 4, 'posizione dopo un passaggio', [(await stato(p)).y, y]);
            }],
            ['la pagina nuova non arriva: ci va il browser', {}, async (p, deve) => {
                await vai(p, '/'); await p.context().route('**/projects/yag/', r => r.request().resourceType() === 'fetch' ? r.abort() : r.continue());
                await allaPorta(p, 'yag'); await p.click('[data-porta="yag"]'); await p.waitForURL('**/projects/yag/'); await p.waitForFunction(() => history.state?.k);
                const s = await stato(p); deve(!s.viva && s.modulo === 'yag', 'caricata nel modo normale', s);
            }],
            ['la pagina nuova risponde 404: ci va il browser', {}, async (p, deve) => {
                await vai(p, '/'); await p.context().route('**/projects/synk/', r => r.request().resourceType() === 'fetch' ? r.fulfill({ status: 404, contentType: 'text/html', body: 'no' }) : r.continue());
                await allaPorta(p, 'synk'); await p.click('[data-porta="synk"]'); await p.waitForURL('**/projects/synk/'); await p.waitForFunction(() => history.state?.k);
                deve(!(await stato(p)).viva, 'caricata nel modo normale');
            }],
            ['doppio clic: un passaggio solo', {}, async (p, deve) => {
                await vai(p, '/'); await allaPorta(p, 'yag'); await p.dblclick('[data-porta="yag"]'); await arriva(p, 'yag'); await attimo(1500);
                const s = await stato(p); deve(s.i === 1 && s.pagine === 1 && !s.sporco, 'una voce sola', s);
            }],
            ['«indietro» a metà del passaggio', {}, async (p, deve) => {
                await vai(p, '/'); await allaPorta(p, 'yag'); const y = (await stato(p)).y;
                await p.click('[data-porta="yag"]'); await p.waitForFunction(() => document.querySelectorAll('.pagina').length === 2); await attimo(250);
                await p.evaluate(() => history.back()); await arriva(p, 'casa'); await attimo(200);
                const s = await stato(p); deve(s.dove === '/' && Math.abs(s.y - y) <= 4 && !s.sporco && s.i === 0, 'si è tornati', [s, y]);
                await p.goForward(); await arriva(p, 'yag'); deve((await stato(p)).i === 1, 'e avanti funziona ancora');
            }],
            ['indietro due volte di fila', {}, async (p, deve) => {
                await vai(p, '/'); await allaPorta(p, 'yag'); const y = (await stato(p)).y;
                await p.click('[data-porta="yag"]'); await arriva(p, 'yag'); await allaPorta(p, 'synk'); await p.click('[data-porta="synk"]'); await arriva(p, 'synk');
                await p.evaluate(() => { history.back(); setTimeout(() => history.back(), 120); }); await arriva(p, 'casa'); await attimo(1500);
                const s = await stato(p); deve(s.modulo === 'casa' && s.dove === '/' && Math.abs(s.y - y) <= 4 && s.pagine === 1 && !s.sporco, 'arrivo', [s, y]);
            }],
            ['Ctrl+clic apre un’altra scheda e qui non cambia niente', {}, async (p, deve) => {
                await vai(p, '/'); await allaPorta(p, 'yag');
                const [nuova] = await Promise.all([p.context().waitForEvent('page'), p.click('[data-porta="yag"]', { modifiers: ['Control'] })]);
                deve(/projects\/yag/.test(nuova.url()) || await nuova.waitForURL('**/projects/yag/').then(() => true), 'altra scheda', nuova.url());
                deve((await stato(p)).modulo === 'casa', 'qui');
            }],
            ['la tastiera basta: Invio sulla porta, poi sul ritorno', {}, async (p, deve) => {
                await vai(p, '/'); await allaPorta(p, 'yag'); await p.focus('[data-porta="yag"]'); await p.keyboard.press('Enter'); await arriva(p, 'yag');
                await p.focus('[data-torna]'); await p.keyboard.press('Enter'); await arriva(p, 'casa');
                deve((await stato(p)).fuoco === 'Ayag', 'fuoco', (await stato(p)).fuoco);
            }],
            ['dopo un passaggio i comandi della pagina nuova funzionano', {}, async (p, deve) => {
                await vai(p, '/'); await allaPorta(p, 'piko'); await p.click('[data-porta="piko"]'); await arriva(p, 'piko');
                await p.click('[data-dico-si]'); deve(await p.locator('[data-dico-si]').innerText() === 'Ripensaci', 'Dico sì');
                await p.click('[data-ferma]'); deve(await p.evaluate(() => document.documentElement.classList.contains('paused')), 'Ferma le animazioni');
                await p.click('[data-porta="brat"]'); await arriva(p, 'brat'); deve(await p.locator('[data-ferma]').innerText() === 'Riavvia le animazioni', 'l’etichetta segue lo stato');
            }],
            ['archivio: si apre un caso, si torna alla sua riga, si va avanti fino a «Tutti i lavori»', {}, async (p, deve) => {
                await vai(p, '/lavori/'); await allaPorta(p, 'beautify', 0.4); const y = (await stato(p)).y;
                await p.click('[data-porta="beautify"]'); await arriva(p, 'beautify'); await p.click('[data-torna]'); await arriva(p, 'lavori');
                let s = await stato(p); deve(s.viva && Math.abs(s.y - y) <= 4 && s.fuoco === 'Abeautify', 'alla riga di partenza', [s, y]);
                await p.click('[data-porta="beautify"]'); await arriva(p, 'beautify');
                for (const dopo of ['spinotto', 'middle', 'lavori']) { await allaPorta(p, dopo); await p.click(`[data-porta="${dopo}"]`); await arriva(p, dopo); }
                s = await stato(p); deve(s.dove === '/lavori/' && s.viva && s.pagine === 1 && !s.sporco && s.y === 0, 'di nuovo in archivio', s);
            }],
            ['un caso minore aperto da solo torna alla sua riga dell’archivio', {}, async (p, deve) => {
                await vai(p, '/en/projects/middleman/'); await p.click('[data-torna]'); await arriva(p, 'lavori');
                const s = await stato(p); deve(/^\/en\/lavori\/(#middle)?$/.test(s.dove) && s.viva && s.lingua === 'en' && s.fuoco === 'Amiddle', 'arrivo', s);
            }],
            ['le pagine a fondo sito passano una nell’altra', tel, async (p, deve) => {
                await vai(p, '/');
                for (const [dove, modulo] of [['sicurezza', 'sicurezza'], ['stile', 'stile'], ['privacy', 'privacy'], ['crediti', 'crediti'], ['com-era', 'comera']]) {
                    await p.click(`footer [href="/${dove}/"]`); await arriva(p, modulo);
                    const s = await stato(p); deve(s.dove === `/${dove}/` && s.viva && s.y === 0 && s.h1 === 1 && !s.sporco, dove, s);
                }
                for (let i = 0; i < 5; i++) { await p.goBack(); await attimo(120); }
                await arriva(p, 'casa'); await attimo(1200); const s = await stato(p); deve(s.dove === '/' && s.i === 0 && !s.sporco, 'e indietro fino in Home', s);
            }],
            ['da Sicurezza al Metodo, e dal vecchio indirizzo del Metodo allo stesso punto', {}, async (p, deve) => {
                await vai(p, '/sicurezza/'); await allaPorta(p, 'chi'); await p.click('[data-porta="chi"]'); await arriva(p, 'chi');
                const cima = () => p.evaluate(() => Math.round(document.querySelector('#metodo').getBoundingClientRect().top));
                deve((await stato(p)).dove === '/chi-sono/#metodo' && Math.abs(await cima()) <= 6, 'dalla porta', [await stato(p), await cima()]);
                await p.goto(base() + '/metodo/'); await p.waitForURL('**/chi-sono/#metodo'); await p.waitForFunction(() => history.state?.k); await attimo(500);
                deve(Math.abs(await cima()) <= 6, 'dal vecchio indirizzo', await cima());
            }],
        ];
        // quattro alla volta: di più e il computer rallenta, e i tempi non vogliono dire niente
        const coda = [...prove];
        await Promise.all([0, 1, 2, 3].map(async () => { for (let q; (q = coda.shift());) await prova(q[0], b, q[1], q[2]); }));
        await b.close();
    }
    server.close();
    if (guai.length) { console.log(`\n${guai.length} prove non passate:\n${guai.join('\n')}`); process.exit(1); }
    console.log(`\nTutto a posto: ${fatte} controlli.`);
})();
