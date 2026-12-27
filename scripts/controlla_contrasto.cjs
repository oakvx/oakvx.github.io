#!/usr/bin/env node
/*
 * Contrasto dei testi sopra il laghetto (Playwright, solo in locale: serve WebGL, non gira in CI).
 *
 *   node scripts/controlla_contrasto.cjs [--solo /percorso/,/altro/] [--vista desktop|telefono] [--foto]
 *                                        [--ore 12:00,18:30,22:30,07:00] [--meteo nebbia] [--parte 1/3]
 *
 * Il fondo cambia con l'ora e, nelle pagine che vivono sul laghetto (data-acqua-strato), con lo scorrimento:
 * quelle si misurano tappa per tappa, dall'inizio alla fine. Le ore dopo la prima servono solo dove la scena è
 * «adesso», cioè in cima e in fondo. Con --foto si misura quello che vede chi non ha WebGL. Nelle altre pagine si
 * guarda il primo schermo, a ogni ora. A ogni tappa:
 * 1. raccoglie i testi visibili, con colore, dimensione e peso;
 * 2. rende trasparente il testo e fotografa lo schermo: resta quello che c'è dietro, con l'ombra delle lettere, che è
 *    il colore che davvero le tocca;
 * 3. per ogni testo prende i pixel del suo riquadro e calcola il contrasto WCAG contro il
 *    5% di pixel peggiori (un testo deve leggersi anche sopra la papera più chiara).
 * Soglie: 4,5:1 per il testo normale, 3:1 per il testo grande (≥ 24px, o ≥ 18,66px in grassetto).
 * Con --parte 1/3 ne misura una tappa ogni tre: tre comandi insieme (1/3, 2/3, 3/3) fanno la pagina intera.
 * Stampa i testi sotto soglia in JSON ed esce con 1 se ce n'è almeno uno.
 */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const PORTA = 8765;
const BASE = `http://localhost:${PORTA}`;
const arg = (nome, base) => { const i = process.argv.indexOf(nome); return i > 0 ? process.argv[i + 1] : base; };
const PAGINE = arg('--solo', '/,/projects/yag/,/projects/synk/,/projects/piko/,/projects/brat-animator/,/chi-sono/,/fuori-orario/,/lavori/,/projects/beautify/,/projects/autoofficina/,/projects/middleman/,/sicurezza/,/stile/,/privacy/,/crediti/,/com-era/,/404.html').split(',');
const ORE = arg('--ore', '12:00,18:30,22:30,07:00').split(',');
const METEO = arg('--meteo', 'sereno');   // fissato: il tempo vero di oggi cambierebbe le misure
const [PARTE, PARTI] = arg('--parte', '1/1').split('/').map(Number);
const FOTO = process.argv.includes('--foto');
const VISTE = [
    { nome: 'desktop', viewport: { width: 1440, height: 900 } },
    { nome: 'telefono', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
].filter(v => arg('--vista', v.nome) === v.nome);

function portaLibera() {
    return new Promise(ok => {
        const req = http.get(BASE + '/', r => { r.resume(); ok(false); });
        req.on('error', () => ok(true));
    });
}
async function avviaServer() {
    if (!(await portaLibera())) return null;
    const p = spawn('python3', ['-m', 'http.server', String(PORTA)], { cwd: ROOT, stdio: 'ignore' });
    for (let i = 0; i < 50 && (await portaLibera()); i++) await new Promise(r => setTimeout(r, 100));
    return p;
}

// nella pagina: i testi visibili nello schermo, con il loro aspetto
function raccogli() {
    const out = [];
    const W = innerWidth, H = innerHeight;
    // le carte dei giochi hanno un fondo pieno loro, e storte come sono il riquadro prende anche la carta accanto
    const nascosto = e => e.closest('[aria-hidden="true"], svg, canvas, .indice, [hidden], .salta, .sr-only, .lago, .sparo, [role="img"], [data-gioco]');
    for (const e of document.querySelectorAll('body *')) {
        if (nascosto(e)) continue;
        const proprio = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
        if (!proprio) continue;
        const cs = getComputedStyle(e);
        // si conta anche l'opacità di chi lo contiene: quello che sta comparendo o svanendo non si legge ancora
        let opaco = 1;
        // e chi è ritagliato via (i testi che servono solo a chi ascolta) non si vede proprio
        for (let q = e; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); opaco *= s.clipPath === 'inset(50%)' ? 0 : +s.opacity; }
        if (cs.visibility === 'hidden' || opaco < 0.5) continue;
        // un testo con un fondo pieno suo (un'etichetta, una parola coperta per scherzo) non sta sull'acqua
        const fondoProprio = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number);
        if (fondoProprio.length > 3 ? fondoProprio[3] > 0.9 : fondoProprio.length === 3) continue;
        // i riquadri dei soli nodi di testo dell'elemento, riga per riga: niente figli
        const righe = [];
        for (const n of e.childNodes) {
            if (n.nodeType !== 3 || !n.textContent.trim()) continue;
            const rg = document.createRange(); rg.selectNodeContents(n);
            for (const q of rg.getClientRects()) {
                if (q.width < 4 || q.height < 4 || q.bottom < 0 || q.top > H || q.right < 0 || q.left > W) continue;
                // una riga coperta da qualcos'altro (la carta sotto a un'altra carta) non si legge per posizione, non per colore
                const coperta = x => { const sopra = document.elementFromPoint(x, (q.top + q.bottom) / 2); return sopra && !sopra.contains(e) && !e.contains(sopra); };
                if ([q.left + 2, (q.left + q.right) / 2, q.right - 2].some(coperta)) continue;
                righe.push([Math.max(0, q.left), Math.max(0, q.top), Math.min(W, q.right), Math.min(H, q.bottom)]);
            }
        }
        if (!righe.length) continue;
        // le lettere riempite da una sfumatura: conta il suo colore meno leggibile, che qui è l'ultimo
        const sfumato = cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text';
        if (sfumato) e.dataset.sfumato = '';
        const m = (sfumato ? cs.backgroundImage.match(/rgba?\([^)]*\)/g).at(-1) : cs.color).match(/[\d.]+/g).map(Number);
        out.push({
            dove: e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''),
            testo: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40),
            righe,
            colore: m.slice(0, 3), alfa: m.length > 3 ? m[3] : 1,
            px: parseFloat(cs.fontSize), peso: parseInt(cs.fontWeight, 10) || 400,
        });
    }
    return out;
}

// nella pagina: per ogni testo, il contrasto contro il 5% di pixel di fondo peggiori
async function campiona({ foto, testi, w }) {
    const img = new Image();
    img.src = 'data:image/png;base64,' + foto;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const scala = img.width / w;
    const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const lum = ([r, gg, b]) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
    const contrasto = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    return testi.map(t => {
        const valori = [];
        for (const riga of t.righe) {
            const [x0, y0, x1, y1] = riga.map(v => Math.round(v * scala));
            if (x1 - x0 < 1 || y1 - y0 < 1) continue;
            const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data;
            const passo = Math.max(1, Math.round(Math.min(x1 - x0, y1 - y0) / 12)) * 4;
            for (let i = 0; i < d.length; i += passo) {
                const fondo = [d[i], d[i + 1], d[i + 2]];
                const col = t.colore.map((v, k) => v * t.alfa + fondo[k] * (1 - t.alfa));
                valori.push(contrasto(col, fondo));
            }
        }
        if (!valori.length) return null;
        valori.sort((a, b) => a - b);
        return valori[Math.floor(valori.length * 0.05)];
    });
}

const NASCONDI = '* { color: transparent !important; -webkit-text-stroke: 0 !important; caret-color: transparent !important; transition: none !important; } [data-sfumato] { background: none !important; } .matita, .t-vecchio { visibility: hidden !important; } .m-mai li::after { display: none !important; }';   // la riga che barra le parole è voluta

/* una tappa: i testi che si vedono adesso, contro i pixel che hanno dietro. Fogli e lettere galleggiano: chi si è mosso
   fra la lettura e lo scatto avrebbe dietro i pixel di qualcun altro, e si rimisura */
async function misura(pagina, vista, aggiungi) {
    const chi = t => t.dove + t.testo, fatti = new Set();
    for (let giro = 0; giro < 4; giro++) {
        const testi = (await pagina.evaluate(raccogli)).filter(t => !fatti.has(chi(t)));
        if (!testi.length) return;
        const stile = await pagina.addStyleTag({ content: NASCONDI });
        const foto = (await pagina.screenshot({ type: 'png' })).toString('base64');
        await stile.evaluate(e => e.remove());
        const dopo = new Map((await pagina.evaluate(raccogli)).map(t => [chi(t), t.righe]));
        // i pixel si leggono nella pagina stessa: niente dipendenze oltre a Playwright
        const misure = await pagina.evaluate(campiona, { foto, testi, w: vista.viewport.width });
        misure.forEach((peggio, k) => {
            const t = testi[k], poi = dopo.get(chi(t));
            if (peggio === null || !poi || t.righe.some((r, i) => !poi[i] || r.some((v, j) => Math.abs(v - poi[i][j]) > 2))) return;
            fatti.add(chi(t));
            misurati++;
            const grande = t.px >= 24 || (t.px >= 18.66 && t.peso >= 700);
            const soglia = grande ? 3 : 4.5;
            if (peggio < soglia) aggiungi({ dove: t.dove, testo: t.testo, contrasto: +peggio.toFixed(2), soglia });
        });
    }
}
let misurati = 0;

async function paginaNuova(browser, vista) {
    const ctx = await browser.newContext({ ...vista, locale: 'it-IT' });
    await ctx.route(/open-meteo|supabase|api\.github/, r => r.abort());
    const cambia = (file, da, a) => ctx.route('**/' + file, async r => {
        const q = await r.fetch(), testo = await q.text();
        if (!testo.includes(da)) throw new Error(`${file} è cambiato: non trovo «${da}»`);
        await r.fulfill({ response: q, body: testo.replace(da, a) });
    });
    // senza scheda grafica l'acqua è lenta: non si deve arrendere, e a ogni tappa la scena deve essere già quella giusta
    await cambia('assets/lago/ritmo.js', 'campione(dt, adesso, atteso, velato = false) {', 'campione(dt, adesso, atteso, velato = false) { return null;');
    await cambia('assets/sito/avvio.js', 'acqua.segui(montata.scena(y, H), dt, false)', 'acqua.segui(montata.scena(y, H), 10, false)');
    if (FOTO) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    return ctx.newPage();
}

async function main() {
    const server = await avviaServer();
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const problemi = [];
    try {
        for (const vista of VISTE) {
            const pagina = await paginaNuova(browser, vista), alto = vista.viewport.height;
            for (const rotta of PAGINE) for (const [quale, ora] of ORE.entries()) {
                if (quale && quale % PARTI !== PARTE % PARTI) continue;
                const visti = new Set();
                const aggiungi = y => p => { const k = p.dove + p.testo; if (!visti.has(k)) { visti.add(k); problemi.push({ vista: vista.nome, pagina: rotta, ora, y, ...p }); } };
                await pagina.goto(`${BASE}${rotta}?ora=${ora}&meteo=${METEO}`, { waitUntil: 'load' });
                if (!(await pagina.$('[data-acqua-strato]'))) {
                    if (FOTO) break;
                    await pagina.waitForTimeout(6000);
                    await misura(pagina, vista, aggiungi(0));
                    continue;
                }
                await pagina.waitForFunction(() => /\b(viva|foto)\b/.test(document.documentElement.className), null, { timeout: 40000 });
                const fondo = await pagina.evaluate(() => document.documentElement.scrollHeight - innerHeight);
                const tappe = quale ? [0, fondo] : [0];
                if (!quale) while (tappe.at(-1) < fondo) tappe.push(Math.min(fondo, tappe.at(-1) + alto * 0.7));
                for (const [i, y] of tappe.entries()) {
                    if (!quale && i % PARTI !== PARTE - 1) continue;
                    await pagina.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y);
                    await pagina.waitForTimeout(FOTO ? 250 : 900);
                    await misura(pagina, vista, aggiungi(Math.round(y)));
                }
            }
            await pagina.context().close();
        }
    } finally {
        await browser.close();
        server?.kill();
    }
    console.log(JSON.stringify(problemi, null, 2));
    console.error(`${problemi.length} testi sotto soglia su ${misurati} misure`);
    process.exit(problemi.length ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(2); });
