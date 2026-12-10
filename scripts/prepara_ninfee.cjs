#!/usr/bin/env node
/*
 * Disegna una volta sola le texture delle foglie di ninfea (colore con trasparenza e rilievo)
 * e le salva in assets/lago/ come WebP: il laghetto le carica pronte invece di calcolarle
 * pixel per pixel a ogni pagina. Va rieseguito solo se cambia disegnaFogliaNinfea() in lago.js.
 *
 *   node scripts/prepara_ninfee.cjs
 *
 * Serve il sito su http://localhost:8765 (avvia `python3 -m http.server` se la porta è libera).
 */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const PORTA = 8765;
const BASE = `http://localhost:${PORTA}/`;

const libera = () => new Promise(ok => { const r = http.get(BASE, x => { x.resume(); ok(false); }); r.on('error', () => ok(true)); });

(async () => {
    let server = null;
    if (await libera()) {
        server = spawn('python3', ['-m', 'http.server', String(PORTA)], { cwd: ROOT, stdio: 'ignore' });
        for (let i = 0; i < 50 && (await libera()); i++) await new Promise(r => setTimeout(r, 100));
    }
    const browser = await chromium.launch();
    try {
        const pagina = await browser.newPage();
        await pagina.goto(BASE + 'crediti/', { waitUntil: 'domcontentloaded' });   // una pagina qualunque con la importmap di three
        const immagini = await pagina.evaluate(async () => {
            const m = await import('/assets/lago/lago.js');
            const out = [];
            m.TIPI_NINFEA.forEach((tipo, i) => {
                const { colore, normali } = m.disegnaFogliaNinfea(tipo, i * 7 + 3);
                out.push([`ninfea-${i + 1}.webp`, colore.toDataURL('image/webp', 0.9)]);
                out.push([`ninfea-${i + 1}-nor.webp`, normali.toDataURL('image/webp', 0.92)]);
            });
            return out;
        });
        for (const [nome, dati] of immagini) {
            const file = path.join(ROOT, 'assets/lago', nome);
            fs.writeFileSync(file, Buffer.from(dati.split(',')[1], 'base64'));
            console.log('scritto', path.relative(ROOT, file), fs.statSync(file).size, 'byte');
        }
    } finally {
        await browser.close();
        server?.kill();
    }
})().catch(e => { console.error(e); process.exit(1); });
