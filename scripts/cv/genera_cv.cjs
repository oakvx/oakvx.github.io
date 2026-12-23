// Rigenera i PDF del CV in assets/cv/ dai sorgenti in scripts/cv/.
// Serve playwright (o playwright-core) con un Chromium installato:
//   npx playwright install chromium
//   node scripts/cv/genera_cv.cjs              italiano e inglese
//   node scripts/cv/genera_cv.cjs cv-en.html   solo il file indicato
//   TELEFONO="+39 ..." node scripts/cv/genera_cv.cjs   con il telefono, in scripts/cv/privato/ (fuori da git: il repository è pubblico)
// Se playwright-core sta altrove: NODE_PATH=<cartella>/node_modules node scripts/cv/genera_cv.cjs
// Per un Chromium già presente sul disco: CHROMIUM=<percorso di chrome> node scripts/cv/genera_cv.cjs

const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

let chromium;
try { ({ chromium } = require('playwright')); } catch {
    try { ({ chromium } = require('playwright-core')); } catch {
        console.error('Manca playwright: installa "playwright" oppure imposta NODE_PATH verso un playwright-core.');
        process.exit(1);
    }
}

const radice = path.resolve(__dirname, '..', '..');
const USCITE = {
    'cv-it.html': 'gabriele-lucia-cv-it.pdf',
    'cv-en.html': 'gabriele-lucia-cv-en.pdf'
};
// Il primo indirizzo del CV, già in giro: resta valido e mostra la versione inglese.
const INDIRIZZO_VECCHIO = 'gabriele-lucia-cv.pdf';
const telefono = (process.env.TELEFONO || '').trim();
const cartella = telefono ? path.join(__dirname, 'privato') : path.join(radice, 'assets', 'cv');
const scelti = process.argv.slice(2);
const sorgenti = scelti.length ? scelti : ['cv-it.html', 'cv-en.html'];

(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
    for (const nome of sorgenti) {
        if (!USCITE[nome]) throw new Error('Sorgente sconosciuto: ' + nome);
        const uscita = path.join(cartella, USCITE[nome]);
        const page = await browser.newPage();
        await page.goto(pathToFileURL(path.join(__dirname, nome)).href, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        if (telefono) await page.evaluate((numero) => {
            const a = document.createElement('a');
            a.href = 'tel:' + numero.replace(/\s/g, '');
            a.textContent = numero;
            const voce = document.createElement('li');
            voce.append(a);
            document.querySelector('.contatti a[href*="linkedin.com"]').closest('li').after(voce);
        }, telefono);
        // Il foglio taglia ciò che esce: meglio fermarsi che pubblicare un CV con righe mancanti.
        const sbordo = await page.evaluate(() => {
            const c = document.querySelector('.foglio .corpo');
            return c ? c.scrollHeight - c.clientHeight : 0;
        });
        if (sbordo > 0) throw new Error(`${nome}: il testo esce dalla pagina di ${sbordo}px`);
        fs.mkdirSync(path.dirname(uscita), { recursive: true });
        await page.pdf({ path: uscita, format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true });
        if (nome === 'cv-en.html' && !telefono) fs.copyFileSync(uscita, path.join(cartella, INDIRIZZO_VECCHIO));
        await page.close();
        console.log('Scritto ' + path.relative(radice, uscita));
    }
    await browser.close();
})().catch((errore) => { console.error(errore.message); process.exit(1); });
