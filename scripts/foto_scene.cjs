#!/usr/bin/env node
/* Le foto ferme del laghetto, una per scena: servono dove l'acqua viva non c'è (assets/sito/acqua.js).
   Si scattano dal laghetto vero, con lo stesso seme di acqua.js: ninfee e fiori sono negli stessi posti,
   così quando l'acqua si accende prende il posto della foto senza che niente salti.
   Le scene di Chi sono e Fuori orario si leggono dalle pagine: la foto @@foto:nome:…@@ di una sezione è la sua data-acqua.
   Uso: node scripts/foto_scene.cjs [nome…]   → assets/sito/foto/<nome>.webp e, per le pagine con una porta, <nome>-porta.webp */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');

const radice = path.resolve(__dirname, '..'), dove = path.join(radice, 'assets/sito/foto');
const TIPI = { '.js': 'text/javascript', '.html': 'text/html', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.gltf': 'model/gltf+json' };
const PORTE = ['yag', 'synk', 'piko', 'brat', 'fuori', 'beautify', 'spinotto', 'middle', 'lavori', 'chi'];

(async () => {
    const { SCENE, APERTURE, leggiAcqua } = await import(path.join(radice, 'assets/sito/scene.js'));
    const sezioni = pagina => {
        const html = fs.readFileSync(path.join(radice, `scripts/pagine/sito/corpi/${pagina}.html`), 'utf8'), da = APERTURE[pagina];
        return [[pagina, da.m, da], ...[...html.matchAll(/data-acqua="([^"]+)"[^>]*>\s*@@foto:([\w-]+):/g)].map(([, acqua, nome]) => {
            const s = leggiAcqua(acqua);
            return [nome, (da.m + s.m) % 1440, s];
        })];
    };
    const scatti = [
        ['adesso-notte', 1380, SCENE.ora], ['adesso-alba', 420, SCENE.ora], ['adesso-giorno', 750, SCENE.ora], ['adesso-tramonto', 1110, SCENE.ora],
        ...['yag', 'synk', 'piko', 'brat', 'percorso'].map(n => [n, SCENE[n].m, SCENE[n]]),
        ...['beautify', 'spinotto', 'middle', 'lavori'].map(n => [n, APERTURE[n].m, APERTURE[n]]),
        ...sezioni('chi'), ...sezioni('fuori')
    ].filter(([n]) => process.argv.length < 3 || process.argv.slice(2).includes(n));
    const srv = http.createServer((q, r) => {
        const u = q.url.split('?')[0];
        if (u === '/foto') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><script type="importmap">{"imports":{"three":"/gioco/vendor/three/three.module.min.js"}}</script><body style="margin:0"><canvas id="c" style="position:fixed;inset:0;width:100%;height:100%"></canvas>'); }
        fs.readFile(path.join(radice, path.normalize(u)), (e, d) => { r.statusCode = e ? 404 : 200; r.setHeader('content-type', TIPI[path.extname(u)] || 'application/octet-stream'); r.end(d); });
    });
    await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const p = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
    await p.goto(`http://127.0.0.1:${srv.address().port}/foto`);
    await p.evaluate(async () => {
        const [{ mount }, { leggiMeteo }, { seminato }] = await Promise.all([import('/assets/lago/lago.js'), import('/assets/lago/meteo.js'), import('/assets/sito/conti.js')]);
        window.leggiMeteo = leggiMeteo;
        Math.random = seminato(42);
        await new Promise((ok, no) => {
            window.L = mount(document.getElementById('c'), { width: 1600, height: 900, livello: 0, minuti: 1380, maxDpr: 1, onReady: ok });
            setTimeout(() => no(new Error('il laghetto non è arrivato')), 50000);
        });
        L.avanti(3);
    });
    fs.mkdirSync(dove, { recursive: true });
    for (const [nome, minuti, scena] of scatti) {
        const foto = await p.evaluate(([minuti, v, meteo, porta]) => {
            L.meteo(leggiMeteo(meteo || 'sereno')); L.luce(minuti); L.vista(...v); L.avanti(meteo && meteo !== 'sereno' ? 3 : 0.6);
            const c = document.createElement('canvas'); L.copia(c);
            const via = [c.toDataURL('image/webp', 0.78)];
            if (porta) {
                const q = document.createElement('canvas'); q.width = 480; q.height = 270;
                q.getContext('2d').drawImage(c, 0, 0, 480, 270); via.push(q.toDataURL('image/webp', 0.74));
            }
            return via;
        }, [minuti, scena.v, scena.meteo, PORTE.includes(nome)]);
        foto.forEach((f, i) => { const d = Buffer.from(f.split(',')[1], 'base64'); fs.writeFileSync(path.join(dove, nome + (i ? '-porta' : '') + '.webp'), d); console.log(nome + (i ? '-porta' : ''), Math.round(d.length / 1024) + ' KB'); });
    }
    await browser.close(); srv.close();
})();
