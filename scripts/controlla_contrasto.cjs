#!/usr/bin/env node
/*
 * Contrasto dei testi sopra il laghetto (Playwright, solo in locale: serve WebGL, non gira in CI).
 *
 *   node scripts/controlla_contrasto.cjs [--solo /percorso/,/altro/] [--ore 07:00,12:00,18:30,22:30] [--meteo nebbia]
 *
 * Il fondo del sito cambia con l'ora (assets/lago/giorno.js), quindi il contrasto si misura
 * in ogni momento della giornata, forzato con ?ora=. Per ogni pagina e ogni ora:
 * 1. raccoglie i testi visibili, con colore, dimensione e peso;
 * 2. rende trasparente il testo e fotografa lo schermo: resta solo quello che c'è dietro;
 * 3. per ogni testo prende i pixel del suo riquadro e calcola il contrasto WCAG contro il
 *    5% di pixel peggiori (un testo deve leggersi anche sopra la papera più chiara).
 * Soglie: 4,5:1 per il testo normale, 3:1 per il testo grande (≥ 24px, o ≥ 18,66px in grassetto).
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
const PAGINE = arg('--solo', '/,/chi-sono/,/lavori/,/servizi/,/metodo/,/contatti/,/fuori-orario/,/projects/synk/,/projects/piko/').split(',');
const ORE = arg('--ore', '07:00,12:00,18:30,22:30').split(',');
const METEO = arg('--meteo', 'sereno');   // fissato: il tempo vero di oggi cambierebbe le misure
const VISTE = [
    { nome: 'desktop', viewport: { width: 1440, height: 900 } },
    { nome: 'telefono', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];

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
    const nascosto = e => e.closest('[aria-hidden="true"], svg, canvas, .indice, [hidden], .salta, .sr-only, .lago, .sparo');
    for (const e of document.querySelectorAll('body *')) {
        if (nascosto(e)) continue;
        const proprio = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
        if (!proprio) continue;
        const cs = getComputedStyle(e);
        if (cs.visibility === 'hidden' || +cs.opacity < 0.5) continue;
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
                righe.push([Math.max(0, q.left), Math.max(0, q.top), Math.min(W, q.right), Math.min(H, q.bottom)]);
            }
        }
        if (!righe.length) continue;
        const m = cs.color.match(/[\d.]+/g).map(Number);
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

async function main() {
    const server = await avviaServer();
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const problemi = [];
    try {
        for (const vista of VISTE) {
            const ctx = await browser.newContext({ ...vista, locale: 'it-IT' });
            const pagina = await ctx.newPage();
            for (const rotta of PAGINE) {
                for (const ora of ORE) {
                    await pagina.goto(`${BASE}${rotta}?ora=${ora}&meteo=${METEO}`, { waitUntil: 'load' });
                    await pagina.waitForTimeout(6000);
                    const testi = await pagina.evaluate(raccogli);
                    await pagina.addStyleTag({ content: '* { color: transparent !important; text-shadow: none !important; -webkit-text-stroke: 0 !important; caret-color: transparent !important; } .matita { visibility: hidden !important; }' });
                    await pagina.waitForTimeout(120);
                    const foto = (await pagina.screenshot({ type: 'png' })).toString('base64');
                    // i pixel si leggono nella pagina stessa: niente dipendenze oltre a Playwright
                    const misure = await pagina.evaluate(campiona, { foto, testi, w: vista.viewport.width });
                    misure.forEach((peggio, k) => {
                        const t = testi[k];
                        if (peggio === null) return;
                        const grande = t.px >= 24 || (t.px >= 18.66 && t.peso >= 700);
                        const soglia = grande ? 3 : 4.5;
                        if (peggio < soglia) problemi.push({ vista: vista.nome, pagina: rotta, ora, dove: t.dove, testo: t.testo, contrasto: +peggio.toFixed(2), soglia });
                    });
                }
            }
            await ctx.close();
        }
    } finally {
        await browser.close();
        server?.kill();
    }
    console.log(JSON.stringify(problemi, null, 2));
    console.error(`${problemi.length} testi sotto soglia`);
    process.exit(problemi.length ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(2); });
